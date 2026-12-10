import { z } from "zod";
import { ok, HttpError } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { IMAGE_MODELS, IMAGE_STYLES, buildImagePrompt, generateForProduct } from "@/lib/ai-image";

export const maxDuration = 300;

/** GET ?id=&style= → the automatic prompt for a product (to review/edit before generating). */
export const GET = adminRoute(async (req) => {
  const sp = req.nextUrl.searchParams;
  const p = await db.product.findUnique({ where: { id: sp.get("id") || "" } });
  if (!p) throw new HttpError(404, "Product not found");
  return ok({ prompt: buildImagePrompt(p, { style: sp.get("style") || undefined }) });
});

const schema = z.object({
  id: z.string().min(1).max(40),
  prompt: z.string().trim().max(1400).optional(),
  model: z.enum(Object.keys(IMAGE_MODELS)).optional(),
  style: z.enum(Object.keys(IMAGE_STYLES)).optional(),
  mode: z.enum(["cover", "add", "replace"]).default("cover"),
});

/** Generate one AI illustration and attach it to the product (one product per request; the UI loops). */
export const POST = adminRoute(
  async (req) => {
    const body = await readJson(req, schema);
    const out = await generateForProduct(body.id, body);
    revalidateCatalog();
    return ok(out);
  },
  { ai: true, aiLimit: 20 }
);
