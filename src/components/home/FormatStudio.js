"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Hand, MapPin, Play, Ruler, Sparkles } from "lucide-react";
import { FORMAT_ORDER, guideFor } from "@/lib/perfume-config";
import FormatIcon from "@/components/product/FormatIcon";
import MistCanvas, { DEFAULT_ORIGIN, MODE_FOR_FORMAT } from "@/components/product/MistCanvas";

const originOf = (s, mode) => {
  const m = /^\s*([\d.]+)\s*,\s*([\d.]+)\s*$/.exec(s || "");
  return m ? { x: Number(m[1]), y: Number(m[2]) } : DEFAULT_ORIGIN[mode] || DEFAULT_ORIGIN.spray;
};

/**
 * "Scent studio": pick a format and see how it is applied, on a real product photo with a
 * photo-real mist (or the product's own spray video when one is uploaded), then shop it.
 * tiles: [{ name, count, image, video, origin }] from home merch: only formats that exist.
 */
export default function FormatStudio({ tiles = [] }) {
  const byName = new Map(tiles.map((t) => [t.name, t]));
  const formats = FORMAT_ORDER.filter((f) => byName.get(f)?.image?.url);
  const [active, setActive] = useState(formats[0] || "Spray Bottle");
  const [playing, setPlaying] = useState(false);
  const box = useRef(null);
  const mist = useRef(null);
  const video = useRef(null);
  const g = guideFor(active);
  const tile = byName.get(active);
  const mode = MODE_FOR_FORMAT[active] || "spray";

  const play = () => {
    if (tile?.video && video.current) {
      setPlaying(true);
      video.current.currentTime = 0;
      video.current.play().catch(() => setPlaying(false));
    } else mist.current?.burst();
  };

  // auto-demo when a format is picked (and once when scrolled into view)
  useEffect(() => {
    setPlaying(false);
    const id = setTimeout(() => !tile?.video && mist.current?.burst(), 700);
    return () => clearTimeout(id);
  }, [active, tile?.video]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (mist.current?.burst(), io.disconnect()), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!formats.length) return null;

  return (
    <section id="scent-studio" className="relative overflow-hidden bg-plum py-12 text-white sm:py-16" aria-labelledby="studio-title">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_90%_at_50%_40%,#5a1f5c,transparent_70%),linear-gradient(135deg,#1a0820,#3a0f3f)]" />
      <div className="container-lux relative">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.22em] text-sun">Scent studio</div>
            <h2 id="studio-title" className="font-display text-[34px] font-semibold leading-none sm:text-[52px]">
              See how every format <em className="text-gold-grad">applies</em>
            </h2>
            <p className="mt-3 max-w-[60ch] text-[15px] text-white/75">
              EDP, body mist, attar, roll-on and deo don&apos;t all spray the same way. Pick a type, then tap to see it mist, dab, roll or jet.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_360px]">
          {/* format list */}
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" role="tablist" aria-label="Perfume formats">
            {formats.map((f) => {
              const on = f === active;
              return (
                <button
                  key={f}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActive(f)}
                  className={`group flex shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all lg:w-full ${
                    on ? "border-white/60 bg-white text-bone shadow-[0_14px_40px_-16px_rgba(255,120,190,.7)]" : "border-white/15 bg-white/5 text-white hover:border-white/40 hover:bg-white/10"
                  }`}
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${on ? "bg-gold text-white" : "bg-white/10"}`}>
                    <FormatIcon format={f} size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-[14px] font-bold">{f}</span>
                    <span className={`block text-[11.5px] ${on ? "text-mute" : "text-white/60"}`}>
                      {guideFor(f).verb} · {byName.get(f).count} products
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* stage: real photo + mist, or the product's spray clip */}
          <div ref={box} className="relative h-[460px] overflow-hidden rounded-[32px] border border-white/15 bg-black sm:h-[600px]">
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="absolute inset-0">
                {tile?.image?.url && <Image src={tile.image.url} alt={active} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />}
              </motion.div>
            </AnimatePresence>
            <MistCanvas key={active} ref={mist} origin={originOf(tile?.origin, mode)} imageAspect={tile?.image?.width && tile?.image?.height ? tile.image.width / tile.image.height : 0.8} mode={mode} tint={mode === "oil" ? "#fff4d6" : "#ffffff"} />
            {tile?.video && (
              <video
                key={tile.video}
                ref={video}
                src={tile.video}
                muted
                playsInline
                preload="metadata"
                onEnded={() => setPlaying(false)}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing ? "opacity-100" : "pointer-events-none opacity-0"}`}
              />
            )}
            <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/40 px-3 py-1.5 text-[12px] font-semibold backdrop-blur">
              <Hand size={13} className="mr-1 inline" /> Tap to {g.verb.toLowerCase()}
            </div>
            <button
              type="button"
              onClick={play}
              className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-6 py-3 text-[14px] font-extrabold text-bone shadow-xl transition hover:scale-105 active:scale-95"
            >
              {tile?.video ? <Play size={15} className="mr-1.5 inline text-gold" /> : <Sparkles size={16} className="mr-1.5 inline text-gold" />}
              {g.verb} it
            </button>
          </div>

          {/* guide */}
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.35 }}
              className="flex flex-col rounded-[28px] bg-white p-5 text-bone shadow-2xl sm:p-6"
            >
              <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">{active}</div>
              <h3 className="mt-1 font-display text-[30px] font-semibold leading-tight">{g.title}</h3>
              <p className="mt-2 text-[14px] text-bone-2">{g.summary}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-2xl bg-lilac p-3">
                  <dt className="flex items-center gap-1 text-[11px] font-bold uppercase text-mute"><Ruler size={12} /> Distance</dt>
                  <dd className="mt-0.5 font-bold">{g.distance}</dd>
                </div>
                <div className="rounded-2xl bg-peach p-3">
                  <dt className="flex items-center gap-1 text-[11px] font-bold uppercase text-mute"><Sparkles size={12} /> Action</dt>
                  <dd className="mt-0.5 font-bold">{g.verb}</dd>
                </div>
              </dl>
              <div className="mt-4">
                <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase text-mute"><MapPin size={12} /> Where to apply</div>
                <div className="flex flex-wrap gap-1.5">
                  {g.spots.map((s) => (
                    <span key={s} className="rounded-full bg-gold-3 px-3 py-1 text-[12.5px] font-semibold text-gold-2">{s}</span>
                  ))}
                </div>
              </div>
              <p className="mt-4 rounded-2xl border border-dashed border-gold/30 p-3 text-[13px] text-bone-2"><b className="text-gold-2">Tip:</b> {g.tip}</p>
              <div className="mt-auto pt-5">
                <Link href={`/perfumes?format=${encodeURIComponent(active)}`} className="btn btn-gold w-full">
                  Shop {active.toLowerCase()} <ArrowRight size={16} />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
