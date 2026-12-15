import { NextResponse, after } from "next/server";
import { clientIp, rateLimit } from "@/lib/api";
import { handleWebhookEvent, verifyWebhookSignature } from "@/lib/ekomx";

/**
 * EkomX webhook (registered from Admin → EkomX). The signature is checked on the raw body before
 * anything is parsed; the work runs after the 2xx reply so EkomX's 10-second limit is never hit.
 */
export async function POST(req) {
  try {
    rateLimit(`ekomx-hook:${clientIp(req)}`, 300, 60_000);
  } catch {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  const raw = await req.text();
  if (raw.length > 256_000 || !(await verifyWebhookSignature(raw, req.headers.get("x-ekomx-signature")))) {
    return NextResponse.json({ ok: false, error: "invalid signature" }, { status: 401 });
  }
  let payload = null;
  try {
    payload = JSON.parse(raw);
  } catch {}
  const eventId = req.headers.get("x-ekomx-event-id");
  const eventType = req.headers.get("x-ekomx-event") || payload?.event || payload?.type;
  after(async () => {
    try {
      await handleWebhookEvent(eventId, eventType, payload);
    } catch (e) {
      // the scheduled sync picks up anything missed here
      console.error("[ekomx-hook]", eventType, e?.message);
    }
  });
  return NextResponse.json({ ok: true });
}
