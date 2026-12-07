// Procedural product photography for the demo catalogue: SVG → (sharp) → WebP.
// Every format gets its own bottle silhouette, every fragrance family its own colours and decor,
// so the store is full of distinct, colourful images on first boot. Replace with real photos any time.

const TINT = {
  Amber: "#e8a03a", Gold: "#e9b949", Rose: "#f27fa6", Pink: "#ff9ec4", Blush: "#f7c6cf", Purple: "#8b4fd8",
  Violet: "#b48cff", Blue: "#3a7bd5", Aqua: "#38d1d1", Green: "#3fb67a", Lime: "#b8e04a", Clear: "#e9f1f8",
  Black: "#2a1f2e", Red: "#d83a4a", Orange: "#ff8a3d", Brown: "#7a4a2a",
};

/** family → [light bg, mid bg, deep bg, decor colour, decor colour 2] */
const FAMILY = {
  Floral: ["#ffe3f0", "#ff9cc9", "#c2185b", "#ff5fa2", "#ffd1e6"],
  Woody: ["#f6e6d3", "#d9a46f", "#6b3f1d", "#a8693a", "#e8c39b"],
  "Oriental / Amber": ["#fff0d6", "#ffbf5e", "#9a3b12", "#f08a24", "#ffd88f"],
  "Fresh / Citrus": ["#fbffd6", "#ffe55c", "#2f9e6e", "#ffd400", "#9be37d"],
  "Aquatic / Marine": ["#e0f6ff", "#6fd0f5", "#0b4f8a", "#2fa9e0", "#b8ecff"],
  "Fruity / Gourmand": ["#ffe8e2", "#ff9d85", "#b3263e", "#ff5c6c", "#ffc2a8"],
  Spicy: ["#ffe9dc", "#ff8f5a", "#7d1f12", "#e5482a", "#ffc49d"],
  Musky: ["#f3ebff", "#c7a8f2", "#4b2a7a", "#a983e6", "#e6d8ff"],
  "Leather / Smoky": ["#efe7e2", "#b39280", "#2c201b", "#7a5a4b", "#d6c3b7"],
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const rnd = (seed) => {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  return () => {
    x = Math.sin(x) * 10000;
    return x - Math.floor(x);
  };
};

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  r = Math.round((f - r) * p + r);
  g = Math.round((f - g) * p + g);
  b = Math.round((f - b) * p + b);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/* ───────────── decor per family ───────────── */
function decor(family, c1, c2, seed, dense = 1) {
  const r = rnd(seed);
  const items = [];
  const n = Math.round(10 * dense);
  for (let i = 0; i < n; i++) {
    const x = 60 + r() * 680;
    const y = 80 + r() * 820;
    if (x > 250 && x < 550 && y > 200 && y < 860) continue; // keep the bottle clear
    const s = 0.6 + r() * 1.1;
    const rot = Math.round(r() * 360);
    const col = r() > 0.5 ? c1 : c2;
    switch (family) {
      case "Floral":
        items.push(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" opacity=".9">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-18" rx="11" ry="20" fill="${col}" transform="rotate(${a})"/>`).join("")}<circle r="7" fill="#ffd54a"/></g>`);
        break;
      case "Fresh / Citrus":
        items.push(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="30" fill="${col}"/><circle r="25" fill="#fffbe0"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M0 0 L${(Math.cos((a * Math.PI) / 180) * 22).toFixed(1)} ${(Math.sin((a * Math.PI) / 180) * 22).toFixed(1)} L${(Math.cos(((a + 40) * Math.PI) / 180) * 22).toFixed(1)} ${(Math.sin(((a + 40) * Math.PI) / 180) * 22).toFixed(1)}Z" fill="${col}" opacity=".85"/>`).join("")}</g>`);
        break;
      case "Woody":
        items.push(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-6" y="-48" width="12" height="96" rx="6" fill="${col}"/><rect x="-6" y="-48" width="4" height="96" rx="2" fill="#fff" opacity=".18"/></g>`);
        break;
      case "Aquatic / Marine":
        items.push(`<circle cx="${x}" cy="${y}" r="${(10 + r() * 22) * s}" fill="none" stroke="${col}" stroke-width="3" opacity=".75"/><circle cx="${x - 5}" cy="${y - 6}" r="4" fill="#fff" opacity=".8"/>`);
        break;
      case "Oriental / Amber":
        items.push(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 -26 L7 -7 L27 -7 L11 5 L17 25 L0 13 L-17 25 L-11 5 L-27 -7 L-7 -7Z" fill="${col}"/></g>`);
        break;
      case "Spicy":
        items.push(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="0" cy="-16" rx="6" ry="15" fill="${col}" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#5a1a0e"/></g>`);
        break;
      case "Fruity / Gourmand":
        items.push(`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-10" cy="0" r="14" fill="${col}"/><circle cx="10" cy="4" r="12" fill="${shade(col, -0.15)}"/><path d="M0 -12 q6 -16 18 -16" stroke="#3a7d3a" stroke-width="3" fill="none"/></g>`);
        break;
      case "Musky":
        items.push(`<g transform="translate(${x} ${y}) scale(${s})" opacity=".85"><circle cx="-18" cy="0" r="18" fill="${col}"/><circle cx="4" cy="-8" r="22" fill="${col}"/><circle cx="24" cy="2" r="16" fill="${col}"/></g>`);
        break;
      default:
        items.push(`<path d="M${x} ${y} q 30 -40 0 -80 q -30 -40 0 -80" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/>`);
    }
  }
  return items.join("");
}

/* ───────────── bottles ───────────── */
function defs(tint, cap) {
  return `
  <linearGradient id="glass" x1="0" x2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".75"/>
    <stop offset=".18" stop-color="#ffffff" stop-opacity=".18"/>
    <stop offset=".6" stop-color="#ffffff" stop-opacity=".08"/>
    <stop offset=".92" stop-color="#ffffff" stop-opacity=".35"/>
    <stop offset="1" stop-color="#ffffff" stop-opacity=".7"/>
  </linearGradient>
  <linearGradient id="liquid" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${shade(tint, 0.35)}"/>
    <stop offset=".55" stop-color="${tint}"/>
    <stop offset="1" stop-color="${shade(tint, -0.35)}"/>
  </linearGradient>
  <linearGradient id="cap" x1="0" x2="1">
    <stop offset="0" stop-color="${shade(cap, -0.35)}"/>
    <stop offset=".3" stop-color="${shade(cap, 0.45)}"/>
    <stop offset=".55" stop-color="${cap}"/>
    <stop offset="1" stop-color="${shade(cap, -0.45)}"/>
  </linearGradient>
  <linearGradient id="metal" x1="0" x2="1">
    <stop offset="0" stop-color="${shade(tint, -0.4)}"/>
    <stop offset=".25" stop-color="${shade(tint, 0.5)}"/>
    <stop offset=".5" stop-color="${tint}"/>
    <stop offset="1" stop-color="${shade(tint, -0.5)}"/>
  </linearGradient>
  <radialGradient id="shine" cx=".3" cy=".25" r=".7">
    <stop offset="0" stop-color="#fff" stop-opacity=".85"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>`;
}

const label = (cx, cy, w, brand, name, dark) => `
  <g>
    <rect x="${cx - w / 2}" y="${cy - 40}" width="${w}" height="80" rx="6" fill="${dark ? "#000" : "#fff"}" opacity=".18"/>
    <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-family="Georgia, serif" font-size="${Math.min(30, (w / Math.max(4, brand.length)) * 1.35).toFixed(1)}" letter-spacing="3" fill="${dark ? "#fff" : "#2a1530"}">${esc(brand.toUpperCase())}</text>
    <text x="${cx}" y="${cy + 24}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="15" fill="${dark ? "#fff" : "#2a1530"}" opacity=".85">${esc(name.slice(0, 22))}</text>
  </g>`;

function bottle(kind, { tint, brand, name, dark, shape }) {
  const glassStroke = `stroke="#ffffff" stroke-opacity=".75" stroke-width="3"`;
  switch (kind) {
    case "box": {
      const dims = { Tall: [210, 400], Square: [300, 300], Classic: [270, 330] }[shape] || [270, 330];
      const [w, h] = dims;
      const x = 400 - w / 2, y = 860 - h;
      return `
        <rect x="${x + 22}" y="${y + h * 0.2}" width="${w - 44}" height="${h * 0.74}" rx="18" fill="url(#liquid)" opacity=".95"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="url(#glass)" ${glassStroke}/>
        <rect x="${x + 14}" y="${y + 18}" width="18" height="${h - 50}" rx="9" fill="#fff" opacity=".45"/>
        ${label(400, y + h * 0.56, w * 0.7, brand, name, dark)}
        <rect x="372" y="${y - 22}" width="56" height="26" rx="5" fill="url(#cap)"/>
        <rect x="${400 - w * 0.33}" y="${y - 132}" width="${w * 0.66}" height="114" rx="16" fill="url(#cap)"/>
        <rect x="${400 - w * 0.33 + 12}" y="${y - 124}" width="14" height="96" rx="7" fill="#fff" opacity=".35"/>`;
    }
    case "round":
      return `
        <ellipse cx="400" cy="690" rx="168" ry="172" fill="url(#liquid)" opacity=".95"/>
        <ellipse cx="400" cy="660" rx="190" ry="205" fill="url(#glass)" ${glassStroke}/>
        <ellipse cx="330" cy="580" rx="46" ry="90" fill="url(#shine)"/>
        ${label(400, 680, 200, brand, name, dark)}
        <rect x="370" y="430" width="60" height="34" rx="6" fill="url(#cap)"/>
        <circle cx="400" cy="380" r="64" fill="url(#cap)"/>
        <circle cx="380" cy="360" r="20" fill="#fff" opacity=".4"/>`;
    case "flacon":
    case "attar": {
      const small = kind === "attar";
      const s = small ? 0.78 : 1;
      const T = (v) => (860 - (860 - v) * s).toFixed(1);
      const X = (v) => (400 + (v - 400) * s).toFixed(1);
      const body = `M${X(260)} ${T(860)} Q${X(230)} ${T(700)} ${X(300)} ${T(600)} Q${X(360)} ${T(520)} ${X(372)} ${T(450)} L${X(428)} ${T(450)} Q${X(440)} ${T(520)} ${X(500)} ${T(600)} Q${X(570)} ${T(700)} ${X(540)} ${T(860)} Z`;
      const liquid = `M${X(272)} ${T(850)} Q${X(250)} ${T(720)} ${X(300)} ${T(640)} L${X(500)} ${T(640)} Q${X(550)} ${T(720)} ${X(528)} ${T(850)} Z`;
      return `
        <path d="${liquid}" fill="url(#liquid)"/>
        <path d="${body}" fill="url(#glass)" ${glassStroke}/>
        <path d="M${X(292)} ${T(820)} Q${X(272)} ${T(720)} ${X(320)} ${T(640)}" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".5" fill="none"/>
        <rect x="${X(366)}" y="${T(420)}" width="${(68 * s).toFixed(1)}" height="${(36 * s).toFixed(1)}" rx="6" fill="url(#cap)"/>
        ${small ? `<rect x="${X(394)}" y="${T(450)}" width="${(12 * s).toFixed(1)}" height="${(300 * s).toFixed(1)}" rx="6" fill="#fff" opacity=".35"/>` : ""}
        <path d="M${X(400)} ${T(250)} L${X(470)} ${T(330)} L${X(400)} ${T(420)} L${X(330)} ${T(330)} Z" fill="url(#cap)"/>
        <path d="M${X(400)} ${T(250)} L${X(400)} ${T(420)} L${X(330)} ${T(330)} Z" fill="#fff" opacity=".25"/>
        ${small ? "" : label(400, Number(T(740)), 170, brand, name, dark)}`;
    }
    case "cylinder":
    case "pocket": {
      const w = kind === "pocket" ? 120 : 210;
      const h = kind === "pocket" ? 430 : 380;
      const x = 400 - w / 2, y = 860 - h;
      return `
        <rect x="${x + 14}" y="${y + h * 0.18}" width="${w - 28}" height="${h * 0.78}" rx="${w / 3}" fill="url(#liquid)"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2.4}" fill="url(#glass)" ${glassStroke}/>
        ${kind === "pocket" ? `<rect x="${x}" y="${y + h * 0.62}" width="${w}" height="${h * 0.38}" rx="${w / 2.4}" fill="url(#cap)" opacity=".95"/>` : label(400, y + h * 0.55, w * 0.78, brand, name, dark)}
        <rect x="${x + 12}" y="${y + 20}" width="14" height="${h - 60}" rx="7" fill="#fff" opacity=".45"/>
        <rect x="${400 - w * 0.42}" y="${y - 120}" width="${w * 0.84}" height="${120}" rx="${w / 5}" fill="url(#cap)"/>`;
    }
    case "mist":
      return `
        <rect x="290" y="440" width="220" height="420" rx="60" fill="url(#liquid)" opacity=".88"/>
        <rect x="290" y="440" width="220" height="420" rx="60" fill="#fff" opacity=".18"/>
        <rect x="306" y="470" width="20" height="340" rx="10" fill="#fff" opacity=".4"/>
        ${label(400, 640, 170, brand, name, dark)}
        <path d="M325 440 Q330 395 362 380 L438 380 Q470 395 475 440 Z" fill="url(#liquid)" opacity=".9"/>
        <rect x="350" y="250" width="100" height="136" rx="22" fill="#fff" opacity=".92"/>
        <rect x="362" y="262" width="12" height="110" rx="6" fill="#fff"/>`;
    case "can":
      return `
        <rect x="300" y="380" width="200" height="480" rx="26" fill="url(#metal)"/>
        <rect x="312" y="400" width="16" height="430" rx="8" fill="#fff" opacity=".35"/>
        <text x="400" y="640" transform="rotate(-90 400 640)" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="38" letter-spacing="4" fill="#fff">${esc(brand.toUpperCase().slice(0, 12))}</text>
        <path d="M300 400 Q300 330 400 322 Q500 330 500 400 Z" fill="url(#cap)"/>
        <rect x="380" y="292" width="40" height="34" rx="6" fill="#222"/>
        <rect x="300" y="848" width="200" height="12" rx="6" fill="${shade(tint, -0.5)}"/>`;
    case "roll":
      return `
        <rect x="350" y="470" width="100" height="390" rx="36" fill="url(#liquid)"/>
        <rect x="340" y="450" width="120" height="410" rx="42" fill="url(#glass)" ${glassStroke}/>
        <rect x="352" y="470" width="12" height="350" rx="6" fill="#fff" opacity=".45"/>
        <rect x="366" y="418" width="68" height="36" rx="8" fill="url(#cap)"/>
        <circle cx="400" cy="408" r="26" fill="url(#cap)"/>
        <rect x="430" y="250" width="88" height="160" rx="30" fill="#24152c" transform="rotate(18 474 330)"/>`;
    case "solid":
      return `
        <ellipse cx="400" cy="760" rx="230" ry="86" fill="${shade(tint, -0.4)}"/>
        <rect x="170" y="700" width="460" height="60" fill="url(#cap)"/>
        <ellipse cx="400" cy="700" rx="230" ry="86" fill="url(#cap)"/>
        <ellipse cx="400" cy="700" rx="200" ry="70" fill="url(#liquid)"/>
        <ellipse cx="350" cy="680" rx="70" ry="18" fill="#fff" opacity=".35"/>
        <g transform="rotate(-14 400 470)">
          <ellipse cx="400" cy="470" rx="230" ry="86" fill="url(#cap)"/>
          <ellipse cx="400" cy="462" rx="150" ry="52" fill="${shade(tint, 0.2)}" opacity=".7"/>
          <text x="400" y="472" text-anchor="middle" font-family="Georgia, serif" font-size="30" letter-spacing="4" fill="#fff">${esc(brand.toUpperCase().slice(0, 10))}</text>
        </g>`;
    case "set":
      return `
        <rect x="150" y="620" width="500" height="240" rx="18" fill="${shade(tint, -0.45)}"/>
        <rect x="150" y="620" width="500" height="40" rx="10" fill="${shade(tint, -0.25)}"/>
        ${[[230, 120, 230], [400, 150, 300], [570, 120, 230]].map(([cx, w, h], i) => `
          <rect x="${cx - w / 2 + 12}" y="${660 - h + h * 0.25}" width="${w - 24}" height="${h * 0.72}" rx="12" fill="url(#liquid)"/>
          <rect x="${cx - w / 2}" y="${660 - h}" width="${w}" height="${h}" rx="20" fill="url(#glass)" ${glassStroke}/>
          <rect x="${cx - w * 0.3}" y="${660 - h - 70}" width="${w * 0.6}" height="62" rx="10" fill="url(#cap)"/>
          ${i === 1 ? `<text x="${cx}" y="${660 - h / 2 + 10}" text-anchor="middle" font-family="Georgia, serif" font-size="20" letter-spacing="2" fill="#2a1530">${esc(brand.toUpperCase().slice(0, 9))}</text>` : ""}`).join("")}
        <rect x="150" y="700" width="500" height="160" rx="12" fill="${shade(tint, -0.3)}"/>
        <text x="400" y="790" text-anchor="middle" font-family="Georgia, serif" font-size="38" letter-spacing="6" fill="#fff">GIFT SET</text>
        <path d="M150 760 L650 760" stroke="#f6d77a" stroke-width="10"/>`;
    case "diffuser":
      return `
        ${Array.from({ length: 7 }, (_, k) => `<rect x="${396 + (k - 3) * 9}" y="200" width="6" height="430" rx="3" fill="#c9a37a" transform="rotate(${(k - 3) * 6} 400 620)"/>`).join("")}
        <path d="M290 860 Q250 740 300 640 Q340 580 360 560 L440 560 Q460 580 500 640 Q550 740 510 860 Z" fill="url(#liquid)" opacity=".85"/>
        <path d="M290 860 Q250 740 300 640 Q340 580 360 560 L440 560 Q460 580 500 640 Q550 740 510 860 Z" fill="url(#glass)" ${glassStroke}/>
        <rect x="360" y="540" width="80" height="26" rx="6" fill="url(#cap)"/>
        ${label(400, 760, 170, brand, name, dark)}`;
    default:
      return "";
  }
}

const KIND = {
  "Spray Bottle": null, "Pocket Spray": "pocket", Miniature: "box", "Body Mist": "mist", "Hair Mist": "mist",
  Deodorant: "can", Attar: "attar", "Roll-on": "roll", "Solid Perfume": "solid", "Gift Set": "set", "Room & Car": "diffuser",
};
const SHAPE_KIND = { Classic: "box", Tall: "box", Square: "box", Round: "round", Flacon: "flacon", Cylinder: "cylinder" };

/**
 * @param {{brand:string,name:string,format:string,bottleShape?:string,bottleColor?:string,family?:string,variant?:number,seed?:number}} p
 * @returns {string} SVG 800x1000
 */
export function perfumeSvg(p) {
  const fam = FAMILY[p.family] || FAMILY.Floral;
  const tint = TINT[p.bottleColor] || fam[3];
  const kind = KIND[p.format] ?? SHAPE_KIND[p.bottleShape] ?? "box";
  const v = p.variant || 0;
  const seed = (p.seed || 1) + v * 17;
  const dark = ["Black", "Brown", "Purple", "Blue", "Red"].includes(p.bottleColor);
  const capColor = dark ? "#d9dbe3" : p.bottleColor === "Gold" ? "#2a1f2e" : "#d9b36c";
  const bgA = v === 0 ? fam[0] : shade(fam[1], 0.35);
  const bgB = v === 0 ? fam[1] : fam[2];
  const mini = p.format === "Miniature";
  const scale = mini ? 0.72 : 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
  <defs>
    <radialGradient id="bg" cx=".5" cy="${v === 0 ? 0.38 : 0.3}" r=".85">
      <stop offset="0" stop-color="${bgA}"/>
      <stop offset="1" stop-color="${bgB}"/>
    </radialGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff" stop-opacity=".85"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    ${defs(tint, capColor)}
  </defs>
  <rect width="800" height="1000" fill="url(#bg)"/>
  <circle cx="${v === 0 ? 620 : 160}" cy="190" r="190" fill="${fam[4]}" opacity=".45"/>
  <circle cx="${v === 0 ? 140 : 650}" cy="820" r="150" fill="${fam[3]}" opacity=".22"/>
  ${decor(p.family, fam[3], fam[4], seed, v === 0 ? 1 : 1.6)}
  <ellipse cx="400" cy="600" rx="300" ry="320" fill="url(#glow)" opacity="${v === 0 ? 0.9 : 0.55}"/>
  <ellipse cx="400" cy="880" rx="${v === 0 ? 270 : 300}" ry="44" fill="${shade(fam[2], -0.2)}" opacity=".28"/>
  ${v === 1 ? `<rect x="120" y="860" width="560" height="90" rx="20" fill="#fff" opacity=".55"/>` : ""}
  <g transform="translate(400 860) scale(${scale}) translate(-400 -860)${v === 1 ? " rotate(-6 400 860)" : ""}">
    ${bottle(kind, { tint, brand: p.brand, name: p.name, dark, shape: p.bottleShape })}
  </g>
  ${v === 1 ? `<text x="400" y="960" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="30" fill="${fam[2]}">${esc(p.family || "")}</text>` : ""}
</svg>`;
}

/** Wide banner / category art (1600x700 or 800x800) with several bottles. */
export function sceneSvg({ title = "", sub = "", family = "Floral", formats = ["Spray Bottle"], colors = ["Rose"], w = 1600, h = 700, seed = 3 }) {
  const fam = FAMILY[family] || FAMILY.Floral;
  const n = formats.length;
  const items = formats
    .map((f, i) => {
      const x = w * (n === 1 ? 0.7 : 0.48 + (i / Math.max(1, n - 1)) * 0.44);
      const s = (h / 1000) * (i === Math.floor(n / 2) ? 0.95 : 0.78);
      const kind = KIND[f] ?? "box";
      return `<g transform="translate(${x - 400 * s} ${h * 0.97 - 860 * s}) scale(${s})">${defs(TINT[colors[i % colors.length]] || fam[3], "#d9b36c").replace(/id="(\w+)"/g, `id="$1${i}"`)}${bottle(kind, { tint: TINT[colors[i % colors.length]] || fam[3], brand: "AURA", name: "", dark: false, shape: "Classic" }).replace(/url\(#(\w+)\)/g, `url(#$1${i})`)}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="bgx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fam[0]}"/><stop offset=".55" stop-color="${fam[1]}"/><stop offset="1" stop-color="${fam[2]}"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#bgx)"/>
  <circle cx="${w * 0.75}" cy="${h * 0.3}" r="${h * 0.42}" fill="${fam[4]}" opacity=".45"/>
  <g transform="scale(${w / 800} ${h / 1000})">${decor(family, fam[3], fam[4], seed, 1.4)}</g>
  ${items}
  ${title ? `<text x="${w * 0.06}" y="${h * 0.46}" font-family="Georgia, serif" font-size="${Math.round(h * 0.11)}" fill="#fff">${esc(title)}</text>` : ""}
  ${sub ? `<text x="${w * 0.06}" y="${h * 0.58}" font-family="Arial, sans-serif" font-size="${Math.round(h * 0.045)}" fill="#fff" opacity=".9">${esc(sub)}</text>` : ""}
</svg>`;
}
