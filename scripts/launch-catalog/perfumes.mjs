// Launch catalogue fixes for Mistora: clean product names, and four new products so every
// category has at least two. build-perfumes.mjs turns this into rows for POST /api/admin/import.

/** SKU → corrected display name (removes doubled brand / format words). Unlisted SKUs keep their name. */
export const CLEAN_NAMES = {
  "AU-AJM-1016": "Ajmal Oud Mukhallat Attar 12ml Unisex",
  "AU-AJM-1017": "Ajmal Shamamatul Amber Attar 10ml Unisex",
  "AU-AJM-1019": "Ajmal White Musk Roll-on 10ml Unisex",
  "AU-AUR-1012": "Mistora Select Velvet Iris Extrait de Parfum 50ml for Women",
  "AU-AUR-1013": "Mistora Select Neroli Breeze Eau de Cologne 150ml Unisex",
  "AU-AUR-1018": "Mistora Select Kannauj Gulab Ittar 8ml for Women",
  "AU-AUR-1020": "Mistora Select Sandal Roll-on 8ml for Men",
  "AU-AUR-1022": "Mistora Select Coconut Lime Body Mist 200ml Unisex",
  "AU-AUR-1023": "Mistora Select Vanilla Cashmere Body Mist 250ml for Women",
  "AU-AUR-1029": "Mistora Select Luxury Discovery Trio Gift Set 90ml Unisex",
  "AU-AUR-1032": "Mistora Select Rose Oud Pocket Perfume 18ml Unisex",
  "AU-AUR-1033": "Mistora Select Discovery Miniature Vial 5ml Unisex",
  "AU-AUR-1034": "Mistora Select Silk Petal Hair Mist 100ml for Women",
  "AU-AUR-1035": "Mistora Select Jasmine Solid Perfume 15g for Women",
  "AU-AUR-1036": "Mistora Select Amber Woods Reed Diffuser 200ml",
  "AU-BEL-1021": "Bella Vita Strawberry Crush Body Mist 250ml for Women",
  "AU-BEL-1030": "Bella Vita His & Hers Gift Box 80ml Unisex",
  "AU-FOG-1024": "Fogg Marco Deodorant 150ml for Men",
  "AU-FOG-1025": "Fogg Napoleon Deodorant 150ml for Men",
  "AU-NIK-1028": "Nike Up or Down Deodorant 200ml for Women",
  "AU-PAR-1026": "Park Avenue Voyage Deodorant 150ml for Men",
  "AU-RAS-1031": "Rasasi Hawas Pocket Spray 20ml for Men",
  "AU-WIL-1027": "Wild Stone Edge Deodorant 150ml for Men",
};

/** New Mistora Select products (Cologne, Hair Mist, Solid Perfume and Room & Car had only one each). */
export const NEW_PERFUMES = [
  {
    sku: "AU-AUR-1037", name: "Mistora Select Bergamot Vetiver Eau de Cologne 100ml for Men", brand: "Mistora", category: "eau-de-cologne", gender: "MEN",
    price: 899, mrp: 1299, stock: 20, concentration: "Eau de Cologne", format: "Spray Bottle", family: "Fresh / Citrus", volumeMl: 100,
    bottleShape: "Tall", bottleColor: "Green", longevity: "Short", sillage: "Moderate", season: "Summer", origin: "French",
    notesTop: ["Bergamot", "Lemon"], notesHeart: ["Neroli", "Lavender"], notesBase: ["Vetiver", "Cedarwood"],
    occasions: ["Daily / Office", "Sports / Gym"], traits: ["Vegan", "Cruelty-free"],
    shortDescription: "Bergamot and lemon on top, neroli and lavender at heart, and a clean vetiver-cedar dry-down.",
    body: "A crisp citrus cologne for hot days and early mornings. Splash it on after a shower or carry it to the gym.",
  },
  {
    sku: "AU-AUR-1038", name: "Mistora Select Oud Saffron Hair Mist 100ml Unisex", brand: "Mistora", category: "hair-mist", gender: "UNISEX",
    price: 599, mrp: 899, stock: 20, concentration: "Eau Fraiche", format: "Hair Mist", family: "Oriental / Amber", volumeMl: 100,
    bottleShape: "Cylinder", bottleColor: "Amber", longevity: "Short", sillage: "Light", season: "Winter", origin: "Arabian",
    notesTop: ["Saffron"], notesHeart: ["Rose", "Oud accord"], notesBase: ["Amber", "Musk"],
    occasions: ["Wedding / Festive", "Date night"], traits: ["Alcohol-free"],
    shortDescription: "Saffron on top, rose and a soft oud accord at heart, settling into amber and musk.",
    body: "A gentle, alcohol-free mist that leaves a warm oud trail in your hair without drying it.",
  },
  {
    sku: "AU-AUR-1039", name: "Mistora Select Oud Amber Solid Perfume 15g Unisex", brand: "Mistora", category: "solid-perfume", gender: "UNISEX",
    price: 499, mrp: 749, stock: 20, concentration: "Perfume Oil", format: "Solid Perfume", family: "Oriental / Amber", volumeMl: 15,
    bottleShape: "Round", bottleColor: "Gold", longevity: "Medium", sillage: "Light", season: "All Season", origin: "Indian",
    notesTop: ["Bergamot"], notesHeart: ["Oud", "Amber"], notesBase: ["Vanilla", "Sandalwood"],
    occasions: ["Daily / Office", "Date night"], traits: ["Alcohol-free", "Vegan"],
    shortDescription: "A balm of bergamot, oud and amber over vanilla and sandalwood, in a pocket-size compact.",
    body: "Dab it on wrists and behind the ears. It is spill-proof, travel-friendly and wears close to the skin.",
  },
  {
    sku: "AU-AUR-1040", name: "Mistora Select Fresh Linen Car Perfume 60ml", brand: "Mistora", category: "room-car", gender: "UNISEX",
    price: 449, mrp: 699, stock: 20, concentration: "Perfume Oil", format: "Room & Car", family: "Fresh / Citrus", volumeMl: 60,
    bottleShape: "Cylinder", bottleColor: "Aqua", longevity: "Very Long", sillage: "Moderate", season: "All Season", origin: "Indian",
    notesTop: ["Lemon", "Green Apple"], notesHeart: ["Lavender", "Cotton Flower"], notesBase: ["White Musk"],
    occasions: ["Daily / Office"], traits: ["Long lasting"],
    shortDescription: "Lemon and green apple over lavender and cotton flower, with a clean musk base.",
    body: "Clip it to the car vent or set it on a shelf. A fresh, just-washed scent that lasts for weeks.",
  },
];
