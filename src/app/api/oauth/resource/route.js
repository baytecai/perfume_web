import { connection } from "next/server";
import { protectedResourceMetadata, jsonRes, CORS } from "@/lib/oauth";

/** RFC 9728 protected resource metadata (served at /.well-known/oauth-protected-resource). */
export async function GET(req) {
  await connection();
  return jsonRes(protectedResourceMetadata(req), 200, { "Cache-Control": "public, max-age=300" });
}
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
