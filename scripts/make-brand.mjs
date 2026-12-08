// Generates every Mistora brand asset from vector art (no master image or database needed):
//   public/logo.png         lockup, dark text (light backgrounds)
//   public/logo-light.png   lockup, white text (dark backgrounds)
//   public/logo-icon.png    bottle mark, 512px transparent
//   public/icon-192.png / icon-512.png   PWA icons (gradient tile)
//   src/app/icon.png        favicon (64px)      src/app/apple-icon.png (180px)
//   public/og-default.jpg   1200×630 social share card
// Usage: node scripts/make-brand.mjs
import sharp from "sharp";
import { perfumeSvg } from "../prisma/perfume-art.mjs";

const GRAD = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset=".5" stop-color="#d81b72"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>`;

/** Bottle mark on a 240×240 grid: faceted flacon, cap and three mist dots. */
const mark = (fill = "url(#g)", glass = "#ffffff") => `
  <path d="M84 96h72l16 22v86a22 22 0 0 1-22 22H90a22 22 0 0 1-22-22v-86z" fill="${fill}"/>
  <path d="M92 124h56v64a12 12 0 0 1-12 12h-32a12 12 0 0 1-12-12z" fill="${glass}" opacity=".28"/>
  <path d="M100 150c10-14 30-14 40 0-10 14-30 14-40 0z" fill="${glass}" opacity=".85"/>
  <rect x="100" y="70" width="40" height="22" rx="5" fill="${fill}"/>
  <rect x="108" y="54" width="24" height="14" rx="4" fill="${fill}" opacity=".8"/>
  <circle cx="160" cy="52" r="7" fill="${fill}" opacity=".85"/>
  <circle cx="182" cy="38" r="5.5" fill="${fill}" opacity=".6"/>
  <circle cx="178" cy="66" r="4.5" fill="${fill}" opacity=".45"/>`;

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Segoe UI, Arial, sans-serif";

function lockup(dark) {
  const ink = dark ? "#2a0b33" : "#ffffff";
  const sub = dark ? "#d81b72" : "#ffd6ea";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="240" viewBox="0 0 1280 240"><defs>${GRAD}</defs>
    ${mark()}
    <text x="236" y="160" font-family="${SERIF}" font-style="italic" font-weight="700" font-size="132" letter-spacing="-2" fill="${ink}">Mistora</text>
    <text x="792" y="128" font-family="${SANS}" font-weight="700" font-size="44" letter-spacing="14" fill="${sub}">PERFUME</text>
    <rect x="794" y="148" width="318" height="6" rx="3" fill="url(#g)"/>
  </svg>`;
}

const tile = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 240 240"><defs>${GRAD}</defs>
  <rect width="240" height="240" rx="54" fill="url(#g)"/>
  <g transform="translate(6 8)">${mark("#ffffff", "#d81b72")}</g></svg>`;

const png = (svg) => sharp(Buffer.from(svg)).png();

await png(lockup(true)).trim().toFile("public/logo.png");
await png(lockup(false)).trim().toFile("public/logo-light.png");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="40 20 160 220"><defs>${GRAD}</defs>${mark()}</svg>`))
  .png().toFile("public/logo-icon.png");
await png(tile(512)).resize(512).toFile("public/icon-512.png");
await png(tile(512)).resize(192).toFile("public/icon-192.png");
await png(tile(512)).resize(180).toFile("src/app/apple-icon.png");
await png(tile(512)).resize(64).toFile("src/app/icon.png");

// ---- OG card ----
const bottles = [
  { brand: "Mistora", name: "Rose Oud", format: "Spray Bottle", bottleShape: "Flacon", bottleColor: "Rose", family: "Floral", seed: 1 },
  { brand: "Mistora", name: "Amber Attar", format: "Attar", bottleShape: "Round", bottleColor: "Gold", family: "Oriental / Amber", seed: 2 },
  { brand: "Mistora", name: "Sea Mist", format: "Body Mist", bottleShape: "Cylinder", bottleColor: "Aqua", family: "Aquatic / Marine", seed: 3 },
];
const shots = await Promise.all(
  bottles.map((b, i) => sharp(Buffer.from(perfumeSvg(b))).resize(i === 1 ? 300 : 250).png().toBuffer())
);
const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs>${GRAD}
    <radialGradient id="r" cx=".75" cy=".45" r=".6"><stop offset="0" stop-color="#ffb3d6"/><stop offset="1" stop-color="#fff6ef" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="630" fill="#fff6ef"/>
  <rect width="1200" height="630" fill="url(#r)"/>
  <circle cx="1080" cy="80" r="160" fill="#a77bff" opacity=".18"/>
  <circle cx="700" cy="600" r="140" fill="#ff8a3d" opacity=".15"/>
  <text x="72" y="300" font-family="${SERIF}" font-style="italic" font-weight="700" font-size="76" fill="#2a0b33">Find your</text>
  <text x="72" y="380" font-family="${SERIF}" font-style="italic" font-weight="700" font-size="76" fill="#d81b72">signature scent</text>
  <text x="72" y="436" font-family="${SANS}" font-size="26" fill="#5b4a63">EDPs · Attars · Body mists · Gift sets</text>
  <rect x="72" y="474" width="330" height="52" rx="26" fill="url(#g)"/>
  <text x="237" y="508" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="21" fill="#fff">Cash on Delivery · India</text>
</svg>`;
const logo = await sharp("public/logo.png").resize({ width: 420 }).toBuffer();
await sharp(Buffer.from(bg))
  .composite([
    { input: logo, left: 72, top: 96 },
    { input: shots[0], left: 700, top: 150 },
    { input: shots[2], left: 940, top: 170 },
    { input: shots[1], left: 790, top: 100 },
  ])
  .jpeg({ quality: 86 })
  .toFile("public/og-default.jpg");

console.log("brand assets written");
