import { z } from "zod";
import { adminRoute, readJson } from "@/lib/admin-api";
import { ok, rateLimit } from "@/lib/api";
import { runScheduledSync, syncOrders } from "@/lib/ekomx";

/** "Sync now": { full?: boolean, products?: boolean }. full re-reads the last 30 days of orders. */
export const POST = adminRoute(
  async (req, { user }) => {
    rateLimit(`ekomx-sync:${user.id}`, 4, 60_000);
    const { full, products } = await readJson(req, z.object({ full: z.boolean().optional(), products: z.boolean().optional() }));
    if (full) return ok({ orders: await syncOrders({ full: true }) });
    return ok(await runScheduledSync({ manual: true, products }));
  },
  { role: "ADMIN" }
);
