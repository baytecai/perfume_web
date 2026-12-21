import { db } from "@/lib/db";
import { ok, HttpError } from "@/lib/api";
import { adminRoute } from "@/lib/admin-api";

/** DELETE ?id=<connection id> → disconnects an AI app (revokes its tokens). Own connections, or any for an ADMIN. */
export const DELETE = adminRoute(async (req, { user }) => {
  const id = req.nextUrl.searchParams.get("id") || "";
  const row = await db.oAuthToken.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!row) throw new HttpError(404, "Connection not found");
  if (row.userId !== user.id && user.role !== "ADMIN") throw new HttpError(403, "Only an ADMIN can disconnect another person's app");
  await db.oAuthToken.update({ where: { id }, data: { revokedAt: new Date() } });
  return ok({ revoked: true });
});
