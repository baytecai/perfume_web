import { connection } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { baseUrl, issueCode } from "@/lib/oauth";
import { checkAuthorizeRequest, redirectWith } from "@/lib/oauth-request";

const page = (msg, status = 400) =>
  new Response(`<!doctype html><meta charset=utf-8><title>Connect</title><p style="font:15px system-ui;margin:40px">${msg}</p>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });

/** The consent form posts here. Allow → code to the app's redirect URI; Deny → access_denied. */
export async function POST(req) {
  await connection();
  const base = baseUrl(req);
  const origin = req.headers.get("origin");
  if (origin && origin !== base && origin !== new URL(req.url).origin) return page("Request blocked (cross-site).", 403);

  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminRole(user.role)) return page("Please sign in to the admin panel and try again.", 401);

  const form = Object.fromEntries((await req.formData()).entries());
  const check = await checkAuthorizeRequest(form);
  if (check.fatal) return page(check.fatal);
  const { params } = check;
  const back = (values) => Response.redirect(redirectWith(params.redirect_uri, { ...values, state: params.state }, base), 303);
  if (check.redirectError) return back(check.redirectError);
  if (form.decision !== "allow") return back({ error: "access_denied", error_description: "The admin denied access" });

  const code = await issueCode({
    clientId: check.client.clientId,
    userId: user.id,
    redirectUri: params.redirect_uri,
    codeChallenge: params.code_challenge,
    resource: params.resource,
  });
  return back({ code });
}
