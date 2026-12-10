// Upload a catalogue through the store's own admin API (works for local and live sites).
//   ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/launch-catalog/upload-catalog.mjs <baseUrl> <rows.json> [--update] [--status=DRAFT|ACTIVE] [--images=<dir>]
// rows.json: import rows (same keys as Admin → Bulk Import). A row may carry `_imageFiles: ["a.png", …]`
// (paths relative to --images); those files are uploaded first and become the row's images.
// Keys starting with "_" are never sent to the server.
import fs from "node:fs";
import path from "node:path";

const [base, rowsFile, ...flags] = process.argv.slice(2);
if (!base || !rowsFile) {
  console.error("usage: upload-catalog.mjs <baseUrl> <rows.json> [--update] [--status=DRAFT] [--images=dir]");
  process.exit(1);
}
const opt = Object.fromEntries(flags.map((f) => f.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
const origin = new URL(base).origin;
const rows = JSON.parse(fs.readFileSync(rowsFile, "utf8"));

let cookie = "";
async function call(p, init = {}) {
  const res = await fetch(origin + p, { ...init, headers: { origin, cookie, ...(init.headers || {}) }, redirect: "manual" });
  const set = res.headers.getSetCookie?.() || [];
  if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { error: text.slice(0, 200) };
  }
  if (!res.ok) throw new Error(`${p} → HTTP ${res.status}: ${json.error || text.slice(0, 200)}`);
  return json;
}

await call("/api/auth-admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
console.log("logged in to", origin);

// 1. images
const dir = opt.images ? path.resolve(opt.images) : null;
let uploaded = 0;
for (const r of rows) {
  if (!r._imageFiles?.length || !dir) continue;
  const urls = [];
  for (const f of r._imageFiles) {
    const file = path.join(dir, f);
    if (!fs.existsSync(file)) {
      console.warn(`  ! ${r.sku}: missing image ${f}`);
      continue;
    }
    const form = new FormData();
    form.append("folder", "products");
    form.append("file", new Blob([fs.readFileSync(file)]), path.basename(file));
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const up = await call("/api/admin/upload", { method: "POST", body: form });
        urls.push(up.url);
        uploaded++;
        break;
      } catch (e) {
        if (attempt === 3) console.warn(`  ! ${r.sku}: upload failed ${f}: ${e.message}`);
      }
    }
  }
  if (urls.length) r.images = urls.join("|");
}
if (dir) console.log("images uploaded:", uploaded);

// 2. products, 25 per request (the import API's limit)
const options = { defaultStatus: opt.status || "DRAFT", updateExisting: Boolean(opt.update), downloadImages: false, enrich: false };
let created = 0, updated = 0, skipped = 0, failed = 0;
for (let i = 0; i < rows.length; i += 25) {
  const batch = rows.slice(i, i + 25).map((d, k) => ({ index: i + k, data: Object.fromEntries(Object.entries(d).filter(([key, v]) => !key.startsWith("_") && v !== undefined && v !== null)) }));
  const { results } = await call("/api/admin/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rows: batch, options }) });
  for (const r of results) {
    const sku = rows[r.index].sku;
    if (r.ok) r.action === "created" ? created++ : updated++;
    else if (r.skipped) {
      skipped++;
      console.log(`  - ${sku}: ${r.error}`);
    } else {
      failed++;
      console.log(`  ! ${sku}: ${r.error}`);
    }
    for (const w of r.warnings || []) console.log(`  ~ ${sku}: ${w}`);
  }
}
console.log(`done: ${created} created, ${updated} updated, ${skipped} skipped, ${failed} failed`);
if (failed) process.exitCode = 2;
