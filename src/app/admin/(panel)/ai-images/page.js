import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin-api";
import { aiEnabled } from "@/lib/ai";
import { IMAGE_MODELS, IMAGE_STYLES, DEFAULT_IMAGE_MODEL } from "@/lib/ai-image";
import BulkImageStudio from "@/components/admin/ai-images/BulkImageStudio";

export const metadata = { title: "AI Images" };

export default async function AiImagesPage() {
  const user = await requireAdminPage();
  const products = await db.product.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: [{ name: "asc" }],
    select: {
      id: true, name: true, sku: true, status: true, description: true, seoDesc: true,
      brand: { select: { name: true } },
      category: { select: { slug: true, name: true } },
      images: { orderBy: { position: "asc" }, select: { url: true, aiImage: true } },
    },
  });
  const rows = products.map((p) => ({
    id: p.id, name: p.name, sku: p.sku, status: p.status,
    category: p.category?.slug || "", categoryName: p.category?.name || "—",
    cover: p.images[0]?.url || null,
    imageCount: p.images.length,
    realPhotos: p.images.filter((i) => !i.aiImage).length,
    aiPhotos: p.images.filter((i) => i.aiImage).length,
    hasCopy: Boolean(p.description && p.seoDesc),
  }));
  return (
    <BulkImageStudio
      products={rows}
      models={Object.entries(IMAGE_MODELS).map(([value, m]) => ({ value, label: m.label }))}
      defaultModel={DEFAULT_IMAGE_MODEL}
      styles={Object.keys(IMAGE_STYLES)}
      aiReady={await aiEnabled()}
      isAdmin={user.role === "ADMIN"}
    />
  );
}
