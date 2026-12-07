import ListingView from "@/components/listing/ListingView";
import ListingHero from "@/components/listing/ListingHero";
import { listingMetadata } from "@/components/listing/seo";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q.trim() : "";
  return listingMetadata({
    searchParams: sp,
    basePath: "/perfumes",
    title: q ? `Search: ${q}` : "All Perfumes — EDP, EDT, Attars & Body Mists Online",
    description:
      "Shop perfumes for men and women — eau de parfums, eau de toilettes, attars, body mists and gift sets at great prices. Cash on Delivery and easy 7-day returns across India.",
  });
}

export default async function PerfumesPage({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q.trim().slice(0, 80) : "";
  return (
    <ListingView
      searchParams={sp}
      basePath="/perfumes"
      listName="All perfumes"
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Perfumes", href: "/perfumes" },
      ]}
      hero={
        <ListingHero
          crumbs={[{ label: "Home", href: "/" }, { label: "Perfumes" }]}
          title={q ? `Results for “${q}”` : "All Perfumes"}
          intro={q ? null : "Eau de parfums, attars, body mists and gift sets for men and women. Cash on Delivery across India."}
        />
      }
    />
  );
}
