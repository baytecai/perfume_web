import "server-only";
import { chat, chatJson, visionJson, TEXT_MODEL, VISION_MODEL } from "./ai";
import { toVisionDataUrl } from "./storage";
import { PERFUME_ATTRS, slugify } from "./utils";

export { TEXT_MODEL, VISION_MODEL };

/* ════════════════════ Normalisation ════════════════════ */

const SYNONYMS = {
  concentration: {
    extrait: "Parfum / Extrait", "extrait de parfum": "Parfum / Extrait", parfum: "Parfum / Extrait", "pure perfume": "Parfum / Extrait", elixir: "Parfum / Extrait",
    "eau de parfum": "Eau de Parfum", edp: "Eau de Parfum",
    "eau de toilette": "Eau de Toilette", edt: "Eau de Toilette",
    "eau de cologne": "Eau de Cologne", edc: "Eau de Cologne", cologne: "Eau de Cologne",
    "eau fraiche": "Eau Fraiche", "eau fraîche": "Eau Fraiche", mist: "Eau Fraiche", splash: "Eau Fraiche",
    attar: "Perfume Oil", ittar: "Perfume Oil", itr: "Perfume Oil", oil: "Perfume Oil", "concentrated perfume oil": "Perfume Oil",
  },
  format: {
    "pocket perfume": "Pocket Spray", pocket: "Pocket Spray", travel: "Pocket Spray", "travel spray": "Pocket Spray",
    "roll on": "Roll-on", "roll-on": "Roll-on", rollon: "Roll-on", roller: "Roll-on",
    attar: "Attar", ittar: "Attar", itr: "Attar", "perfume oil": "Attar",
    "body mist": "Body Mist", "body spray": "Body Mist", mist: "Body Mist",
    deodorant: "Deodorant", deo: "Deodorant", antiperspirant: "Deodorant",
    "gift set": "Gift Set", combo: "Gift Set", "gift box": "Gift Set", kit: "Gift Set",
    miniature: "Miniature", mini: "Miniature", tester: "Miniature", sample: "Miniature", vial: "Miniature",
    solid: "Solid Perfume", balm: "Solid Perfume", stick: "Solid Perfume",
    "hair mist": "Hair Mist", "hair perfume": "Hair Mist",
    "room": "Room & Car", car: "Room & Car", "air freshener": "Room & Car", diffuser: "Room & Car",
    spray: "Spray Bottle", atomizer: "Spray Bottle", atomiser: "Spray Bottle", perfume: "Spray Bottle", edp: "Spray Bottle", edt: "Spray Bottle",
  },
  family: {
    floral: "Floral", rose: "Floral", jasmine: "Floral", flower: "Floral", lily: "Floral",
    woody: "Woody", wood: "Woody", sandal: "Woody", cedar: "Woody", oud: "Woody", vetiver: "Woody",
    oriental: "Oriental / Amber", amber: "Oriental / Amber", vanilla: "Oriental / Amber", ambery: "Oriental / Amber",
    fresh: "Fresh / Citrus", citrus: "Fresh / Citrus", lemon: "Fresh / Citrus", bergamot: "Fresh / Citrus", green: "Fresh / Citrus",
    aquatic: "Aquatic / Marine", marine: "Aquatic / Marine", ocean: "Aquatic / Marine", aqua: "Aquatic / Marine",
    fruity: "Fruity / Gourmand", gourmand: "Fruity / Gourmand", sweet: "Fruity / Gourmand", caramel: "Fruity / Gourmand", chocolate: "Fruity / Gourmand",
    spicy: "Spicy", spice: "Spicy", pepper: "Spicy", cinnamon: "Spicy", cardamom: "Spicy",
    musk: "Musky", musky: "Musky", powdery: "Musky",
    leather: "Leather / Smoky", smoky: "Leather / Smoky", smoke: "Leather / Smoky", tobacco: "Leather / Smoky", incense: "Leather / Smoky",
  },
  bottleShape: { classic: "Classic", rectangle: "Classic", rectangular: "Classic", tall: "Tall", slim: "Tall", round: "Round", sphere: "Round", circular: "Round", square: "Square", cube: "Square", flacon: "Flacon", decanter: "Flacon", crystal: "Flacon", cylinder: "Cylinder", tube: "Cylinder", can: "Cylinder" },
  longevity: { short: "Short", weak: "Short", "1-2": "Short", moderate: "Medium", medium: "Medium", "4-6": "Medium", long: "Long", "6-8": "Long", "very long": "Very Long", beast: "Very Long", "12": "Very Long" },
  sillage: { soft: "Light", light: "Light", intimate: "Light", close: "Light", moderate: "Moderate", medium: "Moderate", strong: "Strong", heavy: "Strong", enormous: "Enormous", "beast mode": "Enormous", huge: "Enormous" },
  season: { summer: "Summer", spring: "Summer", hot: "Summer", winter: "Winter", autumn: "Winter", fall: "Winter", cold: "Winter", monsoon: "Monsoon", rainy: "Monsoon", "all season": "All Season", "all-season": "All Season", versatile: "All Season", "year round": "All Season" },
  origin: { india: "Indian", indian: "Indian", kannauj: "Indian", arab: "Arabian", arabian: "Arabian", dubai: "Arabian", uae: "Arabian", saudi: "Arabian", french: "French", france: "French", paris: "French", designer: "Designer", luxury: "Designer", italian: "Designer", american: "Designer" },
};

