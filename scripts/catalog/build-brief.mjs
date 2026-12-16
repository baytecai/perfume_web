// Builds the Gemini image brief (.docx) and the product sheet (.csv) from mistora-catalog.mjs.
//   node scripts/catalog/build-brief.mjs [outDir]      (default: media/gemini)
// The docx library is not a project dependency: run with NODE_PATH pointing at a folder that has it.
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { CATALOG, LOOK, RESHOOT, CATEGORY_TILES } from "./mistora-catalog.mjs";

const require = createRequire(import.meta.url);
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle, PageBreak, AlignmentType } = require(
  require.resolve("docx", { paths: [process.env.DOCX_PATH || process.cwd()] })
);

const OUT = path.resolve(process.argv[2] || "media/gemini");
const PER_BATCH = 4;

const P = ([slug, name, category, format, concentration, gender, family, ml, price, mrp, shape, colour, longevity, sillage, season, occasions, top, heart, base, look, tint, scene, flags]) => ({
  slug, name, category, format, concentration, gender, family, ml, price, mrp, shape, colour, longevity, sillage, season, occasions, top, heart, base, look, tint, scene, flags,
});
const products = CATALOG.map(P);

const forWhom = (g) => (g === "MEN" ? "for Men" : g === "WOMEN" ? "for Women" : "Unisex");
const unit = (p) => (p.format === "Solid Perfume" ? "g" : "ml");
const KIND = {
  "Spray Bottle": (p) => (p.concentration === "Parfum / Extrait" ? "Extrait de Parfum" : p.concentration),
  Attar: () => "Attar",
  "Roll-on": () => "Perfume Oil Roll-on",
  "Body Mist": () => "Body Mist",
  Deodorant: () => "Deodorant Body Spray",
  "Pocket Spray": () => "Pocket Perfume",
  "Hair Mist": () => "Hair Mist",
  "Solid Perfume": () => "Solid Perfume",
};
const title = (p) => {
  if (p.format === "Gift Set" || p.format === "Miniature" || p.format === "Room & Car") return `Mistora ${p.name}`;
  return `Mistora ${p.name} ${KIND[p.format](p)} ${p.ml}${unit(p)} ${forWhom(p.gender)}`;
};
const what = (p) =>
  p.format === "Gift Set" || p.format === "Miniature" ? p.name.toLowerCase() : p.format === "Room & Car" ? p.name.toLowerCase() : `${KIND[p.format](p).toLowerCase()} (${p.ml} ${unit(p)})`;

const RULES =
  "Photorealistic, high-end luxury perfume brand photography, as if shot on a medium-format camera with a 100 mm macro lens. " +
  "Real glass physics: correct refraction, reflections and caustics; liquid level about 85% full; cap, collar and nozzle perfectly symmetrical and straight. " +
  "Absolutely NO text, letters, numbers, logos, labels, brand names or watermarks anywhere in the image. No people, no hands. " +
  "Portrait orientation, aspect ratio 4:5.";

const packshot = (p) =>
  `Ultra-realistic e-commerce product photo of the Mistora "${p.name}" ${what(p)}. The product is ${LOOK[p.look]}. Colour: ${p.tint}. ` +
  `Front three-quarter view, product centred and filling about 60% of the frame, standing on a glossy surface with a soft reflection, ` +
  `seamless warm ivory studio background, soft diffused key light from the left, subtle rim light, crisp focus on the whole product. ${RULES}`;

const lifestyle = (p) =>
  `Luxury editorial campaign photo of the same Mistora "${p.name}" ${what(p)}: ${LOOK[p.look]}, colour ${p.tint}. ` +
  `Styled scene: ${p.scene}. The product is the clear hero in sharp focus, props softly out of focus, shallow depth of field, ` +
  `rich natural light and colours that match the fragrance (${p.family.toLowerCase()}; notes of ${[...p.top, ...p.heart, ...p.base].join(", ").toLowerCase()}). ${RULES}`;

const reshootPackshot = ([, name, look, tint]) =>
  `Ultra-realistic e-commerce product photo of the Mistora "${name}" eau de parfum (100 ml). The product is ${LOOK[look]}. Colour: ${tint}. ` +
  `Front three-quarter view, product centred and filling about 60% of the frame, standing on a glossy surface with a soft reflection, seamless warm ivory studio background, soft diffused key light from the left, subtle rim light. ${RULES}`;
