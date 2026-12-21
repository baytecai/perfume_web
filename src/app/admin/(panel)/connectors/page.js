import { headers } from "next/headers";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin-api";
import { baseUrl } from "@/lib/oauth";
import ConnectorsManager from "@/components/admin/connectors/ConnectorsManager";

export const metadata = { title: "AI Connectors" };

export default async function ConnectorsPage() {
  const user = await requireAdminPage();
  const h = await headers();
  const mcpUrl = `${baseUrl({ headers: h })}/api/mcp`;
  const rows = await db.oAuthToken.findMany({
    where: { revokedAt: null, refreshExpiresAt: { gt: new Date() }, ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
    orderBy: { createdAt: "desc" },
    include: { client: { select: { name: true, redirectUris: true } }, user: { select: { name: true, email: true } } },
  });
  const connections = rows.map((r) => {
    let host = "";
    try {
      host = new URL(r.client.redirectUris[0]).host;
    } catch {}
    return {
      id: r.id,
      app: r.client.name,
      host,
      by: r.user.name,
      email: r.user.email,
      createdAt: r.createdAt.toISOString(),
      lastUsedAt: r.lastUsedAt?.toISOString() || null,
    };
  });
  return <ConnectorsManager mcpUrl={mcpUrl} connections={connections} />;
}