/** Map any free-text value onto the nearest allowed PERFUME_ATTRS option (or null). */
export function normalizeAttr(key, value) {
  const allowed = PERFUME_ATTRS[key];
  if (!allowed || value === null || value === undefined) return null;
  if (Array.isArray(value)) value = value[0];
  const raw = String(value).trim();
  if (!raw || /^(null|unknown|n\/?a|none|-)$/i.test(raw)) return null;
  const v = raw.toLowerCase();

  const exact = allowed.find((a) => a.toLowerCase() === v);
  if (exact) return exact;
  const syn = SYNONYMS[key] || {};
  // longest synonym key that appears in the value wins (so "eau de parfum" beats "parfum")
  const hit = Object.keys(syn)
    .sort((a, b) => b.length - a.length)
    .find((k) => v.includes(k));
  if (hit) return syn[hit];
  const contains = allowed.find((a) => v.includes(a.toLowerCase()) || a.toLowerCase().includes(v));
  if (contains) return contains;
  // token overlap fallback
  const toks = new Set(v.split(/[^a-z0-9]+/).filter((t) => t.length > 2));
  let best = null;
  let bestScore = 0;
  for (const a of allowed) {
    const score = a.toLowerCase().split(/[^a-z0-9]+/).filter((t) => toks.has(t)).length;
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return best;
}

export function normalizeGender(g) {
  const v = String(g || "").toLowerCase();
  if (/women|lady|ladies|female|femme|her\b/.test(v)) return "WOMEN";
  if (/kid|child|boy|girl/.test(v)) return "KIDS";
  if (/\bmen\b|\bman\b|male|homme|gents|his\b/.test(v)) return "MEN";
  return "UNISEX";
}

const clip = (s, n) => {
  if (!s) return "";
  s = String(s).replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 15)).replace(/[,;:\-–\s]+$/, "") + "…";
};
const clipHard = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const sp = cut.lastIndexOf(" ");
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:\-–|\s]+$/, "");
};

/**
 * Last-line safety net: strip authenticity / official-warranty claims the model may still produce.
 * Works on plain text and on our tiny HTML subset.
 */
const CLAIM_PATTERNS = [
  /\b(?:comes\s+)?(?:with\s+)?(?:an?\s+)?(?:official\s+|original\s+)?(?:authenticity|authentication)\s+(?:certificate|card|guarantee)s?\b/gi,
  /\b(?:with\s+|includes?\s+|backed\s+by\s+)?(?:an?\s+|the\s+)?(?:official|brand|manufacturer'?s?|company|international|global)\s+warranty(?:\s+card)?\b/gi,
  /\b(?:(?:from|by|via|through)\s+)?(?:an?\s+|the\s+|our\s+)?(?:official\s+)?authori[sz]ed\s+(?:dealer|retailer|seller|reseller|distributor|partner|store)s?\b/gi,
  /\b100\s*%\s*(?:genuine|original|authentic|real)\b/gi,
  /\bguaranteed\s+(?:genuine|original|authentic)\b/gi,
  /\b(?:genuine|authentic|original|authori[sz]ed|certified|licensed)\s+(?=(?:product|perfume|perfumes|fragrance|bottle|brand|item|scent|attar)\b)/gi,
  /\b(?:genuine|authentic|authenticity|authori[sz]ed)\b/gi,
];
export function scrubClaims(text) {
  if (!text) return text;
  let s = String(text);
  for (const re of CLAIM_PATTERNS) s = s.replace(re, "");
  return s
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;:])\1+/g, "$1")
    .replace(/(<(?:p|li|strong)>)\s+/gi, "$1")
    .replace(/\s+(<\/(?:p|li|strong)>)/gi, "$1")
    .replace(/^[\s,;:–-]+/, "")
    .trim();
}
const scrubList = (arr) => (Array.isArray(arr) ? arr.map(scrubClaims).filter(Boolean) : arr);
/** Recursively scrub every string in an AI answer object. */
function scrubAll(v) {
  if (typeof v === "string") return scrubClaims(v);
  if (Array.isArray(v)) return v.map(scrubAll);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrubAll(x)]));
  return v;
}

