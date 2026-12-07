import ListingView from "@/components/listing/ListingView";
import ListingHero from "@/components/listing/ListingHero";
import { listingMetadata } from "@/components/listing/seo";

const FIXED = { gender: "men" };

export async function generateMetadata({ searchParams }) {
  return listingMetadata({
    searchParams: await searchParams,
    basePath: "/men",
    fixed: FIXED,
    title: "Men's Perfumes — EDP, EDT, Attars & Deodorants for Men",
    description: "Shop long-lasting men's perfumes — fresh, woody, spicy and oud eau de parfums, attars and deodorants at great prices. Cash on Delivery and easy returns across India.",
  });
}

export default async function MenPage({ searchParams }) {
  return (
    <ListingView
      searchParams={await searchParams}
      basePath="/men"
      fixed={FIXED}
      listName="Men's perfumes"
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Men", href: "/men" },
      ]}
      hero={
        <ListingHero
          crumbs={[{ label: "Home", href: "/" }, { label: "Men" }]}
          title="Men's Perfumes"
          intro="Fresh, woody and oud perfumes, attars and deodorants for men. Cash on Delivery across India."
        />
      }
    />
  );
}
