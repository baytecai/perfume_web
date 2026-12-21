import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db";

/**
 * OAuth 2.1 authorization server for the admin MCP connector (Claude / ChatGPT "custom connectors").
 * - Dynamic client registration (RFC 7591), PKCE S256 only, authorization_code + refresh_token grants.
 * - Only hashes of codes and tokens are stored.
 * - The resource server is /api/mcp on the admin host.
 */
export const SCOPE = "admin";
export const ACCESS_TTL = 60 * 60; // 1 hour
export const REFRESH_TTL = 60 * 60 * 24 * 30; // 30 days, rotated on every use
export const CODE_TTL = 5 * 60;

export const sha256 = (s) => createHash("sha256").update(String(s)).digest("hex");
export const randomToken = (prefix) => `${prefix}_${randomBytes(32).toString("base64url")}`;

/** Public origin of the admin panel (issuer). */
export function baseUrl(req) {
  const host = process.env.NEXT_PUBLIC_ADMIN_HOST;
  if (host) return `https://${host.toLowerCase()}`;
  const h = req?.headers?.get("x-forwarded-host") || req?.headers?.get("host") || "localhost:3000";
  const proto = req?.headers?.get("x-forwarded-proto") || (h.startsWith("localhost") || h.startsWith("127.") ? "http" : "https");
  return `${proto}://${h}`;
}

/** Admin pages are served at clean paths on the admin host (/oauth/authorize), under /admin locally. */
export const adminPage = (req, p) => `${baseUrl(req)}${process.env.NEXT_PUBLIC_ADMIN_HOST ? "" : "/admin"}${p}`;

export const resourceUrl = (req) => `${baseUrl(req)}/api/mcp`;

export function authServerMetadata(req) {
  const base = baseUrl(req);
  return {
    issuer: base,
    authorization_endpoint: adminPage(req, "/oauth/authorize"),
    token_endpoint: `${base}/api/oauth/token`,
    registration_endpoint: `${base}/api/oauth/register`,
    revocation_endpoint: `${base}/api/oauth/revoke`,
    scopes_supported: [SCOPE],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    code_challenge_methods_supported: ["S256"],
    service_documentation: adminPage(req, "/connectors"),
  };
}

export function protectedResourceMetadata(req) {
  const base = baseUrl(req);
  return {
    resource: resourceUrl(req),
    authorization_servers: [base],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "Mistora Perfume admin",
    resource_documentation: adminPage(req, "/connectors"),
  };
}

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

export const jsonRes = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", Pragma: "no-cache", ...CORS, ...headers },
  });

export const oauthError = (error, description, status = 400, headers) =>
  jsonRes({ error, ...(description ? { error_description: description } : {}) }, status, headers);

/** A redirect URI may be https, or http on loopback (desktop/CLI clients). */
export function validRedirectUri(u) {
  try {
    const url = new URL(u);
    if (url.hash) return false;
    if (url.protocol === "https:") return true;
    if (url.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return false;
  } catch {
    return false;
  }
}

export async function findClient(clientId) {
  if (!clientId || typeof clientId !== "string" || clientId.length > 200) return null;
  return db.oAuthClient.findUnique({ where: { clientId } });
}

/** Exact match, except loopback redirects may use any port (RFC 8252 §7.3). */
export function redirectAllowed(client, uri) {
  if (!client || !uri) return false;
  if (client.redirectUris.includes(uri)) return true;
  try {
    const u = new URL(uri);
    if (u.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)) return false;
    return client.redirectUris.some((r) => {
      try {
        const x = new URL(r);
        return x.protocol === "http:" && x.hostname === u.hostname && x.pathname === u.pathname;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

export function checkSecret(client, secret) {
  if (!client.secretHash) return true; // public client (PKCE)
  if (!secret) return false;
  const a = Buffer.from(sha256(secret));
  const b = Buffer.from(client.secretHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const pkceS256 = (verifier) => createHash("sha256").update(verifier).digest("base64url");

/** Issue a code after the admin clicks Allow. Returns the plain code. */
export async function issueCode({ clientId, userId, redirectUri, codeChallenge, resource }) {
  const code = randomToken("mpc");
  await db.oAuthCode.create({
    data: {
      codeHash: sha256(code),
      clientId,
      userId,
      redirectUri,
      codeChallenge,
      scope: SCOPE,
      resource: resource || null,
      expiresAt: new Date(Date.now() + CODE_TTL * 1000),
    },
  });
  // housekeeping
  db.oAuthCode.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 3600_000) } } }).catch(() => {});
  return code;
}

function tokenResponse(access, refresh) {
  return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL, refresh_token: refresh, scope: SCOPE };
}

export async function createTokens({ clientId, userId }) {
  const access = randomToken("mpa");
  const refresh = randomToken("mpr");
  await db.oAuthToken.create({
    data: {
      accessHash: sha256(access),
      refreshHash: sha256(refresh),
      clientId,
      userId,
      scope: SCOPE,
      accessExpiresAt: new Date(Date.now() + ACCESS_TTL * 1000),
      refreshExpiresAt: new Date(Date.now() + REFRESH_TTL * 1000),
    },
  });
  return tokenResponse(access, refresh);
}

/** Refresh-token rotation: the same row (= the same connection) gets new tokens. */
export async function rotateTokens(row) {
  const access = randomToken("mpa");
  const refresh = randomToken("mpr");
  const res = await db.oAuthToken.updateMany({
    where: { id: row.id, refreshHash: row.refreshHash, revokedAt: null },
    data: {
      accessHash: sha256(access),
      refreshHash: sha256(refresh),
      accessExpiresAt: new Date(Date.now() + ACCESS_TTL * 1000),
      refreshExpiresAt: new Date(Date.now() + REFRESH_TTL * 1000),
    },
  });
  if (res.count !== 1) return null; // used concurrently
  return tokenResponse(access, refresh);
}

/** Resolves a Bearer token to an active ADMIN/STAFF user, or null. */
export async function verifyAccessToken(token) {
  if (!token || token.length > 200) return null;
  const row = await db.oAuthToken.findUnique({
    where: { accessHash: sha256(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true, isBlocked: true } } },
  });
  if (!row || row.revokedAt || row.accessExpiresAt < new Date()) return null;
  const u = row.user;
  if (!u || u.isBlocked || !(u.role === "ADMIN" || u.role === "STAFF")) return null;
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60_000) {
    db.oAuthToken.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  }
  return { user: { id: u.id, name: u.name, email: u.email, role: u.role }, tokenId: row.id, clientId: row.clientId };
}

/** Client credentials from Basic header or form body. */
export function clientCredentials(req, body) {
  const auth = req.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("basic ")) {
    try {
      const [id, secret] = Buffer.from(auth.slice(6), "base64").toString("utf8").split(":");
      return { clientId: decodeURIComponent(id || ""), secret: decodeURIComponent(secret || "") };
    } catch {}
  }
  return { clientId: body.client_id, secret: body.client_secret };
}

/** Reads application/x-www-form-urlencoded or JSON into a plain object. */
export async function readBody(req) {
  const type = req.headers.get("content-type") || "";
  try {
    if (type.includes("application/json")) return (await req.json()) || {};
    const text = await req.text();
    return Object.fromEntries(new URLSearchParams(text));
  } catch {
    return {};
  }
}
