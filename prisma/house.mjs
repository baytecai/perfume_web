// The Mistora house catalogue: real product photography, spray video and cinematic banners shipped in
// public/media/mistora (part of the app image, so it works without the uploads volume).
// Runs on every seed, also in production (SEED_DEMO=false). Idempotent: nothing the admin has edited
// is overwritten. Products/banners are only created when missing, and images are only filled in
// where the current one is empty or procedural seed art.
import { readFileSync } from "node:fs";

const BLUR = JSON.parse(readFileSync(new URL("./house-blur.json", import.meta.url), "utf8"));
const M = (name) => `/media/mistora/${name}.webp`;
const isSeedArt = (url) => !url || url.startsWith("/uploads/seed/");

const CATEGORY_TREE = [
  ["Perfumes", "Eau de parfum, eau de toilette, extrait and cologne sprays.", null],
  ["Eau de Parfum", "15–20% perfume oil. 6–8 hours on skin. The everyday luxury.", "Perfumes"],
  ["Eau de Toilette", "5–15% perfume oil. Fresh and light, made for daytime.", "Perfumes"],
  ["Parfum & Extrait", "20–40% perfume oil. The richest, longest-lasting form.", "Perfumes"],
  ["Eau de Cologne", "2–4% perfume oil. A quick, bright splash of freshness.", "Perfumes"],
  ["Attars & Oils", "Alcohol-free attars and roll-ons made from concentrated perfume oil.", null],
  ["Attar", "Traditional ittar in glass flacons with a dab-stick.", "Attars & Oils"],
  ["Roll-on", "Perfume oil with a rollerball. Mess-free and pocket sized.", "Attars & Oils"],
  ["Body Mists", "Light, refreshing mists to spray generously all day.", null],
  ["Deodorants", "Fragrance plus sweat control in an aerosol can.", null],
  ["Gift Sets", "Perfume combos and discovery boxes, ready to gift.", null],
  ["Travel & Minis", "Pocket sprays, miniatures and testers. Try before the full bottle.", null],
  ["Hair Mist", "A soft, low-alcohol scent veil for hair.", null],
  ["Solid Perfume", "Balm perfume in a pocket compact.", null],
  ["Room & Car", "Reed diffusers and car fresheners.", null],
];
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const CATEGORY_IMAGES = {
  perfumes: "p-ambre-nuit",
  "eau-de-parfum": "p-rose-velours",
  "eau-de-toilette": "p-the-vert",
  "parfum-extrait": "p-oud-imperial",
  "eau-de-cologne": "p-cedre-bleu",
  "attars-oils": "banner-attars-square",
  attar: "banner-attars-square",
  "body-mists": "banner-body-mist-square",
  "gift-sets": "banner-gifting-square",
};

