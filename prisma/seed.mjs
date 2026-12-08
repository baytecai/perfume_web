// Seeds the first admin, brands, the perfume category tree, collections, banners, a coupon and a demo catalogue.
// Demo product, category and banner images are rendered procedurally (SVG → WebP, see perfume-art.mjs)
// so the store is image-rich on first boot. Replace them with real photos from the admin at any time.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { perfumeSvg, sceneSvg } from "./perfume-art.mjs";
import { seedHouse } from "./house.mjs";

const db = new PrismaClient();
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const BRANDS = [
  ["Armaf", "UAE", true], ["Ajmal", "UAE", true], ["Rasasi", "UAE", true], ["Lattafa", "UAE", true],
  ["Davidoff", "Switzerland", true], ["Bella Vita", "India", true], ["Fogg", "India", false], ["Park Avenue", "India", false],
  ["Wild Stone", "India", false], ["Nike", "USA", false], ["Aura Select", "India", true],
];

// [name, description, parent?, image formats, family, colours]
const CATEGORIES = [
  ["Perfumes", "Eau de parfum, eau de toilette, extrait and cologne sprays.", null, ["Spray Bottle", "Spray Bottle", "Spray Bottle"], "Floral", ["Rose", "Amber", "Violet"]],
  ["Eau de Parfum", "15–20% perfume oil. 6–8 hours on skin. The everyday luxury.", "Perfumes", ["Spray Bottle"], "Oriental / Amber", ["Amber"]],
  ["Eau de Toilette", "5–15% perfume oil. Fresh and light, made for daytime.", "Perfumes", ["Spray Bottle"], "Fresh / Citrus", ["Lime"]],
  ["Parfum & Extrait", "20–40% perfume oil. The richest, longest-lasting form.", "Perfumes", ["Spray Bottle"], "Woody", ["Brown"]],
  ["Eau de Cologne", "2–4% perfume oil. A quick, bright splash of freshness.", "Perfumes", ["Spray Bottle"], "Aquatic / Marine", ["Aqua"]],
  ["Attars & Oils", "Alcohol-free attars and roll-ons made from concentrated perfume oil.", null, ["Attar", "Roll-on"], "Oriental / Amber", ["Gold", "Amber"]],
  ["Attar", "Traditional ittar in glass flacons with a dab-stick.", "Attars & Oils", ["Attar"], "Woody", ["Gold"]],
  ["Roll-on", "Perfume oil with a rollerball. Mess-free and pocket sized.", "Attars & Oils", ["Roll-on"], "Musky", ["Blush"]],
  ["Body Mists", "Light, refreshing mists to spray generously all day.", null, ["Body Mist", "Body Mist"], "Fruity / Gourmand", ["Pink", "Orange"]],
  ["Deodorants", "Fragrance plus sweat control in an aerosol can.", null, ["Deodorant", "Deodorant"], "Aquatic / Marine", ["Blue", "Black"]],
  ["Gift Sets", "Perfume combos and discovery boxes, ready to gift.", null, ["Gift Set"], "Floral", ["Rose"]],
  ["Travel & Minis", "Pocket sprays, miniatures and testers. Try before the full bottle.", null, ["Pocket Spray", "Miniature"], "Fresh / Citrus", ["Green", "Lime"]],
  ["Hair Mist", "A soft, low-alcohol scent veil for hair.", null, ["Hair Mist"], "Floral", ["Blush"]],
  ["Solid Perfume", "Balm perfume in a pocket compact.", null, ["Solid Perfume"], "Musky", ["Violet"]],
  ["Room & Car", "Reed diffusers and car fresheners.", null, ["Room & Car"], "Woody", ["Amber"]],
];