/** Allow only p / ul / li / strong (+ br, em, h3 for translations). Strips every attribute. */
export function sanitizeHtml(html, extra = []) {
  if (!html) return "";
  const allow = new Set(["p", "ul", "li", "strong", ...extra]);
  let s = String(html)
    .replace(/```(?:html)?/gi, "")
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\s*b\s*>/gi, "<strong>")
    .replace(/<\s*\/\s*b\s*>/gi, "</strong>")
    .replace(/<\s*\/?\s*([a-z0-9]+)[^>]*>/gi, (m, tag) => {
      tag = tag.toLowerCase();
      if (!allow.has(tag)) return "";
      return m.trim().startsWith("</") ? `</${tag}>` : `<${tag}>`;
    });
  s = s.trim();
  if (s && !/^<(p|ul|h3)>/i.test(s)) s = `<p>${s}</p>`;
  return s;
}

const cleanTags = (arr, max = 15) =>
  [...new Set((Array.isArray(arr) ? arr : String(arr || "").split(","))
    .map((t) => String(t).toLowerCase().replace(/^#/, "").replace(/[^a-z0-9\s\-]/g, "").replace(/\s+/g, " ").trim())
    .filter((t) => t.length > 1 && t.length <= 40))].slice(0, max);

const cleanList = (arr, max, len = 140) =>
  (Array.isArray(arr) ? arr : [])
    .map((x) => String(typeof x === "object" && x ? x.text || x.title || Object.values(x)[0] : x).replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((x) => x.slice(0, len))
    .slice(0, max);

/** Title-case a list of note names ("bergamot" → "Bergamot"). */
const cleanNotes = (arr) =>
  [...new Set(cleanList(arr, 8, 30).map((n) => n.replace(/\b\w/g, (c) => c.toUpperCase())))];

/* ════════════════════ Prompts ════════════════════ */

const ATTR_HELP = Object.entries(PERFUME_ATTRS)
  .map(([k, v]) => `- ${k}: one of ${JSON.stringify(v)} or null`)
  .join("\n");

const COPY_SYSTEM = `You are the senior copywriter for "Aura Perfumery", an Indian online perfume store (perfumes, attars, body mists, deodorants, gift sets; Cash on Delivery across India).
Voice: sensual, evocative, warm and honest; written for Indian buyers (gifting for weddings/festivals, office wear, Indian heat and humidity, value for money, COD convenience); Indian English; prices in ₹ only when asked.
Describe how the scent opens, dries down and feels on skin; mention longevity/projection only from the facts.
Hard rules:
- NEVER describe any product as "original", "genuine", "100% genuine", "authentic", "authorised"/"authorized", "official", "certified", "licensed" or "brand new from the brand", and NEVER mention an authenticity certificate, brand/manufacturer/official warranty or authorised dealer/retailer, even if the input or admin notes mention them. Brand names may be used only to describe style.
- Never claim a scent is a copy, clone, dupe or "inspired by" another brand's perfume unless the admin facts say so.
- Never invent notes or numbers that are not in the input.
- No emojis. No ALL CAPS. No markdown.
- Output ONLY valid JSON, nothing else.`;

/** Step 1 — vision model reads the photo. */
export async function identifyPerfume(imageDataUrl, hint = "") {
  const prompt = `You are an expert perfumer cataloguing a fragrance product for an Indian e-commerce store. Study this product photo carefully (brand logo, label text, concentration printed on the bottle e.g. "EDP"/"Eau de Toilette", volume e.g. "100 ml", bottle shape, cap, liquid colour, box).
${hint ? `Seller hint: ${hint}\n` : ""}Return ONLY minified JSON with exactly these keys:
{"brand":string|null,"model":string|null,"modelNumber":string|null,"gender":"MEN"|"WOMEN"|"UNISEX","concentration":..,"format":..,"family":..,"bottleShape":..,"volumeMl":integer millilitres|null,"bottleColor":string|null,"longevity":..,"sillage":..,"season":..,"origin":..,"occasions":string[],"notesTop":string[],"notesHeart":string[],"notesBase":string[],"visibleText":string[],"style":string,"confidence":number 0-1}
Allowed values (choose the closest; null if you cannot tell):
${ATTR_HELP}
Guidance:
- brand / model: ONLY if legible on the bottle or box. Otherwise null.
- volumeMl: read the printed ml if visible; otherwise estimate from bottle size (sample 2-5, pocket 10-30, standard 50 or 100).
- format: atomiser bottle = "Spray Bottle"; small slim spray = "Pocket Spray"; roller ball = "Roll-on"; small glass bottle with stick/oil = "Attar"; tall can = "Deodorant"; light coloured tall bottle labelled mist = "Body Mist"; boxed set of several = "Gift Set".
- bottleColor: the visible liquid or glass tint, one word like Amber, Gold, Rose, Pink, Purple, Blue, Aqua, Green, Clear, Black, Red, Orange.
- notes: only if printed on the box/label; otherwise infer at most 2-3 plausible notes per tier from the family, or leave empty.
- occasions from: Daily / Office, Party / Night out, Wedding / Festive, Sports / Gym, Date night, Prayer / Attar.
- style: 2-4 words, e.g. "fresh aquatic", "dark oud", "sweet gourmand".`;
  return visionJson({ task: "product-vision", imageUrl: imageDataUrl, prompt, maxTokens: 900 });
}

/** Normalise the raw vision answer onto our schema fields. */
export function normalizeVision(raw = {}) {
  const out = {
    brandName: raw.brand && !/unknown|unbranded|generic/i.test(raw.brand) ? String(raw.brand).trim().slice(0, 60) : null,
    model: raw.model ? String(raw.model).trim().slice(0, 100) : null,
    modelNumber: raw.modelNumber && /[0-9]/.test(raw.modelNumber) ? String(raw.modelNumber).trim().slice(0, 60) : null,
    gender: normalizeGender(raw.gender),
    volumeMl: Number.isFinite(Number(raw.volumeMl)) && raw.volumeMl ? Math.min(1000, Math.max(1, Math.round(Number(raw.volumeMl)))) : null,
    bottleColor: raw.bottleColor ? String(raw.bottleColor).replace(/\s+/g, " ").trim().slice(0, 40) : null,
    occasions: cleanList(raw.occasions, 6, 40),
    notesTop: cleanNotes(raw.notesTop),
    notesHeart: cleanNotes(raw.notesHeart),
    notesBase: cleanNotes(raw.notesBase),
    visibleText: cleanList(raw.visibleText, 12, 60),
    style: raw.style ? String(raw.style).slice(0, 60) : null,
    confidence: Math.max(0, Math.min(1, Number(raw.confidence) || 0.5)),
  };
  for (const k of Object.keys(PERFUME_ATTRS)) out[k] = normalizeAttr(k, raw[k]);
  if (out.format === "Attar" && !out.concentration) out.concentration = "Perfume Oil";
  if (out.format === "Body Mist" && !out.concentration) out.concentration = "Eau Fraiche";
  if (out.format === "Attar") out.occasions = [...new Set([...out.occasions, "Prayer / Attar"])].slice(0, 6);
  return out;
}

/** Step 2 — text model writes copy & SEO from the identified attributes. */
export async function writeProductCopy({ attrs, brandName, imageCount = 1, extra = "" }) {
  const facts = JSON.stringify({ brand: brandName || null, ...attrs });
  const user = `Write the full product listing for this fragrance.
FACTS (from catalogue/vision; null = unknown, do not invent): ${facts}
${extra ? `Extra notes from the admin: ${extra}\n` : ""}
Return JSON with exactly these keys:
{
 "name": "SEO product name, 40-80 chars: Brand + scent name (if known) + concentration + volume + 'for Men/Women/Unisex' e.g. 'Armaf Club de Nuit Intense Eau de Parfum 105ml for Men'",
 "shortDescription": "one sentence, max 155 chars",
 "description": "HTML using ONLY <p>, <ul>, <li>, <strong>. 120-220 words. 2 short paragraphs (opening, dry-down, mood) + a <ul> of 4-6 bullets (notes, longevity, projection, occasion, size). Mention gifting and Cash on Delivery across India.",
 "highlights": ["4-6 short benefit-led bullet strings, max 70 chars each"],
 "tags": ["8-15 lowercase search keywords Indian shoppers type, e.g. 'long lasting perfume for men', 'oud attar', 'gift for wife'"],
 "seoTitle": "max 60 chars, primary keyword first",
 "seoDesc": "max 155 chars, includes a call to action like 'Shop now with COD'",
 "altTexts": [${Array.from({ length: Math.max(1, Math.min(imageCount, 8)) }, (_, i) => `"alt text for photo ${i + 1}, max 120 chars"`).join(",")}],
 "priceBand": ${brandName ? '{"min": number, "max": number, "note": "short reason"} typical Indian street price range in INR for this brand/type/size, or null if unsure' : "null"}
}`;
  return chatJson({ task: "product-copy", system: COPY_SYSTEM, messages: [{ role: "user", content: user }], maxTokens: 1600, temperature: 0.5 });
}

/** Clean & clamp the text-model answer. */
export function normalizeCopy(raw = {}, { brandName, attrs = {} } = {}) {
  raw = scrubAll(raw);
  const fallbackName = [brandName, attrs.model, attrs.concentration, attrs.volumeMl && `${attrs.volumeMl}ml`, attrs.format === "Spray Bottle" ? "Perfume" : attrs.format].filter(Boolean).join(" ");
  const name = clipHard(raw.name || fallbackName, 110);
  let priceBand = null;
  if (raw.priceBand && typeof raw.priceBand === "object") {
    const min = Math.round(Number(raw.priceBand.min));
    const max = Math.round(Number(raw.priceBand.max));
    if (min > 0 && max >= min && max < 5e7) priceBand = { min, max, note: String(raw.priceBand.note || "").slice(0, 140) };
  }
  return {
    name,
    slug: slugify(name),
    shortDescription: clip(raw.shortDescription, 160),
    description: sanitizeHtml(raw.description),
    highlights: cleanList(raw.highlights, 6, 90),
    tags: cleanTags(raw.tags, 15),
    seoTitle: clipHard(raw.seoTitle || name, 60),
    seoDesc: clip(raw.seoDesc || raw.shortDescription, 155),
    altTexts: cleanList(raw.altTexts, 8, 125),
    priceBand,
  };
}

/**
 * Full photo → product pipeline.
 * @param {Buffer} buffer image bytes
 * @param {{brands?: {id,name}[], imageCount?: number, hint?: string}} opts
 */
export async function productFromImage(buffer, { brands = [], imageCount = 1, hint = "" } = {}) {
  const dataUrl = await toVisionDataUrl(buffer, 768);
  const rawVision = await identifyPerfume(dataUrl, hint);
  const attrs = normalizeVision(rawVision);

  // Match brand against existing catalogue (case-insensitive, also tolerant of "Ajmal" vs "Ajmal Perfumes")
  let brandMatch = null;
  if (attrs.brandName) {
    const n = attrs.brandName.toLowerCase().replace(/[^a-z0-9]/g, "");
    brandMatch =
      brands.find((b) => b.name.toLowerCase() === attrs.brandName.toLowerCase()) ||
      brands.find((b) => b.name.toLowerCase().replace(/[^a-z0-9]/g, "") === n) ||
      brands.find((b) => {
        const bn = b.name.toLowerCase().replace(/[^a-z0-9]/g, "");
        return bn.length > 2 && (n.includes(bn) || bn.includes(n));
      }) ||
      null;
  }
  const brandName = brandMatch?.name || attrs.brandName;

  const rawCopy = await writeProductCopy({ attrs, brandName, imageCount, extra: hint });
  const copy = normalizeCopy(rawCopy, { brandName, attrs });

  const { brandName: _b, model, visibleText, style, confidence, ...specFields } = attrs;
  return {
    fields: { ...specFields, ...copy, aiGenerated: true },
    brand: { detected: attrs.brandName, match: brandMatch ? { id: brandMatch.id, name: brandMatch.name } : null },
    meta: { model, visibleText, style, confidence, models: { vision: VISION_MODEL, text: TEXT_MODEL } },
  };
}

/* ════════════════════ Per-field helpers ════════════════════ */

const productFacts = (p) =>
  JSON.stringify({
    name: p.name,
    brand: p.brand?.name || p.brandName || null,
    modelNumber: p.modelNumber || null,
    gender: p.gender,
    price: p.price ? `₹${p.price}` : null,
    concentration: p.concentration, format: p.format, family: p.family, volumeMl: p.volumeMl ? `${p.volumeMl}ml` : null,
    bottleShape: p.bottleShape, longevity: p.longevity, sillage: p.sillage, bottleColor: p.bottleColor,
    origin: p.origin, season: p.season, occasions: p.occasions,
    notesTop: p.notesTop, notesHeart: p.notesHeart, notesBase: p.notesBase, traits: p.traits,
    shortDescription: p.shortDescription || null,
    description: p.description ? String(p.description).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 1200) : null,
  });

export async function aiSeo(p) {
  const r = await chatJson({
    task: "seo",
    system: COPY_SYSTEM,
    maxTokens: 400,
    messages: [{ role: "user", content: `Write Google SEO metadata for this product page. FACTS: ${productFacts(p)}\nReturn JSON {"seoTitle":"<=60 chars, primary keyword first, brand included","seoDesc":"<=155 chars, benefit + 'COD available' style CTA","shortDescription":"<=155 chars one-liner"}` }],
  });
  return { seoTitle: clipHard(scrubClaims(r.seoTitle), 60), seoDesc: clip(scrubClaims(r.seoDesc), 155), shortDescription: clip(scrubClaims(r.shortDescription), 160) };
}

export async function aiTags(p) {
  const r = await chatJson({
    task: "tags",
    system: COPY_SYSTEM,
    maxTokens: 300,
    messages: [{ role: "user", content: `Generate 8-15 lowercase search tags Indian shoppers would type to find this perfume (mix of scent family, notes, occasion, season, gift, audience). FACTS: ${productFacts(p)}\nReturn JSON {"tags":[...]}` }],
  });
  return { tags: cleanTags(scrubList(r.tags), 15) };
}

export async function aiRewriteDescription(p, tone = "premium") {
  const r = await chatJson({
    task: "rewrite-description",
    system: COPY_SYSTEM,
    maxTokens: 1000,
    messages: [{ role: "user", content: `Rewrite the product description in a ${tone} tone. FACTS: ${productFacts(p)}\nReturn JSON {"description":"HTML using ONLY <p>,<ul>,<li>,<strong>; 120-220 words; 2 short paragraphs + a 4-6 item spec <ul>","highlights":["4-6 benefit bullets <=70 chars"]}` }],
  });
  return { description: sanitizeHtml(scrubClaims(r.description)), highlights: cleanList(scrubList(r.highlights), 6, 90) };
}

export async function aiHighlights(p) {
  const r = await chatJson({
    task: "highlights",
    system: COPY_SYSTEM,
    maxTokens: 400,
    messages: [{ role: "user", content: `Write 4-6 short benefit-led highlights (<=70 chars each) for this fragrance. FACTS: ${productFacts(p)}\nReturn JSON {"highlights":[...]}` }],
  });
  return { highlights: cleanList(scrubList(r.highlights), 6, 90) };
}

export async function aiAltText(buffer, p) {
  const dataUrl = await toVisionDataUrl(buffer, 640);
  const r = await visionJson({
    task: "alt-text",
    imageUrl: dataUrl,
    maxTokens: 200,
    prompt: `Write one concise, descriptive image alt text (max 120 chars) for this product photo of "${p?.name || "a perfume"}"${p?.brand?.name || p?.brandName ? ` by ${p.brand?.name || p.brandName}` : ""}. Describe the angle and visible details (bottle shape, cap, liquid colour, box). No "image of". Return JSON {"alt":"..."}`,
  });
  return clipHard(scrubClaims(r.alt || ""), 125);
}

export async function aiTranslate(p, lang = "Tamil") {
  const r = await chatJson({
    task: `translate-${lang.toLowerCase()}`,
    system: "You are a professional e-commerce translator for Indian languages. Keep brand names, model numbers and units in English. Never add or keep any claim that the product is original, genuine, authentic, authorised or carries a brand/official warranty — drop such phrases. Output ONLY JSON.",
    maxTokens: 1400,
    messages: [{ role: "user", content: `Translate this perfume description into natural, conversational ${lang} for Indian shoppers. Keep it to 80-150 words. Use ONLY <p>, <ul>, <li>, <strong>.\nSOURCE: ${productFacts(p)}\nReturn JSON {"html":"..."}` }],
  });
  const title = lang === "Hindi" ? "हिंदी में विवरण" : lang === "Tamil" ? "தமிழில் விவரம்" : lang;
  return { html: `<h3>${title}</h3>${sanitizeHtml(r.html)}` };
}

export async function aiBrandDescription(name, country) {
  const r = await chatJson({
    task: "brand-description",
    system: COPY_SYSTEM,
    maxTokens: 600,
    messages: [{ role: "user", content: `Write a brand page intro for the perfume/fragrance brand "${name}"${country ? ` (${country})` : ""}. Only widely-known facts about the brand's design style; if unsure keep it general about style. Do not imply we are an authorised/official seller or that products are original/genuine or carry a brand warranty. Return JSON {"description":"2 short paragraphs plain text, 70-120 words","seoTitle":"<=60 chars","seoDesc":"<=155 chars","country":"country of origin or null"}` }],
  });
  return { description: scrubClaims(String(r.description || "").replace(/<[^>]+>/g, "")), seoTitle: clipHard(scrubClaims(r.seoTitle), 60), seoDesc: clip(scrubClaims(r.seoDesc), 155), country: r.country && r.country !== "null" ? String(r.country).slice(0, 40) : null };
}

