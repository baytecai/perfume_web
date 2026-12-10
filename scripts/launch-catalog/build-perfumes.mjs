// node scripts/launch-catalog/build-perfumes.mjs > rows.json
// Rows for POST /api/admin/import (run the upload with --update):
//  - every existing product: clean name, tags without the old "aura" brand, SEO title/description
//  - draft products (placeholder art): published, with an AI image file <SKU>.png to upload
//  - four new Mistora Select products (also with <SKU>.png)
import { PrismaClient } from "@prisma/client";
import { CLEAN_NAMES, NEW_PERFUMES } from "./perfumes.mjs";

const db = new PrismaClient();
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
const seoTitle = (name) => cut(`${name} | Mistora`, 70);
const seoDesc = (short, name) => cut(`${short || name} Buy online at Mistora with Cash on Delivery across India.`, 160);

const products = await db.product.findMany({ orderBy: { sku: "asc" }, select: { sku: true, name: true, status: true, shortDescription: true, tags: true } });
await db.$disconnect();

const rows = products.map((p) => {
  const name = CLEAN_NAMES[p.sku] || p.name;
  const tags = [...new Set(p.tags.map((t) => t.replace(/\baura\b/gi, "mistora")))];
  const row = { sku: p.sku, name, tags: tags.join("|"), seoTitle: seoTitle(name), seoDesc: seoDesc(p.shortDescription, name) };
  if (p.status === "DRAFT") Object.assign(row, { status: "ACTIVE", aiImages: "yes", _imageFiles: [`${p.sku}.png`], _draft: true });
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
    aiImages: "yes", _imageFiles: [`${n.sku}.png`], _new: true, _label: label,
  });
}

process.stdout.write(JSON.stringify(rows, null, 1));
