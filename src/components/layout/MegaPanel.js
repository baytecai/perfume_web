"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

/** Desktop dropdown for a top nav item with `groups` (shown on hover / focus-within). */
export default function MegaPanel({ item }) {
  if (!item?.groups) return null;
  return (
    <div className="invisible absolute left-0 right-0 top-full z-40 translate-y-1 opacity-0 transition-all duration-200 group-hover/nav:visible group-hover/nav:translate-y-0 group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100">
      <div className="container-lux">
        <div className="mt-px grid gap-8 rounded-b-[28px] border border-t-0 border-line bg-white p-7 shadow-[0_30px_60px_-30px_rgba(60,10,70,.45)]" style={{ gridTemplateColumns: `repeat(${item.groups.length}, minmax(0,1fr)) minmax(0,0.9fr)` }}>
          {item.groups.map((g) => (
            <div key={g.title}>
              <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">{g.title}</p>
              <ul className={g.links.length > 6 ? "grid grid-cols-2 gap-x-5" : undefined}>
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="block py-1.5 text-[14.5px] font-medium text-bone-2 transition-colors hover:translate-x-0.5 hover:text-gold-2">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <Link
            href={item.promo?.href || item.href}
            className={`group/promo relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-[22px] bg-gradient-to-br p-5 text-white ${item.promo?.tone || "from-[#7c3aed] to-[#d81b72]"}`}
          >
            <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
            <span className="relative font-display text-[28px] font-semibold leading-none">{item.promo?.title || `Explore all ${item.label.toLowerCase()}`}</span>
            <span className="relative mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-bone">
              Shop now <ArrowUpRight size={14} className="transition-transform group-hover/promo:translate-x-0.5" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
