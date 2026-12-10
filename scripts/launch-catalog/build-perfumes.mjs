// node scripts/launch-catalog/build-perfumes.mjs > rows.json
// Rows for POST /api/admin/import (run the upload with --update):
//  - every existing product: clean name, tags without the old "aura" brand, SEO title/description
//  - draft products (placeholder art): published, with an AI image file <SKU>.png to upload
//  - four new Mistora Select products (also with <SKU>.png)
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";
import { CLEAN_NAMES, NEW_PERFUMES } from "./perfumes.mjs";

const db = new PrismaClient();
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
const seoTitle = (name) => cut(name, 65); // the site appends " | Mistora"
const seoDesc = (short, name) => cut(`${short || name} Buy online at Mistora with Cash on Delivery across India.`, 160);

// LIVE_SKUS=file.json (array of SKUs already on the target site): every other product is written as a
// full row (all fields) so the import creates it there. Without LIVE_SKUS, DRAFT products are the new ones.
const liveSkus = process.env.LIVE_SKUS ? new Set(JSON.parse(fs.readFileSync(process.env.LIVE_SKUS, "utf8"))) : null;
const EXT = process.env.IMAGE_EXT || "png";

const products = await db.product.findMany({
  orderBy: { sku: "asc" },
  include: { brand: { select: { name: true } }, category: { select: { slug: true } } },
});
await db.$disconnect();

const list = (a) => (a?.length ? a.join("|") : undefined);
const yn = (b) => (b ? "yes" : "no");
function fullRow(p) {
  return {
    brand: p.brand?.name, category: p.category?.slug, gender: p.gender, modelNumber: p.modelNumber || undefined,
    price: p.price, mrp: p.mrp ?? undefined, stock: p.stock, lowStockAt: p.lowStockAt, codAvailable: yn(p.codAvailable),
    isFeatured: yn(p.isFeatured), isNewArrival: yn(p.isNewArrival), isBestSeller: yn(p.isBestSeller),
    concentration: p.concentration || undefined, format: p.format || undefined, family: p.family || undefined,
    volumeMl: p.volumeMl ?? undefined, bottleShape: p.bottleShape || undefined, bottleColor: p.bottleColor || undefined,
    longevity: p.longevity || undefined, sillage: p.sillage || undefined, season: p.season || undefined, origin: p.origin || undefined,
    notesTop: list(p.notesTop), notesHeart: list(p.notesHeart), notesBase: list(p.notesBase),
    occasions: list(p.occasions), traits: list(p.traits), highlights: list(p.highlights),
    shelfLife: p.shelfLife || undefined, weightGrams: p.weightGrams ?? undefined,
    shortDescription: p.shortDescription || undefined, description: p.description || undefined,
  };
}

const newSkus = new Set(NEW_PERFUMES.map((n) => n.sku));
const rows = products.filter((p) => !newSkus.has(p.sku)).map((p) => {
  const name = CLEAN_NAMES[p.sku] || p.name;
  const tags = [...new Set(p.tags.map((t) => t.replace(/\baura\b/gi, "mistora")))];
  const row = { sku: p.sku, name, tags: tags.join("|"), seoTitle: seoTitle(name), seoDesc: seoDesc(p.shortDescription, name) };
  const missing = liveSkus ? !liveSkus.has(p.sku) : p.status === "DRAFT";
  if (missing) Object.assign(row, liveSkus ? fullRow(p) : {}, { status: "ACTIVE", aiImages: "yes", _imageFiles: [`${p.sku}.${EXT}`], _draft: true });
  return row;
});

for (const n of NEW_PERFUMES) {
  const label = n.name.replace(/^Mistora Select /, "");
  const description = [
    `<p><strong>${n.name.replace(/ \d+(ml|g)\b.*$/, "")}</strong> opens with ${n.notesTop.join(", ").toLowerCase()}, then settles into a heart of ${n.notesHeart.join(", ").toLowerCase()}. ${n.notesBase.join(", ")} keep${n.notesBase.length > 1 ? "" : "s"} it warm and close as it dries down.</p>`,
    `<p>${n.body} Cash on Delivery is available across India.</p>`,
    `<ul><li>Concentration: ${n.concentration}</li><li>Longevity: ${n.longevity} · Projection: ${n.sillage}</li><li>Best season: ${n.season}</li><li>Size: ${n.volumeMl} ${n.format === "Solid Perfume" ? "g" : "ml"}</li></ul>`,
  ].join("");
  rows.push({
    sku: n.sku, name: n.name, brand: n.brand, category: n.category, gender: n.gender, status: "ACTIVE",
    price: n.price, mrp: n.mrp, stock: n.stock, codAvailable: "yes", isNewArrival: "yes",
    concentration: n.concentration, format: n.format, family: n.family, volumeMl: n.volumeMl, bottleShape: n.bottleShape, bottleColor: n.bottleColor,
    longevity: n.longevity, sillage: n.sillage, season: n.season, origin: n.origin,
    notesTop: n.notesTop.join("|"), notesHeart: n.notesHeart.join("|"), notesBase: n.notesBase.join("|"),
    occasions: n.occasions.join("|"), traits: n.traits.join("|"),
    shortDescription: n.shortDescription, description,
    highlights: [`${n.longevity} longevity · ${n.sillage.toLowerCase()} projection`, `${n.family}: ${n.notesHeart.join(", ").toLowerCase()}`, `Best for ${n.occasions.join(" and ").toLowerCase()}`, `${n.volumeMl} ${n.format === "Solid Perfume" ? "g" : "ml"} ${n.format.toLowerCase()}${n.traits.length ? ` · ${n.traits.join(", ").toLowerCase()}` : ""}`].join("|"),
    tags: ["mistora select", n.family.toLowerCase(), n.format.toLowerCase(), n.concentration.toLowerCase(), n.gender === "MEN" ? "perfume for men" : n.gender === "WOMEN" ? "perfume for women" : "unisex perfume", ...n.notesBase.map((x) => x.toLowerCase())].join("|"),
    seoTitle: seoTitle(n.name), seoDesc: seoDesc(n.shortDescription, n.name),
    aiImages: "yes", _imageFiles: [`${n.sku}.${EXT}`], _new: true, _label: label,
  });
}

process.stdout.write(JSON.stringify(rows, null, 1));
