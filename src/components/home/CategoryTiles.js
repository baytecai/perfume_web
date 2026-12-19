import Image from "next/image";
import Link from "next/link";
import SectionHead from "./SectionHead";

/** The simplest ways into the shop: a few large photo tiles. tiles: [{ title, note, href, image }] */
export default function CategoryTiles({ tiles = [] }) {
  if (!tiles.length) return null;
  return (
    <section className="bg-white py-10 sm:py-14" aria-labelledby="cat-tiles">
      <div className="container-lux">
        <SectionHead id="cat-tiles" title="Find your *perfume*" href="/perfumes" cta="All perfumes" />
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {tiles.map((t) => (
            <li key={t.title}>
              <Link href={t.href} className="group relative block aspect-[4/5] overflow-hidden rounded-xl bg-ink-2 lg:aspect-[10/11]">
                <Image src={t.image} alt="" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
                  <span className="block font-display text-[24px] font-semibold leading-tight sm:text-[32px]">{t.title}</span>
                  <span className="mt-1 block text-[13px] text-white/90 sm:text-[14px]">{t.note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