/** Enrich an imported CSV row: fills only missing fields. */
export async function aiEnrichRow(row) {
  const missing = ["shortDescription", "description", "tags", "seoTitle", "seoDesc", "highlights"].filter((k) => !row[k] || (Array.isArray(row[k]) && !row[k].length));
  const specKeys = Object.keys(PERFUME_ATTRS);
  const r = await chatJson({
    task: "import-enrich",
    system: COPY_SYSTEM,
    maxTokens: 1500,
    messages: [{
      role: "user",
      content: `Complete this fragrance product record. FACTS: ${productFacts(row)}
Fill ONLY these missing copy fields: ${JSON.stringify(missing)}. Also infer the spec fields if they can be derived from the name/description (else null).
Allowed spec values:\n${ATTR_HELP}
Return JSON {"shortDescription":"<=155","description":"HTML <p>,<ul>,<li>,<strong> only, 120-200 words","highlights":[],"tags":[],"seoTitle":"<=60","seoDesc":"<=155","gender":"MEN|WOMEN|UNISEX","notesTop":[],"notesHeart":[],"notesBase":[],${specKeys.map((k) => `"${k}":null`).join(",")}}`,
    }],
  });
  const out = {};
  Object.assign(r, scrubAll({ shortDescription: r.shortDescription, description: r.description, highlights: r.highlights, tags: r.tags, seoTitle: r.seoTitle, seoDesc: r.seoDesc }));
  if (missing.includes("shortDescription")) out.shortDescription = clip(r.shortDescription, 160);
  if (missing.includes("description")) out.description = sanitizeHtml(r.description);
  if (missing.includes("highlights")) out.highlights = cleanList(r.highlights, 6, 90);
  if (missing.includes("tags")) out.tags = cleanTags(r.tags);
  if (missing.includes("seoTitle")) out.seoTitle = clipHard(r.seoTitle, 60);
  if (missing.includes("seoDesc")) out.seoDesc = clip(r.seoDesc, 155);
  for (const k of specKeys) if (!row[k]) { const v = normalizeAttr(k, r[k]); if (v) out[k] = v; }
  if (!row.gender && r.gender) out.gender = normalizeGender(r.gender);
  for (const k of ["notesTop", "notesHeart", "notesBase"]) if (!row[k]?.length && r[k]?.length) out[k] = cleanNotes(r[k]);
  return out;
}

