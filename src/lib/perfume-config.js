/**
 * Pure data for the product spray demo: liquid tints, family colours and, most importantly,
 * how each product format is applied. Shared by the 3D scene and the DOM overlays (labels, guides),
 * so it must stay free of three.js imports.
 */

export const TINT = {
  Amber: "#e8a03a",
  Gold: "#e9b949",
  Rose: "#f27fa6",
  Pink: "#ff9ec4",
  Blush: "#f7c6cf",
  Purple: "#8b4fd8",
  Violet: "#b48cff",
  Blue: "#3a7bd5",
  Aqua: "#38d1d1",
  Green: "#3fb67a",
  Lime: "#b8e04a",
  Clear: "#eef4fa",
  Black: "#2a1f2e",
  Red: "#d83a4a",
  Orange: "#ff8a3d",
  Brown: "#7a4a2a",
};

/** Family → [glow colour, backdrop from, backdrop to] */
export const FAMILY_THEME = {
  Floral: ["#ff7eb6", "#ff9ccc", "#7b1f5c"],
  Woody: ["#c98a4b", "#e7b47a", "#3a2214"],
  "Oriental / Amber": ["#f2a93b", "#ffcf7a", "#5a1f0e"],
  "Fresh / Citrus": ["#f5d63d", "#fff08a", "#0f5a4a"],
  "Aquatic / Marine": ["#3bb6e8", "#8fe3ff", "#0b2f5c"],
  "Fruity / Gourmand": ["#ff6f61", "#ffb199", "#5c1430"],
  Spicy: ["#e0583a", "#ff9a6b", "#3d0f14"],
  Musky: ["#c9a7e8", "#ead9ff", "#2e1a47"],
  "Leather / Smoky": ["#8a6a5a", "#c9a48c", "#1c1412"],
};
export const DEFAULT_THEME = ["#d81b72", "#ff8ac0", "#3b0f4a"];

export const familyTheme = (family) => FAMILY_THEME[family] || DEFAULT_THEME;

export function tintFor(bottleColor, family) {
  if (bottleColor && TINT[bottleColor]) return TINT[bottleColor];
  if (bottleColor && /^#[0-9a-f]{6}$/i.test(bottleColor)) return bottleColor;
  const key = Object.keys(TINT).find((k) => bottleColor && bottleColor.toLowerCase().includes(k.toLowerCase()));
  if (key) return TINT[key];
  return familyTheme(family)[0];
}

/**
 * How each format is applied — drives the 3D animation (`mode`) and the "How to apply" guide.
 * distance: suggested spray distance; spots: where to apply.
 */
export const APPLY_GUIDE = {
  "Spray Bottle": {
    mode: "spray",
    verb: "Spray",
    title: "Fine-mist atomiser",
    summary: "A pump atomiser breaks the perfume into a fine, even mist.",
    distance: "15–20 cm",
    spots: ["Wrists", "Neck", "Behind ears", "Chest"],
    tip: "2–4 sprays on pulse points. Don't rub. Let it dry on its own.",
  },
  "Pocket Spray": {
    mode: "pocket",
    verb: "Spray",
    title: "Travel / pocket spray",
    summary: "A slim atomiser that gives a short, focused burst. Made for touch-ups on the go.",
    distance: "10–15 cm",
    spots: ["Wrists", "Neck", "Collar"],
    tip: "1–2 quick sprays for a refresh during the day.",
  },
  Miniature: {
    mode: "mini",
    verb: "Spray",
    title: "Miniature / tester",
    summary: "A tiny atomiser vial. Try a scent for a few days before buying the full bottle.",
    distance: "10–15 cm",
    spots: ["Wrist", "Back of hand"],
    tip: "Test on skin, not paper. Smell it again after 30 minutes for the true dry-down.",
  },
  "Body Mist": {
    mode: "mist",
    verb: "Mist",
    title: "Body mist: wide cloud",
    summary: "A light, low-concentration mist that sprays as a wide, airy cloud over the body.",
    distance: "25–30 cm",
    spots: ["Arms", "Torso", "Clothes", "Walk-through"],
    tip: "Spray generously after a shower. Reapply every 1–2 hours.",
  },
  "Hair Mist": {
    mode: "hair",
    verb: "Mist",
    title: "Hair mist: soft veil",
    summary: "A gentle, low-alcohol veil made for hair. It moves with you.",
    distance: "30 cm",
    spots: ["Lengths of hair", "Ends", "Scarf"],
    tip: "Mist over brushed hair from a distance. Avoid the scalp.",
  },
  Deodorant: {
    mode: "jet",
    verb: "Spray",
    title: "Deodorant: continuous jet",
    summary: "An aerosol can that releases a steady, fast jet of fragrance and sweat control.",
    distance: "15 cm",
    spots: ["Underarms", "Chest", "Back"],
    tip: "Shake well. Spray for 2–3 seconds per area on dry skin.",
  },
  Attar: {
    mode: "dab",
    verb: "Dab",
    title: "Attar: glass dab-stick",
    summary: "An alcohol-free perfume oil. The glass stick picks up a drop to dab on skin.",
    distance: "Direct touch",
    spots: ["Wrists", "Behind ears", "Beard / collar", "Inside elbow"],
    tip: "A single drop is enough. Warm skin lets it bloom slowly for hours.",
  },
  "Roll-on": {
    mode: "roll",
    verb: "Roll",
    title: "Roll-on: applicator ball",
    summary: "A steel or glass ball glides the perfume straight onto skin. No mist, no waste.",
    distance: "Direct touch",
    spots: ["Wrists", "Neck", "Behind ears"],
    tip: "Roll 2–3 strokes and let it settle. Clean the ball now and then.",
  },
  "Solid Perfume": {
    mode: "solid",
    verb: "Swipe",
    title: "Solid perfume balm",
    summary: "A wax-based balm in a compact. Swipe with a fingertip and press onto skin.",
    distance: "Direct touch",
    spots: ["Wrists", "Neck", "Cuticles"],
    tip: "Rub a fingertip on the balm twice and press it onto pulse points. TSA friendly.",
  },
  "Gift Set": {
    mode: "set",
    verb: "Spray",
    title: "Gift set: discovery trio",
    summary: "Several bottles in one box, each with its own atomiser. Made for gifting and layering.",
    distance: "15–20 cm",
    spots: ["Layer on pulse points", "Wear by mood"],
    tip: "Try one per day, then layer two you love for a signature scent.",
  },
  "Room & Car": {
    mode: "diffuser",
    verb: "Diffuse",
    title: "Room & car: reed diffuser",
    summary: "Rattan reeds draw up the fragrance oil and release it into the air, around the clock.",
    distance: "In the room",
    spots: ["Living room", "Wardrobe", "Car dashboard"],
    tip: "Flip the reeds once a week to refresh the throw.",
  },
};

export const guideFor = (format) => APPLY_GUIDE[format] || APPLY_GUIDE["Spray Bottle"];

/** Order used for the "Know your format" switcher on home / category pages. */
export const FORMAT_ORDER = ["Spray Bottle", "Body Mist", "Attar", "Roll-on", "Deodorant", "Pocket Spray", "Hair Mist", "Solid Perfume", "Gift Set", "Miniature", "Room & Car"];
