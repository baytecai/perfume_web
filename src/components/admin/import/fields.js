/**
 * Shared (client + server) definition of the product CSV format.
 * The template, the column auto-mapper, the importer and the exporter all use these keys as headers,
 * so an exported file can be re-imported unchanged.
 */

export const IMPORT_FIELDS = [
  { key: "name", label: "Name", group: "Basics", required: true, syn: ["title", "product name", "product title", "product"] },
  { key: "brand", label: "Brand", group: "Basics", required: true, syn: ["brand name", "make", "manufacturer", "vendor"] },
  { key: "sku", label: "SKU", group: "Basics", syn: ["product code", "item code", "code", "variant sku"] },
  { key: "modelNumber", label: "Model number", group: "Basics", syn: ["model", "model no", "model num", "reference", "ref", "ref no"] },
  { key: "category", label: "Category", group: "Basics", syn: ["category name", "type", "product type", "collection"] },
  { key: "gender", label: "Gender", group: "Basics", syn: ["for", "sex", "ideal for", "audience"] },
  { key: "status", label: "Status", group: "Basics", syn: ["state", "published", "visibility"] },
  { key: "price", label: "Price ₹", group: "Pricing & stock", required: true, syn: ["selling price", "sale price", "offer price", "sp", "our price", "variant price"] },
  { key: "mrp", label: "MRP ₹", group: "Pricing & stock", syn: ["list price", "original price", "compare at price", "compare price", "retail price", "variant compare at price"] },
  { key: "costPrice", label: "Cost price ₹", group: "Pricing & stock", syn: ["cost", "purchase price", "cp", "cost per item"] },
  { key: "stock", label: "Stock", group: "Pricing & stock", syn: ["qty", "quantity", "inventory", "units", "inventory qty", "variant inventory qty"] },
  { key: "lowStockAt", label: "Low stock at", group: "Pricing & stock", syn: ["low stock", "reorder level", "low stock threshold", "reorder point"] },
  { key: "codAvailable", label: "COD available", group: "Pricing & stock", syn: ["cod", "cash on delivery"] },
  { key: "shortDescription", label: "Short description", group: "Copy", syn: ["summary", "tagline", "subtitle", "short desc"] },
  { key: "description", label: "Description", group: "Copy", syn: ["long description", "details", "body", "body html", "desc", "product description"] },
  { key: "highlights", label: "Highlights (|)", group: "Copy", syn: ["bullets", "key features", "bullet points", "usp"] },
  { key: "tags", label: "Tags (|)", group: "Copy", syn: ["keywords", "tag"] },
  { key: "seoTitle", label: "SEO title", group: "Copy", syn: ["meta title", "seo name", "page title"] },
  { key: "seoDesc", label: "SEO description", group: "Copy", syn: ["seo description", "meta description", "meta desc"] },
  { key: "concentration", label: "Concentration", group: "Specs", syn: ["strength", "concentration type", "edp/edt", "perfume type"] },
  { key: "format", label: "Product type", group: "Specs", syn: ["format", "product format", "spray type", "applicator", "variant type"] },
  { key: "family", label: "Fragrance family", group: "Specs", syn: ["family", "olfactory family", "scent family", "scent type", "accord"] },
  { key: "volumeMl", label: "Volume (ml)", group: "Specs", syn: ["volume", "size", "ml", "quantity ml", "net volume", "net content"] },
  { key: "bottleShape", label: "Bottle shape", group: "Specs", syn: ["shape", "bottle"] },
  { key: "bottleColor", label: "Bottle / liquid colour", group: "Specs", syn: ["colour", "color", "liquid colour", "bottle colour"] },
  { key: "longevity", label: "Longevity", group: "Specs", syn: ["lasting", "longevity hours", "lasting time"] },
  { key: "sillage", label: "Projection", group: "Specs", syn: ["sillage", "projection", "throw"] },
  { key: "season", label: "Season", group: "Specs", syn: ["best season", "weather"] },
  { key: "origin", label: "Origin", group: "Specs", syn: ["country", "made in", "region", "style origin"] },
  { key: "notesTop", label: "Top notes (|)", group: "Notes", syn: ["top notes", "head notes", "opening notes", "top"] },
  { key: "notesHeart", label: "Heart notes (|)", group: "Notes", syn: ["heart notes", "middle notes", "mid notes", "heart"] },
  { key: "notesBase", label: "Base notes (|)", group: "Notes", syn: ["base notes", "dry down", "drydown", "base"] },
  { key: "occasions", label: "Occasions (|)", group: "Notes", syn: ["occasion", "best for", "use"] },
  { key: "traits", label: "Ingredients / traits (|)", group: "Notes", syn: ["ingredients", "traits", "free from", "properties"] },
  { key: "shelfLife", label: "Shelf life", group: "Specs", syn: ["expiry", "best before", "shelf life months"] },
  { key: "weightGrams", label: "Weight (g)", group: "Specs", syn: ["weight", "weight g", "weight gm", "grams"] },
  { key: "images", label: "Images (| URLs)", group: "Media & flags", syn: ["image", "image urls", "image url", "image src", "photos", "pictures", "photo", "img"] },
  { key: "aiImages", label: "AI-generated images (yes/no)", group: "Media & flags", syn: ["ai images", "ai image", "ai generated images", "illustration"] },
  { key: "isFeatured", label: "Featured", group: "Media & flags", syn: ["featured", "is featured"] },
  { key: "isNewArrival", label: "New arrival", group: "Media & flags", syn: ["new arrival", "new", "is new"] },
  { key: "isBestSeller", label: "Best seller", group: "Media & flags", syn: ["best seller", "bestseller", "is bestseller"] },
];