/* ════════════════════ Store-level AI ════════════════════ */

/** Classify reviews: [{id, rating, title, body}] → [{id, sentiment, spam, abusive, reason}] */
export async function aiClassifyReviews(reviews) {
  if (!reviews.length) return [];
  const r = await chatJson({
    task: "review-moderation",
    system: "You moderate product reviews for an Indian perfume store. Reviews may be in English, Tamil, Hindi or Tanglish/Hinglish. Output ONLY JSON.",
    maxTokens: 1500,
    messages: [{
      role: "user",
      content: `Classify each review. spam = ads, links, phone numbers, gibberish, unrelated; abusive = slurs, hate, harassment, explicit content.
REVIEWS: ${JSON.stringify(reviews.map((x) => ({ id: x.id, rating: x.rating, title: x.title, body: String(x.body).slice(0, 600) })))}
Return JSON {"results":[{"id":"...","sentiment":"positive|neutral|negative","spam":bool,"abusive":bool,"reason":"<=80 chars"}]}`,
    }],
  });
  const list = Array.isArray(r) ? r : r.results || [];
  return list
    .filter((x) => x && x.id)
    .map((x) => ({
      id: String(x.id),
      sentiment: ["positive", "neutral", "negative"].includes(String(x.sentiment).toLowerCase()) ? String(x.sentiment).toLowerCase() : "neutral",
      spam: Boolean(x.spam),
      abusive: Boolean(x.abusive),
      reason: String(x.reason || "").slice(0, 120),
    }));
}

