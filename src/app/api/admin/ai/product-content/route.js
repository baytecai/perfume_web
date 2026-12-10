import { z } from "zod";
import { ok, HttpError } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { importRow } from "@/lib/admin-import";

export const maxDuration = 120;

/** Fill a product's empty copy fields (description, highlights, tags, SEO…) with AI. Filled fields are kept. */
export const POST = adminRoute(
  async (req) => {
    const { id } = await readJson(req, z.object({ id: z.string().min(1).max(40) }));
    const p = await db.product.findUnique({ where: { id }, select: { sku: true } });
    if (!p) throw new HttpError(404, "Product not found");
    const r = await importRow({ sku: p.sku }, { enrich: true, updateExisting: true }, {});
    if (!r.ok) throw new HttpError(422, r.error || "Could not update the product");
    revalidateCatalog();
    return ok({ ok: true, warnings: r.warnings });
  },
  { ai: true, aiLimit: 20 }
);
