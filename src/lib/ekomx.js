import "server-only";
import { db } from "./db";
import { HttpError } from "./api";
import { deleteSecret, readSecret, writeSecret } from "./secrets";
import { updateOrder, canTransition } from "./admin-orders";
import { revalidateCatalog } from "./admin-api";
import { ORDER_FLOW } from "./utils";

/**
 * EkomX seller integration (read-only API).
 *   GET /orders, /orders/{id}, /orders/{id}/tracking  (scope orders:read)
 *   GET /products                                     (scope products:read)
 * The seller-scoped bearer token is stored encrypted (lib/secrets); the base URL, matching rules and
 * toggles live in the Setting row "ekomx:config" so everything is managed from Admin → EkomX.
 * Nothing here logs tokens or customer data.
 */

const TOKEN_KEY = "ekomx_token";
const CONFIG_KEY = "ekomx:config";
export const PRODUCTION_BASE = "https://ekomx.com/api/v1/integrations";
const TIMEOUT = 12_000;
const MAX_PAGES = 20; // × 100 per page
const TRACK_REFRESH_PER_RUN = 20; // keeps a run well under 60 req/min

export const ORDER_TARGETS = ["CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export const DEFAULT_EKOMX_CONFIG = {
  baseUrl: PRODUCTION_BASE,
  autoSync: true, // the scheduled job pulls orders/tracking
  autoStatus: true, // move our order status from EkomX shipment codes (forward only)
  /** EkomX keeps the WooCommerce order id of imported orders; match it against this field of our orders */
  matchBy: "orderNumber", // "orderNumber" | "serialNo" | "none"
  statusMap: { IT: "SHIPPED", OFD: "OUT_FOR_DELIVERY", DL: "DELIVERED" },
  syncPrice: false,
  syncStock: true,
  autoProducts: false, // also apply catalogue changes on the scheduled job
  lastOrderSync: null,
  lastProductSync: null,
  lastRun: null, // { at, ok, summary | error }
};

// ───────────────────────── config & token ─────────────────────────

export async function getEkomxConfig() {
  const row = await db.setting.findUnique({ where: { key: CONFIG_KEY } });
  const v = row?.value || {};
  return { ...DEFAULT_EKOMX_CONFIG, ...v, statusMap: { ...(v.statusMap || DEFAULT_EKOMX_CONFIG.statusMap) } };
}

export async function saveEkomxConfig(patch) {
  const value = { ...(await getEkomxConfig()), ...patch };
  await db.setting.upsert({ where: { key: CONFIG_KEY }, update: { value }, create: { key: CONFIG_KEY, value } });
  return value;
}

/** https only (http allowed for localhost test servers); no credentials or query in the URL. */
export function normalizeBaseUrl(raw) {
  let u;
  try {
    u = new URL(String(raw || "").trim());
  } catch {
    throw new HttpError(422, "Enter a valid base URL, e.g. https://ekomx.com/api/v1/integrations");
  }
  const local = ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
  if (u.protocol !== "https:" && !(local && u.protocol === "http:")) throw new HttpError(422, "The base URL must start with https://");
  if (u.username || u.password || u.search || u.hash) throw new HttpError(422, "The base URL must not contain a login, query or #fragment");
  return `${u.origin}${u.pathname.replace(/\/+$/, "")}`;
}

async function getToken() {
  const s = await readSecret(TOKEN_KEY);
  return s?.value ? s : null;
}

export async function tokenStatus() {
  const s = await readSecret(TOKEN_KEY);
  if (!s) return null;
  if (s.unreadable) return { unreadable: true, updatedAt: s.updatedAt };
  return { last4: s.last4, updatedAt: s.updatedAt, updatedBy: s.updatedBy };
}

export const removeToken = () => deleteSecret(TOKEN_KEY);

// ───────────────────────── HTTP client ─────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FRIENDLY = {
  401: "EkomX rejected the token (missing, invalid, expired or revoked). Ask EkomX for a new token.",
  403: "This token lacks the required scope (orders:read / products:read) or the seller is not eligible.",
  404: "Not found on EkomX — check the base URL, or the order is not available to this seller.",
  422: "EkomX rejected the request filters (date format, page size or cursor).",
  429: "EkomX rate limit reached (60 requests/min). Try again in a minute.",
};

/**
 * GET base+path with bearer auth. Retries 429 (honouring Retry-After, max 20s) and 5xx/timeouts with
 * backoff, 3 attempts in all. Never follows redirects (the token must not travel to another host).
 */