const reshootLifestyle = ([, name, look, tint, scene]) =>
  `Luxury editorial campaign photo of the same Mistora "${name}" eau de parfum: ${LOOK[look]}, colour ${tint}. Styled scene: ${scene}. Product in sharp focus, shallow depth of field. ${RULES}`;
const tile = ([, cat, subject]) =>
  `Luxury product category photo for the "${cat}" section of the Mistora perfume store: ${subject}. Clean warm ivory and soft gold set, soft diffused light, product in sharp focus. ` +
  RULES.replace("Portrait orientation, aspect ratio 4:5.", "Square image, aspect ratio 1:1.");

// ── docx helpers ─────────────────────────────────────────────────────────
const FONT = "Calibri";
const t = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size || 21, bold: o.bold, italics: o.italics, color: o.color });
const para = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [t(runs, o)], spacing: { after: o.after ?? 120 }, alignment: o.align, bullet: o.bullet ? { level: 0 } : undefined, heading: o.heading });
const H1 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s, font: FONT, bold: true, size: 34, color: "8A1A52" })], spacing: { before: 240, after: 160 } });
const H2 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: s, font: FONT, bold: true, size: 26, color: "3B0F4A" })], spacing: { before: 200, after: 100 } });
const border = { style: BorderStyle.SINGLE, size: 4, color: "D9C7D3" };
const cell = (text, o = {}) =>
  new TableCell({
    children: [new Paragraph({ children: [t(String(text), { bold: o.bold, size: o.size || 18 })] })],
    shading: o.fill ? { type: ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
    width: o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
  });
const table = (rows, widths) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
    rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, children: r.map((c, j) => cell(c, { bold: i === 0, fill: i === 0 ? "F6E7EF" : undefined, w: widths?.[j] })) })),
  });
const promptBox = (code, label, text) => [
  para([t(`${code}  `, { bold: true, color: "D81B72", size: 22 }), t(label, { bold: true, size: 22 })], { after: 60 }),
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: border, bottom: border, left: { style: BorderStyle.SINGLE, size: 18, color: "D81B72" }, right: border, insideHorizontal: border, insideVertical: border },
    rows: [new TableRow({ children: [new TableCell({ children: [para(text, { size: 19, after: 0 })], shading: { type: ShadingType.CLEAR, color: "auto", fill: "FBF6F9" }, margins: { top: 100, bottom: 100, left: 140, right: 140 } })] })],
  }),
  para("", { after: 120 }),
];

const MASTER =
  "You are the in-house product photographer for MISTORA, a premium Indian perfume house (mistoraperfume.com). " +
  "I will send you image prompts one at a time. For EVERY prompt: generate exactly ONE photorealistic image that follows the prompt exactly; " +
  "keep the Mistora bottle designs exactly as described (same bottle family across products); use portrait 4:5 unless the prompt says square 1:1; " +
  "never add any text, letters, numbers, logos, labels, brand names or watermarks; never show people or hands; " +
  "never copy the look of any existing designer perfume brand. Do not ask questions or write long explanations: reply with the image and its code (for example B01-1A) only. " +
  "Reply OK if you understand, then wait for the first prompt.";

// ── build ────────────────────────────────────────────────────────────────
const batches = [];
for (let i = 0; i < products.length; i += PER_BATCH) batches.push(products.slice(i, i + PER_BATCH));
const code = (b, i, kind) => `B${String(b).padStart(2, "0")}-${i}${kind}`;

