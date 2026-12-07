import { readFile, stat, open } from "node:fs/promises";
import path from "node:path";

// Serves user-uploaded media from UPLOAD_DIR (a persistent volume in Docker/K8s).
// Next.js does not serve files added to /public after build, hence this route.
// Videos support HTTP Range requests (required by Safari/iOS to play <video>).
const ROOT = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
const TYPES = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};
const CACHE = "public, max-age=31536000, immutable";

export async function GET(req, { params }) {
  const parts = (await params).path || [];
  const file = path.resolve(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep)) return new Response("Not found", { status: 404 });
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });
  try {
    const info = await stat(file);
    if (type.startsWith("video/")) {
      const size = info.size;
      const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
      if (range) {
        let start = range[1] ? Number(range[1]) : size - Number(range[2] || 0);
        let end = range[1] && range[2] ? Number(range[2]) : size - 1;
        start = Math.max(0, start);
        end = Math.min(end, size - 1, start + 4 * 1024 * 1024 - 1); // ≤4 MB per chunk
        if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
        const fh = await open(file, "r");
        const buf = Buffer.alloc(end - start + 1);
        try {
          await fh.read(buf, 0, buf.length, start);
        } finally {
          await fh.close();
        }
        return new Response(buf, {
          status: 206,
          headers: {
            "Content-Type": type,
            "Content-Length": String(buf.length),
            "Content-Range": `bytes ${start}-${end}/${size}`,
            "Accept-Ranges": "bytes",
            "Cache-Control": CACHE,
          },
        });
      }
      const buf = await readFile(file);
      return new Response(buf, { headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes", "Cache-Control": CACHE } });
    }
    const buf = await readFile(file);
    return new Response(buf, {
      headers: {
        "Content-Type": type,
        "Content-Length": String(info.size),
        "Cache-Control": CACHE,
        "Last-Modified": info.mtime.toUTCString(),
        ...(type === "image/svg+xml" && { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" }),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
