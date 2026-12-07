// Bulk media workflow for real product photos, spray videos and cinematic banners.
//
//   node scripts/media.mjs prompts   → writes media/PROMPTS.md (one folder + AI prompt per product)
//   node scripts/media.mjs import    → uploads everything found under media/ and links it in the DB
//
// Folder layout (create only what you have; anything missing is skipped):
//   media/products/<product-slug>/1.jpg, 2.jpg …   photos (sorted by name; REPLACES that product's photos)
//   media/products/<product-slug>/spray.mp4         spray clip played on the product page
//   media/products/<product-slug>/nozzle.txt        optional "x,y" (% of the cover photo) for the mist effect
//   media/banners/<NN>-<name>/desktop.jpg           16:9 photo (also the video poster)
//   media/banners/<NN>-<name>/mobile.jpg            optional 9:16 photo for phones
//   media/banners/<NN>-<name>/video.mp4             optional background video
//   media/banners/<NN>-<name>/banner.json           {"title":"…","subtitle":"…","cta":"Shop now","href":"/perfumes"}
//   media/categories/<category-slug>.jpg            category tile image
//   media/brands/<brand-slug>.png                   brand logo
//
// Works against DATABASE_URL and UPLOAD_DIR from .env (use the same values as the running site).
import "dotenv/config";
import { readdir, readFile, mkdir, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const ROOT = path.resolve("media");
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
const IMG = /\.(jpe?g|png|webp|avif)$/i;
const VID = /\.(mp4|webm|mov)$/i;

const exists = (p) => stat(p).then(() => true, () => false);
const list = async (p) => ((await exists(p)) ? (await readdir(p)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : []);

async function saveImage(file, folder, max = 1600) {
  const buf = await readFile(file);
  const dir = path.join(UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });
  const name = `${crypto.randomBytes(10).toString("hex")}.webp`;
  const { data, info } = await sharp(buf).rotate().resize({ width: max, height: max, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
  await writeFile(path.join(dir, name), data);
  const tiny = await sharp(buf).rotate().resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
  return { url: `/uploads/${folder}/${name}`, width: info.width, height: info.height, blurData: `data:image/webp;base64,${tiny.toString("base64")}` };
}

async function saveVideo(file, folder) {
  const buf = await readFile(file);
  const ok = buf.toString("ascii", 4, 8) === "ftyp" || (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3);
  if (!ok) throw new Error(`${path.basename(file)} is not an MP4/WebM video`);
  if (buf.length > 40 * 1024 * 1024) console.warn(`  ! ${path.basename(file)} is ${(buf.length / 1048576).toFixed(1)} MB. Compress to under 15 MB for fast loading.`);
  const ext = buf.toString("ascii", 4, 8) === "ftyp" ? "mp4" : "webm";
  const dir = path.join(UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });
  const name = `${crypto.randomBytes(10).toString("hex")}.${ext}`;
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${folder}/${name}`;
}

async function importProducts() {
  const base = path.join(ROOT, "products");
  let n = 0;
  for (const slug of await list(base)) {
    const dir = path.join(base, slug);
    if (!(await stat(dir)).isDirectory()) continue;
    const p = await db.product.findUnique({ where: { slug }, include: { brand: true } });
    if (!p) {
      console.warn(`  ? no product with slug "${slug}" (see media/PROMPTS.md for the exact folder names)`);
      continue;
    }
    const files = await list(dir);
    const photos = files.filter((f) => IMG.test(f));
    const clip = files.find((f) => /^spray\./i.test(f) && VID.test(f));
    const data = {};
    if (photos.length) {
      const saved = [];
      for (const f of photos) saved.push(await saveImage(path.join(dir, f), "products"));
      await db.productImage.deleteMany({ where: { productId: p.id } });
      await db.productImage.createMany({
        data: saved.map((s, i) => ({ ...s, productId: p.id, position: i, alt: `${p.brand.name} ${p.name}${i ? ` photo ${i + 1}` : ""}` })),
      });
    }
    if (clip) data.sprayVideo = await saveVideo(path.join(dir, clip), "videos");
    if (files.includes("nozzle.txt")) {
      const v = (await readFile(path.join(dir, "nozzle.txt"), "utf8")).trim();
      if (/^\d{1,3},\d{1,3}$/.test(v)) data.sprayOrigin = v;
    }
    if (Object.keys(data).length) await db.product.update({ where: { id: p.id }, data });
    console.log(`  ✓ ${slug}: ${photos.length} photo(s)${clip ? " + spray video" : ""}`);
    n++;
  }
  return n;
}

async function importBanners() {
  const base = path.join(ROOT, "banners");
  let n = 0;
  for (const name of await list(base)) {
    const dir = path.join(base, name);
    if (!(await stat(dir)).isDirectory()) continue;
    const files = await list(dir);
    const meta = files.includes("banner.json") ? JSON.parse(await readFile(path.join(dir, "banner.json"), "utf8")) : {};
    const desktop = files.find((f) => /^desktop\./i.test(f) && IMG.test(f));
    const mobile = files.find((f) => /^mobile\./i.test(f) && IMG.test(f));
    const video = files.find((f) => /^video\./i.test(f) && VID.test(f));
    if (!desktop && !video) {
      console.warn(`  ? ${name}: needs desktop.jpg or video.mp4`);
      continue;
    }
    const title = meta.title || name.replace(/^\d+-/, "").replace(/-/g, " ");
    const data = {
      title,
      subtitle: meta.subtitle || null,
      ctaLabel: meta.cta || "Explore",
      ctaHref: meta.href || "/perfumes",
      badge: meta.eyebrow || null,
      placement: "home_cinema",
      sortOrder: Number.parseInt(name, 10) || n,
      isActive: true,
      image: desktop ? (await saveImage(path.join(dir, desktop), "banners", 2400)).url : null,
      mobileImage: mobile ? (await saveImage(path.join(dir, mobile), "banners", 1920)).url : null,
      video: video ? await saveVideo(path.join(dir, video), "banners") : null,
    };
    const prev = await db.banner.findFirst({ where: { placement: "home_cinema", title } });
    if (prev) await db.banner.update({ where: { id: prev.id }, data });
    else await db.banner.create({ data });
    console.log(`  ✓ banner "${title}"${video ? " (video)" : ""}`);
    n++;
  }
  // first real cinematic banner retires the demo ones
  if (n) await db.banner.updateMany({ where: { placement: "home_cinema", title: { startsWith: "[demo]" } }, data: { isActive: false } });
  return n;
}

async function importSimple(kind, model, field) {
  const base = path.join(ROOT, kind);
  let n = 0;
  for (const f of await list(base)) {
    if (!IMG.test(f)) continue;
    const slug = f.replace(IMG, "");
    const row = await db[model].findUnique({ where: { slug } });
    if (!row) {
      console.warn(`  ? no ${model} "${slug}"`);
      continue;
    }
    const img = await saveImage(path.join(base, f), kind, kind === "brands" ? 800 : 1400);
    await db[model].update({ where: { id: row.id }, data: { [field]: img.url } });
    console.log(`  ✓ ${model} ${slug}`);
    n++;
  }
  return n;
}

const SHOT = {
  "Spray Bottle": "glass perfume spray bottle with atomiser cap",
  "Pocket Spray": "slim pocket perfume spray, 20 ml",
  Miniature: "tiny 5 ml perfume miniature vial",
  "Body Mist": "tall plastic body mist spray bottle",
  "Hair Mist": "elegant hair mist spray bottle",
  Deodorant: "aluminium deodorant aerosol can",
  Attar: "small cut-glass attar bottle with a long glass dip-stick stopper",
  "Roll-on": "small glass roll-on perfume oil with a steel rollerball",
  "Solid Perfume": "round metal solid perfume compact, lid open showing the balm",
  "Gift Set": "luxury perfume gift box set with bottles",
  "Room & Car": "glass reed diffuser with rattan sticks",
};
const ACTION = {
  "Spray Bottle": "a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone",
  "Pocket Spray": "a thumb presses the pocket spray and a fine mist puffs out sideways",
  Miniature: "a fingertip presses the tiny atomiser and a short, delicate mist puffs out",
  "Body Mist": "a hand pumps the bottle and a wide, soft, airy cloud of mist blooms and drifts",
  "Hair Mist": "a gentle veil of soft mist floats down over glossy hair",
  Deodorant: "the aerosol releases a continuous dense jet of fine spray",
  Attar: "the glass dip-stick lifts out with a glistening drop of golden oil and dabs onto a wrist, the oil sheen spreading",
  "Roll-on": "the rollerball glides across a wrist leaving a glossy oil trail",
  "Solid Perfume": "a fingertip swirls the balm and touches the wrist",
  "Gift Set": "the box lid lifts and one bottle sprays a fine mist",
  "Room & Car": "fragrant wisps rise softly from the reeds",
};
const MOOD = {
  Floral: "soft blush pink silk, rose petals, morning light",
  Woody: "dark walnut wood, smoky amber light, sandalwood chips",
  "Oriental / Amber": "warm gold and amber glow, saffron threads, dark velvet",
  "Fresh / Citrus": "bright daylight, sliced citrus, water droplets, mint leaves",
  "Aquatic / Marine": "deep ocean blue, splashing water, wet stones",
  "Fruity / Gourmand": "peach and vanilla tones, ripe fruit, caramel drizzle",
  Spicy: "deep red and black, cinnamon sticks, star anise, dramatic rim light",
  Musky: "creamy beige cashmere, soft diffused light",
  "Leather / Smoky": "black leather, smoke curls, low key lighting",
};

async function prompts() {
  const rows = await db.product.findMany({ include: { brand: true }, orderBy: [{ brand: { name: "asc" } }, { name: "asc" }] });
  const out = [
    "# Media guide: Aura Perfumery",
    "",
    "Generate or shoot each item, save it under the folder shown, then run `node scripts/media.mjs import`.",
    "",
    "## Rules for realistic results",
    "",
    "- **Real brands (Armaf, Lattafa, Rasasi, Davidoff, Ajmal, Fogg, Bella Vita…)**: use the **official product photos** from the brand or your distributor. AI tools change logos and bottle shapes, which misleads buyers and can create trademark problems. Only use AI for your own **Aura Select** products, lifestyle backgrounds and banners.",
    "- Photos: **4:5 portrait, at least 1600×2000**, bottle centred, the nozzle clearly visible. Photo 1 = hero shot, 2 = lifestyle/ingredients, 3 = box/packaging.",
    "- Spray videos: **4:5 or 1:1, 3–6 seconds, MP4 (H.264), no audio, under 10 MB**, locked-off camera, same framing as photo 1 so the switch is seamless.",
    "- Banners: **16:9, 1920×1080 or larger**. Keep the **left third calm and darker**, because the headline sits there. Videos: 6–15 s, loopable, under 15 MB.",
    "- Avoid: cartoon or 3D-render looks, text or watermarks inside the image, warped hands, extra bottles.",
    "",
    "## Cinematic banners → `media/banners/<NN>-<name>/`",
    "",
    "Each folder holds `desktop.jpg` (16:9), optional `mobile.jpg` (9:16), optional `video.mp4`, and `banner.json`:",
    "```json",
    '{ "title": "Find your signature scent", "subtitle": "EDPs, attars and body mists from Arabian, Indian and designer houses.", "cta": "Shop perfumes", "href": "/perfumes", "eyebrow": "New season" }',
    "```",
    "",
    "1. `01-signature`: *Cinematic product photograph of a luxurious dark glass perfume bottle standing on black volcanic rock, misty mountain silhouette at dusk behind it, moody low-key lighting, soft rim light outlining the bottle, ultra realistic, 85mm lens, shallow depth of field, empty dark negative space on the left third, 16:9.*",
    "   Video: *Slow cinematic push-in on the same bottle on black rock, drifting fog, a single fine perfume mist sprays from the atomiser and catches the rim light, 8 seconds, photorealistic, no text.*",
    "2. `02-attar`: *Overhead-lit still life of ornate cut-glass attar bottles with golden oil, saffron threads, rose petals and oud wood chips on dark green marble, warm candle light, editorial luxury photography, calm empty space on the left, 16:9.*",
    "3. `03-body-mist`: *Bright airy photograph of pastel body mist bottles on a pink pedestal, soft fabric backdrop, fresh peaches and flowers, gentle mist in the air, high-end beauty advertising, negative space on the left, 16:9.*",
    "4. `04-gifting`: *Luxury perfume gift box opened on a dark green marble table, three amber perfume bottles inside, a white lotus flower beside it, soft window light, premium editorial photography, space for text on the left, 16:9.*",
    "",
    "## Products → `media/products/<folder>/`",
    "",
  ];
  for (const p of rows) {
    const look = `${p.bottleColor ? `${p.bottleColor.toLowerCase()} ` : ""}${SHOT[p.format] || SHOT["Spray Bottle"]}`;
    const mood = MOOD[p.family] || "soft neutral studio light";
    const real = p.brand.name !== "Aura Select";
    out.push(`### ${p.name} · ${p.format || ""}`);
    out.push(`Folder: \`media/products/${p.slug}/\``);
    if (real) out.push(`> Real brand: use the official ${p.brand.name} photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.`);
    out.push(`- **1.jpg**: *Ultra realistic product photograph of ${/^[aeiou]/i.test(look) ? "an" : "a"} ${look}${real ? ` (${p.name})` : ""}, ${mood}, studio lighting, crisp reflections on the glass, centred${/Attar|Roll-on|Solid|Room/.test(p.format || "") ? "" : ", nozzle clearly visible"}, 4:5, no text.*`);
    out.push(`- **2.jpg**: *Lifestyle photo of the same bottle with ${[...p.notesTop, ...p.notesHeart].slice(0, 4).join(", ").toLowerCase() || "its key ingredients"} arranged around it, ${mood}, editorial beauty photography, 4:5.*`);
    out.push(`- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: ${ACTION[p.format] || ACTION["Spray Bottle"]}, droplets catching the light against a ${p.family === "Fresh / Citrus" || p.family === "Floral" ? "soft light" : "dark"} background, slow motion, photorealistic, 4 seconds, no text.*`);
    out.push("");
  }
  await mkdir(ROOT, { recursive: true });
  await writeFile(path.join(ROOT, "PROMPTS.md"), out.join("\n"));
  console.log(`✓ media/PROMPTS.md written (${rows.length} products)`);
}

const cmd = process.argv[2];
try {
  if (cmd === "prompts") await prompts();
  else if (cmd === "import") {
    console.log("Products:");
    const a = await importProducts();
    console.log("Banners:");
    const b = await importBanners();
    console.log("Categories / brands:");
    const c = (await importSimple("categories", "category", "image")) + (await importSimple("brands", "brand", "logo"));
    console.log(`\nDone: ${a} products, ${b} banners, ${c} categories/brands. Restart the site (or wait 2 minutes) to see the changes.`);
  } else {
    console.log("usage: node scripts/media.mjs prompts | import");
  }
} finally {
  await db.$disconnect();
}