const kids = [];
kids.push(
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600, after: 120 }, children: [new TextRun({ text: "MISTORA", font: FONT, bold: true, size: 64, color: "3B0F4A" })] }),
  para([t("Product Image Brief for Gemini", { size: 32, bold: true, color: "D81B72" })], { align: AlignmentType.CENTER, after: 60 }),
  para([t(`${products.length} new products · ${RESHOOT.length} re-shoots · ${CATEGORY_TILES.length} category tiles · ${products.length * 2 + RESHOOT.length * 2 + CATEGORY_TILES.length} images in ${batches.length + 2} batches`, { size: 22, color: "6B5B66" })], { align: AlignmentType.CENTER, after: 400 }),

  H1("1. How to use this document"),
  para("1. Open a NEW Gemini chat for each batch (fresh chats keep quality high)."),
  para("2. Paste the MASTER INSTRUCTION below as the first message. Wait for Gemini to reply OK."),
  para("3. Paste the prompts of that batch one by one, in order (B01-1A, B01-1B, B01-2A …). One prompt = one image."),
  para("4. If an image has text, a logo, a broken cap/nozzle, a hand, or looks fake: reply \"Regenerate, no text and realistic glass\" and keep the better one."),
  para("5. Download each final image IN ORDER into a folder named after the batch, e.g. Downloads\\Mistora\\B01. Keep the original PNG (do not screenshot)."),
  para("6. Send the batch folders back (Drive/zip). The images are matched to products by batch and order, then the Gemini sparkle is removed and everything is uploaded to the store in one go."),

  H2("MASTER INSTRUCTION (paste first in every new chat)"),
  ...promptBox("START", "Master instruction", MASTER),

  H1("2. Mistora look and feel"),
  para("Every product belongs to one family. Gemini must keep these bottle designs identical across products; only the liquid colour and the scene change."),
  table(
    [["Product type", "Mistora design"], ...Object.entries({
      "Eau de Parfum": LOOK.edp, "Eau de Toilette": LOOK.edt, "Parfum & Extrait": LOOK.extrait, "Eau de Cologne": LOOK.cologne, Attar: LOOK.attar, "Roll-on": LOOK.rollon,
      "Body Mist": LOOK.mist, Deodorant: LOOK.deo, "Gift Set": LOOK.gift, "Pocket spray": LOOK.travel, "Discovery set": LOOK.discovery, "Hair Mist": LOOK.hair,
      "Solid Perfume": LOOK.solid, "Reed diffuser": LOOK.diffuser, "Car freshener": LOOK.car,
    })],
    [24, 76]
  ),
  para("", { after: 80 }),
  para([t("Two images per product:", { bold: true })], { after: 60 }),
  para([t("A — Packshot: ", { bold: true }), t("product alone on a warm ivory studio background (main listing photo; all products must look uniform in the shop grid).")], { bullet: true }),
  para([t("B — Lifestyle: ", { bold: true }), t("the same product in a styled scene that shows its notes and mood (second photo on the product page).")], { bullet: true }),
  para([t("Never: ", { bold: true }), t("text, logos, labels, watermarks, people, hands, designer-brand look-alikes, cartoon or 3D-render look.")], { bullet: true }),

  H1("3. Full product list"),
  table(
    [["Code", "Product", "Category", "Size", "Price ₹ (MRP)"], ...batches.flatMap((b, bi) => b.map((p, i) => [`B${String(bi + 1).padStart(2, "0")}-${i + 1}`, title(p), p.category, `${p.ml} ${unit(p)}`, `${p.price} (${p.mrp})`]))],
    [11, 47, 17, 9, 16]
  ),
  new Paragraph({ children: [new PageBreak()] })
);

batches.forEach((b, bi) => {
  const n = bi + 1;
  kids.push(H1(`Batch B${String(n).padStart(2, "0")} — ${[...new Set(b.map((p) => p.category))].join(" / ")}`));
  kids.push(para(`New Gemini chat → paste the MASTER INSTRUCTION → then these ${b.length * 2} prompts in order. Save to folder B${String(n).padStart(2, "0")}.`, { italics: true, color: "6B5B66" }));
  kids.push(
    table(
      [["Code", "Product", "Type", "Notes (top / heart / base)", "For"], ...b.map((p, i) => [`B${String(n).padStart(2, "0")}-${i + 1}`, `Mistora ${p.name}`, `${p.format}, ${p.ml} ${unit(p)}`, `${p.top.join(", ")} / ${p.heart.join(", ")} / ${p.base.join(", ")}`, forWhom(p.gender).replace("for ", "")])],
      [11, 22, 20, 37, 10]
    ),
    para("", { after: 100 })
  );
  b.forEach((p, i) => {
    kids.push(...promptBox(code(n, i + 1, "A"), `${p.name} — packshot`, packshot(p)));
    kids.push(...promptBox(code(n, i + 1, "B"), `${p.name} — lifestyle`, lifestyle(p)));
  });
  kids.push(new Paragraph({ children: [new PageBreak()] }));
});

const rb = batches.length + 1;
kids.push(H1(`Batch B${rb} — Re-shoot: existing inspired-by perfumes`), para(`These products are live with stand-in photos. Save to folder B${rb}.`, { italics: true, color: "6B5B66" }));
RESHOOT.forEach((r, i) => {
  kids.push(...promptBox(code(rb, i + 1, "A"), `${r[1]} — packshot`, reshootPackshot(r)));
  kids.push(...promptBox(code(rb, i + 1, "B"), `${r[1]} — lifestyle`, reshootLifestyle(r)));
});
kids.push(new Paragraph({ children: [new PageBreak()] }));
const tb = rb + 1;
kids.push(H1(`Batch B${tb} — Category tiles (square 1:1)`), para(`Shop-by-category images. Save to folder B${tb}.`, { italics: true, color: "6B5B66" }));
CATEGORY_TILES.forEach((c, i) => kids.push(...promptBox(`B${tb}-${i + 1}`, `${c[1]} — category tile`, tile(c))));

