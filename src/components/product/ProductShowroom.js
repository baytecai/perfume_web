"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Hand, Play, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import FormatIcon from "./FormatIcon";
import MistCanvas, { DEFAULT_ORIGIN, MODE_FOR_FORMAT } from "./MistCanvas";
import { familyTheme, guideFor } from "@/lib/perfume-config";

const SIZES = "(min-width: 1280px) 46vw, (min-width: 1024px) 50vw, 100vw";

function parseOrigin(s, mode) {
  const m = /^\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)\s*$/.exec(s || "");
  if (m) return { x: Math.min(100, Number(m[1])), y: Math.min(100, Number(m[2])) };
  return DEFAULT_ORIGIN[mode] || DEFAULT_ORIGIN.spray;
}

/** Average luminance (0–1) of an image URL, sampled on a tiny canvas. */
function useLuminance(url) {
  const [lum, setLum] = useState(0.5);
  useEffect(() => {
    if (!url) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 24;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 24, 24);
        const d = ctx.getImageData(0, 0, 24, 24).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        setLum(sum / (d.length / 4) / 255);
      } catch {}
    };
    img.src = url;
  }, [url]);
  return lum;
}

/**
 * PDP media stage. Real product photos, and a "Spray" action that either plays the product's own
 * spray clip (admin-uploaded video) or renders a photo-real atomiser mist from the nozzle of the
 * cover photo. Attars / roll-ons / solids show an oil sheen instead of a spray.
 */
export default function ProductShowroom({ images = [], alt, badge, format, family, sprayVideo, sprayOrigin }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [count, setCount] = useState(0);
  const [hint, setHint] = useState(true);
  const mist = useRef(null);
  const video = useRef(null);
  const stage = useRef(null);
  const g = guideFor(format);
  const mode = MODE_FOR_FORMAT[format] || "spray";
  const origin = parseOrigin(sprayOrigin, mode);
  const [glow, from, to] = familyTheme(family);
  const cover = images[0];
  const lum = useLuminance(cover?.url);
  const light = lum > 0.82; // near-white photo: pale grey mist so it stays visible
  const img = images[idx] || cover;
  const isOil = mode === "oil";

  const spray = useCallback(() => {
    setHint(false);
    setCount((c) => c + 1);
    if (sprayVideo && video.current) {
      setPlaying(true);
      video.current.currentTime = 0;
      video.current.play().catch(() => setPlaying(false));
      return;
    }
    setIdx(0);
    requestAnimationFrame(() => mist.current?.burst());
  }, [sprayVideo]);

  // one automatic demo when the stage first scrolls into view
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done) {
        done = true;
        setTimeout(() => (sprayVideo ? null : mist.current?.burst()), 900);
      }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [sprayVideo]);

  const step = (d) => setIdx((i) => (i + d + images.length) % Math.max(1, images.length));

  return (
    <div>
      <div
        ref={stage}
        className="group relative aspect-[4/5] w-full overflow-hidden rounded-[28px] shadow-[0_40px_80px_-40px_rgba(40,8,50,.55)] sm:aspect-square lg:aspect-[4/5]"
        style={{ background: `radial-gradient(90% 80% at 50% 35%, ${from}, ${to})` }}
      >
        {img && (
          <Image
            key={img.url}
            src={img.url}
            alt={img.alt || alt}
            fill
            priority
            sizes={SIZES}
            placeholder={img.blurData ? "blur" : "empty"}
            blurDataURL={img.blurData || undefined}
            className="object-cover motion-safe:animate-[rise_.5s_ease-out_both]"
          />
        )}

        {/* photo-real mist over the cover photo */}
        <MistCanvas
          ref={mist}
          origin={origin}
          mode={mode}
          imageAspect={cover?.width && cover?.height ? cover.width / cover.height : 0.8}
          tint={isOil ? "#fff4d6" : light ? "#d6cfdd" : "#ffffff"}
        />

        {/* product spray clip */}
        {sprayVideo && (
          <video
            ref={video}
            src={sprayVideo}
            poster={cover?.url}
            muted
            playsInline
            preload="metadata"
            onEnded={() => setPlaying(false)}
            className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-500", playing ? "opacity-100" : "pointer-events-none opacity-0")}
          />
        )}

        {badge && <div className="absolute left-4 top-4 z-10">{badge}</div>}

        {hint && (
          <div className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-4 py-2 text-[12px] font-semibold text-white backdrop-blur">
            <Hand size={13} className="mr-1.5 inline motion-safe:animate-bounce" /> Tap {g.verb.toLowerCase()} to see it in action
          </div>
        )}

        {images.length > 1 && !playing && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-bone opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-bone opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100">
              <ChevronRight size={18} />
            </button>
          </>
        )}

        <div className="absolute inset-x-3 bottom-3 z-10 flex items-end justify-between gap-2 sm:inset-x-5 sm:bottom-5">
          <div className="max-w-[64%] rounded-2xl bg-black/45 p-3 text-white backdrop-blur-md sm:max-w-[56%]">
            <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em]" style={{ color: glow }}>
              <FormatIcon format={format} size={13} /> {format || "Spray Bottle"}
            </div>
            <p className="mt-1 text-[12.5px] font-medium leading-snug text-white/90">{g.summary}</p>
            <p className="mt-1 text-[11.5px] text-white/65">Distance: {g.distance}</p>
          </div>
          <button
            type="button"
            onClick={spray}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-extrabold text-bone shadow-[0_12px_30px_-8px_rgba(0,0,0,.5)] transition hover:scale-105 active:scale-95"
          >
            {sprayVideo ? <Play size={15} className="text-gold" /> : <Sparkles size={16} className="text-gold" />} {g.verb}
            {count > 0 && <span className="rounded-full bg-gold-3 px-1.5 text-[11px] text-gold-2">{count}</span>}
          </button>
        </div>
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {images.slice(0, 10).map((im, k) => (
            <button
              key={im.url}
              type="button"
              onClick={() => setIdx(k)}
              aria-label={`Photo ${k + 1}`}
              aria-current={k === idx}
              className={cn("relative aspect-square w-20 shrink-0 overflow-hidden rounded-2xl ring-1 transition sm:w-24", k === idx ? "ring-2 ring-gold" : "ring-line hover:ring-gold/60")}
            >
              <Image src={im.url} alt={im.alt || alt} fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      {cover?.aiImage && (
        <p className="mt-3 text-[12px] leading-relaxed text-bone-2/80">
          Image for illustration only. Bottle design, packaging and colour of the product you receive may differ.
        </p>
      )}
    </div>
  );
}