/*
 [name, brand, category, gender, price, mrp, concentration, format, family, ml, shape, colour,
  longevity, sillage, season, origin, occasions, top, heart, base, flags, traits?]
*/
const P = [
  ["Club de Nuit Intense", "Armaf", "Eau de Parfum", "MEN", 2499, 3499, "Eau de Parfum", "Spray Bottle", "Woody", 105, "Tall", "Black", "Long", "Strong", "Winter", "Arabian", ["Party / Night out", "Date night"], ["Lemon", "Pineapple", "Bergamot"], ["Birch", "Jasmine", "Rose"], ["Musk", "Ambergris", "Vanilla"], "fb"],
  ["Club de Nuit Woman", "Armaf", "Eau de Parfum", "WOMEN", 2299, 3199, "Eau de Parfum", "Spray Bottle", "Floral", 105, "Classic", "Rose", "Long", "Moderate", "All Season", "Arabian", ["Date night", "Party / Night out"], ["Orange", "Bergamot"], ["Rose", "Jasmine", "Geranium"], ["Patchouli", "Vanilla", "Musk"], "f"],
  ["Tag Him Uomo Rosso", "Armaf", "Eau de Toilette", "MEN", 899, 1499, "Eau de Toilette", "Spray Bottle", "Spicy", 100, "Square", "Red", "Medium", "Moderate", "Winter", "Arabian", ["Daily / Office", "Party / Night out"], ["Cinnamon", "Lemon"], ["Cardamom", "Lavender"], ["Amber", "Tonka Bean"], "n"],
  ["Hawas for Him", "Rasasi", "Eau de Parfum", "MEN", 3999, 4999, "Eau de Parfum", "Spray Bottle", "Aquatic / Marine", 100, "Tall", "Blue", "Long", "Strong", "Summer", "Arabian", ["Daily / Office", "Party / Night out", "Sports / Gym"], ["Bergamot", "Apple", "Cinnamon"], ["Sea Notes", "Plum", "Orange Blossom"], ["Ambergris", "Musk", "Driftwood"], "fb"],
  ["Hawas Ice", "Rasasi", "Eau de Parfum", "MEN", 4299, 5299, "Eau de Parfum", "Spray Bottle", "Fresh / Citrus", 100, "Tall", "Aqua", "Long", "Strong", "Summer", "Arabian", ["Daily / Office", "Sports / Gym"], ["Mint", "Lemon", "Apple"], ["Sea Notes", "Lavender"], ["Ambroxan", "Musk"], "n"],
  ["Asad", "Lattafa", "Eau de Parfum", "MEN", 1899, 2599, "Eau de Parfum", "Spray Bottle", "Spicy", 100, "Flacon", "Amber", "Very Long", "Strong", "Winter", "Arabian", ["Party / Night out", "Wedding / Festive"], ["Black Pepper", "Pineapple", "Tobacco"], ["Coffee", "Iris", "Patchouli"], ["Vanilla", "Amber", "Benzoin"], "fb"],
  ["Yara", "Lattafa", "Eau de Parfum", "WOMEN", 1799, 2499, "Eau de Parfum", "Spray Bottle", "Fruity / Gourmand", 100, "Round", "Pink", "Long", "Moderate", "All Season", "Arabian", ["Date night", "Daily / Office"], ["Orchid", "Heliotrope", "Mandarin"], ["Tropical Fruits", "Gourmand Accord"], ["Vanilla", "Musk", "Sandalwood"], "fbn"],
  ["Khamrah", "Lattafa", "Eau de Parfum", "UNISEX", 2199, 2999, "Eau de Parfum", "Spray Bottle", "Oriental / Amber", 100, "Flacon", "Gold", "Very Long", "Strong", "Winter", "Arabian", ["Wedding / Festive", "Date night"], ["Cinnamon", "Nutmeg", "Bergamot"], ["Dates", "Praline", "Tuberose"], ["Vanilla", "Tonka Bean", "Amber"], "b"],
  ["Cool Water", "Davidoff", "Eau de Toilette", "MEN", 3299, 4500, "Eau de Toilette", "Spray Bottle", "Aquatic / Marine", 125, "Cylinder", "Blue", "Medium", "Moderate", "Summer", "Designer", ["Daily / Office", "Sports / Gym"], ["Mint", "Lavender", "Sea Notes"], ["Geranium", "Jasmine", "Sandalwood"], ["Musk", "Cedarwood", "Tobacco"], "f"],
  ["Cool Water Woman", "Davidoff", "Eau de Toilette", "WOMEN", 3199, 4200, "Eau de Toilette", "Spray Bottle", "Fresh / Citrus", 100, "Cylinder", "Aqua", "Medium", "Light", "Summer", "Designer", ["Daily / Office"], ["Melon", "Lemon", "Pineapple"], ["Lotus", "Jasmine", "Rose"], ["Musk", "Vanilla", "Sandalwood"], ""],
  ["Elixir Oud Royale", "Aura Select", "Parfum & Extrait", "UNISEX", 4999, 6999, "Parfum / Extrait", "Spray Bottle", "Woody", 50, "Square", "Brown", "Very Long", "Enormous", "Winter", "French", ["Wedding / Festive", "Party / Night out"], ["Saffron", "Pink Pepper"], ["Oud", "Rose"], ["Sandalwood", "Amber", "Leather"], "fbn"],
  ["Velvet Iris Extrait", "Aura Select", "Parfum & Extrait", "WOMEN", 3999, 5499, "Parfum / Extrait", "Spray Bottle", "Musky", 50, "Round", "Violet", "Very Long", "Strong", "All Season", "French", ["Date night", "Wedding / Festive"], ["Pear", "Pink Pepper"], ["Iris", "Violet", "Jasmine"], ["Musk", "Cashmere Wood", "Vanilla"], "n"],
  ["Neroli Breeze Cologne", "Aura Select", "Eau de Cologne", "UNISEX", 999, 1499, "Eau de Cologne", "Spray Bottle", "Fresh / Citrus", 150, "Cylinder", "Lime", "Short", "Light", "Summer", "French", ["Daily / Office", "Sports / Gym"], ["Neroli", "Lemon", "Bergamot"], ["Orange Blossom", "Petitgrain"], ["White Musk"], ""],
  ["CEO Man", "Bella Vita", "Eau de Parfum", "MEN", 549, 999, "Eau de Parfum", "Spray Bottle", "Woody", 100, "Classic", "Brown", "Long", "Moderate", "All Season", "Indian", ["Daily / Office"], ["Grapefruit", "Lemon"], ["Lavender", "Cardamom"], ["Vetiver", "Patchouli", "Cedarwood"], "b"],
  ["Glam Woman", "Bella Vita", "Eau de Parfum", "WOMEN", 499, 899, "Eau de Parfum", "Spray Bottle", "Floral", 100, "Classic", "Rose", "Medium", "Moderate", "All Season", "Indian", ["Party / Night out", "Daily / Office"], ["Raspberry", "Mandarin"], ["Rose", "Jasmine"], ["Vanilla", "Musk"], "bn"],
  ["Oud Attar Mukhallat", "Ajmal", "Attar", "UNISEX", 899, 1199, "Perfume Oil", "Attar", "Woody", 12, "Flacon", "Gold", "Very Long", "Moderate", "All Season", "Arabian", ["Prayer / Attar", "Wedding / Festive"], ["Saffron"], ["Rose", "Agarwood"], ["Oud", "Amber", "Sandalwood"], "fb", ["Alcohol-free"]],
  ["Shamamatul Amber", "Ajmal", "Attar", "UNISEX", 749, 999, "Perfume Oil", "Attar", "Oriental / Amber", 10, "Flacon", "Amber", "Very Long", "Strong", "Winter", "Indian", ["Prayer / Attar", "Wedding / Festive"], ["Cardamom", "Clove"], ["Saffron", "Rose"], ["Amber", "Musk", "Vetiver"], "n", ["Alcohol-free"]],
  ["Kannauj Gulab Ittar", "Aura Select", "Attar", "WOMEN", 599, 799, "Perfume Oil", "Attar", "Floral", 8, "Flacon", "Rose", "Long", "Moderate", "Summer", "Indian", ["Prayer / Attar", "Daily / Office"], ["Rose"], ["Rose", "Geranium"], ["Sandalwood"], "", ["Alcohol-free", "Vegan"]],
  ["White Musk Roll-on", "Ajmal", "Roll-on", "UNISEX", 399, 549, "Perfume Oil", "Roll-on", "Musky", 10, "Cylinder", "Blush", "Long", "Light", "All Season", "Arabian", ["Daily / Office", "Prayer / Attar"], ["Aldehydes"], ["White Musk", "Lily"], ["Musk", "Amber"], "b", ["Alcohol-free"]],
  ["Sandal Roll-on", "Aura Select", "Roll-on", "MEN", 349, 499, "Perfume Oil", "Roll-on", "Woody", 8, "Cylinder", "Amber", "Long", "Light", "All Season", "Indian", ["Daily / Office"], ["Cardamom"], ["Sandalwood"], ["Sandalwood", "Musk"], "", ["Alcohol-free", "Vegan"]],
  ["Strawberry Crush Body Mist", "Bella Vita", "Body Mists", "WOMEN", 349, 499, "Eau Fraiche", "Body Mist", "Fruity / Gourmand", 250, "Cylinder", "Pink", "Short", "Light", "Summer", "Indian", ["Daily / Office", "Sports / Gym"], ["Strawberry", "Pear"], ["Peony"], ["Vanilla", "Musk"], "bn"],
  ["Coconut Lime Mist", "Aura Select", "Body Mists", "UNISEX", 399, 599, "Eau Fraiche", "Body Mist", "Fresh / Citrus", 200, "Cylinder", "Lime", "Short", "Light", "Summer", "Indian", ["Daily / Office", "Sports / Gym"], ["Lime", "Coconut Water"], ["Jasmine"], ["Musk"], "n", ["Vegan", "Cruelty-free"]],
  ["Vanilla Cashmere Mist", "Aura Select", "Body Mists", "WOMEN", 449, 699, "Eau Fraiche", "Body Mist", "Oriental / Amber", 250, "Cylinder", "Orange", "Short", "Light", "Winter", "French", ["Date night", "Daily / Office"], ["Pear"], ["Vanilla Orchid"], ["Cashmere Wood", "Vanilla"], "", ["Vegan", "Cruelty-free"]],
  ["Fogg Marco", "Fogg", "Deodorants", "MEN", 249, 349, "Eau de Toilette", "Deodorant", "Fresh / Citrus", 150, "Cylinder", "Black", "Medium", "Moderate", "Summer", "Indian", ["Sports / Gym", "Daily / Office"], ["Lemon", "Mint"], ["Lavender"], ["Woody Notes"], "b"],
  ["Fogg Napoleon", "Fogg", "Deodorants", "MEN", 249, 349, "Eau de Toilette", "Deodorant", "Woody", 150, "Cylinder", "Brown", "Medium", "Moderate", "All Season", "Indian", ["Daily / Office"], ["Bergamot"], ["Geranium"], ["Cedarwood", "Musk"], ""],
  ["Park Avenue Voyage", "Park Avenue", "Deodorants", "MEN", 229, 299, "Eau de Toilette", "Deodorant", "Aquatic / Marine", 150, "Cylinder", "Blue", "Medium", "Moderate", "Summer", "Indian", ["Sports / Gym", "Daily / Office"], ["Sea Notes", "Lemon"], ["Lavender"], ["Amber", "Musk"], "n"],
  ["Wild Stone Edge", "Wild Stone", "Deodorants", "MEN", 199, 275, "Eau de Toilette", "Deodorant", "Spicy", 150, "Cylinder", "Red", "Medium", "Strong", "Winter", "Indian", ["Party / Night out", "Sports / Gym"], ["Pink Pepper", "Grapefruit"], ["Cardamom"], ["Leather", "Amber"], "b"],
  ["Nike Up or Down Women", "Nike", "Deodorants", "WOMEN", 249, 325, "Eau de Toilette", "Deodorant", "Floral", 200, "Cylinder", "Violet", "Medium", "Moderate", "All Season", "Designer", ["Sports / Gym"], ["Peach"], ["Rose", "Freesia"], ["Musk"], ""],
  ["Luxury Discovery Trio", "Aura Select", "Gift Sets", "UNISEX", 1499, 2199, "Eau de Parfum", "Gift Set", "Floral", 90, "Classic", "Rose", "Long", "Moderate", "All Season", "French", ["Wedding / Festive", "Date night"], ["Bergamot", "Pear"], ["Rose", "Oud", "Jasmine"], ["Vanilla", "Musk"], "fb"],
  ["His & Hers Gift Box", "Bella Vita", "Gift Sets", "UNISEX", 999, 1599, "Eau de Parfum", "Gift Set", "Fruity / Gourmand", 80, "Classic", "Purple", "Medium", "Moderate", "All Season", "Indian", ["Wedding / Festive", "Date night"], ["Apple", "Mandarin"], ["Rose", "Lavender"], ["Vanilla", "Woody Notes"], "n"],
  ["Hawas Pocket Spray", "Rasasi", "Travel & Minis", "MEN", 499, 699, "Eau de Parfum", "Pocket Spray", "Aquatic / Marine", 20, "Cylinder", "Blue", "Medium", "Moderate", "Summer", "Arabian", ["Daily / Office", "Sports / Gym"], ["Bergamot", "Apple"], ["Sea Notes"], ["Ambergris", "Musk"], "b"],
  ["Rose Oud Pocket Perfume", "Aura Select", "Travel & Minis", "UNISEX", 399, 599, "Eau de Parfum", "Pocket Spray", "Woody", 18, "Cylinder", "Red", "Long", "Moderate", "All Season", "Indian", ["Daily / Office", "Party / Night out"], ["Saffron"], ["Rose"], ["Oud", "Amber"], "n"],
  ["Discovery Miniature Vial", "Aura Select", "Travel & Minis", "UNISEX", 149, 249, "Eau de Parfum", "Miniature", "Musky", 5, "Classic", "Violet", "Medium", "Light", "All Season", "French", ["Daily / Office"], ["Pear"], ["Iris"], ["Musk"], "", ["Cruelty-free"]],
  ["Silk Petal Hair Mist", "Aura Select", "Hair Mist", "WOMEN", 549, 799, "Eau Fraiche", "Hair Mist", "Floral", 100, "Cylinder", "Blush", "Short", "Light", "All Season", "French", ["Daily / Office", "Date night"], ["Pear", "Freesia"], ["Peony", "Rose"], ["White Musk"], "n", ["Alcohol-free", "Vegan"]],
  ["Jasmine Solid Perfume", "Aura Select", "Solid Perfume", "WOMEN", 449, 649, "Perfume Oil", "Solid Perfume", "Floral", 15, "Round", "Gold", "Medium", "Light", "Summer", "Indian", ["Daily / Office"], ["Bergamot"], ["Jasmine Sambac"], ["Sandalwood", "Beeswax"], "", ["Alcohol-free", "Vegan", "Cruelty-free"]],
  ["Amber Woods Reed Diffuser", "Aura Select", "Room & Car", "UNISEX", 899, 1299, "Perfume Oil", "Room & Car", "Woody", 200, "Round", "Amber", "Very Long", "Moderate", "Winter", "Indian", ["Daily / Office"], ["Orange"], ["Cinnamon", "Clove"], ["Amber", "Cedarwood"], "", ["Alcohol-free"]],
];

