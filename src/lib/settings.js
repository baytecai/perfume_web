import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "./db";

/** Defaults for every store setting. Admin > Settings overrides these (stored in the Setting table). */
export const DEFAULT_SETTINGS = {
  store: {
    name: "Aura Perfumery",
    tagline: "Wear your aura.",
    email: "support@aurafragrance.in",
    phone: "",
    whatsapp: "",
    address: "",
    gstin: "",
    instagram: "",
    facebook: "",
    youtube: "",
  },
  shipping: {
    freeShippingAbove: 999,
    flatFee: 79,
    etaDays: "3-7",
    serviceablePincodes: "", // comma separated prefixes; empty = all India
  },
  payment: {
    codEnabled: true,
    codFee: 0,
    codMaxOrder: 200000,
    razorpayEnabled: false, // "coming soon" until switched on
  },
  seo: {
    title: "Aura Perfumery — Perfumes, Attars & Body Mists for Men & Women | Cash on Delivery",
    description:
      "Shop long-lasting perfumes, EDPs, attars, body mists, deodorants and gift sets for men & women. Sealed packs, Cash on Delivery across India.",
    keywords: "perfumes online india, perfume for men, perfume for women, edp, attar, ittar, body mist, deodorant, perfume gift set, long lasting perfume, cod perfume",
    ogImage: "/og-default.jpg",
  },
  home: {
    heroTitle: "Find your\nsignature scent",
    heroSubtitle: "EDPs, attars, body mists and gift sets from Arabian, Indian and designer houses. Tap any bottle to see how it sprays, then pay when it arrives.",
    announcement: "Free shipping above ₹999 · Cash on Delivery across India · Use WELCOME10 for 10% off",
  },
  ai: {
    autoSeo: true,
    autoAltText: true,
    autoReviewModeration: false,
    codRiskScoring: true,
    concierge: true,
  },
};

function merge(base, over) {
  const out = { ...base };
  for (const k of Object.keys(over || {})) {
    out[k] = over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) ? merge(base[k] || {}, over[k]) : over[k];
  }
  return out;
}

/** All settings merged over defaults. Cached per request. */
const loadSettings = unstable_cache(
  async () => {
    // Only the known public groups — secret:* rows (API keys) must never reach getSettings(),
    // whose result is passed to client components such as the storefront header.
    const rows = await db.setting.findMany({ where: { key: { in: Object.keys(DEFAULT_SETTINGS) } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },
  ["settings"],
  { tags: ["settings"], revalidate: 300 }
);

export const getSettings = cache(async () => {
  try {
    return merge(DEFAULT_SETTINGS, await loadSettings());
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function saveSettingGroup(key, value) {
  if (!(key in DEFAULT_SETTINGS)) throw new Error(`Unknown settings group: ${key}`);
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}