async function request(path, query = {}, { base, token } = {}) {
  if (!base || !token) {
    const cfg = await getEkomxConfig();
    const t = await getToken();
    if (!t) throw new HttpError(409, "EkomX is not connected — add the API token first");
    base ??= cfg.baseUrl;
    token ??= t.value;
  }
  const url = new URL(base + path);
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));

  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(attempt * 1500);
    let res;
    try {
      res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT),
      });
    } catch (e) {
      lastErr = new HttpError(502, e?.name === "TimeoutError" ? "EkomX did not respond in time" : "Could not reach EkomX — check the base URL");
      continue;
    }
    if (res.status === 429) {
      const wait = Math.min(Number(res.headers.get("retry-after")) || 5, 20) * 1000;
      lastErr = new HttpError(429, FRIENDLY[429]);
      lastErr.upstream = 429;
      if (attempt < 2) await sleep(wait);
      continue;
    }
    if (res.status >= 500) {
      lastErr = new HttpError(502, `EkomX is having trouble (HTTP ${res.status}). It will be retried on the next sync.`);
      continue;
    }
    if (res.status >= 300 && res.status < 400) throw new HttpError(502, "EkomX answered with a redirect — check the base URL (use the exact https address)");
    if (!res.ok) {
      // EkomX error bodies carry only a message; keep it short and never echo request data
      let msg = "";
      try {
        msg = String((await res.json())?.message || "").slice(0, 160);
      } catch {}
      // 401/403 from EkomX become 502 here: a 401 would sign the admin out of our own panel
      const err = new HttpError([404, 422].includes(res.status) ? res.status : 502, FRIENDLY[res.status] ? `${FRIENDLY[res.status]}${msg && res.status === 422 ? ` (${msg})` : ""}` : `EkomX returned HTTP ${res.status}`);
      err.upstream = res.status;
      throw err;
    }
    try {
      return await res.json();
    } catch {
      throw new HttpError(502, "EkomX returned an invalid (non-JSON) response — check the base URL");
    }
  }
  throw lastErr;
}

/** Walk a cursor-paginated list. Returns { items, truncated }. */
async function listAll(path, query = {}, opts = {}, maxPages = MAX_PAGES) {
  const items = [];
  let cursor;
  for (let page = 0; page < maxPages; page++) {
    const r = await request(path, { ...query, per_page: 100, cursor }, opts);
    if (!Array.isArray(r?.data)) throw new HttpError(502, "EkomX returned an unexpected list response");
    items.push(...r.data);
    cursor = r.next_cursor;
    if (!cursor) return { items, truncated: false };
  }
  return { items, truncated: true };
}

// ───────────────────────── response shapes ─────────────────────────
// Only the fields we use are kept — customer details never leave this module.

const str = (v) => (v === undefined || v === null || v === "" ? null : String(v));

export function normShipment(s) {
  if (!s || typeof s !== "object") return null;
  return {
    status: str(s.status),
    carrier: str(s.carrier ?? s.courier),
    trackingNumber: str(s.tracking_number ?? s.awb),
    trackingUrl: safeUrl(s.tracking_url),
  };
}

export function normOrder(o) {
  return {
    id: Number(o.id),
    wooOrderId: str(o.woo_order_id),
    status: str(o.status ?? o.order_status),
    paymentStatus: str(o.payment_status),
    total: str(o.total),
    createdAt: str(o.created_at),
    updatedAt: str(o.updated_at),
    shipment: normShipment(o.shipment),
    items: Array.isArray(o.items)
      ? o.items.map((i) => ({ name: str(i.name ?? i.product_name), productId: str(i.product_id), sku: str(i.sku), quantity: Number(i.quantity ?? i.qty ?? 0) }))
      : undefined,
  };
}

export function normProduct(p) {
  const stock = p.stock_quantity ?? p.stock;
  return { id: str(p.id), name: str(p.name), sku: str(p.sku), price: str(p.price), stock: stock === null || stock === undefined || stock === "" ? null : Number(stock) };
}