export async function aiCopywriter({ storeName, current, brief = "" }) {
  const r = await chatJson({
    task: "home-copy",
    system: COPY_SYSTEM,
    temperature: 0.8,
    maxTokens: 900,
    messages: [{
      role: "user",
      content: `Write homepage copy options for "${storeName}". Current: ${JSON.stringify(current)}. ${brief ? `Brief: ${brief}` : "Upcoming Indian festive/sale season tone is welcome but optional."}
Return JSON {"options":[{"heroTitle":"2 short lines separated by \\n, max 40 chars total, poetic & premium","heroSubtitle":"max 110 chars","announcement":"max 80 chars, use · as separator"}]} with exactly 4 distinct options.`,
    }],
  });
  return (r.options || (Array.isArray(r) ? r : []))
    .slice(0, 6)
    .map((o) => ({
      heroTitle: scrubClaims(String(o.heroTitle || "").replace(/\\n/g, "\n")).slice(0, 60),
      heroSubtitle: clip(scrubClaims(o.heroSubtitle), 140),
      announcement: clip(scrubClaims(o.announcement), 100),
    }))
    .filter((o) => o.heroTitle);
}

export async function aiInsights(metrics) {
  const r = await chatJson({
    task: "insights",
    system: "You are a sharp e-commerce growth analyst for an Indian Cash-on-Delivery perfume store. Be specific, numeric and actionable; refer to products/pincodes by name from the data. Never invent numbers that are not in the data. Output ONLY JSON.",
    maxTokens: 1200,
    messages: [{ role: "user", content: `Last-30-day store metrics (INR):\n${JSON.stringify(metrics)}\nGive exactly 5 concise, actionable recommendations. Return JSON [{"title":"<=60 chars","detail":"<=240 chars, what to do and why, citing the numbers","impact":"high|medium|low"}]` }],
  });
  const list = Array.isArray(r) ? r : r.recommendations || r.insights || [];
  return list.slice(0, 5).map((x) => ({
    title: String(x.title || "").slice(0, 80),
    detail: String(x.detail || "").slice(0, 320),
    impact: ["high", "medium", "low"].includes(String(x.impact).toLowerCase()) ? String(x.impact).toLowerCase() : "medium",
  }));
}