/*
 [slug, name, category, gender, price, mrp, concentration, family, ml, shape, colour, longevity, sillage,
  season, occasions, top, heart, base, flags (f=featured b=best-seller n=new), nozzle "x,y" %, spray video?]
*/
const HOUSE = [
  ["mistora-rose-velours-edp-100ml", "Rose Velours", "Eau de Parfum", "WOMEN", 2799, 3699, "Eau de Parfum", "Floral", 100, "Square", "Rose", "Long", "Moderate", "All Season", ["Date night", "Wedding / Festive"], ["Lychee", "Bergamot", "Pink Pepper"], ["Damask Rose", "Peony", "Jasmine"], ["White Musk", "Vanilla", "Cedarwood"], "fbn", "54,37", "/media/mistora/spray-rose-velours.mp4"],
  ["mistora-oud-imperial-extrait-50ml", "Oud Impérial", "Parfum & Extrait", "MEN", 3499, 4999, "Parfum / Extrait", "Woody", 50, "Square", "Black", "Very Long", "Strong", "Winter", ["Wedding / Festive", "Party / Night out"], ["Saffron", "Pink Pepper"], ["Oud", "Rose", "Leather"], ["Sandalwood", "Amber", "Patchouli"], "fn", "55,36"],
  ["mistora-ambre-nuit-edp-100ml", "Ambre Nuit", "Eau de Parfum", "UNISEX", 2999, 3999, "Eau de Parfum", "Oriental / Amber", 100, "Square", "Amber", "Very Long", "Strong", "Winter", ["Date night", "Party / Night out"], ["Saffron", "Cardamom", "Bergamot"], ["Labdanum", "Rose", "Tonka Bean"], ["Amber", "Vanilla", "Benzoin"], "fb", "58,35"],
  ["mistora-cedre-bleu-edp-100ml", "Cèdre Bleu", "Eau de Parfum", "MEN", 2499, 3299, "Eau de Parfum", "Aquatic / Marine", 100, "Square", "Blue", "Long", "Moderate", "Summer", ["Daily / Office", "Sports / Gym"], ["Sea Notes", "Grapefruit", "Mint"], ["Lavender", "Sage", "Geranium"], ["Cedarwood", "Ambroxan", "Musk"], "b", "57,38"],
  ["mistora-santal-musc-edp-100ml", "Santal Musc", "Eau de Parfum", "UNISEX", 2599, 3499, "Eau de Parfum", "Musky", 100, "Square", "Gold", "Long", "Moderate", "All Season", ["Daily / Office", "Date night"], ["Pear", "Cardamom"], ["Iris", "Sandalwood"], ["White Musk", "Cashmere Wood", "Vanilla"], "b", "57,37"],
  ["mistora-neroli-soleil-edp-100ml", "Néroli Soleil", "Eau de Parfum", "UNISEX", 2199, 2899, "Eau de Parfum", "Fresh / Citrus", 100, "Square", "Orange", "Medium", "Moderate", "Summer", ["Daily / Office", "Sports / Gym"], ["Neroli", "Bergamot", "Mandarin"], ["Orange Blossom", "Petitgrain"], ["White Musk", "Vetiver"], "n", "56,39"],
  ["mistora-iris-poudre-edp-100ml", "Iris Poudré", "Eau de Parfum", "WOMEN", 2699, 3599, "Eau de Parfum", "Musky", 100, "Square", "Violet", "Long", "Moderate", "All Season", ["Date night", "Daily / Office"], ["Pear", "Pink Pepper"], ["Iris", "Violet", "Jasmine"], ["Musk", "Vanilla", "Cashmere Wood"], "n", "56,37"],
  ["mistora-the-vert-edp-100ml", "Thé Vert", "Eau de Parfum", "UNISEX", 1999, 2699, "Eau de Parfum", "Fresh / Citrus", 100, "Square", "Green", "Medium", "Light", "Summer", ["Daily / Office", "Sports / Gym"], ["Green Tea", "Lemon", "Mint"], ["Jasmine", "Fig Leaf"], ["White Musk", "Vetiver"], "n", "58,39"],
];
// Inspired-by ("impression") line: honest names, no original-brand photography, MRP = price.
HOUSE.push(
  ["mistora-royal-ascent-edp-100ml", "Royal Ascent", "Eau de Parfum", "MEN", 2000, 2000, "Eau de Parfum", "Woody", 100, "Square", "Black", "Long", "Strong", "All Season", ["Daily / Office", "Party / Night out"], ["Pineapple", "Bergamot", "Blackcurrant", "Apple"], ["Birch", "Patchouli", "Jasmine"], ["Musk", "Oakmoss", "Ambergris", "Vanilla"], "n", "55,36", null, { inspiredBy: "Creed Aventus", image: "p-oud-imperial" }],
  ["mistora-paradise-verde-edp-100ml", "Paradise Verde", "Eau de Parfum", "MEN", 2000, 2000, "Eau de Parfum", "Fresh / Citrus", 100, "Square", "Green", "Long", "Moderate", "Summer", ["Daily / Office", "Date night"], ["Green Notes", "Sea Notes", "Mint"], ["Coconut", "Fig Leaf"], ["Tonka Bean", "Sandalwood"], "n", "58,39", null, { inspiredBy: "Jean Paul Gaultier Le Beau Paradise Garden", image: "p-the-vert" }],
  ["mistora-wild-blue-edp-100ml", "Wild Blue", "Eau de Parfum", "MEN", 1000, 1000, "Eau de Parfum", "Spicy", 100, "Square", "Blue", "Long", "Strong", "All Season", ["Daily / Office", "Party / Night out"], ["Bergamot", "Pink Pepper"], ["Lavender", "Sichuan Pepper", "Nutmeg"], ["Ambroxan", "Vanilla", "Cedarwood"], "nb", "57,38", null, { inspiredBy: "Dior Sauvage Eau de Parfum", image: "p-cedre-bleu" }],
  ["mistora-violet-noir-edp-100ml", "Violet Noir", "Eau de Parfum", "MEN", 1000, 1000, "Eau de Parfum", "Woody", 100, "Square", "Violet", "Long", "Moderate", "Winter", ["Date night", "Party / Night out"], ["Violet Leaf", "Bergamot"], ["Lavender", "Iris"], ["Vetiver", "Vanilla", "Woody Notes"], "n", "56,37", null, { inspiredBy: "Valentino Uomo Born in Roma Purple Melancholia", image: "p-iris-poudre" }],
);
const imageFor = (slug) => "p-" + slug.replace(/^mistora-/, "").replace(/-(edp|extrait)-\d+ml$/, "");

