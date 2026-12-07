import ListingView from "@/components/listing/ListingView";
import ListingHero from "@/components/listing/ListingHero";
import { listingMetadata } from "@/components/listing/seo";

const FIXED = { gender: "women" };

export async function generateMetadata({ searchParams }) {
  return listingMetadata({
    searchParams: await searchParams,
    basePath: "/women",
    fixed: FIXED,
    title: "Women's Perfumes — Floral, Fruity & Musky Perfumes for Women",
    description: "Shop women's perfumes — floral, fruity, musky and gourmand eau de parfums, attars and body mists. Cash on Delivery across India.",
  });
}

export default async function WomenPage({ searchParams }) {
  return (
    <ListingView
      searchParams={await searchParams}
      basePath="/women"
      fixed={FIXED}
      listName="Women's perfumes"
      crumbs={[
        { label: "Home", href: "/" },
        { label: "Women", href: "/women" },
      ]}
      hero={
        <ListingHero
          crumbs={[{ label: "Home", href: "/" }, { label: "Women" }]}
          title="Women's Perfumes"
          intro="Floral, fruity and musky perfumes, attars and body mists for women. Cash on Delivery across India."
        />
      }
    />
  );
}