const NOTE_LINE = (arr) => arr.join(", ");

async function webp(svg, file, w, h) {
  const dir = path.join(UPLOAD_DIR, "seed");
  await mkdir(dir, { recursive: true });
  const buf = await sharp(Buffer.from(svg)).resize(w, h).webp({ quality: 84 }).toBuffer();
  await writeFile(path.join(dir, file), buf);
  const tiny = await sharp(buf).resize(16, Math.round((16 * h) / w)).webp({ quality: 40 }).toBuffer();
  return { url: `/uploads/seed/${file}`, width: w, height: h, blurData: `data:image/webp;base64,${tiny.toString("base64")}` };
}

async function renderProductImages(p, i) {
  const out = [];
  for (const variant of [0, 1]) {
    const svg = perfumeSvg({ ...p, variant, seed: i + 1 });
    const img = await webp(svg, `${slug(`${p.brand} ${p.name}`)}-${variant}.webp`, 800, 1000);
    out.push({ ...img, alt: `${p.brand} ${p.name} ${p.format.toLowerCase()}${variant ? ` with ${p.family?.toLowerCase()} notes` : ""}`, position: variant });
  }
  return out;
}

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@aurafragrance.in";
  const password = process.env.ADMIN_PASSWORD || "ChangeMe@123";
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Store Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 11) },
  });
  console.log(`✓ admin: ${email}`);

  const demo = process.env.SEED_DEMO !== "false";
  if (demo) await seedDemoCatalog();
  await db.coupon.upsert({ where: { code: "WELCOME10" }, update: {}, create: { code: "WELCOME10", description: "10% off your first order (max ₹500)", type: "PERCENT", value: 10, minOrder: 799, maxDiscount: 500 } });
  await db.coupon.upsert({ where: { code: "SCENT200" }, update: {}, create: { code: "SCENT200", description: "Flat ₹200 off on orders above ₹1,999", type: "FLAT", value: 200, minOrder: 1999 } });
  console.log(demo ? "✓ demo catalog + WELCOME10 / SCENT200 coupons" : "✓ coupons (demo catalog skipped)");
  if (demo) await aimDemoNozzles();
  await seedHouse(db);
}

