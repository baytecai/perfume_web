import { connection } from "next/server";
import { authServerMetadata, jsonRes, CORS } from "@/lib/oauth";

/** RFC 8414 authorization server metadata (served at /.well-known/oauth-authorization-server). */
export async function GET(req) {
  await connection();
  return jsonRes(authServerMetadata(req), 200, { "Cache-Control": "public, max-age=300" });
}
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