const doc = new Document({ creator: "Mistora", title: "Mistora — Gemini image brief", sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } }, children: kids }] });

// ── CSV (admin bulk-import format) ───────────────────────────────────────
const cols = ["name", "brand", "sku", "category", "gender", "status", "price", "mrp", "stock", "lowStockAt", "codAvailable", "shortDescription", "description", "highlights", "tags", "seoTitle", "seoDesc", "concentration", "format", "family", "volumeMl", "bottleShape", "bottleColor", "longevity", "sillage", "season", "origin", "notesTop", "notesHeart", "notesBase", "occasions", "traits", "shelfLife", "images", "isFeatured", "isNewArrival", "isBestSeller", "imageBatch"];
const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const HOURS = { Short: "2-3 hours", Medium: "4-6 hours", Long: "6-8 hours", "Very Long": "10-12 hours" };
const rows = products.map((p, idx) => {
  const notes = (a) => a.join(", ").toLowerCase();
  const short = `${p.family} ${KIND[p.format] ? KIND[p.format](p).toLowerCase() : "fragrance"} with ${notes(p.top)}, ${notes(p.heart)} and ${notes(p.base)}. Lasts ${HOURS[p.longevity]}.`;
  const desc = `<p><strong>${title(p)}</strong> opens with ${notes(p.top)}, settles into a heart of ${notes(p.heart)} and dries down to ${notes(p.base)}.</p><ul><li>Longevity: ${HOURS[p.longevity]}</li><li>Projection: ${p.sillage.toLowerCase()}</li><li>Best for: ${p.occasions.join(", ")}</li><li>Season: ${p.season}</li></ul>`;
  const traits = p.concentration === "Perfume Oil" ? "Alcohol-free|Long lasting|Skin friendly" : p.format === "Pocket Spray" || p.format === "Miniature" ? "Travel friendly|Long lasting" : "Long lasting|Skin friendly";
  const b = Math.floor(idx / PER_BATCH) + 1;
  return {
    name: title(p), brand: "Mistora", sku: `MS-CAT-${201 + idx}`, category: p.category, gender: p.gender === "UNISEX" ? "Unisex" : p.gender === "MEN" ? "Men" : "Women", status: "DRAFT",
    price: p.price, mrp: p.mrp, stock: 25, lowStockAt: 5, codAvailable: "yes", shortDescription: short, description: desc,
    highlights: [`Lasts ${HOURS[p.longevity]}`, `${p.family} notes of ${p.heart.join(" & ")}`, `Perfect for ${p.occasions[0]}`].join("|"),
    tags: ["mistora", p.family.toLowerCase(), `${p.format.toLowerCase()} ${forWhom(p.gender).toLowerCase()}`, `${p.name.toLowerCase()}`].join("|"),
    seoTitle: title(p), seoDesc: `Shop ${title(p)}: ${notes(p.top)}, ${notes(p.heart)}, ${notes(p.base)}. Cash on Delivery across India.`,
    concentration: p.concentration, format: p.format, family: p.family, volumeMl: p.format === "Solid Perfume" ? "" : p.ml, bottleShape: p.shape, bottleColor: p.colour,
    longevity: p.longevity, sillage: p.sillage, season: p.season, origin: /Attar|Roll-on/.test(p.format) ? "Arabian" : "Indian",
    notesTop: p.top.join("|"), notesHeart: p.heart.join("|"), notesBase: p.base.join("|"), occasions: p.occasions.join("|"), traits, shelfLife: "36 months", images: "",
    isFeatured: p.flags.includes("f") ? "yes" : "no", isNewArrival: p.flags.includes("n") ? "yes" : "no", isBestSeller: p.flags.includes("b") ? "yes" : "no",
    imageBatch: `B${String(b).padStart(2, "0")}-${(idx % PER_BATCH) + 1}`,
  };
});
const csv = "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\r\n");

await mkdir(OUT, { recursive: true });
await writeFile(path.join(OUT, "Mistora-Gemini-Image-Brief.docx"), await Packer.toBuffer(doc));
await writeFile(path.join(OUT, "Mistora-Product-Catalogue.csv"), csv);
console.log(`✓ ${products.length} products, ${batches.length + 2} batches →`, OUT);
