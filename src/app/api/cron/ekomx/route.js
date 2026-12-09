import crypto from "node:crypto";
import { handle, HttpError, ok } from "@/lib/api";
import { runScheduledSync } from "@/lib/ekomx";

/**
 * Scheduled EkomX sync, called by the server's crontab:
 *   curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:<port>/api/cron/ekomx
 * Disabled (404) until CRON_SECRET is set in the environment.
 */
export const POST = handle(async (req) => {
  const secret = process.env.CRON_SECRET || "";
  if (secret.length < 16) throw new HttpError(404, "Not found");
  const got = Buffer.from(req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "");
  const want = Buffer.from(secret);
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) throw new HttpError(401, "Unauthorized");
  return ok(await runScheduledSync());
});