function safeUrl(v) {
  try {
    const u = new URL(String(v));
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** ISO 8601 with an explicit offset, as EkomX expects (e.g. 2026-12-09T04:30:00+00:00). */
export const isoOffset = (d) => new Date(d).toISOString().replace(/\.\d{3}Z$/, "+00:00");

// ───────────────────────── public API calls ─────────────────────────

export async function listOrders({ status, wooOrderId, updatedSince, cursor, perPage = 25 } = {}) {
  const r = await request("/orders", { status, woo_order_id: wooOrderId, updated_since: updatedSince ? isoOffset(updatedSince) : undefined, cursor, per_page: perPage });
  return { data: (r?.data || []).map(normOrder), nextCursor: r?.next_cursor || null };
}

export async function getOrder(id) {
  const r = await request(`/orders/${encodeURIComponent(id)}`);
  return normOrder(r?.data || {});
}

export async function getTracking(id) {
  const r = await request(`/orders/${encodeURIComponent(id)}/tracking`);
  const d = r?.data || {};
  return { orderId: Number(d.order_id ?? id), ...normShipment(d) };
}

/**
 * Check a token against both scopes before it is stored.
 * Returns { orders: true|false|error, products: … } — at least one scope must work.
 */
export async function verifyConnection(baseUrl, token) {
  const opts = { base: normalizeBaseUrl(baseUrl), token: token.trim() };
  const probe = (path) =>
    request(path, { per_page: 1 }, opts).then(
      () => ({ ok: true }),
      (e) => ({ ok: false, status: e.upstream ?? e.status, error: e.message })
    );
  const [orders, products] = await Promise.all([probe("/orders"), probe("/products")]);
  return { orders, products };
}

export async function saveConnection(baseUrl, token, by) {
  const base = normalizeBaseUrl(baseUrl);
  const t = String(token || "").trim();
  if (t.length < 16 || /\s/.test(t)) throw new HttpError(422, "That doesn't look like an EkomX token");
  const scopes = await verifyConnection(base, t);
  if (!scopes.orders.ok && !scopes.products.ok) {
    const e = scopes.orders.status === 401 || scopes.products.status === 401 ? scopes.orders : scopes.orders.status === 429 ? scopes.orders : scopes.products;
    throw new HttpError(e.status === 429 ? 429 : 422, `Could not verify with EkomX: ${e.error}`);
  }
  await writeSecret(TOKEN_KEY, t, by);
  await saveEkomxConfig({ baseUrl: base });
  return scopes;
}

// ───────────────────────── order matching & tracking ─────────────────────────

const LINK_SELECT = { id: true, orderNumber: true, serialNo: true, status: true, courier: true, trackingNumber: true, ekomxOrderId: true, ekomxStatus: true, ekomxTrackingUrl: true, shipment: { select: { id: true } } };

/** Our order for an EkomX order: the explicit link first, then the WooCommerce id rule. */
export async function findLocalOrder(eo, cfg) {
  const linked = await db.order.findUnique({ where: { ekomxOrderId: eo.id }, select: LINK_SELECT });
  if (linked) return linked;
  const ref = eo.wooOrderId?.trim();
  if (!ref || cfg.matchBy === "none") return null;
  if (cfg.matchBy === "serialNo") {
    const n = Number(ref.replace(/^#/, ""));
    return Number.isInteger(n) && n > 0 ? db.order.findFirst({ where: { serialNo: n, ekomxOrderId: null }, select: LINK_SELECT }) : null;
  }
  return db.order.findFirst({ where: { orderNumber: { equals: ref.replace(/^#/, ""), mode: "insensitive" }, ekomxOrderId: null }, select: LINK_SELECT });
}

/**
 * Store EkomX shipment data on our order and, when enabled, move its status forward
 * (never backwards, never out of CANCELLED/RETURNED). Returns what changed.
 */
export async function applyEkomxShipment(order, ekomxId, ship, cfg) {
  const data = { ekomxSyncedAt: new Date() };
  if (order.ekomxOrderId !== ekomxId) data.ekomxOrderId = ekomxId;
  const changed = { linked: order.ekomxOrderId !== ekomxId, tracking: false, status: null };
  if (ship) {
    if (ship.status && ship.status !== order.ekomxStatus) data.ekomxStatus = ship.status;
    if (ship.trackingUrl && ship.trackingUrl !== order.ekomxTrackingUrl) data.ekomxTrackingUrl = ship.trackingUrl;
    // Shiprocket-booked orders keep their own AWB; otherwise EkomX's carrier/number become the order's
    if (!order.shipment && ship.trackingNumber && ship.trackingNumber !== order.trackingNumber) {
      data.trackingNumber = ship.trackingNumber;
      if (ship.carrier) data.courier = ship.carrier;
      changed.tracking = true;
    }
  }
  await db.order.update({ where: { id: order.id }, data });

  const code = ship?.status?.toUpperCase();
  const target = code && cfg.statusMap?.[code];
  if (cfg.autoStatus && target && target !== order.status && canTransition(order.status, target)) {
    const forward = target === "CANCELLED" || ORDER_FLOW.indexOf(target) > ORDER_FLOW.indexOf(order.status);
    if (forward) {
      await updateOrder(order.id, { status: target, note: `EkomX status ${code}${ship.trackingNumber ? ` · ${ship.carrier || "courier"} ${ship.trackingNumber}` : ""}` }, { name: "EkomX sync" });
      changed.status = target;
    }
  }
  if (changed.linked || changed.tracking) {
    await db.orderEvent.create({
      data: { orderId: order.id, status: changed.status || order.status, note: changed.linked ? `Linked to EkomX order #${ekomxId}` : `EkomX tracking: ${ship.carrier || "courier"} ${ship.trackingNumber}` },
    });
  }
  return changed;
}

/** Manually link one of our orders to an EkomX order id (verified against EkomX) and pull its tracking. */
export async function linkOrder(orderId, ekomxId) {
  const cfg = await getEkomxConfig();
  const order = await db.order.findUnique({ where: { id: orderId }, select: LINK_SELECT });
  if (!order) throw new HttpError(404, "Order not found");
  const taken = await db.order.findUnique({ where: { ekomxOrderId: ekomxId }, select: { orderNumber: true } });
  if (taken && taken.orderNumber !== order.orderNumber) throw new HttpError(409, `EkomX order #${ekomxId} is already linked to ${taken.orderNumber}`);
  const eo = await getOrder(ekomxId); // 404 if the seller can't see it
  let ship = eo.shipment;
  try {
    ship = await getTracking(ekomxId);
  } catch {}
  return applyEkomxShipment(order, eo.id || ekomxId, ship, cfg);
}

export async function unlinkOrder(orderId) {
  const order = await db.order.findUnique({ where: { id: orderId }, select: { id: true, status: true, ekomxOrderId: true } });
  if (!order) throw new HttpError(404, "Order not found");
  if (!order.ekomxOrderId) return;
  await db.order.update({ where: { id: orderId }, data: { ekomxOrderId: null, ekomxStatus: null, ekomxTrackingUrl: null, ekomxSyncedAt: null } });
  await db.orderEvent.create({ data: { orderId, status: order.status, note: `Unlinked from EkomX order #${order.ekomxOrderId}` } });
}

// ───────────────────────── sync jobs ─────────────────────────

let running = false;

/**
 * Pull orders changed since the last run (30-minute overlap; 30 days on first run), match/link them
 * and apply shipment data. Then refresh tracking for a few linked orders still in progress.
 */
export async function syncOrders({ full = false } = {}) {
  const cfg = await getEkomxConfig();
  const started = new Date();
  const since = !full && cfg.lastOrderSync ? new Date(new Date(cfg.lastOrderSync).getTime() - 30 * 60_000) : new Date(Date.now() - 30 * 24 * 3600_000);
  const { items, truncated } = await listAll("/orders", { updated_since: isoOffset(since) });
  const out = { fetched: items.length, matched: 0, linked: 0, tracking: 0, statusMoved: 0, unmatched: 0, refreshed: 0, truncated };
  const seen = new Set();

  for (const raw of items) {
    const eo = normOrder(raw);
    if (!eo.id) continue;
    seen.add(eo.id);
    const order = await findLocalOrder(eo, cfg);
    if (!order) {
      out.unmatched++;
      continue;
    }
    out.matched++;
    const ch = await applyEkomxShipment(order, eo.id, eo.shipment, cfg);
    if (ch.linked) out.linked++;
    if (ch.tracking) out.tracking++;
    if (ch.status) out.statusMoved++;
  }

  // linked orders still on the way that EkomX didn't report as changed: ask the tracking endpoint
  const open = await db.order.findMany({
    where: { ekomxOrderId: { not: null }, status: { in: ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY"] } },
    orderBy: { ekomxSyncedAt: { sort: "asc", nulls: "first" } },
    take: TRACK_REFRESH_PER_RUN,
    select: LINK_SELECT,
  });
  for (const order of open) {
    if (seen.has(order.ekomxOrderId)) continue;
    try {
      const t = await getTracking(order.ekomxOrderId);
      const ch = await applyEkomxShipment(order, order.ekomxOrderId, t, cfg);
      out.refreshed++;
      if (ch.tracking) out.tracking++;
      if (ch.status) out.statusMoved++;
    } catch (e) {
      if ([401, 403, 429].includes(e.upstream)) throw e;
      // 404 etc. for one order must not stop the run
    }
  }
  await saveEkomxConfig({ lastOrderSync: started.toISOString() });
  return out;
}

const normSku = (s) => String(s || "").trim().toUpperCase();
const toRupees = (dec) => {
  const n = Number.parseFloat(String(dec ?? "").replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

/** Compare the EkomX catalogue with ours by SKU. Nothing is written. */
export async function previewProducts() {
  const cfg = await getEkomxConfig();
  const { items, truncated } = await listAll("/products");
  const remote = items.map(normProduct);
  const local = await db.product.findMany({ select: { id: true, name: true, sku: true, price: true, mrp: true, stock: true, status: true, slug: true } });
  const bySku = new Map(local.map((p) => [normSku(p.sku), p]));
  const rows = [];
  const remoteSkus = new Set();
  let noSku = 0;
  for (const r of remote) {
    const key = normSku(r.sku);
    if (!key) {
      noSku++;
      continue;
    }
    remoteSkus.add(key);
    const l = bySku.get(key);
    const price = toRupees(r.price);
    const changes = {};
    if (l) {
      if (cfg.syncPrice && price !== null && price > 0 && price !== l.price) changes.price = { from: l.price, to: price };
      if (cfg.syncStock && r.stock !== null && Number.isInteger(r.stock) && r.stock >= 0 && r.stock !== l.stock) changes.stock = { from: l.stock, to: r.stock };
    }
    rows.push({ sku: r.sku, ekomx: { id: r.id, name: r.name, price, stock: r.stock }, local: l ? { id: l.id, slug: l.slug, name: l.name, price: l.price, stock: l.stock, status: l.status } : null, changes });
  }
  const storeOnly = local.filter((p) => !remoteSkus.has(normSku(p.sku))).map((p) => ({ id: p.id, sku: p.sku, name: p.name, status: p.status }));
  return {
    config: { syncPrice: cfg.syncPrice, syncStock: cfg.syncStock },
    totals: { ekomx: remote.length, matched: rows.filter((r) => r.local).length, toUpdate: rows.filter((r) => Object.keys(r.changes).length).length, ekomxOnly: rows.filter((r) => !r.local).length, storeOnly: storeOnly.length, noSku },
    rows,
    storeOnly,
    truncated,
  };
}

/** Apply the preview's changes (optionally only for the given SKUs). Raises MRP when a new price passes it. */
export async function applyProducts({ skus } = {}) {
  const pv = await previewProducts();
  const only = skus?.length ? new Set(skus.map(normSku)) : null;
  let updated = 0;
  const slugs = [];
  for (const r of pv.rows) {
    if (!r.local || !Object.keys(r.changes).length || (only && !only.has(normSku(r.sku)))) continue;
    const data = {};
    if (r.changes.price) {
      data.price = r.changes.price.to;
      const cur = await db.product.findUnique({ where: { id: r.local.id }, select: { mrp: true } });
      if (cur && cur.mrp < data.price) data.mrp = data.price;
    }
    if (r.changes.stock) data.stock = r.changes.stock.to;
    await db.product.update({ where: { id: r.local.id }, data });
    slugs.push(r.local.slug);
    updated++;
  }
  if (updated) revalidateCatalog(slugs);
  await saveEkomxConfig({ lastProductSync: new Date().toISOString() });
  return { updated, totals: pv.totals };
}

/** The scheduled job: orders (+ catalogue when enabled). One run at a time per process. */
export async function runScheduledSync({ manual = false, products } = {}) {
  if (running) return { skipped: "already running" };
  running = true;
  const at = new Date().toISOString();
  try {
    const cfg = await getEkomxConfig();
    if (!(await getToken())) return { skipped: "not connected" };
    if (!cfg.autoSync && !manual) return { skipped: "auto sync is off" };
    const summary = { orders: await syncOrders() };
    if (products ?? cfg.autoProducts) summary.products = await applyProducts();
    await saveEkomxConfig({ lastRun: { at, ok: true, summary } });
    return summary;
  } catch (e) {
    await saveEkomxConfig({ lastRun: { at, ok: false, error: e.message } }).catch(() => {});
    throw e;
  } finally {
    running = false;
  }
}
