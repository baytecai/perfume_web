import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CONCENTRATION_INFO } from "@/lib/utils";
import { familyTheme } from "@/lib/perfume-config";
import SectionHead from "./SectionHead";

const pic = (image, alt, sizes, cls = "object-cover") =>
  image?.url ? (
    <Image
      src={image.url}
      alt={alt}
      fill
      sizes={sizes}
      placeholder={image.blurData ? "blur" : "empty"}
      blurDataURL={image.blurData || undefined}
      className={`${cls} transition-transform duration-700 group-hover:scale-110`}
    />
  ) : null;

/** Colour-washed photo tiles per fragrance family. tiles: [{ name, count, image }] */
export function FamilyTiles({ tiles = [] }) {
  if (!tiles.length) return null;
  return (
    <section className="bg-white py-10 sm:py-14" aria-labelledby="fam-title">
      <div className="container-lux">
        <SectionHead id="fam-title" eyebrow="Shop by fragrance family" title="Follow your *nose*" href="/perfumes" cta="All perfumes" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 2xl:grid-cols-9">
          {tiles.map((t, i) => {
            const [glow, , deep] = familyTheme(t.name);
            return (
              <Link
                key={t.name}
                href={`/perfumes?family=${encodeURIComponent(t.name)}`}
                className={`group relative isolate overflow-hidden rounded-[26px] ${i === 0 ? "col-span-2 row-span-2 aspect-square sm:aspect-auto" : "aspect-[4/5]"}`}
              >
                {pic(t.image, `${t.name} perfumes`, i === 0 ? "(max-width: 640px) 100vw, 40vw" : "(max-width: 640px) 50vw, 20vw")}
                <span className="absolute inset-0 -z-0" style={{ background: `linear-gradient(180deg, transparent 35%, ${deep}ee 100%)` }} />
                <span className="absolute inset-0 opacity-0 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-40" style={{ background: glow }} />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <span className="mb-1 inline-block h-1.5 w-8 rounded-full" style={{ background: glow }} />
                  <span className={`block font-display font-semibold leading-none ${i === 0 ? "text-[34px] sm:text-[44px]" : "text-[22px]"}`}>{t.name}</span>
                  <span className="mt-1 flex items-center justify-between text-[12.5px] text-white/85">
                    {t.count} {t.count === 1 ? "scent" : "scents"}
                    <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Men / Women / Unisex big photo cards. images: { MEN, WOMEN, UNISEX } */
export function GenderCards({ images = {} }) {
  const cards = [
    { k: "MEN", label: "For him", sub: "Woody, spicy & aquatic", href: "/men", grad: "from-[#0b2f5c] to-[#3a7bd5]" },
    { k: "WOMEN", label: "For her", sub: "Floral, fruity & musky", href: "/women", grad: "from-[#7b1f5c] to-[#ff7eb6]" },
    { k: "UNISEX", label: "For everyone", sub: "Attars, ouds & fresh citrus", href: "/perfumes?gender=unisex", grad: "from-[#5a1f0e] to-[#ffb84d]" },
  ].filter((c) => images[c.k]);
  if (!cards.length) return null;
  return (
    <section className="bg-ink-2 py-10 sm:py-14" aria-labelledby="gender-title">
      <div className="container-lux">
        <SectionHead id="gender-title" eyebrow="Shop by gender" title="Made for *you*" />
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <Link key={c.k} href={c.href} className={`group relative isolate flex min-h-[300px] overflow-hidden rounded-[32px] bg-gradient-to-br ${c.grad} sm:min-h-[420px]`}>
              <span className="absolute inset-y-0 right-0 w-[62%]">{pic(images[c.k], c.label, "(max-width: 768px) 70vw, 25vw", "object-cover [mask-image:linear-gradient(90deg,transparent,#000_35%)]")}</span>
              <span className="relative z-10 flex flex-col justify-end p-6 text-white sm:p-8">
                <span className="font-display text-[44px] font-semibold leading-none sm:text-[56px]">{c.label}</span>
                <span className="mt-2 text-[14px] text-white/85">{c.sub}</span>
                <span className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-bone transition group-hover:gap-3">
                  Explore <ArrowUpRight size={15} />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

const OCC_GRAD = ["#ff7eb6", "#a77bff", "#ffb84d", "#3bb6e8", "#3fb67a", "#ff6f61", "#c9a7e8", "#e0583a"];

/** Occasion photo cards. tiles: [{ name, count, image }] */
export function OccasionTiles({ tiles = [] }) {
  if (!tiles.length) return null;
  return (
    <section className="bg-white py-10 sm:py-14" aria-labelledby="occ-title">
      <div className="container-lux">
        <SectionHead id="occ-title" eyebrow="Shop by occasion" title="A scent for every *moment*" />
        <div className="no-scrollbar -mx-[clamp(14px,3vw,64px)] flex snap-x gap-4 overflow-x-auto px-[clamp(14px,3vw,64px)] pb-2">
          {tiles.map((t, i) => (
            <Link
              key={t.name}
              href={`/perfumes?occasion=${encodeURIComponent(t.name)}`}
              className="group relative isolate aspect-[3/4] w-[62vw] shrink-0 snap-start overflow-hidden rounded-[28px] sm:w-[300px] 2xl:w-[340px]"
            >
              {pic(t.image, t.name, "(max-width: 640px) 62vw, 340px")}
              <span className="absolute inset-0" style={{ background: `linear-gradient(200deg, transparent 30%, ${OCC_GRAD[i % OCC_GRAD.length]}f0)` }} />
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11.5px] font-bold text-bone backdrop-blur">{t.count} picks</span>
              <span className="absolute inset-x-0 bottom-0 p-5 font-display text-[30px] font-semibold leading-none text-white">{t.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Visual EDP / EDT / Parfum guide (from the concentration table) with links into the catalogue. */
export function ConcentrationGuide() {
  const rows = Object.entries(CONCENTRATION_INFO).filter(([k]) => k !== "Perfume Oil");
  const colors = ["#7c3aed", "#d81b72", "#ff8a3d", "#0c8c8f", "#3bb6e8"];
  return (
    <section className="bg-[linear-gradient(135deg,#fff6ef,#fdf0ff)] py-10 sm:py-14" aria-labelledby="conc-title">
      <div className="container-lux grid items-center gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <SectionHead id="conc-title" eyebrow="Know your strength" title="EDP, EDT or *Parfum*?" className="!mb-3" />
          <p className="max-w-[48ch] text-[15px] leading-relaxed text-bone-2">
            The more perfume oil, the longer it lasts and the closer it wears. Pick by how long you need it and where you&apos;re going.
          </p>
          <Link href="/category/attars-oils" className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-bold text-gold-2 hover:underline">
            Want 12 hours without alcohol? Try attars <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="space-y-3">
          {rows.map(([name, info], i) => (
            <Link
              key={name}
              href={`/perfumes?concentration=${encodeURIComponent(name)}`}
              className="group grid grid-cols-[130px_minmax(0,1fr)_86px] items-center gap-3 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-line backdrop-blur transition hover:-translate-y-0.5 hover:shadow-lg sm:grid-cols-[180px_minmax(0,1fr)_110px] sm:p-4"
            >
              <span className="font-display text-[20px] font-semibold leading-tight text-bone sm:text-[24px]">{name}</span>
              <span className="relative h-3.5 overflow-hidden rounded-full bg-ink-3">
                <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 group-hover:brightness-110" style={{ width: `${info.level * 20}%`, background: `linear-gradient(90deg, ${colors[i]}88, ${colors[i]})` }} />
              </span>
              <span className="text-right">
                <span className="block text-[14px] font-extrabold text-bone">{info.hours}</span>
                <span className="block text-[11.5px] text-mute">{info.oil} oil</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
