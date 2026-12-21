import { connection } from "next/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { clientIp, rateLimit } from "@/lib/api";
import { baseUrl, CORS, verifyAccessToken } from "@/lib/oauth";
import { registerTools } from "@/lib/mcp/tools";

export const maxDuration = 300;

const INSTRUCTIONS = `Admin tools for the Mistora Perfume online store (mistoraperfume.com). Prices and totals are whole Indian rupees (₹).
Orders are referenced by order number, #S.No or id; products by SKU, slug or id; brands, categories and collections by slug or id. Use list/search tools to find ids before changing anything.
Order status flow: PENDING → CONFIRMED → PACKED → SHIPPED → OUT_FOR_DELIVERY → DELIVERED (or CANCELLED / RETURN_REQUESTED / RETURNED).
Shipping is fulfilled through EkomX. Confirm with the user before deletes, bulk changes, price changes and cancellations.`;

function unauthorized(req, description = "Sign in required") {
  const meta = `${baseUrl(req)}/.well-known/oauth-protected-resource/api/mcp`;
  return new Response(JSON.stringify({ error: "invalid_token", error_description: description }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "WWW-Authenticate": `Bearer realm="mistora-admin", error="invalid_token", error_description="${description}", resource_metadata="${meta}"`,
      ...CORS,
    },
  });
}

async function handler(req) {
  await connection();
  const auth = req.headers.get("authorization") || "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) return unauthorized(req);
  const session = await verifyAccessToken(token);
  if (!session) return unauthorized(req, "The access token is invalid or expired");
  try {
    rateLimit(`mcp:${session.tokenId}`, 120, 60_000);
  } catch {
    return new Response(JSON.stringify({ error: "Too many requests" }), { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "30", ...CORS } });
  }

  // Stateless: a fresh server + transport per request (works across restarts and PM2 instances).
  const server = new McpServer(
    { name: "mistora-admin", title: "Mistora Perfume admin", version: "1.0.0", websiteUrl: baseUrl(req) },
    { instructions: INSTRUCTIONS, capabilities: { tools: {} } },
  );
  registerTools(server, session.user);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    const res = await transport.handleRequest(req);
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    headers.set("Cache-Control", "no-store");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  } catch (e) {
    console.error("[mcp]", clientIp(req), e?.message);
    return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id: null }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...CORS },
    });
  } finally {
    // JSON responses are fully buffered, so the server can close right away
    queueMicrotask(() => server.close().catch(() => {}));
  }
}

export const POST = handler;
export const GET = handler;
export const DELETE = handler;
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
