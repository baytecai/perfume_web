/**
 * Storefront navigation, following the perfume menu structure:
 * Gender · Type · Fragrance · Occasion · Gift Sets · Brands · Deals.
 * Each top item may carry mega-menu `groups` (desktop hover panel + mobile drawer accordion).
 */
const q = (k, v) => `/perfumes?${k}=${encodeURIComponent(v)}`;

export const PRICE_LINKS = [
  { label: "Under ₹500", href: "/perfumes?max=499" },
  { label: "₹500 – ₹1,500", href: "/perfumes?min=500&max=1500" },
  { label: "₹1,500 – ₹3,000", href: "/perfumes?min=1500&max=3000" },
  { label: "₹3,000 & above", href: "/perfumes?min=3000" },
];

export const CATEGORY_NAV = [
  {
    label: "Gender",
    href: "/perfumes",
    groups: [
      {
        title: "Shop by gender",
        links: [
          { label: "For Men", href: "/men" },
          { label: "For Women", href: "/women" },
          { label: "Unisex", href: "/perfumes?gender=unisex" },
        ],
      },
      { title: "Shop by price", links: PRICE_LINKS },
    ],
    promo: { title: "New this week", href: "/new-arrivals", tone: "from-[#d81b72] to-[#ff8a3d]" },
  },
  {
    label: "Type",
    href: "/category/perfumes",
    groups: [
      {
        title: "Strength",
        links: [
          { label: "Parfum / Extrait", href: "/category/parfum-extrait" },
          { label: "Eau de Parfum (EDP)", href: "/category/eau-de-parfum" },
          { label: "Eau de Toilette (EDT)", href: "/category/eau-de-toilette" },
          { label: "Eau de Cologne (EDC)", href: "/category/eau-de-cologne" },
          { label: "Eau Fraiche", href: q("concentration", "Eau Fraiche") },
        ],
      },
      {
        title: "Format",
        links: [
          { label: "Perfume sprays", href: q("format", "Spray Bottle") },
          { label: "Pocket perfumes", href: q("format", "Pocket Spray") },
          { label: "Attars", href: "/category/attar" },
          { label: "Roll-ons", href: "/category/roll-on" },
          { label: "Body mists", href: "/category/body-mists" },
          { label: "Deodorants", href: "/category/deodorants" },
        ],
      },
      {
        title: "More",
        links: [
          { label: "Miniatures & travel", href: "/category/travel-minis" },
          { label: "Hair mist", href: "/category/hair-mist" },
          { label: "Solid perfume", href: "/category/solid-perfume" },
          { label: "Room & car", href: "/category/room-car" },
        ],
      },
    ],
  },
  {
    label: "Fragrance",
    href: "/perfumes",
    groups: [
      {
        title: "Fragrance family",
        links: ["Floral", "Woody", "Oriental / Amber", "Fresh / Citrus", "Aquatic / Marine", "Fruity / Gourmand", "Spicy", "Musky", "Leather / Smoky"].map(
          (f) => ({ label: f, href: q("family", f) })
        ),
      },
      {
        title: "Lasting power",
        links: [
          { label: "Long lasting (6–10 hrs)", href: q("longevity", "Long") },
          { label: "Beast mode (10+ hrs)", href: q("longevity", "Very Long") },
          { label: "Strong projection", href: q("sillage", "Strong") },
          { label: "Alcohol-free", href: q("trait", "Alcohol-free") },
        ],
      },
    ],
  },
  {
    label: "Occasion",
    href: "/perfumes",
    groups: [
      {
        title: "Occasion",
        links: ["Daily / Office", "Party / Night out", "Wedding / Festive", "Date night", "Sports / Gym", "Prayer / Attar"].map((o) => ({
          label: o,
          href: q("occasion", o),
        })),
      },
      {
        title: "Season",
        links: ["Summer", "Winter", "Monsoon", "All Season"].map((s) => ({ label: s, href: q("season", s) })),
      },
    ],
  },
  { label: "Gift Sets", href: "/category/gift-sets" },
  { label: "Brands", href: "/brands" },
  { label: "New Arrivals", href: "/new-arrivals" },
  { label: "Under ₹500", href: "/perfumes?max=499", tone: "lume" },
  { label: "Deals", href: "/perfumes?sale=1&sort=price-asc", tone: "ember" },
];

/** Kept for footer / older imports. */
export const NAV = [
  { label: "Perfumes", href: "/perfumes" },
  { label: "Men", href: "/men" },
  { label: "Women", href: "/women" },
  { label: "Brands", href: "/brands" },
  { label: "Collections", href: "/collections" },
  { label: "New Arrivals", href: "/new-arrivals" },
];

export const HELP_LINKS = [
  { label: "Track your order", href: "/track-order" },
  { label: "Shipping policy", href: "/shipping-policy" },
  { label: "Returns & refunds", href: "/return-policy" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact us", href: "/contact" },
];

/** Is a nav href active for the current path + query? */
export function isActive(href, pathname, search = "") {
  const [path, query] = href.split("?");
  if (query) return pathname === path && search.replace(/^\?/, "") === query;
  if (path === "/perfumes") return pathname === "/perfumes" && !search;
  return pathname === path || pathname?.startsWith(path + "/");
}

export const MEGA = CATEGORY_NAV.filter((i) => i.groups);
