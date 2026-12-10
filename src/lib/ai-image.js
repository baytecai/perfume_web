import "server-only";
import { db } from "./db";
import { HttpError } from "./api";
import { getNvidiaKey } from "./ai";
import { saveImage } from "./storage";

/**
 * AI product illustrations through NVIDIA-hosted image models (same API key as the text AI,
 * Admin → Settings → AI). Images are saved like uploads and flagged aiImage, so the storefront
 * labels them "for illustration".
 */

const GENAI = process.env.NVIDIA_GENAI_URL || "https://ai.api.nvidia.com/v1/genai"; // override only for local tests
const TIMEOUT = 120_000;

/** Selectable models. `body` builds the request; responses are parsed defensively (artifacts[] or image). */
export const IMAGE_MODELS = {
  "black-forest-labs/flux.1-dev": {
    label: "FLUX.1 dev — best detail (slower)",
    body: (prompt, seed) => ({ prompt, mode: "base", cfg_scale: 3.5, width: 896, height: 1152, seed, steps: 40 }),
  },
  "black-forest-labs/flux.1-schnell": {
    label: "FLUX.1 schnell — fast drafts",
    body: (prompt, seed) => ({ prompt, width: 896, height: 1152, seed, steps: 4 }),
  },
  "stabilityai/stable-diffusion-3-medium": {
    label: "Stable Diffusion 3 medium",
    body: (prompt, seed) => ({ prompt, negative_prompt: NEGATIVE, cfg_scale: 5, aspect_ratio: "4:5", seed, steps: 40 }),
  },
};
export const DEFAULT_IMAGE_MODEL = "black-forest-labs/flux.1-dev";

const NEGATIVE = "text, letters, words, watermark, logo, brand name, label text, signature, blurry, low quality, distorted, cropped";

export const IMAGE_STYLES = {
  bottle: "hero product shot of the bottle standing on a reflective surface, ingredient props arranged around it, soft gradient backdrop",
  lifestyle: "the bottle on an elegant dressing table with soft morning light, fabric and flowers in the background, shallow depth of field",
  minimal: "the bottle centred on a clean seamless light backdrop with a soft shadow, catalogue style",
};

const FAMILY_PROPS = {
  Floral: "fresh rose petals and jasmine blossoms",
  Woody: "sandalwood chips, cedar bark and dried leaves",
  "Oriental / Amber": "amber resin, vanilla pods and warm spices",
  "Fresh / Citrus": "sliced lemons, limes and mint leaves with water droplets",
  "Aquatic / Marine": "smooth pebbles, splashing water and sea-blue tones",
  "Fruity / Gourmand": "ripe berries, peach slices and vanilla",
  Spicy: "cinnamon sticks, pink pepper and star anise",
  Musky: "soft cashmere fabric and white musk flowers",
  "Leather / Smoky": "dark leather and wisps of smoke",
};

const FORMAT_SHAPE = {
  "Spray Bottle": "glass perfume spray bottle",
  "Pocket Spray": "slim pocket-size perfume spray",
  "Roll-on": "small glass roll-on perfume vial with a metal ball top",
  Attar: "small ornate cut-glass attar bottle with a long glass applicator stopper",
  "Body Mist": "tall frosted body mist spray bottle",
  Deodorant: "sleek aluminium deodorant spray can without any printing",
  "Gift Set": "luxury gift box set holding three perfume bottles",
  Miniature: "tiny glass perfume miniature vial",
  "Solid Perfume": "small round metal solid perfume compact, open, showing the balm",
  "Hair Mist": "slender hair mist spray bottle",
  "Room & Car": "glass reed diffuser bottle with rattan reeds",
};

/** Prompt from the product's own fields. Never names a brand and never asks for text, so labels stay blank. */
export function buildImagePrompt(p, { style = "bottle" } = {}) {
  const shape = FORMAT_SHAPE[p.format] || "glass perfume bottle";
  const bits = [
    `Luxury studio product photograph of a plain unbranded ${p.volumeMl ? `${p.volumeMl} ml ` : ""}${shape}`,
    p.bottleShape && `${p.bottleShape.toLowerCase()} silhouette`,
    p.bottleColor && `${p.bottleColor.toLowerCase()} tinted glass and liquid`,
    "blank bottle with no label, no lettering, no logo",
    IMAGE_STYLES[style] || IMAGE_STYLES.bottle,
    FAMILY_PROPS[p.family] && `props: ${FAMILY_PROPS[p.family]}`,
    p.gender === "MEN" ? "bold masculine mood" : p.gender === "WOMEN" ? "elegant feminine mood" : "refined modern mood",
    "photorealistic, crisp glass reflections, soft diffused lighting, high-end advertising look, 4:5 composition",
    "no text, no watermark, no brand name",
  ];
  return bits.filter(Boolean).join(", ").slice(0, 1400);
}

