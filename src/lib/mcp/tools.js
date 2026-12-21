import "server-only";
import { SignJWT } from "jose";
import { z } from "zod";
import { db } from "@/lib/db";
import { authKey, SESSION_COOKIE } from "@/lib/session-token";
import { dashboardStats, DEAD_STATUSES, istDayStart } from "@/lib/admin-metrics";
import { listProducts, PRODUCT_SORTS } from "@/lib/admin-product-query";
import { orderWhere, ORDER_STATUSES, BULK_STATUSES } from "@/lib/admin-orders";
import { getSettings, DEFAULT_SETTINGS } from "@/lib/settings";
import { getEkomxConfig, tokenStatus } from "@/lib/ekomx";
import { assertImage } from "@/lib/admin-products";
import { saveImage } from "@/lib/storage";
import { siteUrl, PERFUME_ATTRS } from "@/lib/utils";

/* ───────────────────────── helpers ───────────────────────── */

const MAX_CHARS = 24_000;
const STORE = "Mistora Perfume";
const SETTINGS_GROUPS = Object.keys(DEFAULT_SETTINGS);
const getSettingsFresh = getSettings;

function out(data) {
  let text = JSON.stringify(data, null, 1);
  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS) + `\n… [truncated: ask for fewer rows with per/page or narrower filters]`;
  }
  return { content: [{ type: "text", text }] };
}
const fail = (message, extra) => ({ isError: true, content: [{ type: "text", text: JSON.stringify({ error: message, ...extra }) }] });

/** Absolute URL for /uploads/... paths so the model (and the user) can open images. */
const abs = (u) => (u && u.startsWith("/") ? siteUrl(u) : u || null);

const internalOrigin = () =>
  (process.env.MCP_INTERNAL_ORIGIN || `http://127.0.0.1:${process.env.PORT || (process.env.NODE_ENV === "production" ? 3100 : 3000)}`).replace(/\/+$/, "");

/**
 * Calls the admin REST API as the connected user, so every write goes through the exact same
 * validation, role checks, cache revalidation and side effects as the admin panel.
 */
