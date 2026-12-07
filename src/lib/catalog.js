import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";

// Hot storefront queries are cached in the Next data cache (shared per pod) and
// invalidated by revalidateTag("catalog") whenever admin changes products.
const cached = (fn, key, revalidate = 120) => unstable_cache(fn, [key], { tags: ["catalog"], revalidate });
import { db } from "./db";

/** Fields every product card needs. */
export const cardSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  mrp: true,
  stock: true,
  gender: true,
  isNewArrival: true,
  isBestSeller: true,
  ratingAvg: true,
  ratingCount: true,
  concentration: true,
  format: true,
  family: true,
  volumeMl: true,
  bottleColor: true,
  bottleShape: true,
  brand: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true, blurData: true }, orderBy: { position: "asc" }, take: 2 },
};

export const SORTS = {
  featured: [{ isFeatured: "desc" }, { soldCount: "desc" }, { createdAt: "desc" }],
  newest: [{ createdAt: "desc" }],
  "price-asc": [{ price: "asc" }],
  "price-desc": [{ price: "desc" }],
  popular: [{ soldCount: "desc" }, { viewCount: "desc" }],
  rating: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
};

const list = (v) => (v ? String(v).split(",").filter(Boolean) : []);

/**
 * Build a Prisma where-clause from URL search params.
 * Supported: q, brand, category, collection, gender, format, concentration, family, longevity, sillage,
 * season, origin, occasion, trait, min, max, size (ml band e.g. "31-60"), inStock, sale, new
 */
export function buildWhere(sp = {}) {
  const where = { status: "ACTIVE" };
  const and = [];
  if (sp.q) {
    const q = String(sp.q).trim();
    const tq = q ? q[0].toUpperCase() + q.slice(1).toLowerCase() : q;
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { modelNumber: { contains: q, mode: "insensitive" } },
        { family: { contains: q, mode: "insensitive" } },
        { notesTop: { has: tq } },
        { notesHeart: { has: tq } },
        { notesBase: { has: tq } },
        { sku: { contains: q, mode: "insensitive" } },
        { brand: { name: { contains: q, mode: "insensitive" } } },
        { tags: { has: q.toLowerCase() } },
      ],
    });
  }
  const brands = list(sp.brand);
  if (brands.length) where.brand = { slug: { in: brands } };
  const cats = list(sp.category);
  // a parent category (e.g. "Perfumes", "Attars & Oils") also matches its sub-categories
  if (cats.length) where.category = { OR: [{ slug: { in: cats } }, { parent: { slug: { in: cats } } }] };
  if (sp.collection) where.collections = { some: { collection: { slug: sp.collection } } };
  const genders = list(sp.gender).map((g) => g.toUpperCase());
  if (genders.length) where.gender = { in: genders };
  for (const f of ["format", "concentration", "family", "longevity", "sillage", "season", "origin", "bottleShape"]) {
    const vals = list(sp[f]);
    if (vals.length) where[f] = { in: vals };
  }
  const occ = list(sp.occasion);
  if (occ.length) where.occasions = { hasSome: occ };
  const traits = list(sp.trait);
  if (traits.length) where.traits = { hasSome: traits };
  if (sp.min || sp.max) where.price = { ...(sp.min && { gte: Number(sp.min) }), ...(sp.max && { lte: Number(sp.max) }) };
  if (sp.size) {
    const [a, b] = String(sp.size).split("-").map(Number);
    where.volumeMl = { ...(Number.isFinite(a) && a > 0 && { gte: a }), ...(Number.isFinite(b) && b > 0 && { lte: b }) };
  }
  if (sp.inStock === "1") where.stock = { gt: 0 };
  if (sp.new === "1") where.isNewArrival = true;
  if (sp.sale === "1") and.push({ mrp: { gt: db.product.fields.price } });
  if (and.length) where.AND = and;
  return where;
}

export const searchProducts = (sp = {}, opts = {}) => cachedSearch(JSON.stringify(sp), opts.perPage ?? 24);
const cachedSearch = cached((spJson, perPage) => searchProductsUncached(JSON.parse(spJson), { perPage }), "search");

