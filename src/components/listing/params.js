/** Pure helpers shared by server listing pages and client filter UI. */

export const MULTI_KEYS = ["brand", "category", "gender", "format", "concentration", "family", "longevity", "sillage", "season", "origin", "occasion", "trait"];
export const SINGLE_KEYS = ["q", "min", "max", "size", "inStock", "sale", "new"];
export const FILTER_KEYS = [...MULTI_KEYS, ...SINGLE_KEYS];
export const ALL_KEYS = [...FILTER_KEYS, "sort", "page"];

export const SORT_OPTIONS = [
  ["featured", "Relevance"],
  ["newest", "Newest first"],
  ["popular", "Popularity"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["rating", "Top rated"],
];

export const SIZE_BANDS = [
  ["-5", "Sample (2–5 ml)"],
  ["6-30", "Travel (10–30 ml)"],
  ["31-60", "50 ml"],
  ["61-120", "100 ml"],
  ["121-", "200 ml +"],
];

export const PRICE_BANDS = [
  [null, 499, "Under ₹500"],
  [500, 999, "₹500 – ₹999"],
  [1000, 1499, "₹1,000 – ₹1,499"],
  [1500, 2999, "₹1,500 – ₹2,999"],
  [3000, null, "₹3,000 & above"],
];

export const FACET_LABEL = {
  brand: "Brand",
  category: "Category",
  gender: "For",
  format: "Product type",
  concentration: "Concentration",
  family: "Fragrance family",
  longevity: "Longevity",
  sillage: "Projection",
  season: "Season",
  origin: "Origin",
  occasion: "Occasion",
  trait: "Ingredients",
};

/** Liquid tint swatches (bottleColor) — also used by the 3D bottle. */
export const BOTTLE_SWATCH = {
  Amber: "#e8a03a",
  Gold: "linear-gradient(135deg,#f6d77a,#c18a1e)",
  Rose: "#f27fa6",
  Pink: "#ff9ec4",
  Blush: "#f7c6cf",
  Purple: "#8b4fd8",
  Violet: "#b48cff",
  Blue: "#3a7bd5",
  Aqua: "#38d1d1",
  Green: "#3fb67a",
  Lime: "#b8e04a",
  Clear: "linear-gradient(135deg,#ffffff,#dfe9f3)",
  Black: "#1b1420",
  Red: "#d83a4a",
  Orange: "#ff8a3d",
  Brown: "#7a4a2a",
};

/** Small coloured dots used beside the fragrance family filter. */
export const FAMILY_SWATCH = {
  Floral: "#ff7eb6",
  Woody: "#9b6a3c",
  "Oriental / Amber": "#e39a2e",
  "Fresh / Citrus": "#f5d63d",
  "Aquatic / Marine": "#3bb6e8",
  "Fruity / Gourmand": "#ff6f61",
  Spicy: "#d2452f",
  Musky: "#c9a7e8",
  "Leather / Smoky": "#4a3a33",
};

/** Flatten Next's searchParams object into { key: string } with only known keys. */
export function cleanParams(sp = {}) {
  const out = {};
  for (const k of ALL_KEYS) {
    let v = sp[k];
    if (Array.isArray(v)) v = v[0];
    if (v == null) continue;
    v = String(v).trim().slice(0, 200);
    if (v) out[k] = v;
  }
  return out;
}

export const splitList = (v) => (v ? String(v).split(",").filter(Boolean) : []);

/** Build "/path?a=b" from an object, dropping empties and page=1. */
export function buildHref(basePath, params = {}) {
  const qs = new URLSearchParams();
  for (const k of ALL_KEYS) {
    const v = params[k];
    if (v == null || v === "") continue;
    if (k === "page" && Number(v) <= 1) continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

/** Number of distinct active filters (excludes sort/page). */
export function activeFilterCount(params = {}) {
  return FILTER_KEYS.reduce((n, k) => (params[k] ? n + (MULTI_KEYS.includes(k) ? splitList(params[k]).length : 1) : n), 0);
}