const CINEMA = [
  { title: "Find your\nsignature scent", subtitle: "Eau de parfum, extraits and attars that last from the morning meeting to midnight.", badge: "Mistora", image: M("hero-rock-poster"), video: "/media/mistora/hero-rock.mp4", ctaLabel: "Explore perfumes", ctaHref: "/perfumes" },
  { title: "The art\nof gifting", subtitle: "Boxed perfumes and discovery sets, wrapped and ready to give.", badge: "Gift sets", image: M("banner-gifting"), mobileImage: M("banner-gifting-mobile"), ctaLabel: "Shop gift sets", ctaHref: "/category/gift-sets" },
  { title: "Mist,\nall day long", subtitle: "Light body mists to spray generously, from morning to night.", badge: "Body mists", image: M("banner-body-mist"), mobileImage: M("banner-body-mist-mobile"), ctaLabel: "Shop body mists", ctaHref: "/category/body-mists" },
  { title: "The attar\nhouse", subtitle: "Alcohol-free ittars and perfume oils from Kannauj and Arabia.", badge: "Attars & oils", image: M("banner-attars"), mobileImage: M("banner-attars-mobile"), ctaLabel: "Shop attars", ctaHref: "/category/attars-oils" },
];
const DEAL_IMAGES = ["banner-gifting", "banner-attars", "banner-body-mist"];

