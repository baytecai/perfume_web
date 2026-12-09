import { z } from "zod";
import { adminRoute, readJson } from "@/lib/admin-api";
import { ok, rateLimit } from "@/lib/api";
import { applyProducts, previewProducts } from "@/lib/ekomx";

/** Compare the EkomX catalogue with ours by SKU (read-only). */
export const GET = adminRoute(async (req, { user }) => {
  rateLimit(`ekomx-products:${user.id}`, 10, 60_000);
  return ok(await previewProducts());
});

/** Apply price/stock changes: { skus?: string[] } — all pending changes when omitted. */
export const POST = adminRoute(
  async (req, { user }) => {
    rateLimit(`ekomx-products:${user.id}`, 10, 60_000);
    const { skus } = await readJson(req, z.object({ skus: z.array(z.string().trim().min(1).max(80)).max(2000).optional() }));
    return ok(await applyProducts({ skus }));
  },
  { role: "ADMIN" }
);
