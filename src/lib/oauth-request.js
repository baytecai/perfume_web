import "server-only";
import { findClient, redirectAllowed } from "./oauth";

/**
 * Validates an authorization request (from the consent page query or its POSTed form).
 * Returns { fatal } when we must NOT redirect back (unknown client / redirect URI),
 * { redirectError } when the client should get an error at its redirect URI, or { ok: params }.
 */
export async function checkAuthorizeRequest(p) {
  const get = (k) => (typeof p?.[k] === "string" ? p[k] : "");
  const params = {
    response_type: get("response_type"),
    client_id: get("client_id"),
    redirect_uri: get("redirect_uri"),
    code_challenge: get("code_challenge"),
    code_challenge_method: get("code_challenge_method"),
    state: get("state"),
    scope: get("scope"),
    resource: get("resource"),
  };
  const client = await findClient(params.client_id);
  if (!client) return { fatal: "This app is not registered. Remove the connector and add it again." };
  if (!params.redirect_uri && client.redirectUris.length === 1) params.redirect_uri = client.redirectUris[0];
  if (!redirectAllowed(client, params.redirect_uri)) return { fatal: "The redirect address does not match this app's registration." };
  const bad = (error, error_description) => ({ client, params, redirectError: { error, error_description } });
  if (params.response_type !== "code") return bad("unsupported_response_type", "Only response_type=code is supported");
  if (!/^[A-Za-z0-9_-]{43,128}$/.test(params.code_challenge)) return bad("invalid_request", "PKCE code_challenge is required");
  if (params.code_challenge_method !== "S256") return bad("invalid_request", "code_challenge_method must be S256");
  if (params.state.length > 1000 || params.resource.length > 500) return bad("invalid_request", "Parameter too long");
  return { client, params, ok: true };
}

export function redirectWith(redirectUri, values, issuer) {
  const url = new URL(redirectUri);
  for (const [k, v] of Object.entries(values)) if (v) url.searchParams.set(k, v);
  if (issuer) url.searchParams.set("iss", issuer);
  return url.toString();
}
