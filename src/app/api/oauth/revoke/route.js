import { connection } from "next/server";
import { db } from "@/lib/db";
import { CORS, checkSecret, clientCredentials, findClient, readBody, sha256 } from "@/lib/oauth";

/** RFC 7009 token revocation. Always 200. */
export async function POST(req) {
  await connection();
  const body = await readBody(req);
  const { clientId, secret } = clientCredentials(req, body);
  const client = await findClient(clientId);
  if (client && checkSecret(client, secret) && body.token) {
    const h = sha256(body.token);
    await db.oAuthToken
      .updateMany({ where: { clientId: client.clientId, revokedAt: null, OR: [{ accessHash: h }, { refreshHash: h }] }, data: { revokedAt: new Date() } })
      .catch(() => {});
  }
  return new Response(null, { status: 200, headers: CORS });
}
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