export const IMPORT_KEYS = IMPORT_FIELDS.map((f) => f.key);

export const normHeader = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Map CSV headers onto target keys: { [header]: key | "" }. Each key used at most once. */
export function autoMap(headers) {
  const lookup = new Map();
  for (const f of IMPORT_FIELDS) lookup.set(normHeader(f.key), f.key);
  for (const f of IMPORT_FIELDS) for (const s of f.syn) if (!lookup.has(normHeader(s))) lookup.set(normHeader(s), f.key);
  const used = new Set();
  const out = {};
  for (const h of headers) {
    const k = lookup.get(normHeader(h));
    if (k && !used.has(k)) {
      out[h] = k;
      used.add(k);
    } else out[h] = "";
  }
  return out;
}

export const TEMPLATE_EXAMPLES = [
  {
    name: "Armaf Club de Nuit Intense Eau de Parfum 105ml for Men",
    brand: "Armaf",
    sku: "",
    modelNumber: "CDNI-105",
    category: "Eau de Parfum",
    gender: "Men",
    status: "DRAFT",
    price: "₹2,499",
    mrp: "3499",
    costPrice: "1600",
    stock: "12",
    lowStockAt: "3",
    codAvailable: "yes",
    shortDescription: "A smoky pineapple-birch opening that settles into musk and vanilla. Built to last all day.",
    description: "<p>Bold, smoky and confident.</p><ul><li>8-10 hours on skin</li><li>Strong projection</li></ul>",
    highlights: "Lasts 8-10 hours|Smoky pineapple opening|Perfect for evenings",
    tags: "armaf|long lasting perfume for men|edp for men|gift for him",
    seoTitle: "Armaf Club de Nuit Intense EDP 105ml for Men",
    seoDesc: "Shop Armaf Club de Nuit Intense Eau de Parfum 105ml. Smoky, fruity, long lasting. Cash on Delivery across India.",
    concentration: "EDP",
    format: "Spray Bottle",
    family: "Woody",
    volumeMl: "105 ml",
    bottleShape: "Tall",
    bottleColor: "Black",
    longevity: "Long",
    sillage: "Strong",
    season: "Winter",
    origin: "Arabian",
    notesTop: "Lemon|Pineapple|Bergamot|Blackcurrant",
    notesHeart: "Birch|Jasmine|Rose",
    notesBase: "Musk|Ambergris|Vanilla",
    occasions: "Party / Night out|Date night",
    traits: "Long lasting",
    shelfLife: "36 months",
    weightGrams: "380",
    images: "https://example.com/cdni-front.jpg|https://example.com/cdni-box.jpg",
    isFeatured: "no",
    isNewArrival: "yes",
    isBestSeller: "no",
  },
  {
    name: "Ajmal Mukhallat Attar 12ml Unisex",
    brand: "Ajmal",
    sku: "",
    modelNumber: "",
    category: "Attar",
    gender: "Unisex",
    status: "ACTIVE",
    price: "899",
    mrp: "1199",
    costPrice: "",
    stock: "20",
    lowStockAt: "4",
    codAvailable: "true",
    shortDescription: "",
    description: "",
    highlights: "",
    tags: "",
    seoTitle: "",
    seoDesc: "",
    concentration: "attar oil",
    format: "attar",
    family: "oud",
    volumeMl: "12",
    bottleShape: "Flacon",
    bottleColor: "Amber",
    longevity: "very long",
    sillage: "moderate",
    season: "all season",
    origin: "Arabian",
    notesTop: "Saffron",
    notesHeart: "Rose",
    notesBase: "Oud|Amber",
    occasions: "Prayer / Attar|Wedding / Festive",
    traits: "Alcohol-free",
    shelfLife: "",
    weightGrams: "",
    images: "",
    isFeatured: "",
    isNewArrival: "",
    isBestSeller: "",
  },
];