async function searchProductsUncached(sp = {}, { perPage = 24 } = {}) {
  const page = Math.max(1, Number(sp.page) || 1);
  const where = buildWhere(sp);
  const orderBy = SORTS[sp.sort] || SORTS.featured;
  const [items, total] = await Promise.all([
    db.product.findMany({ where, orderBy, select: cardSelect, skip: (page - 1) * perPage, take: perPage }),
    db.product.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

/** Facet values with counts for the filter sidebar (scoped to ACTIVE products). */
const FACET_FIELDS = ["format", "concentration", "family", "longevity", "sillage", "season", "origin"];

/** Count values inside a String[] column (occasions / traits) for ACTIVE products. */
async function arrayFacet(column) {
  const rows = await db.$queryRawUnsafe(
    `SELECT v AS value, COUNT(*)::int AS count FROM "Product", unnest("${column}") AS v WHERE status = 'ACTIVE' GROUP BY v ORDER BY count DESC, v ASC LIMIT 30`
  );
  return rows.map((r) => ({ value: r.value, label: r.value, count: Number(r.count) }));
}

/** Facet values with counts for the filter sidebar (scoped to ACTIVE products). */
export const getFacets = cache(cached(async () => {
  const base = { status: "ACTIVE" };
  const group = (by) =>
    db.product.groupBy({ by: [by], where: { ...base, [by]: { not: null } }, _count: { _all: true }, orderBy: { [by]: "asc" } });
  const [brands, categories, gender, range, occasion, trait, ...grouped] = await Promise.all([
    db.brand.findMany({
      where: { products: { some: base } },
      select: { name: true, slug: true, _count: { select: { products: { where: base } } } },
      orderBy: { name: "asc" },
    }),
    db.category.findMany({
      where: { products: { some: base } },
      select: { name: true, slug: true, _count: { select: { products: { where: base } } } },
      orderBy: { sortOrder: "asc" },
    }),
    db.product.groupBy({ by: ["gender"], where: base, _count: { _all: true } }),
    db.product.aggregate({ where: base, _min: { price: true }, _max: { price: true } }),
    arrayFacet("occasions"),
    arrayFacet("traits"),
    ...FACET_FIELDS.map(group),
  ]);
  const flat = (rows, key) => rows.map((r) => ({ value: r[key], label: r[key], count: r._count._all }));
  const out = {
    brand: brands.map((b) => ({ value: b.slug, label: b.name, count: b._count.products })),
    category: categories.map((c) => ({ value: c.slug, label: c.name, count: c._count.products })),
    gender: gender.map((g) => ({ value: g.gender.toLowerCase(), label: g.gender[0] + g.gender.slice(1).toLowerCase(), count: g._count._all })),
    occasion,
    trait,
    price: { min: range._min.price ?? 0, max: range._max.price ?? 0 },
  };
  FACET_FIELDS.forEach((f, i) => (out[f] = flat(grouped[i], f)));
  return out;
}, "facets", 300));

export const getProductBySlug = cache(async (slug) =>
  db.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      brand: true,
      category: true,
      images: { orderBy: { position: "asc" } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  })
);

export async function getRelated(product, take = 8) {
  return db.product.findMany({
    where: {
      status: "ACTIVE",
      id: { not: product.id },
      OR: [{ brandId: product.brandId }, { categoryId: product.categoryId ?? undefined }, { gender: product.gender }],
    },
    orderBy: [{ soldCount: "desc" }],
    select: cardSelect,
    take,
  });
}

export const getHomeData = cache(cached(async () => {
  const active = { status: "ACTIVE" };
  const [featured, newArrivals, bestSellers, brands, categories, collections, heroProducts] = await Promise.all([
    db.product.findMany({ where: { ...active, isFeatured: true }, select: cardSelect, take: 8, orderBy: { updatedAt: "desc" } }),
    db.product.findMany({ where: active, select: cardSelect, take: 10, orderBy: { createdAt: "desc" } }),
    db.product.findMany({ where: active, select: cardSelect, take: 8, orderBy: [{ isBestSeller: "desc" }, { soldCount: "desc" }] }),
    db.brand.findMany({ where: { products: { some: active } }, orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { name: "asc" }], take: 24 }),
    db.category.findMany({ where: { parentId: null }, orderBy: { sortOrder: "asc" }, take: 8 }),
    db.collection.findMany({ where: { isActive: true, showOnHome: true }, orderBy: { sortOrder: "asc" }, take: 6 }),
    db.product.findMany({ where: { ...active, isFeatured: true }, select: cardSelect, take: 4, orderBy: { price: "desc" } }),
  ]);
  return { featured, newArrivals, bestSellers, brands, categories, collections, heroProducts };
}, "home"));