export async function seedHouse(db) {
  const brand = await db.brand.upsert({
    where: { slug: "mistora" },
    update: {},
    create: { name: "Mistora", slug: "mistora", country: "India", isFeatured: true, sortOrder: 0, description: "The Mistora house label: eau de parfum and extraits blended in India." },
  });

  const catIds = {};
  for (const [i, [name, description, parent]] of CATEGORY_TREE.entries()) {
    const slug = slugify(name);
    const real = CATEGORY_IMAGES[slug] ? M(CATEGORY_IMAGES[slug]) : null;
    const cur = await db.category.findUnique({ where: { slug }, select: { id: true, image: true } });
    if (cur) {
      if (real && isSeedArt(cur.image)) await db.category.update({ where: { id: cur.id }, data: { image: real } });
      catIds[name] = cur.id;
    } else {
      const c = await db.category.create({ data: { name, slug, description, sortOrder: i, image: real, parentId: parent ? catIds[parent] : null } });
      catIds[name] = c.id;
    }
  }

  let made = 0;
  for (const [i, r] of HOUSE.entries()) {
    const [slug, name, category, gender, price, mrp, concentration, family, volumeMl, bottleShape, bottleColor, longevity, sillage, season, occasions, notesTop, notesHeart, notesBase, flags, sprayOrigin, sprayVideo = null, extra = {}] = r;
    const { inspiredBy, image } = extra;
    if (await db.product.findUnique({ where: { slug }, select: { id: true } })) continue;
    const forWhom = gender === "MEN" ? "for Men" : gender === "WOMEN" ? "for Women" : "Unisex";
    const conc = concentration === "Parfum / Extrait" ? "Extrait de Parfum" : concentration;
    const img = image || imageFor(slug);
    const line = (a) => a.join(", ").toLowerCase();
    await db.product.create({
      data: {
        name: `Mistora ${name} ${conc} ${volumeMl}ml ${forWhom}${inspiredBy ? ` (Inspired by ${inspiredBy})` : ""}`,
        slug,
        sku: `MS-HSE-${String(101 + i)}`,
        brandId: brand.id,
        categoryId: catIds[category],
        gender, price, mrp, costPrice: Math.round(price * 0.55),
        stock: 24, status: "ACTIVE",
        isFeatured: flags.includes("f"), isBestSeller: flags.includes("b"), isNewArrival: flags.includes("n"),
        concentration, format: "Spray Bottle", family, volumeMl, bottleShape, bottleColor, longevity, sillage, season, origin: "French",
        occasions, traits: ["Long lasting", "Cruelty-free"].slice(longevity === "Medium" ? 1 : 0),
        notesTop, notesHeart, notesBase,
        sprayOrigin, sprayVideo,
        shelfLife: "36 months from manufacture (batch & expiry printed on pack)",
        weightGrams: Math.round(volumeMl * 2.4 + 160),
        highlights: [
          `${longevity} longevity · ${sillage.toLowerCase()} projection`,
          `${family} family: ${line(notesHeart.slice(0, 2))}`,
          `Best for ${occasions[0].toLowerCase()} in ${season === "All Season" ? "any season" : season.toLowerCase()}`,
          `${volumeMl} ml ${conc.toLowerCase()} in a weighted glass flacon`,
        ],
        shortDescription: `${inspiredBy ? `Our impression of ${inspiredBy}. ` : ""}${notesTop.join(", ")} on top, ${line(notesHeart)} at heart and a ${line(notesBase)} dry-down.`,
        description: `<p><strong>Mistora ${name}</strong> opens with ${line(notesTop)}, then settles into a heart of ${line(notesHeart)}. As it dries down, ${line(notesBase)} keep it close to skin for hours.</p><p>A ${family.toLowerCase()} ${conc.toLowerCase()} made for ${occasions.map((o) => o.toLowerCase()).join(" and ")}, blended in small batches by the Mistora house. Delivered across India with Cash on Delivery.</p>${inspiredBy ? `<p><em>Inspired by ${inspiredBy}. Mistora ${name} is an original Mistora fragrance with a similar scent profile; it is not the original product, and Mistora is not affiliated with or endorsed by the owner of that brand. The name is used only to describe the scent.</em></p>` : ""}<ul><li>Concentration: ${concentration}</li><li>Longevity: ${longevity} · Projection: ${sillage}</li><li>Best season: ${season}</li><li>Volume: ${volumeMl} ml</li></ul>`,
        tags: ["mistora", ...(inspiredBy ? [`inspired by ${inspiredBy.toLowerCase()}`, "impression perfume"] : []), family.toLowerCase(), conc.toLowerCase(), `perfume ${forWhom.toLowerCase()}`, ...notesHeart.map((n) => n.toLowerCase())].slice(0, 12),
        ...(inspiredBy ? {} : { ratingAvg: 4.5 + (i % 5) / 10, ratingCount: 18 + i * 9, soldCount: 40 + ((i * 37) % 120) }),
        images: { create: [{ url: M(img), width: 1600, height: 2000, blurData: BLUR[img] || null, alt: `Mistora ${name} ${conc.toLowerCase()} bottle`, position: 0 }] },
      },
    });
    made++;
  }

  // Cinematic hero (only when the admin hasn't built one yet).
  if ((await db.banner.count({ where: { placement: "home_cinema" } })) === 0) {
    for (const [i, b] of CINEMA.entries()) await db.banner.create({ data: { ...b, placement: "home_cinema", theme: "ink", sortOrder: i } });
  }
  // Deal-slider banners still showing drawn seed art get real photography.
  const deals = await db.banner.findMany({ where: { placement: "home_hero" }, orderBy: { sortOrder: "asc" }, select: { id: true, image: true } });
  for (const [i, b] of deals.entries()) {
    if (b.image && isSeedArt(b.image)) await db.banner.update({ where: { id: b.id }, data: { image: M(DEAL_IMAGES[i % DEAL_IMAGES.length]) } });
  }
  // Demo collections with drawn art.
  const COLLECTION_IMAGES = { "the-oud-edit": "p-oud-imperial", "summer-fresh": "p-neroli-soleil", "under-999": "banner-body-mist", "wedding-festive": "banner-gifting" };
  for (const [slug, img] of Object.entries(COLLECTION_IMAGES)) {
    const c = await db.collection.findUnique({ where: { slug }, select: { id: true, image: true } });
    if (c && isSeedArt(c.image)) await db.collection.update({ where: { id: c.id }, data: { image: M(img) } });
  }
  console.log(`✓ Mistora house catalogue (${made} new products), cinematic banners, category photos`);
}
