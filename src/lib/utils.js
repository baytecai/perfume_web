import clsx from "clsx";

export const cn = (...args) => clsx(...args);

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatINR = (n) => inr.format(Number(n) || 0);

// Floored and capped at 99 so huge MRPs never render as a nonsensical "100% off".
export const discountPct = (price, mrp) => (mrp > price && price > 0 ? Math.min(99, Math.floor(((mrp - price) / mrp) * 100)) : 0);

export function slugify(str = "") {
  return String(str)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export const siteUrl = (path = "") =>
  `${(process.env.NEXT_PUBLIC_SITE_URL || "https://mistoraperfume.com").replace(/\/$/, "")}${path}`;

export function generateOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `AU${ymd}${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export const ORDER_STATUS_LABEL = {
  PENDING: "Order placed",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURN_REQUESTED: "Return requested",
  RETURNED: "Returned",
};

export const ORDER_FLOW = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];

export const GENDER_LABEL = { MEN: "Men", WOMEN: "Women", UNISEX: "Unisex", KIDS: "Kids" };

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
];

/** Filterable perfume attributes used by listing filters, admin forms and AI. */
export const PERFUME_ATTRS = {
  concentration: ["Parfum / Extrait", "Eau de Parfum", "Eau de Toilette", "Eau de Cologne", "Eau Fraiche", "Perfume Oil"],
  format: ["Spray Bottle", "Pocket Spray", "Roll-on", "Attar", "Body Mist", "Deodorant", "Gift Set", "Miniature", "Solid Perfume", "Hair Mist", "Room & Car"],
  family: ["Floral", "Woody", "Oriental / Amber", "Fresh / Citrus", "Aquatic / Marine", "Fruity / Gourmand", "Spicy", "Musky", "Leather / Smoky"],
  bottleShape: ["Classic", "Tall", "Round", "Square", "Flacon", "Cylinder"],
  longevity: ["Short", "Medium", "Long", "Very Long"],
  sillage: ["Light", "Moderate", "Strong", "Enormous"],
  season: ["Summer", "Winter", "Monsoon", "All Season"],
  origin: ["Indian", "Arabian", "French", "Designer"],
};

/** Strength and wear-time guide for each concentration (shown on PDP and in the concentration chart). */
export const CONCENTRATION_INFO = {
  "Parfum / Extrait": { oil: "20–40%", hours: "8–12 hrs", level: 5 },
  "Eau de Parfum": { oil: "15–20%", hours: "6–8 hrs", level: 4 },
  "Eau de Toilette": { oil: "5–15%", hours: "3–5 hrs", level: 3 },
  "Eau de Cologne": { oil: "2–4%", hours: "~2 hrs", level: 2 },
  "Eau Fraiche": { oil: "1–3%", hours: "1–2 hrs", level: 1 },
  "Perfume Oil": { oil: "20–30%", hours: "8–12 hrs", level: 5 },
};

export const OCCASION_SUGGESTIONS = ["Daily / Office", "Party / Night out", "Wedding / Festive", "Sports / Gym", "Date night", "Prayer / Attar"];
export const TRAIT_SUGGESTIONS = ["Alcohol-free", "Vegan", "Cruelty-free", "Long lasting", "Skin friendly", "Refillable", "Travel friendly"];
export const NOTE_SUGGESTIONS = [
  "Bergamot", "Lemon", "Mandarin", "Grapefruit", "Mint", "Pink Pepper", "Cardamom", "Saffron", "Apple", "Pineapple", "Peach", "Blackcurrant",
  "Rose", "Jasmine", "Lily", "Lavender", "Tuberose", "Iris", "Orange Blossom", "Geranium", "Cinnamon", "Nutmeg", "Sea Notes",
  "Sandalwood", "Cedarwood", "Oud", "Vetiver", "Patchouli", "Amber", "Vanilla", "Musk", "Tonka Bean", "Leather", "Ambroxan", "Benzoin", "Caramel",
];

/**
 * Link from the admin panel to a storefront page. In production the admin runs on its own
 * subdomain, so storefront links must be absolute (NEXT_PUBLIC_STORE_ORIGIN, baked in at build).
 * Locally it is unset and the relative path is used.
 */
export const storeUrl = (path = "/") => `${process.env.NEXT_PUBLIC_STORE_ORIGIN || ""}${path}`;
