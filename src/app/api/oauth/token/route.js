import { connection } from "next/server";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/api";
import {
  CORS, checkSecret, clientCredentials, createTokens, findClient, jsonRes, oauthError, pkceS256, readBody, rotateTokens, sha256,
} from "@/lib/oauth";

/** Token endpoint: authorization_code (PKCE S256) and refresh_token (rotating). */
export async function POST(req) {
  await connection();
  try {
    rateLimit(`oauth-token:${clientIp(req)}`, 60, 60_000);
  } catch {
    return oauthError("slow_down", "Too many requests", 429);
  }
  const body = await readBody(req);
  const { clientId, secret } = clientCredentials(req, body);
  const client = await findClient(clientId);
  if (!client || !checkSecret(client, secret)) return oauthError("invalid_client", "Unknown client or bad secret", 401);

  if (body.grant_type === "authorization_code") {
    const { code, code_verifier: verifier, redirect_uri: redirectUri } = body;
    if (!code || !verifier) return oauthError("invalid_request", "code and code_verifier are required");
    const row = await db.oAuthCode.findUnique({ where: { codeHash: sha256(code) } });
    // single use: delete first, then validate
    if (row) await db.oAuthCode.delete({ where: { id: row.id } }).catch(() => {});
    if (!row || row.clientId !== client.clientId || row.expiresAt < new Date())
      return oauthError("invalid_grant", "Code is invalid or expired");
    if (redirectUri && redirectUri !== row.redirectUri) return oauthError("invalid_grant", "redirect_uri mismatch");
    if (pkceS256(String(verifier)) !== row.codeChallenge) return oauthError("invalid_grant", "PKCE verification failed");
    const user = await db.user.findUnique({ where: { id: row.userId }, select: { isBlocked: true, role: true } });
    if (!user || user.isBlocked) return oauthError("invalid_grant", "User is not allowed");
    return jsonRes(await createTokens({ clientId: client.clientId, userId: row.userId }));
  }

  if (body.grant_type === "refresh_token") {
    if (!body.refresh_token) return oauthError("invalid_request", "refresh_token is required");
    const row = await db.oAuthToken.findUnique({
      where: { refreshHash: sha256(body.refresh_token) },
      include: { user: { select: { isBlocked: true, role: true } } },
    });
    if (!row || row.clientId !== client.clientId || row.revokedAt || !row.refreshExpiresAt || row.refreshExpiresAt < new Date())
      return oauthError("invalid_grant", "Refresh token is invalid or expired");
    if (!row.user || row.user.isBlocked || !["ADMIN", "STAFF"].includes(row.user.role))
      return oauthError("invalid_grant", "User is not allowed");
    const out = await rotateTokens(row);
    return out ? jsonRes(out) : oauthError("invalid_grant", "Refresh token already used");
  }

  return oauthError("unsupported_grant_type", "Use authorization_code or refresh_token");
}
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
