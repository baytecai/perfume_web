import { z } from "zod";
import { adminRoute, readJson } from "@/lib/admin-api";
import { HttpError, ok, rateLimit } from "@/lib/api";
import { db } from "@/lib/db";
import { cancelOnEkomx, getEkomxConfig, getOrder, getTracking, linkOrder, listOrders, pushOrder, unlinkOrder } from "@/lib/ekomx";

/**
 * GET ?status=&wooOrderId=&cursor=  → one page of EkomX orders, each with the store order it maps to.
 * GET ?id=123                         → EkomX order detail (items) + tracking.
 */
export const GET = adminRoute(async (req, { user }) => {
  rateLimit(`ekomx-orders:${user.id}`, 20, 60_000);
  const sp = req.nextUrl.searchParams;
  const id = sp.get("id");
  if (id) {
    if (!/^\d{1,12}$/.test(id)) throw new HttpError(422, "Invalid EkomX order id");
    const [order, tracking] = await Promise.all([getOrder(id), getTracking(id).catch(() => null)]);
    return ok({ order, tracking });
  }
  const status = sp.get("status")?.trim().slice(0, 20) || undefined;
  const wooOrderId = sp.get("wooOrderId")?.trim().slice(0, 60) || undefined;
  const cursor = sp.get("cursor")?.slice(0, 500) || undefined;
  const page = await listOrders({ status, wooOrderId, cursor, perPage: 25 });

  // map each EkomX order to ours: explicit link, else the WooCommerce-id rule
  const cfg = await getEkomxConfig();
  const ids = page.data.map((o) => o.id);
  const refs = page.data.map((o) => o.wooOrderId?.replace(/^#/, "")).filter(Boolean);
  const sel = { id: true, orderNumber: true, serialNo: true, status: true, ekomxOrderId: true };
  const [linked, byRef] = await Promise.all([
    db.order.findMany({ where: { ekomxOrderId: { in: ids } }, select: sel }),
    cfg.matchBy === "none" || !refs.length
      ? []
      : cfg.matchBy === "serialNo"
        ? db.order.findMany({ where: { serialNo: { in: refs.map(Number).filter((n) => Number.isInteger(n) && n > 0) } }, select: sel })
        : db.order.findMany({ where: { orderNumber: { in: refs, mode: "insensitive" } }, select: sel }),
  ]);
  const data = page.data.map((o) => {
    const ref = o.wooOrderId?.replace(/^#/, "");
    const l = linked.find((x) => x.ekomxOrderId === o.id);
    const m = !l && ref ? byRef.find((x) => (cfg.matchBy === "serialNo" ? String(x.serialNo) === ref : x.orderNumber.toLowerCase() === ref.toLowerCase())) : null;
    return { ...o, store: l ? { ...l, how: "linked" } : m ? { ...m, how: "match" } : null };
  });
  return ok({ data, nextCursor: page.nextCursor });
});

/**
 * { action: "link", order, ekomxId } | { action: "unlink", order } | { action: "push", order } | { action: "cancel", order }
 * order = our id or order number. "push" sends the order to EkomX now; "cancel" cancels its EkomX order.
 */
export const POST = adminRoute(
  async (req, { user }) => {
    rateLimit(`ekomx-link:${user.id}`, 20, 60_000);
    const body = await readJson(
      req,
      z.discriminatedUnion("action", [
        z.object({ action: z.literal("link"), order: z.string().trim().min(1).max(60), ekomxId: z.coerce.number().int().positive() }),
        z.object({ action: z.literal("unlink"), order: z.string().trim().min(1).max(60) }),
        z.object({ action: z.literal("push"), order: z.string().trim().min(1).max(60) }),
        z.object({ action: z.literal("cancel"), order: z.string().trim().min(1).max(60) }),
      ])
    );
    // "order" is our order id or its order number (what the admin sees)
    const ref = body.order.replace(/^#/, "");
    const found = await db.order.findFirst({ where: { OR: [{ id: ref }, { orderNumber: { equals: ref, mode: "insensitive" } }] }, select: { id: true, orderNumber: true } });
    if (!found) throw new HttpError(404, `No store order "${ref}"`);
    if (body.action === "push") {
      const r = await pushOrder(found.id, { manual: true, by: user.email });
      return ok({ ok: true, orderNumber: found.orderNumber, ...r });
    }
    if (body.action === "cancel") {
      const r = await cancelOnEkomx(found.id, { by: user.email });
      return ok({ ok: true, orderNumber: found.orderNumber, ...r });
    }
    if (body.action === "unlink") {
      await unlinkOrder(found.id);
      return ok({ ok: true, orderNumber: found.orderNumber });
    }
    return ok({ ok: true, id: found.id, orderNumber: found.orderNumber, changed: await linkOrder(found.id, body.ekomxId) });
  },
  { role: "ADMIN" }
);
