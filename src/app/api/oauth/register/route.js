import { connection } from "next/server";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/api";
import { CORS, jsonRes, oauthError, randomToken, sha256, validRedirectUri } from "@/lib/oauth";

/** RFC 7591 dynamic client registration (Claude / ChatGPT register themselves here). */
export async function POST(req) {
  await connection();
  try {
    rateLimit(`oauth-reg:${clientIp(req)}`, 10, 60 * 60_000);
  } catch {
    return oauthError("slow_down", "Too many registrations", 429);
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return oauthError("invalid_client_metadata", "Body must be JSON");
  }
  const uris = Array.isArray(body?.redirect_uris) ? body.redirect_uris.filter((u) => typeof u === "string") : [];
  if (!uris.length || uris.length > 10) return oauthError("invalid_redirect_uri", "redirect_uris is required (1-10 URIs)");
  const bad = uris.find((u) => u.length > 500 || !validRedirectUri(u));
  if (bad) return oauthError("invalid_redirect_uri", `Not allowed: ${bad.slice(0, 120)} (https or loopback only)`);
  const grants = Array.isArray(body.grant_types) ? body.grant_types : ["authorization_code", "refresh_token"];
  if (grants.some((g) => !["authorization_code", "refresh_token"].includes(g)))
    return oauthError("invalid_client_metadata", "Only authorization_code and refresh_token grants are supported");
  const method = body.token_endpoint_auth_method || "none";
  if (!["none", "client_secret_post", "client_secret_basic"].includes(method))
    return oauthError("invalid_client_metadata", "Unsupported token_endpoint_auth_method");

  const name = String(body.client_name || "MCP client").replace(/[\u0000-\u001f]/g, "").slice(0, 80) || "MCP client";
  const clientId = randomToken("mpclient");
  const secret = method === "none" ? null : randomToken("mpsecret");
  await db.oAuthClient.create({ data: { clientId, name, redirectUris: uris, secretHash: secret ? sha256(secret) : null } });

  return jsonRes(
    {
      client_id: clientId,
      ...(secret ? { client_secret: secret, client_secret_expires_at: 0 } : {}),
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: name,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: method,
      scope: "admin",
    },
    201,
  );
}
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