/**
 * Finds the top of the bottle in each demo photo (first row in the centre column that differs from
 * the backdrop) and stores it as the spray nozzle, so the mist leaves the cap instead of thin air.
 * Real uploads are aimed by the admin (click the nozzle in the product editor).
 */
async function aimDemoNozzles() {
  const rows = await db.product.findMany({
    where: { sprayOrigin: null, images: { some: { url: { startsWith: "/uploads/seed/" } } } },
    select: { id: true, images: { orderBy: { position: "asc" }, take: 1, select: { url: true } } },
  });
  let n = 0;
  for (const p of rows) {
    const file = path.join(UPLOAD_DIR, p.images[0].url.replace(/^\/uploads\//, ""));
    const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width;
    const at = (x, y) => (y * W + x) * 3;
    const cx = Math.round(W * 0.5);
    // the backdrop is a smooth gradient; the cap's top is the first crisp horizontal edge
    for (let y = Math.round(info.height * 0.2); y < info.height * 0.75; y++) {
      const a = at(cx, y);
      const b = at(cx, y - 4);
      const d = Math.abs(data[a] - data[b]) + Math.abs(data[a + 1] - data[b + 1]) + Math.abs(data[a + 2] - data[b + 2]);
      if (d > 45) {
        await db.product.update({ where: { id: p.id }, data: { sprayOrigin: `53,${Math.round((y / info.height) * 100) + 2}` } });
        n++;
        break;
      }
    }
  }
  if (n) console.log(`✓ aimed the spray nozzle on ${n} demo photos`);
}

async function seedDemoCatalog() {
  const brandIds = {};
  for (const [i, [name, country, isFeatured]] of BRANDS.entries()) {
    const b = await db.brand.upsert({
      where: { slug: slug(name) },
      update: {},
      create: { name, slug: slug(name), country, isFeatured, sortOrder: i, description: `${name} fragrances: perfumes, attars and more, delivered across India with Cash on Delivery.` },
    });
    brandIds[name] = b.id;
  }

  const catIds = {};
  for (const [i, [name, description, parent, formats, family, colors]] of CATEGORIES.entries()) {
    const art = await webp(sceneSvg({ family, formats, colors, w: 800, h: 800, seed: i + 5 }), `cat-${slug(name)}.webp`, 600, 600);
    const c = await db.category.upsert({
      where: { slug: slug(name) },
      update: {},
      create: { name, slug: slug(name), description, sortOrder: i, image: art.url, parentId: parent ? catIds[parent] : null },
    });
    catIds[name] = c.id;
  }
  console.log(`✓ ${BRANDS.length} brands, ${CATEGORIES.length} categories (with artwork)`);

  const existing = await db.product.count();
  if (existing === 0) {
    for (const [i, r] of P.entries()) {
      const [name, brand, category, gender, price, mrp, concentration, format, family, volumeMl, bottleShape, bottleColor, longevity, sillage, season, origin, occasions, notesTop, notesHeart, notesBase, flags, traits = []] = r;
      const images = await renderProductImages({ name, brand, format, bottleShape, bottleColor, family }, i);
      const forWhom = gender === "MEN" ? "for Men" : gender === "WOMEN" ? "for Women" : "Unisex";
      const conc = concentration.replace(" / Extrait", "");
      const fullName = `${brand} ${name} ${format === "Spray Bottle" ? conc : format} ${volumeMl}ml ${forWhom}`;
      await db.product.create({
        data: {
          name: fullName,
          slug: slug(`${brand} ${name} ${volumeMl}ml`),
          sku: `AU-${slug(brand).replace(/-/g, "").slice(0, 3).toUpperCase()}-${String(1001 + i)}`,
          brandId: brandIds[brand],
          categoryId: catIds[category],
          gender, price, mrp, costPrice: Math.round(price * 0.62),
          stock: 4 + ((i * 7) % 26), status: "ACTIVE",
          isFeatured: flags.includes("f"), isBestSeller: flags.includes("b"), isNewArrival: flags.includes("n"),
          concentration, format, family, volumeMl, bottleShape, bottleColor, longevity, sillage, season, origin,
          occasions, traits: [...new Set([...traits, ...(longevity === "Long" || longevity === "Very Long" ? ["Long lasting"] : [])])],
          notesTop, notesHeart, notesBase,
          shelfLife: "36 months from manufacture (batch & expiry printed on pack)",
          weightGrams: Math.round(volumeMl * 2.4 + 120),
          highlights: [
            `${longevity} longevity · ${sillage.toLowerCase()} projection`,
            `${family} family: ${NOTE_LINE(notesHeart.slice(0, 2)).toLowerCase()}`,
            `Best for ${occasions[0].toLowerCase()} in ${season === "All Season" ? "any season" : season.toLowerCase()}`,
            `${volumeMl} ml ${format.toLowerCase()}${traits.length ? ` · ${traits.join(", ").toLowerCase()}` : ""}`,
          ],
          shortDescription: `${NOTE_LINE(notesTop)} on top, ${NOTE_LINE(notesHeart).toLowerCase()} at heart and a ${NOTE_LINE(notesBase).toLowerCase()} dry-down.`,
          description: `<p><strong>${brand} ${name}</strong> opens with ${NOTE_LINE(notesTop).toLowerCase()}, then settles into a heart of ${NOTE_LINE(notesHeart).toLowerCase()}. As it dries down, ${NOTE_LINE(notesBase).toLowerCase()} keep it warm and close to skin.</p><p>A ${family.toLowerCase()} ${conc.toLowerCase()} made for ${occasions.map((o) => o.toLowerCase()).join(" and ")}. It is a lovely gift too, and comes with Cash on Delivery across India.</p><ul><li>Concentration: ${concentration}</li><li>Longevity: ${longevity} · Projection: ${sillage}</li><li>Best season: ${season}</li><li>Volume: ${volumeMl} ml</li></ul>`,
          tags: [brand.toLowerCase(), family.toLowerCase(), format.toLowerCase(), conc.toLowerCase(), `perfume ${forWhom.toLowerCase()}`, ...notesBase.map((n) => n.toLowerCase())].slice(0, 12),
          ratingAvg: 4 + ((i * 3) % 10) / 10, ratingCount: 8 + ((i * 11) % 120), soldCount: (i * 13) % 160,
          images: { create: images },
        },
      });
    }
    console.log(`✓ ${P.length} demo perfumes with rendered images`);
  } else console.log(`• products exist (${existing}), skipping demo catalog`);

  for (const [i, [name, desc, filter, family, formats, colors]] of [
    ["The Oud Edit", "Smoky, resinous and unforgettable. Oud in every form.", { OR: [{ family: "Woody" }, { notesBase: { has: "Oud" } }] }, "Woody", ["Attar", "Spray Bottle", "Pocket Spray"], ["Gold", "Brown", "Red"]],
    ["Summer Fresh", "Citrus, aquatic and green. Made for Indian summers.", { season: "Summer" }, "Fresh / Citrus", ["Body Mist", "Spray Bottle", "Deodorant"], ["Lime", "Aqua", "Blue"]],
    ["Under ₹999", "Signature scents at pocket-friendly prices.", { price: { lte: 999 } }, "Fruity / Gourmand", ["Roll-on", "Body Mist", "Pocket Spray"], ["Pink", "Orange", "Red"]],
    ["Wedding & Festive", "Rich, long-lasting scents for the big days.", { occasions: { has: "Wedding / Festive" } }, "Oriental / Amber", ["Gift Set"], ["Gold"]],
  ].entries()) {
    const art = await webp(sceneSvg({ family, formats, colors, w: 1200, h: 900, seed: 40 + i }), `col-${slug(name)}.webp`, 1200, 900);
    const c = await db.collection.upsert({ where: { slug: slug(name) }, update: {}, create: { name, slug: slug(name), description: desc, showOnHome: true, sortOrder: i, image: art.url } });
    const ps = await db.product.findMany({ where: { status: "ACTIVE", ...filter }, select: { id: true }, take: 12 });
    for (const [pos, p] of ps.entries()) {
      await db.collectionProduct.upsert({ where: { collectionId_productId: { collectionId: c.id, productId: p.id } }, update: {}, create: { collectionId: c.id, productId: p.id, position: pos } });
    }
  }
  console.log("✓ demo collections");

  if ((await db.banner.count()) === 0) {
    const banners = [
      ["Scents of the season", "Up to 45% off on EDPs, attars & body mists", "UP TO 45% OFF", "saffron", "Floral", ["Spray Bottle", "Body Mist", "Attar"], ["Rose", "Pink", "Gold"], "/perfumes?sale=1"],
      ["The Attar House", "Alcohol-free ittars from Kannauj & Arabia", "FROM ₹349", "sun", "Oriental / Amber", ["Attar", "Roll-on", "Attar"], ["Gold", "Amber", "Brown"], "/category/attars-oils"],
      ["Fresh for summer", "Aquatic & citrus picks that beat the heat", "NEW SEASON", "teal", "Aquatic / Marine", ["Spray Bottle", "Deodorant", "Body Mist"], ["Aqua", "Blue", "Lime"], "/collections/summer-fresh"],
    ];
    for (const [i, [title, subtitle, badge, theme, family, formats, colors, href]] of banners.entries()) {
      const art = await webp(sceneSvg({ family, formats, colors, w: 1600, h: 700, seed: 70 + i }), `banner-${i}.webp`, 1600, 700);
      await db.banner.create({ data: { title, subtitle, badge, theme, image: art.url, ctaLabel: "Shop now", ctaHref: href, sortOrder: i } });
    }
    console.log("✓ demo banners");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
