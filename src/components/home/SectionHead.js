import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Section header: small coloured eyebrow, an elegant serif title (with an optional *italic* accent word)
 * and a pill "View all" link. `children` sits beside the title (e.g. a countdown).
 */
export default function SectionHead({ title, eyebrow, href, cta = "View all", id, children, className = "", light = false }) {
  const parts = String(title || "").split(/\*(.+?)\*/);
  return (
    <div className={`mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 ${className}`}>
      <div className="min-w-0">
        {eyebrow ? <div className={`mb-1 text-[11px] font-extrabold uppercase tracking-[0.22em] ${light ? "text-sun" : "text-gold"}`}>{eyebrow}</div> : null}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id={id} className={`font-display text-[30px] font-semibold leading-[1] tracking-tight sm:text-[40px] ${light ? "text-white" : "text-bone"}`}>
            {parts.map((p, i) => (i % 2 ? <em key={i} className="text-gold-grad not-italic [font-style:italic]">{p}</em> : p))}
          </h2>
          {children}
        </div>
      </div>
      {href ? (
        <Link
          href={href}
          className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[13px] font-bold transition-colors ${
            light ? "border-white/40 text-white hover:bg-white hover:text-bone" : "border-gold/30 text-gold-2 hover:bg-gold hover:text-white"
          }`}
        >
          {cta}
          <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