/** Natural-language Q&A over a precomputed metrics snapshot (the model never touches the DB). */
export async function aiAsk(question, snapshot) {
  const answer = await chat({
    task: "ask-store",
    system:
      "You answer questions from the owner of an Indian perfume store using ONLY the JSON snapshot provided. If the data does not contain the answer, say so and suggest which admin page to check. Be concise: a direct answer first, then up to 4 bullet points with numbers. Currency is INR (₹, Indian digit grouping). Plain text, '-' for bullets.",
    maxTokens: 700,
    temperature: 0.2,
    messages: [{ role: "user", content: `SNAPSHOT:\n${JSON.stringify(snapshot)}\n\nQUESTION: ${String(question).slice(0, 500)}` }],
  });
  return answer.trim();
}

/* ════════════════════ Banner copy ════════════════════ */

const BANNER_SYSTEM = `You write homepage sale-banner copy for "Aura Perfumery", an Indian online perfume store (Cash on Delivery across India).
Tone: short, punchy, high-energy Indian e-commerce (think festive sale banners) — clear value, urgency without lying.
Hard rules:
- NEVER use the words original, genuine, authentic, authorised/authorized, official, certified or licensed, and NEVER mention brand/manufacturer/official warranty, authenticity certificates or authorised dealers.
- Never invent a discount bigger than the one given; if no discount is given, focus on style/price/COD instead of a % number.
- No emojis. No markdown. Output ONLY valid JSON.`;

