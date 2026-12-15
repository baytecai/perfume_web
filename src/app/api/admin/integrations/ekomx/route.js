import { z } from "zod";
import { adminRoute, readJson } from "@/lib/admin-api";
import { ok, rateLimit } from "@/lib/api";
import { db } from "@/lib/db";
import { ORDER_TARGETS, PRODUCTION_BASE, SANDBOX_BASE, getEkomxConfig, normalizeBaseUrl, registerWebhook, removeToken, removeWebhook, saveConnection, saveEkomxConfig, tokenStatus, verifyConnection, webhookDeliveries, webhookUrl } from "@/lib/ekomx";
import { siteUrl } from "@/lib/utils";
import { readSecret } from "@/lib/secrets";

/** Connection, settings and last sync. The token itself never leaves the server. */
async function status() {
  const [token, config, linked, pushFailed] = await Promise.all([
    tokenStatus(),
    getEkomxConfig(),
    db.order.count({ where: { ekomxOrderId: { not: null } } }),
    db.order.count({ where: { ekomxPushError: { not: null } } }),
  ]);
  return { connected: Boolean(token && !token.unreadable), token, config, linkedOrders: linked, pushFailed, cronConfigured: Boolean(process.env.CRON_SECRET), targets: ORDER_TARGETS, bases: { production: PRODUCTION_BASE, sandbox: SANDBOX_BASE }, webhookUrl: webhookUrl(siteUrl()) };
}

export const GET = adminRoute(async () => ok(await status()));

/** Connect: { baseUrl, token } — verified against EkomX (orders + products scopes) before it is stored. */
export const PUT = adminRoute(
  async (req, { user }) => {
    rateLimit(`ekomx-connect:${user.id}`, 6, 60_000);
    const { baseUrl, token } = await readJson(req, z.object({ baseUrl: z.string().trim().min(8).max(300), token: z.string().trim().min(16).max(500) }));
    const scopes = await saveConnection(baseUrl, token, user.email);
    return ok({ ...(await status()), scopes });
  },
  { role: "ADMIN" }
);

const code = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,12}$/, "Status codes are short letters, e.g. IT");
const configSchema = z.object({
  baseUrl: z.string().trim().min(8).max(300).optional(),
  autoSync: z.boolean().optional(),
  autoStatus: z.boolean().optional(),
  autoProducts: z.boolean().optional(),
  syncPrice: z.boolean().optional(),
  syncStock: z.boolean().optional(),
  matchBy: z.enum(["orderNumber", "serialNo", "none"]).optional(),
  pushOrders: z.boolean().optional(),
  pushWhen: z.enum(["CONFIRMED", "PENDING"]).optional(),
  pushCancel: z.boolean().optional(),
  statusMap: z.record(code, z.enum(ORDER_TARGETS)).refine((m) => Object.keys(m).length <= 30, "Too many status rules").optional(),
});

/** Save toggles / matching / status rules. Changing the base URL re-verifies the stored token. */
export const PATCH = adminRoute(
  async (req, { user }) => {
    const patch = await readJson(req, configSchema);
    if (patch.baseUrl) {
      const cur = await getEkomxConfig();
      if (patch.baseUrl !== cur.baseUrl) {
        const t = await readSecret("ekomx_token");
        if (t?.value) {
          await saveConnection(patch.baseUrl, t.value, user.email);
        } else {
          patch.baseUrl = normalizeBaseUrl(patch.baseUrl);
        }
      }
    }
    await saveEkomxConfig(patch);
    return ok(await status());
  },
  { role: "ADMIN" }
);

/**
 * { action: "test" } → re-check both scopes with the stored token.
 * { action: "webhook-register" | "webhook-remove" | "webhook-deliveries" } → manage the EkomX webhook.
 */
export const POST = adminRoute(
  async (req, { user }) => {
    rateLimit(`ekomx-test:${user.id}`, 6, 60_000);
    const { action } = await readJson(req, z.object({ action: z.enum(["test", "webhook-register", "webhook-remove", "webhook-deliveries"]) }));
    if (action === "webhook-register") {
      await registerWebhook(siteUrl(), user.email);
      return ok(await status());
    }
    if (action === "webhook-remove") {
      await removeWebhook();
      return ok(await status());
    }
    if (action === "webhook-deliveries") return ok({ deliveries: await webhookDeliveries() });
    const [cfg, t] = await Promise.all([getEkomxConfig(), readSecret("ekomx_token")]);
    if (!t?.value) return ok({ ...(await status()), scopes: null });
    return ok({ ...(await status()), scopes: await verifyConnection(cfg.baseUrl, t.value) });
  },
  { role: "ADMIN" }
);

/** Disconnect: removes the token. Links on orders stay so history is kept. */
export const DELETE = adminRoute(
  async () => {
    await removeToken();
    return ok(await status());
  },
  { role: "ADMIN" }
);
