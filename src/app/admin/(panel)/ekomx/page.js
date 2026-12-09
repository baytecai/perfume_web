import { requireAdminPage } from "@/lib/admin-api";
import EkomxManager from "@/components/admin/ekomx/EkomxManager";

export const metadata = { title: "EkomX" };

export default async function EkomxPage({ searchParams }) {
  const user = await requireAdminPage();
  const sp = await searchParams;
  const tab = ["connection", "orders", "products"].includes(sp.tab) ? sp.tab : "connection";
  return <EkomxManager isAdmin={user.role === "ADMIN"} initialTab={tab} />;
}