async function api(user, method, path, body) {
  const jwt = await new SignJWT({ sub: user.id, role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(authKey());
  const res = await fetch(`${internalOrigin()}/api/admin${path}`, {
    method,
    headers: { Cookie: `${SESSION_COOKIE}=${jwt}`, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(120_000),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    const err = new Error(data?.error || `Admin API ${method} ${path} failed (${res.status})`);
    err.status = res.status;
    err.issues = data?.issues;
    throw err;
  }
  return data;
}

/** Wraps a tool handler: turns thrown errors into readable tool errors. */
const run = (fn) => async (args) => {
  try {
    return out(await fn(args || {}));
  } catch (e) {
    const hint =
      e.status === 403 ? "This needs an ADMIN account." : e.status === 404 ? "Check the id / number (use a list or search tool first)." : undefined;
    return fail(e.message || "Failed", { ...(e.issues ? { issues: e.issues } : {}), ...(hint ? { hint } : {}) });
  }
};

class ToolError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Product by id, slug or SKU. */
async function resolveProduct(ref) {
  const r = String(ref || "").trim();
  if (!r) throw new ToolError("product is required");
  const p = await db.product.findFirst({
    where: { OR: [{ id: r }, { slug: r.toLowerCase() }, { sku: r.toUpperCase() }] },
    select: { id: true, name: true, sku: true, slug: true },
  });
  if (!p) throw new ToolError(`No product found for "${r}" (use id, slug or SKU)`, 404);
  return p;
}

/** Order by id, order number (VRM-…), or S.No (#35 / 35). */
async function resolveOrder(ref) {
  const r = String(ref || "").trim();
  if (!r) throw new ToolError("order is required");
  const serial = /^#?\d{1,9}$/.test(r) ? Number(r.replace("#", "")) : null;
  const o = await db.order.findFirst({
    where: { OR: [{ id: r }, { orderNumber: { equals: r.replace(/^#/, ""), mode: "insensitive" } }, ...(serial ? [{ serialNo: serial }] : [])] },
    select: { id: true, orderNumber: true, serialNo: true, status: true },
  });
  if (!o) throw new ToolError(`No order found for "${r}" (use the order number, #S.No or id)`, 404);
  return o;
}

async function resolveCategory(ref) {
  const r = String(ref || "").trim();
  const x = await db.category.findFirst({ where: { OR: [{ id: r }, { slug: r.toLowerCase() }, { name: { equals: r, mode: "insensitive" } }] } });
  if (!x) throw new ToolError(`No category "${r}" (use list_categories)`, 404);
  return x;
}

async function resolveBrand(ref) {
  const r = String(ref || "").trim();
  const x = await db.brand.findFirst({ where: { OR: [{ id: r }, { slug: r.toLowerCase() }, { name: { equals: r, mode: "insensitive" } }] } });
  if (!x) throw new ToolError(`No brand "${r}" (use list_brands)`, 404);
  return x;
}

async function resolveCollection(ref) {
  const r = String(ref || "").trim();
  const x = await db.collection.findFirst({ where: { OR: [{ id: r }, { slug: r.toLowerCase() }, { name: { equals: r, mode: "insensitive" } }] } });
  if (!x) throw new ToolError(`No collection "${r}" (use list_collections)`, 404);
  return x;
}

async function resolveCoupon(ref) {
  const r = String(ref || "").trim();
  const c = await db.coupon.findFirst({ where: { OR: [{ id: r }, { code: r.toUpperCase() }] } });
  if (!c) throw new ToolError(`No coupon "${r}"`, 404);
  return c;
}

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd])/i;
/** Downloads public image URLs into store storage (same pipeline as the upload button). */
async function importImages(urls = [], folder = "products") {
  const saved = [];
  for (const u of urls.slice(0, 20)) {
    if (/^\/(uploads|images)\//.test(u)) {
      saved.push({ url: u });
      continue;
    }
    let url;
    try {
      url = new URL(u);
    } catch {
      throw new ToolError(`Invalid image URL: ${String(u).slice(0, 80)}`);
    }
    if (!["http:", "https:"].includes(url.protocol) || PRIVATE_HOST.test(url.hostname)) throw new ToolError(`Image URL not allowed: ${u.slice(0, 80)}`);
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new ToolError(`Image download failed (${res.status}): ${u.slice(0, 80)}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await assertImage(buf, 10 * 1024 * 1024);
    saved.push(await saveImage(buf, { folder }));
  }
  return saved;
}

const orderRow = (o) => ({
  id: o.id,
  orderNumber: o.orderNumber,
  sNo: o.serialNo,
  date: o.createdAt,
  customer: o.shippingName,
  phone: o.phone,
  city: o.city,
  state: o.state,
  total: o.total,
  status: o.status,
  payment: `${o.paymentMethod}/${o.paymentStatus}`,
  items: o._count?.items,
  courier: o.courier || undefined,
  tracking: o.trackingNumber || undefined,
  ekomx: o.ekomxOrderId ? { id: o.ekomxOrderId, status: o.ekomxStatus } : o.ekomxPushError ? { error: o.ekomxPushError } : undefined,
  risk: o.riskScore ?? undefined,
});

/* ───────────────────────── schemas ───────────────────────── */

const page = z.number().int().min(1).optional().describe("Page number, default 1");
const per = (d = 20) => z.number().int().min(1).max(100).optional().describe(`Rows per page, default ${d}`);
const productRef = z.string().describe("Product id, slug or SKU");
const orderRef = z.string().describe("Order number, S.No like #35, or order id");
const ISO = z.string().describe("Date, YYYY-MM-DD");

const A = PERFUME_ATTRS;
const productFields = {
  name: z.string().optional(),
  slug: z.string().optional(),
  sku: z.string().optional(),
  modelNumber: z.string().optional(),
  brandId: z.string().optional().describe("Brand id (see list_brands)"),
  brandName: z.string().optional().describe("Brand name; created if it does not exist (use instead of brandId)"),
  categoryId: z.string().optional().describe("Category id (see list_categories)"),
  gender: z.enum(["MEN", "WOMEN", "UNISEX", "KIDS"]).optional(),
  price: z.number().int().optional().describe("Selling price in ₹ (whole rupees)"),
  mrp: z.number().int().optional().describe("MRP in ₹; shown struck-through when higher than price"),
  costPrice: z.number().int().optional(),
  stock: z.number().int().min(0).optional(),
  lowStockAt: z.number().int().min(0).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  codAvailable: z.boolean().optional(),
  concentration: z.string().optional().describe(A.concentration.join(" | ")),
  format: z.string().optional().describe(A.format.join(" | ")),
  family: z.string().optional().describe(A.family.join(" | ")),
  volumeMl: z.number().int().optional(),
  bottleShape: z.string().optional().describe(A.bottleShape.join(" | ")),
  bottleColor: z.string().optional().describe("#rrggbb liquid/glass tint"),
  longevity: z.string().optional().describe(A.longevity.join(" | ")),
  sillage: z.string().optional().describe(A.sillage.join(" | ")),
  season: z.string().optional().describe(A.season.join(" | ")),
  origin: z.string().optional().describe(A.origin.join(" | ")),
  occasions: z.array(z.string()).optional(),
  traits: z.array(z.string()).optional().describe("e.g. Alcohol-free, Vegan, Long lasting"),
  notesTop: z.array(z.string()).optional(),
  notesHeart: z.array(z.string()).optional(),
  notesBase: z.array(z.string()).optional(),
  shelfLife: z.string().optional(),
  weightGrams: z.number().int().optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional().describe("HTML allowed: <p>, <ul>, <li>, <strong>, <h3>"),
  highlights: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  collectionIds: z.array(z.string()).optional().describe("Collection ids (see list_collections); replaces the product's collections"),
  seoTitle: z.string().optional().describe("Max 70 characters"),
  seoDesc: z.string().optional().describe("Max 170 characters"),
};

/* ───────────────────────── tools ───────────────────────── */

const R = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const W = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const D = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };

/** Registers every tool on `server` for the authenticated admin `user`. */
export function registerTools(server, user) {
  const tool = (name, title, description, inputSchema, annotations, handler) =>
    server.registerTool(`mistora_${name}`, { title, description, inputSchema, annotations: { title, ...annotations } }, run(handler));

  /* ── overview ── */

  tool("whoami", "Who am I", `Shows the connected admin account and store. Use first if unsure which store this is (${STORE}).`, {}, R, async () => ({
    store: STORE,
    storefront: siteUrl("/"),
    user,
    note: user.role === "ADMIN" ? "Full access." : "STAFF: deletes, settings and EkomX sync need an ADMIN.",
  }));

  tool(
    "get_dashboard",
    "Dashboard",
    "Store overview: revenue and orders (today / 7 days / 30 days vs previous 30), orders by status, pending COD, recent orders, low stock, top sellers, pending reviews, unread messages. Amounts in ₹.",
    {},
    R,
    async () => {
      const s = await dashboardStats();
      return { ...s, series: undefined, lowStock: s.lowStock?.map((p) => ({ ...p, images: undefined, image: abs(p.image) })) };
    },
  );

  tool(
    "sales_report",
    "Sales report",
    "Sales between two dates (IST): revenue, order count, AOV, by status, by payment method, by day, top products and top cities. Cancelled/returned orders are excluded from revenue.",
    { from: ISO, to: ISO.describe("Inclusive end date, YYYY-MM-DD") },
    R,
    async ({ from, to }) => {
      const start = new Date(`${from}T00:00:00+05:30`);
      const end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86_400_000);
      if (isNaN(start) || isNaN(end) || end <= start) throw new ToolError("Use valid dates: from <= to, YYYY-MM-DD");
      const range = { createdAt: { gte: start, lt: end } };
      const live = { ...range, status: { notIn: DEAD_STATUSES } };
      const [agg, byStatus, byPay, orders, items, cities] = await Promise.all([
        db.order.aggregate({ where: live, _sum: { total: true, discount: true, shippingFee: true }, _count: true }),
        db.order.groupBy({ by: ["status"], where: range, _count: true, _sum: { total: true } }),
        db.order.groupBy({ by: ["paymentMethod"], where: live, _count: true, _sum: { total: true } }),
        db.order.findMany({ where: live, select: { createdAt: true, total: true } }),
        db.orderItem.groupBy({ by: ["sku", "name"], where: { order: live }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 10 }),
        db.order.groupBy({ by: ["city"], where: live, _count: true, _sum: { total: true }, orderBy: { _count: { city: "desc" } }, take: 10 }),
      ]);
      const days = {};
      for (const o of orders) {
        const k = new Date(o.createdAt.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
        days[k] = days[k] || { orders: 0, revenue: 0 };
        days[k].orders++;
        days[k].revenue += o.total;
      }
      const revenue = agg._sum.total || 0;
      return {
        from,
        to,
        revenue,
        orders: agg._count,
        aov: agg._count ? Math.round(revenue / agg._count) : 0,
        discounts: agg._sum.discount || 0,
        shippingCollected: agg._sum.shippingFee || 0,
        byStatus: byStatus.map((s) => ({ status: s.status, orders: s._count, value: s._sum.total || 0 })),
        byPayment: byPay.map((s) => ({ method: s.paymentMethod, orders: s._count, revenue: s._sum.total || 0 })),
        byDay: days,
        topProducts: items.map((i) => ({ sku: i.sku, name: i.name, units: i._sum.quantity })),
        topCities: cities.map((c) => ({ city: c.city, orders: c._count, revenue: c._sum.total || 0 })),
      };
    },
  );

  tool(
    "search",
    "Search everything",
    "Quick search across orders (number, name, phone), products (name, SKU), customers (name, phone, email), categories and brands.",
    { q: z.string().min(1).describe("Search text") },
    R,
    async ({ q }) => {
      const ci = { contains: q, mode: "insensitive" };
      const [orders, products, customers, categories, brands] = await Promise.all([
        db.order.findMany({ where: orderWhere({ q }), take: 8, orderBy: { createdAt: "desc" }, select: { id: true, orderNumber: true, serialNo: true, shippingName: true, total: true, status: true, createdAt: true } }),
        db.product.findMany({ where: { OR: [{ name: ci }, { sku: ci }, { slug: ci }] }, take: 8, select: { id: true, name: true, sku: true, slug: true, price: true, stock: true, status: true } }),
        db.user.findMany({ where: { role: "CUSTOMER", OR: [{ name: ci }, { phone: { contains: q.replace(/\D/g, "") || q } }, { email: ci }] }, take: 8, select: { id: true, name: true, phone: true, email: true } }),
        db.category.findMany({ where: { OR: [{ name: ci }, { slug: ci }] }, take: 8, select: { id: true, name: true, slug: true } }),
        db.brand.findMany({ where: { OR: [{ name: ci }, { slug: ci }] }, take: 8, select: { id: true, name: true, slug: true } }),
      ]);
      return { orders, products, customers, categories, brands };
    },
  );

  /* ── orders ── */

  tool(
    "list_orders",
    "List orders",
    "Orders, newest first. Filter by status, payment method, date range or search text (order number, name, phone, email, S.No).",
    {
      status: z.enum(ORDER_STATUSES).optional(),
      payment: z.enum(["COD", "RAZORPAY"]).optional(),
      q: z.string().optional().describe("Order number, customer name, phone, email or S.No"),
      from: ISO.optional(),
      to: ISO.optional(),
      page,
      per: per(20),
    },
    R,
    async ({ status, payment, q, from, to, page: pg = 1, per: pp = 20 }) => {
      const where = orderWhere({ status, pm: payment, q });
      const range = {};
      if (from) range.gte = new Date(`${from}T00:00:00+05:30`);
      if (to) range.lt = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86_400_000);
      if (from || to) where.AND = [...(where.AND || []), { createdAt: range }];
      const [rows, total] = await Promise.all([
        db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp, include: { _count: { select: { items: true } } } }),
        db.order.count({ where }),
      ]);
      return { total, page: pg, pages: Math.max(1, Math.ceil(total / pp)), orders: rows.map(orderRow) };
    },
  );

  tool("get_order", "Get order", "Full order: customer, address, items, totals, payment, status timeline, shipment and EkomX state.", { order: orderRef }, R, async ({ order }) => {
    const { id } = await resolveOrder(order);
    const o = await db.order.findUnique({
      where: { id },
      include: {
        items: true,
        events: { orderBy: { createdAt: "asc" } },
        shipment: true,
        user: { select: { id: true, name: true, phone: true, email: true, isBlocked: true, _count: { select: { orders: true } } } },
      },
    });
    return { ...o, items: o.items.map((i) => ({ ...i, image: abs(i.image) })) };
  });

  tool(
    "update_order",
    "Update order",
    "Change an order's status (PENDING→CONFIRMED→PACKED→SHIPPED→OUT_FOR_DELIVERY→DELIVERED, or CANCELLED / RETURN_REQUESTED / RETURNED), payment status, courier, tracking number or internal notes. Only valid status moves are allowed. Confirming may push the order to EkomX automatically if that is switched on.",
    {
      order: orderRef,
      status: z.enum(ORDER_STATUSES).optional(),
      note: z.string().max(500).optional().describe("Timeline note for the status change"),
      paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
      courier: z.string().max(60).optional(),
      trackingNumber: z.string().max(80).optional(),
      notes: z.string().max(2000).optional().describe("Internal notes (replaces existing)"),
    },
    W,
    async ({ order, ...body }) => {
      const o = await resolveOrder(order);
      const r = await api(user, "PATCH", `/orders/${o.id}`, body);
      return { updated: o.orderNumber, order: r.order ? orderRow(r.order) : r };
    },
  );

  tool(
    "bulk_update_orders",
    "Bulk update orders",
    `Set the same status on many orders at once (${BULK_STATUSES.join(", ")}). Orders that cannot move to that status are skipped and reported.`,
    { orders: z.array(z.string()).min(1).max(200).describe("Order numbers, #S.No or ids"), status: z.enum(BULK_STATUSES), note: z.string().max(500).optional() },
    W,
    async ({ orders, status, note }) => {
      const ids = [];
      for (const r of orders) ids.push((await resolveOrder(r)).id);
      return api(user, "POST", "/orders/bulk", { ids, status, note });
    },
  );

  /* ── EkomX (shipping / fulfilment) ── */

  tool("ekomx_status", "EkomX status", "EkomX connection and sync settings (auto-push, push trigger, last sync), plus orders failing to push.", {}, R, async () => {
    const [cfg, token, failing] = await Promise.all([
      getEkomxConfig(),
      tokenStatus().catch(() => null),
      db.order.findMany({ where: { ekomxPushError: { not: null }, ekomxOrderId: null }, take: 20, orderBy: { createdAt: "desc" }, select: { orderNumber: true, serialNo: true, status: true, ekomxPushError: true, ekomxPushAttempts: true } }),
    ]);
    return { connected: Boolean(token && !token.unreadable), tokenLast4: token?.last4, config: cfg, failingPushes: failing };
  });

  tool(
    "ekomx_order",
    "EkomX order action",
    "Send an order to EkomX now (push), cancel its EkomX order (cancel), link it to an existing EkomX order id (link) or remove the link (unlink).",
    { action: z.enum(["push", "cancel", "link", "unlink"]), order: orderRef, ekomxId: z.number().int().positive().optional().describe("Needed for link") },
    { ...W, openWorldHint: true },
    async ({ action, order, ekomxId }) => {
      const o = await resolveOrder(order);
      if (action === "link" && !ekomxId) throw new ToolError("ekomxId is required for link");
      return api(user, "POST", "/integrations/ekomx/orders", { action, order: o.id, ...(action === "link" ? { ekomxId } : {}) });
    },
  );

  tool(
    "ekomx_sync",
    "EkomX sync now",
    "Pull latest order/shipment statuses from EkomX (full=true re-reads 30 days). products=true also syncs stock/prices. ADMIN only.",
    { full: z.boolean().optional(), products: z.boolean().optional() },
    { ...W, openWorldHint: true },
    async (b) => api(user, "POST", "/integrations/ekomx/sync", b),
  );

  /* ── products ── */

  tool(
    "list_products",
    "List products",
    "Perfumes with brand, price, MRP, stock and status. Filter by text, status, brand, category, stock level or flags.",
    {
      q: z.string().optional().describe("Name, SKU, slug, colour or tag"),
      status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
      brand: z.string().optional().describe("Brand slug, name or id"),
      category: z.string().optional().describe("Category slug or id"),
      stock: z.enum(["out", "low", "in"]).optional(),
      flag: z.enum(["featured", "ai", "noimage", "noseo"]).optional(),
      sort: z.enum(Object.keys(PRODUCT_SORTS)).optional(),
      page,
      per: per(25),
    },
    R,
    async (a) => {
      if (a.brand) a = { ...a, brand: (await resolveBrand(a.brand)).id };
      if (a.category) a = { ...a, category: (await resolveCategory(a.category)).id };
      const r = await listProducts(Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])), { per: a.per || 25 });
      return { ...r, items: r.items.map((p) => ({ ...p, image: abs(p.image), url: siteUrl(`/perfumes/${p.slug}`) })) };
    },
  );

  tool("get_product", "Get product", "Every field of one product, including description, images, categories, SEO and sales counters.", { product: productRef }, R, async ({ product }) => {
    const { id } = await resolveProduct(product);
    const p = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, brand: { select: { id: true, name: true } }, category: { select: { id: true, name: true } }, collections: { select: { collection: { select: { id: true, name: true } } } }, _count: { select: { reviews: true, orderItems: true } } } });
    return { ...p, collections: p.collections.map((c) => c.collection), url: siteUrl(`/perfumes/${p.slug}`), images: p.images.map((i) => ({ url: abs(i.url), alt: i.alt })) };
  });

  tool(
    "create_product",
    "Create product",
    "Create a perfume. name, price and a brand (brandId or brandName) are required. image_urls are downloaded into the store. New products are DRAFT unless status ACTIVE is given (publishing needs a photo).",
    { ...productFields, name: z.string().min(2), price: z.number().int().min(1), image_urls: z.array(z.string()).max(20).optional().describe("Public image URLs to download") },
    W,
    async ({ image_urls, ...fields }) => {
      const images = await importImages(image_urls);
      const r = await api(user, "POST", "/products", { ...fields, images });
      const p = r.product || r;
      return { created: { id: p.id, name: p.name, sku: p.sku, slug: p.slug, status: p.status, url: siteUrl(`/perfumes/${p.slug}`) } };
    },
  );

  tool(
    "update_product",
    "Update product",
    "Change any product fields (only the fields you pass change). Use add_image_urls to append photos, remove_image_urls to drop some, or replace_images=true with add_image_urls to replace all.",
    {
      product: productRef,
      ...productFields,
      add_image_urls: z.array(z.string()).max(20).optional(),
      remove_image_urls: z.array(z.string()).max(20).optional(),
      replace_images: z.boolean().optional(),
    },
    W,
    async ({ product, add_image_urls, remove_image_urls, replace_images, ...patch }) => {
      const { id } = await resolveProduct(product);
      const cur = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, collections: { select: { collectionId: true } } } });
      const drop = new Set((remove_image_urls || []).map((u) => u.replace(siteUrl(""), "")));
      let images = replace_images ? [] : cur.images.filter((i) => !drop.has(i.url) && !drop.has(abs(i.url)));
      images = images.map(({ url, alt, width, height, blurData, aiImage }) => ({ url, alt, width, height, blurData, aiImage }));
      if (add_image_urls?.length) images.push(...(await importImages(add_image_urls)));
      const { id: _i, images: _im, collections, createdAt, updatedAt, ratingAvg, ratingCount, soldCount, viewCount, ...base } = cur;
      base.collectionIds = collections.map((c) => c.collectionId);
      const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
      const r = await api(user, "PUT", `/products/${id}`, { ...base, ...defined, images });
      const p = r.product || r;
      return { updated: { id: p.id, name: p.name, sku: p.sku, slug: p.slug, price: p.price, mrp: p.mrp, stock: p.stock, status: p.status, images: images.length } };
    },
  );

  tool(
    "adjust_stock",
    "Adjust stock",
    "Set stock to an exact number, or add/subtract with delta (e.g. -1 after an offline sale). Can also set the low-stock alert level.",
    { product: productRef, stock: z.number().int().min(0).optional(), delta: z.number().int().optional(), lowStockAt: z.number().int().min(0).optional() },
    W,
    async ({ product, ...b }) => {
      const { id } = await resolveProduct(product);
      return api(user, "PATCH", "/inventory", { id, ...b });
    },
  );

  tool(
    "duplicate_product",
    "Duplicate product",
    "Copy a product as a new DRAFT (handy for another size of the same perfume), then edit it with update_product.",
    { product: productRef },
    W,
    async ({ product }) => {
      const { id } = await resolveProduct(product);
      return api(user, "POST", `/products/${id}/duplicate`, {});
    },
  );

  tool(
    "delete_product",
    "Delete product",
    "Delete a product. If it has orders it is archived instead (hidden from the shop). ADMIN only.",
    { product: productRef },
    D,
    async ({ product }) => {
      const p = await resolveProduct(product);
      return { product: p.name, ...(await api(user, "DELETE", `/products/${p.id}`)) };
    },
  );

  tool(
    "bulk_products",
    "Bulk product action",
    "Apply one action to many products: publish, draft, archive, delete, feature, unfeature, new, unnew, bestseller, unbestseller, price (value = % change, e.g. -10 or 15, round 9/99/10/none), seo (AI SEO).",
    {
      products: z.array(z.string()).min(1).max(500).describe("Product ids, slugs or SKUs"),
      action: z.enum(["publish", "draft", "archive", "delete", "feature", "unfeature", "new", "unnew", "bestseller", "unbestseller", "price", "seo"]),
      value: z.number().optional(),
      round: z.enum(["none", "9", "99", "10"]).optional(),
    },
    D,
    async ({ products, ...b }) => {
      const ids = [];
      for (const r of products) ids.push((await resolveProduct(r)).id);
      return api(user, "POST", "/products/bulk", { ids, ...b });
    },
  );

  /* ── categories, brands, collections ── */

  tool("list_categories", "List categories", "Category tree with slug, parent and product counts.", {}, R, async () => {
    const rows = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } }, parent: { select: { name: true } } } });
    return rows.map((c) => ({ id: c.id, name: c.name, slug: c.slug, parent: c.parent?.name || null, parentId: c.parentId, products: c._count.products, image: abs(c.image), seoTitle: c.seoTitle }));
  });

  const catFields = {
    name: z.string().optional(),
    slug: z.string().optional(),
    parentId: z.string().nullable().optional().describe("Parent category id, or null for top level"),
    description: z.string().optional(),
    image_url: z.string().optional().describe("Public image URL to download"),
    sortOrder: z.number().int().optional(),
    seoTitle: z.string().optional(),
    seoDesc: z.string().optional(),
  };
  const withImage = async (image_url, folder, key = "image") => (image_url ? { [key]: (await importImages([image_url], folder))[0].url } : {});
  const onlyDefined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

  tool("create_category", "Create category", "Add a category (optionally under a parent).", { ...catFields, name: z.string() }, W, async ({ image_url, ...b }) =>
    api(user, "POST", "/categories", { ...onlyDefined(b), ...(await withImage(image_url, "categories")) }),
  );
  tool("update_category", "Update category", "Change a category.", { category: z.string().describe("Category id or slug"), ...catFields }, W, async ({ category, image_url, ...b }) => {
    const c = await resolveCategory(category);
    return api(user, "PATCH", `/categories/${c.id}`, { ...onlyDefined(b), ...(await withImage(image_url, "categories")) });
  });
  tool("delete_category", "Delete category", "Delete a category. ADMIN only.", { category: z.string() }, D, async ({ category }) => {
    const c = await resolveCategory(category);
    return api(user, "DELETE", `/categories/${c.id}`);
  });

  tool("list_brands", "List brands", "Brands with country, featured flag and product counts.", {}, R, async () => {
    const rows = await db.brand.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
    return rows.map((b) => ({ id: b.id, name: b.name, slug: b.slug, country: b.country, featured: b.isFeatured, products: b._count.products, logo: abs(b.logo) }));
  });
  const brandFields = {
    name: z.string().optional(),
    slug: z.string().optional(),
    logo_url: z.string().optional().describe("Public logo image URL to download"),
    description: z.string().optional(),
    country: z.string().optional(),
    isFeatured: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
    seoTitle: z.string().optional(),
    seoDesc: z.string().optional(),
  };
  tool("create_brand", "Create brand", "Add a perfume brand.", { ...brandFields, name: z.string() }, W, async ({ logo_url, ...b }) =>
    api(user, "POST", "/brands", { ...onlyDefined(b), ...(await withImage(logo_url, "brands", "logo")) }),
  );
  tool("update_brand", "Update brand", "Change a brand.", { brand: z.string().describe("Brand slug, name or id"), ...brandFields }, W, async ({ brand, logo_url, ...b }) => {
    const x = await resolveBrand(brand);
    return api(user, "PATCH", `/brands/${x.id}`, { ...onlyDefined(b), ...(await withImage(logo_url, "brands", "logo")) });
  });
  tool("delete_brand", "Delete brand", "Delete a brand (only when it has no products). ADMIN only.", { brand: z.string() }, D, async ({ brand }) => {
    const x = await resolveBrand(brand);
    return api(user, "DELETE", `/brands/${x.id}`);
  });

  tool("list_collections", "List collections", "Curated collections (home page rows, landing pages) with their products.", {}, R, async () => {
    const rows = await db.collection.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { products: { orderBy: { position: "asc" }, select: { product: { select: { id: true, name: true, sku: true, status: true } } } } },
    });
    return rows.map((c) => ({ id: c.id, name: c.name, slug: c.slug, active: c.isActive, showOnHome: c.showOnHome, image: abs(c.image), products: c.products.map((p) => p.product) }));
  });
  const collFields = {
    name: z.string().optional(),
    slug: z.string().optional(),
    description: z.string().optional(),
    image_url: z.string().optional(),
    isActive: z.boolean().optional(),
    showOnHome: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
    products: z.array(z.string()).max(500).optional().describe("Product ids, slugs or SKUs in display order (replaces the list)"),
  };
  const productIdsOf = async (refs) => {
    if (!refs) return {};
    const ids = [];
    for (const r of refs) ids.push((await resolveProduct(r)).id);
    return { productIds: ids };
  };
  tool("create_collection", "Create collection", "Create a collection, optionally with products.", { ...collFields, name: z.string() }, W, async ({ image_url, products, ...b }) =>
    api(user, "POST", "/collections", { ...onlyDefined(b), ...(await withImage(image_url, "collections")), ...(await productIdsOf(products)) }),
  );
  tool("update_collection", "Update collection", "Change a collection or replace its product list.", { collection: z.string().describe("Collection slug or id"), ...collFields }, W, async ({ collection, image_url, products, ...b }) => {
    const c = await resolveCollection(collection);
    return api(user, "PATCH", `/collections/${c.id}`, { ...onlyDefined(b), ...(await withImage(image_url, "collections")), ...(await productIdsOf(products)) });
  });
  tool("delete_collection", "Delete collection", "Delete a collection (products stay). ADMIN only.", { collection: z.string() }, D, async ({ collection }) => {
    const c = await resolveCollection(collection);
    return api(user, "DELETE", `/collections/${c.id}`);
  });

  /* ── coupons ── */

  tool("list_coupons", "List coupons", "All coupon codes with type, value, limits, usage and dates.", {}, R, async () => db.coupon.findMany({ orderBy: { createdAt: "desc" } }));

  const couponFields = {
    description: z.string().optional(),
    type: z.enum(["PERCENT", "FLAT"]).optional(),
    value: z.number().int().min(1).optional().describe("Percent (1-90) or ₹ amount"),
    minOrder: z.number().int().min(0).optional(),
    maxDiscount: z.number().int().nullable().optional(),
    usageLimit: z.number().int().nullable().optional(),
    startsAt: z.string().nullable().optional().describe("ISO date/time"),
    endsAt: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
  };

  tool("create_coupon", "Create coupon", "Create a coupon code.", { code: z.string().min(3), ...couponFields, type: z.enum(["PERCENT", "FLAT"]), value: z.number().int().min(1) }, W, async (b) =>
    api(user, "POST", "/coupons", { ...b, code: b.code.toUpperCase() }),
  );

  tool("update_coupon", "Update coupon", "Change a coupon (e.g. deactivate, extend end date).", { coupon: z.string().describe("Code or id"), code: z.string().optional(), ...couponFields }, W, async ({ coupon, ...b }) => {
    const c = await resolveCoupon(coupon);
    const defined = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
    if (defined.code) defined.code = defined.code.toUpperCase();
    return api(user, "PATCH", `/coupons/${c.id}`, defined);
  });

  tool("delete_coupon", "Delete coupon", "Delete a coupon code.", { coupon: z.string() }, D, async ({ coupon }) => {
    const c = await resolveCoupon(coupon);
    return api(user, "DELETE", `/coupons/${c.id}`);
  });

  /* ── customers & team ── */

  tool(
    "list_customers",
    "List customers",
    "Shopper accounts with order count and total spent. Search by name, phone or email.",
    { q: z.string().optional(), blocked: z.boolean().optional(), page, per: per(25) },
    R,
    async ({ q, blocked, page: pg = 1, per: pp = 25 }) => {
      const ci = q ? { contains: q, mode: "insensitive" } : null;
      const digits = (q || "").replace(/\D/g, "");
      const where = {
        role: "CUSTOMER",
        ...(blocked !== undefined ? { isBlocked: blocked } : {}),
        ...(ci ? { OR: [{ name: ci }, { email: ci }, ...(digits.length >= 4 ? [{ phone: { contains: digits.slice(-10) } }] : [])] } : {}),
      };
      const [rows, total] = await Promise.all([
        db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp, select: { id: true, name: true, email: true, phone: true, isBlocked: true, createdAt: true, _count: { select: { orders: true } } } }),
        db.user.count({ where }),
      ]);
      const spent = await db.order.groupBy({ by: ["userId"], where: { userId: { in: rows.map((r) => r.id) }, status: { notIn: DEAD_STATUSES } }, _sum: { total: true } });
      const s = Object.fromEntries(spent.map((x) => [x.userId, x._sum.total || 0]));
      return {
        total,
        page: pg,
        pages: Math.max(1, Math.ceil(total / pp)),
        note: "Guest checkouts have no account; find them with list_orders (q = phone or name).",
        customers: rows.map((c) => ({ id: c.id, name: c.name, phone: c.phone, email: c.email, orders: c._count.orders, spent: s[c.id] || 0, blocked: c.isBlocked, since: c.createdAt })),
      };
    },
  );

  tool("get_customer", "Get customer", "One shopper account (by id, email or phone) with addresses, orders and reviews. Also finds guest orders by phone.", { customer: z.string().describe("Customer id, email or phone") }, R, async ({ customer }) => {
    const digits = customer.replace(/\D/g, "");
    const c = await db.user.findFirst({
      where: { OR: [{ id: customer }, { email: customer.toLowerCase() }, ...(digits.length >= 10 ? [{ phone: { endsWith: digits.slice(-10) } }] : [])] },
      select: {
        id: true, name: true, email: true, phone: true, role: true, isBlocked: true, createdAt: true,
        addresses: true,
        orders: { orderBy: { createdAt: "desc" }, take: 50, include: { _count: { select: { items: true } } } },
        reviews: { take: 20, orderBy: { createdAt: "desc" } },
      },
    });
    const guest = digits.length >= 10
      ? await db.order.findMany({ where: { phone: { endsWith: digits.slice(-10) }, userId: null }, orderBy: { createdAt: "desc" }, take: 50, include: { _count: { select: { items: true } } } })
      : [];
    if (!c && !guest.length) throw new ToolError("Customer not found", 404);
    return { ...(c || {}), orders: (c?.orders || []).map(orderRow), guestOrders: guest.map(orderRow) };
  });

  tool(
    "update_customer",
    "Update customer / team member",
    "Block or unblock an account. ADMIN only: change role (CUSTOMER, STAFF, ADMIN).",
    { id: z.string(), isBlocked: z.boolean().optional(), role: z.enum(["CUSTOMER", "STAFF", "ADMIN"]).optional() },
    W,
    async ({ id, ...b }) => api(user, "PATCH", `/customers/${id}`, b),
  );

  tool("list_team", "List team", "Admin panel accounts (ADMIN / STAFF).", {}, R, async () =>
    db.user.findMany({ where: { role: { in: ["ADMIN", "STAFF"] } }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true, isBlocked: true, createdAt: true } }),
  );

  /* ── reviews ── */

  tool(
    "list_reviews",
    "List reviews",
    "Product reviews, newest first. Filter by status, rating or product.",
    { status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(), rating: z.number().int().min(1).max(5).optional(), product: productRef.optional(), page, per: per(25) },
    R,
    async ({ status, rating, product, page: pg = 1, per: pp = 25 }) => {
      const where = { ...(status ? { status } : {}), ...(rating ? { rating } : {}), ...(product ? { productId: (await resolveProduct(product)).id } : {}) };
      const [rows, total] = await Promise.all([
        db.review.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp, include: { product: { select: { name: true, sku: true } } } }),
        db.review.count({ where }),
      ]);
      return { total, page: pg, reviews: rows.map((r) => ({ id: r.id, product: r.product?.name, sku: r.product?.sku, name: r.name, rating: r.rating, title: r.title, body: r.body, status: r.status, verified: r.verified, sentiment: r.sentiment, date: r.createdAt })) };
    },
  );

  tool(
    "moderate_reviews",
    "Moderate reviews",
    "Approve, reject, set back to pending or delete one or more reviews.",
    { ids: z.array(z.string()).min(1).max(200), action: z.enum(["APPROVED", "REJECTED", "PENDING", "DELETE"]) },
    D,
    async ({ ids, action }) => api(user, "POST", "/reviews/bulk", { ids, action }),
  );

  /* ── messages & newsletter ── */

  tool(
    "list_messages",
    "List contact messages",
    "Messages from the contact form.",
    { unread: z.boolean().optional(), q: z.string().optional(), page, per: per(25) },
    R,
    async ({ unread, q, page: pg = 1, per: pp = 25 }) => {
      const ci = q ? { contains: q, mode: "insensitive" } : null;
      const where = { ...(unread ? { isRead: false } : {}), ...(ci ? { OR: [{ name: ci }, { email: ci }, { phone: ci }, { message: ci }] } : {}) };
      const [rows, total, unreadCount] = await Promise.all([
        db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp }),
        db.contactMessage.count({ where }),
        db.contactMessage.count({ where: { isRead: false } }),
      ]);
      return { total, unread: unreadCount, page: pg, messages: rows };
    },
  );

  tool("mark_message", "Mark message read/unread", "Mark a contact message read or unread.", { id: z.string(), isRead: z.boolean() }, W, async ({ id, isRead }) => api(user, "PATCH", `/messages/${id}`, { isRead }));

  tool("delete_message", "Delete message", "Delete a contact message.", { id: z.string() }, D, async ({ id }) => api(user, "DELETE", `/messages/${id}`));

  tool("list_newsletter", "Newsletter subscribers", "Newsletter sign-ups, newest first.", { page, per: per(50) }, R, async ({ page: pg = 1, per: pp = 50 }) => {
    const [rows, total] = await Promise.all([db.newsletter.findMany({ orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp }), db.newsletter.count()]);
    return { total, page: pg, subscribers: rows };
  });

  /* ── banners ── */

  tool("list_banners", "List banners", "Home page hero slides and banners with placement, schedule and status.", {}, R, async () => {
    const rows = await db.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] });
    return rows.map((b) => ({ ...b, image: abs(b.image), mobileImage: abs(b.mobileImage), video: abs(b.video) }));
  });

  const bannerFields = {
    title: z.string().optional(),
    subtitle: z.string().nullable().optional(),
    image_url: z.string().optional().describe("Public image URL to download"),
    mobile_image_url: z.string().optional().describe("Portrait image for phones"),
    ctaLabel: z.string().nullable().optional(),
    ctaHref: z.string().nullable().optional().describe("Starts with / or https://"),
    badge: z.string().nullable().optional(),
    theme: z.string().optional().describe("saffron | teal | crimson | sun | forest | ink"),
    productId: z.string().nullable().optional(),
    placement: z.string().optional(),
    startsAt: z.string().nullable().optional(),
    endsAt: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  };

  tool("create_banner", "Create banner", "Add a hero slide / banner. Use list_banners to see placements in use.", { ...bannerFields, title: z.string() }, W, async ({ image_url, mobile_image_url, ...b }) => {
    return api(user, "POST", "/banners", { ...onlyDefined(b), ...(await withImage(image_url, "banners")), ...(await withImage(mobile_image_url, "banners", "mobileImage")) });
  });

  tool("update_banner", "Update banner", "Change a banner (text, image, link, schedule, active).", { id: z.string(), ...bannerFields }, W, async ({ id, image_url, mobile_image_url, ...b }) => {
    return api(user, "PATCH", `/banners/${id}`, { ...onlyDefined(b), ...(await withImage(image_url, "banners")), ...(await withImage(mobile_image_url, "banners", "mobileImage")) });
  });

  tool("delete_banner", "Delete banner", "Delete a banner.", { id: z.string() }, D, async ({ id }) => api(user, "DELETE", `/banners/${id}`));

  /* ── settings ── */

  tool("get_settings", "Get settings", "Store settings: store (name, contact, socials), shipping, payment (COD, Razorpay), seo, home (hero text, announcement), ai.", {}, R, async () => {
    const s = await getSettingsFresh();
    return Object.fromEntries(SETTINGS_GROUPS.map((k) => [k, s[k]]));
  });

  tool(
    "update_settings",
    "Update settings",
    `Change fields in one settings group (${SETTINGS_GROUPS.join(", ")}). Only the fields given change. ADMIN only.`,
    { group: z.enum(SETTINGS_GROUPS), values: z.record(z.string(), z.any()).describe('e.g. {"phone":"+91 9…","facebook":"https://facebook.com/…"}') },
    W,
    async ({ group, values }) => api(user, "PUT", "/settings", { key: group, value: values }),
  );
}