/**
 * Banner copy from an optional product + discount.
 * @param {{product?: object|null, discount?: string, brief?: string, placement?: string, current?: object}} input
 */
export async function aiBannerCopy({ product = null, discount = "", brief = "", placement = "home_hero", current = {} } = {}) {
  const facts = product
    ? {
        name: product.name,
        brand: product.brand,
        price: product.price ? `₹${product.price}` : null,
        mrp: product.mrp && product.mrp > product.price ? `₹${product.mrp}` : null,
        offPercent: product.off || null,
        gender: product.gender || null,
        concentration: product.concentration || null,
        family: product.family || null,
        format: product.format || null,
      }
    : null;
  const r = await chatJson({
    task: "banner-copy",
    system: BANNER_SYSTEM,
    temperature: 0.8,
    maxTokens: 400,
    messages: [{
      role: "user",
      content: `Write ONE banner for placement "${placement}".
${facts ? `FEATURED PRODUCT: ${JSON.stringify(facts)}` : "No specific product — a store-wide perfume sale banner."}
${discount ? `DISCOUNT / OFFER: ${String(discount).slice(0, 80)}` : ""}
${brief ? `ADMIN BRIEF: ${String(brief).slice(0, 200)}` : ""}
${current?.title ? `Current copy (write something fresher): ${JSON.stringify({ title: current.title, subtitle: current.subtitle, badge: current.badge })}` : ""}
Return JSON {"badge":"big discount callout, max 18 chars, e.g. 'UP TO 70% OFF' or 'FLAT ₹500 OFF' or 'NEW ARRIVAL'","title":"headline, 2-6 words, max 40 chars","subtitle":"one line, max 90 chars, value + COD/free-shipping style hook","ctaLabel":"2-3 words, max 18 chars, e.g. 'Grab the deal'"}`,
    }],
  });
  const o = Array.isArray(r) ? r[0] || {} : r;
  return {
    badge: clipHard(scrubClaims(o.badge || ""), 40).toUpperCase(),
    title: clipHard(scrubClaims(o.title || ""), 80),
    subtitle: clip(scrubClaims(o.subtitle || ""), 160),
    ctaLabel: clipHard(scrubClaims(o.ctaLabel || ""), 30),
  };
}