async function log(task, model, ok, error) {
  try {
    await db.aiLog.create({ data: { task, model, ok, error: error ? String(error).slice(0, 500) : null } });
  } catch {}
}

/** Generate one image → Buffer. */
export async function generateImage(prompt, { model = DEFAULT_IMAGE_MODEL, seed } = {}) {
  const def = IMAGE_MODELS[model];
  if (!def) throw new HttpError(422, "Unknown image model");
  const { value: key } = await getNvidiaKey();
  if (!key) throw new HttpError(503, "AI is not configured — add the NVIDIA API key in Settings → AI");
  const s = Number.isInteger(seed) ? seed : Math.floor(Math.random() * 2_000_000_000);
  let res;
  try {
    res = await fetch(`${GENAI}/${model}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(def.body(prompt, s)),
      signal: AbortSignal.timeout(TIMEOUT),
    });
  } catch (e) {
    await log("product-image", model, false, e.message);
    throw new HttpError(502, e?.name === "TimeoutError" ? "The image model took too long — try again or pick the fast model" : "Could not reach the NVIDIA image API");
  }
  if (!res.ok) {
    let msg = "";
    try {
      const j = await res.json();
      msg = String(j?.detail || j?.message || j?.title || "").slice(0, 200);
    } catch {}
    await log("product-image", model, false, `HTTP ${res.status} ${msg}`);
    const hint = res.status === 401 || res.status === 403 ? "the NVIDIA key is not allowed to use this model (enable it at build.nvidia.com) — try another model" : res.status === 429 ? "rate limit reached, wait a minute" : msg || `HTTP ${res.status}`;
    throw new HttpError(502, `Image generation failed: ${hint}`);
  }
  const j = await res.json().catch(() => ({}));
  const art = Array.isArray(j?.artifacts) ? j.artifacts[0] : null;
  if (art?.finishReason && /CONTENT_FILTERED/i.test(art.finishReason)) {
    await log("product-image", model, false, "content filtered");
    throw new HttpError(422, "The image model filtered this prompt — adjust the prompt and retry");
  }
  const b64 = art?.base64 || j?.image || j?.data?.[0]?.b64_json;
  if (!b64) {
    await log("product-image", model, false, "no image in response");
    throw new HttpError(502, "The image model returned no image");
  }
  await log("product-image", model, true);
  return Buffer.from(b64, "base64");
}

/**
 * Generate and attach an AI image to a product.
 * mode: "cover" (insert first), "add" (append), "replace" (remove every existing image first).
 */
export async function generateForProduct(productId, { prompt, model, style, mode = "cover" } = {}) {
  const p = await db.product.findUnique({ where: { id: productId }, include: { images: { orderBy: { position: "asc" } } } });
  if (!p) throw new HttpError(404, "Product not found");
  const finalPrompt = (prompt || "").trim() || buildImagePrompt(p, { style });
  const buf = await generateImage(finalPrompt, { model });
  const saved = await saveImage(buf, { folder: "products" });
  const alt = `${p.name} — illustration`;

  await db.$transaction(async (tx) => {
    if (mode === "replace") await tx.productImage.deleteMany({ where: { productId } });
    const kept = mode === "replace" ? [] : p.images;
    if (mode === "add") {
      await tx.productImage.create({ data: { productId, ...saved, alt, aiImage: true, position: kept.length } });
    } else {
      for (const im of kept) await tx.productImage.update({ where: { id: im.id }, data: { position: im.position + 1 } });
      await tx.productImage.create({ data: { productId, ...saved, alt, aiImage: true, position: 0 } });
    }
  });
  return { image: { ...saved, alt, aiImage: true }, prompt: finalPrompt };
}
