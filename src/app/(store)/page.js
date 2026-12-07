import { getHomeData } from "@/lib/catalog";
import { buildBannerSlides, getHomeBanners, getHomeMerch } from "@/lib/home-data";
import { getSettings } from "@/lib/settings";
import { discountPct, formatINR, siteUrl } from "@/lib/utils";
import JsonLd from "@/components/seo/JsonLd";
import ProductGrid, { ProductRail } from "@/components/product/ProductGrid";
import HeroCinema from "@/components/home/HeroCinema";
import DealBanner from "@/components/home/DealBanner";
import CategoryCircles from "@/components/home/CategoryCircles";
import QuadCards from "@/components/home/QuadCards";
import Countdown from "@/components/home/Countdown";
import PriceBands from "@/components/home/PriceBands";
import BrandStrip from "@/components/home/BrandStrip";
import TrustStrip from "@/components/home/TrustStrip";
import SectionHead from "@/components/home/SectionHead";
import FadeIn from "@/components/home/FadeIn";
import FormatStudio from "@/components/home/FormatStudio";
import { ConcentrationGuide, FamilyTiles, GenderCards, OccasionTiles } from "@/components/home/PerfumeSections";
import { brandHref, categoryHref, firstImage, productHref } from "@/components/home/links";

export async function generateMetadata() {
  const { seo } = await getSettings();
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: "/" },
  };
}

const EMPTY = { featured: [], newArrivals: [], bestSellers: [], brands: [], categories: [], collections: [], heroProducts: [] };
const EMPTY_MERCH = {
  deals: [],
  maxDiscount: 0,
  cheapest: [],
  giftSets: [],
  attars: [],
  categoryTiles: [],
  familyTiles: [],
  formatTiles: [],
  occasionTiles: [],
  brandTiles: [],
  priceBands: [],
  genderImages: {},
  newCount: 0,
  topBrand: null,
};

async function safe(fn, fallback, label) {
  try {
    return await fn();
  } catch (e) {
    console.error(`[home] ${label} failed`, e);
    return fallback;
  }
}

/** Unique products across lists (first occurrence wins). */
function uniq(...lists) {
  const seen = new Set();
  return lists.flat().filter((p) => p && !seen.has(p.id) && seen.add(p.id));
}

const thumb = (p, chip) => ({
  href: productHref(p.slug),
  image: firstImage(p),
  label: p.brand?.name ? `${p.brand.name} · ${formatINR(p.price)}` : formatINR(p.price),
  chip,
});

// Plain wrapper (not a landmark) — ProductRail already renders its own labelled <section>.
const Section = ({ children, tone = "bg-white", className = "" }) => (
  <div className={`${tone} py-8 sm:py-12 ${className}`}>
    <FadeIn className="container-lux">{children}</FadeIn>
  </div>
);

export default async function HomePage() {
  const [data, merch, banners, cinema, settings] = await Promise.all([
    safe(getHomeData, EMPTY, "getHomeData"),
    safe(getHomeMerch, EMPTY_MERCH, "getHomeMerch"),
    safe(() => getHomeBanners("home_hero"), [], "getHomeBanners"),
    safe(() => getHomeBanners("home_cinema"), [], "getCinemaBanners"),
    getSettings(),
  ]);
  const { featured, newArrivals, bestSellers } = data;
  const { home, store, shipping } = settings;

  const slides = buildBannerSlides(banners, merch);
  const deals = merch.deals;
  const under999 = merch.priceBands.find((b) => b.min == null && b.max === 999);
  // Cinematic hero: admin "Home · Cinematic hero" banners (video/photo). Without any, the
  // homepage title + subtitle sit on the first deal banner photo so the page never opens empty.
  const cinemaSlides = cinema.length
    ? cinema.map((b, k) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        cta: b.ctaLabel || "Explore",
        href: b.ctaHref || (b.product ? `/perfumes/${b.product.slug}` : "/perfumes"),
        image: b.image || b.product?.image || null,
        mobileImage: b.mobileImage,
        video: b.video,
        eyebrow: b.badge || (k === 0 ? store.name : null),
      }))
    : [];

  // Category circles: quick links first, then every real category — each with a real product photo.
  const circles = [
    deals.length && { label: "Deals", href: "/perfumes?sale=1&sort=price-asc", image: firstImage(deals[0]), badge: merch.maxDiscount ? `${merch.maxDiscount}% off` : null },
    under999 && { label: "Under ₹999", href: "/perfumes?max=999", image: firstImage(merch.cheapest[0]) },
    newArrivals.length && { label: "New Arrivals", href: "/new-arrivals", image: firstImage(newArrivals[0]), badge: "New" },
    merch.genderImages.MEN && { label: "Men", href: "/men", image: merch.genderImages.MEN },
    merch.genderImages.WOMEN && { label: "Women", href: "/women", image: merch.genderImages.WOMEN },
    ...merch.categoryTiles.map((c) => ({ label: c.name, href: categoryHref(c.slug), image: c.image })),
  ].filter(Boolean);

  const quad = [
    {
      title: "Top deals for you",
      href: "/perfumes?sale=1&sort=price-asc",
      items: deals.slice(0, 4).map((p) => ({ ...thumb(p, `${discountPct(p.price, p.mrp)}% off`), chipTone: "ember" })),
    },
    { title: "Bestsellers", href: "/perfumes?sort=popular", items: bestSellers.slice(0, 4).map((p) => thumb(p)) },
    { title: "New arrivals", href: "/new-arrivals", items: newArrivals.slice(0, 4).map((p) => thumb(p, "New")) },
    {
      title: "Shop by brand",
      href: "/brands",
      cta: "See all brands",
      items: merch.brandTiles.slice(0, 4).map((b) => ({ href: brandHref(b.slug), image: b.image, label: `${b.name} (${b.count})` })),
    },
  ];

  // Deal of the day: biggest discounts first, skipping ones already used in the quad card.
  const dealRail = deals.length > 8 ? uniq(deals.slice(4), deals.slice(0, 4)) : deals;
  const gridNew = uniq(newArrivals, featured).slice(0, 12);

  const listed = featured.length ? featured : bestSellers.slice(0, 8);
  const itemList = listed.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Featured perfumes",
        itemListElement: listed.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: siteUrl(productHref(p.slug)),
          item: {
            "@type": "Product",
            name: p.name,
            url: siteUrl(productHref(p.slug)),
            image: p.images?.[0]?.url ? (p.images[0].url.startsWith("http") ? p.images[0].url : siteUrl(p.images[0].url)) : undefined,
            brand: p.brand?.name ? { "@type": "Brand", name: p.brand.name } : undefined,
            offers: {
              "@type": "Offer",
              price: p.price,
              priceCurrency: "INR",
              availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            },
          },
        })),
      }
    : null;

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: store.name,
            url: siteUrl(),
            logo: siteUrl("/logo.png"),
            sameAs: [store.instagram, store.facebook, store.youtube].filter(Boolean),
          },
          ...(itemList ? [itemList] : []),
        ]}
      />

      <h1 className="sr-only">{`${store.name}: ${home.heroTitle.replace(/\n/g, " ")}`}</h1>
      <HeroCinema slides={cinemaSlides} fallback={{ title: home.heroTitle, subtitle: home.heroSubtitle, eyebrow: store.name }} />

      <DealBanner slides={slides} />

      <CategoryCircles items={circles} />

      <FamilyTiles tiles={merch.familyTiles} />

      <FormatStudio tiles={merch.formatTiles} />

      <QuadCards cards={quad} />

      {dealRail.length ? (
        <Section>
          <SectionHead eyebrow="Ends at midnight" title="Deal of the *day*" href="/perfumes?sale=1&sort=price-asc" cta="See all deals">
            <Countdown />
          </SectionHead>
          <ProductRail products={dealRail} />
        </Section>
      ) : null}

      <GenderCards images={merch.genderImages} />

      {merch.priceBands.length ? (
        <Section tone="bg-ink-2">
          <SectionHead eyebrow="Every budget" title="Shop by *price*" href="/perfumes?sort=price-asc" cta="All prices" />
          <PriceBands bands={merch.priceBands} />
        </Section>
      ) : null}

      {bestSellers.length ? (
        <Section>
          <ProductRail products={bestSellers} title="Bestsellers" href="/perfumes?sort=popular" />
        </Section>
      ) : null}

      {gridNew.length ? (
        <Section tone="bg-ink-2">
          <SectionHead eyebrow="Just landed" title="New *arrivals*" href="/new-arrivals" />
          <ProductGrid products={gridNew} cols={6} />
        </Section>
      ) : null}

      <OccasionTiles tiles={merch.occasionTiles} />

      <ConcentrationGuide />

      {merch.brandTiles.length ? (
        <Section>
          <SectionHead eyebrow="Arabian, Indian &amp; designer houses" title="Top *brands*" href="/brands" cta="All brands" />
          <BrandStrip brands={merch.brandTiles.slice(0, 12)} />
        </Section>
      ) : null}

      {merch.giftSets.length ? (
        <Section tone="bg-ink-2">
          <ProductRail products={merch.giftSets} title="Gift sets" href="/perfumes?format=Gift%20Set" />
        </Section>
      ) : null}

      {merch.attars.length ? (
        <Section>
          <ProductRail products={merch.attars} title="Attars & roll-ons" href={categoryHref("attars-oils")} />
        </Section>
      ) : null}

      <TrustStrip freeShippingAbove={shipping?.freeShippingAbove} />
    </>
  );
}
