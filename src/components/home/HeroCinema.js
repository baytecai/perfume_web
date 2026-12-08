"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const IMAGE_MS = 6500;

/**
 * Full-bleed cinematic hero (luxury-brand style): edge-to-edge video or photo slides,
 * serif headline on the left, arrows + progress dots. Video slides advance when the clip ends.
 * slides: [{ id, title, subtitle, cta, href, image, mobileImage, video, eyebrow }]
 */
export default function HeroCinema({ slides = [], fallback }) {
  if (!slides.length && fallback) return <HeroFallback {...fallback} />;
  return <Carousel slides={slides} />;
}

/** Typographic hero used until the admin uploads cinematic banners (no illustrations). */
function HeroFallback({ title, subtitle, eyebrow }) {
  return (
    <section className="relative isolate flex h-[clamp(460px,calc(100svh-180px),860px)] w-full items-center overflow-hidden bg-[#120814] text-white">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_80%_at_75%_40%,rgba(216,27,114,.45),transparent_60%),radial-gradient(50%_70%_at_95%_90%,rgba(124,58,237,.4),transparent_60%),radial-gradient(40%_50%_at_60%_10%,rgba(255,138,61,.25),transparent_60%)] motion-safe:animate-[kenburns_14s_ease-in-out_infinite_alternate]" />
      <div className="container-lux relative">
        {eyebrow && <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.42em] text-white/70">{eyebrow}</p>}
        <h2 className="max-w-[14ch] whitespace-pre-line font-display text-[clamp(44px,7vw,112px)] font-semibold leading-[0.95]">{title}</h2>
        {subtitle && <p className="mt-5 max-w-[50ch] text-[clamp(15px,1.25vw,19px)] leading-relaxed text-white/80">{subtitle}</p>}
        <Link href="/perfumes" className="group mt-8 inline-flex h-12 items-center gap-2 border border-white bg-white px-7 text-[12.5px] font-bold uppercase tracking-[0.24em] text-[#160b17] transition hover:bg-transparent hover:text-white">
          Explore perfumes <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}

function Carousel({ slides }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const videos = useRef({});
  const n = slides.length;
  const cur = slides[i];

  const go = useCallback((to) => {
    setI(((to % n) + n) % n);
    setProgress(0);
  }, [n]);

  // timer for photo slides; video slides report their own progress
  useEffect(() => {
    if (!cur || n < 2 || paused || cur.video) return;
    const t0 = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / IMAGE_MS);
      setProgress(p);
      if (p >= 1) go(i + 1);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, n, paused, cur, go]);

  // play the active video from the start, pause the rest
  useEffect(() => {
    Object.entries(videos.current).forEach(([k, v]) => {
      if (!v) return;
      if (Number(k) === i && !paused) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
  }, [i, paused]);

  // pause when the tab is hidden
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (!n) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative isolate h-[clamp(520px,calc(100svh-150px),980px)] w-full overflow-hidden bg-[#0d0a0f] text-white"
    >
      {slides.map((s, k) => {
        const active = k === i;
        return (
          <div
            key={s.id}
            aria-hidden={!active}
            className={cn("absolute inset-0 transition-opacity duration-[1200ms] ease-out", active ? "z-10 opacity-100" : "z-0 opacity-0")}
          >
            {/* media */}
            <div className={cn("absolute inset-0", !s.video && active && "motion-safe:animate-[kenburns_9s_ease-out_both]")}>
              {s.image && (
                <>
                  <Image
                    src={s.image}
                    alt=""
                    fill
                    priority={k === 0}
                    sizes="100vw"
                    className={cn("object-cover", s.mobileImage && "hidden md:block")}
                  />
                  {s.mobileImage && <Image src={s.mobileImage} alt="" fill priority={k === 0} sizes="100vw" className="object-cover md:hidden" />}
                </>
              )}
              {s.video && (
                <video
                  ref={(el) => (videos.current[k] = el)}
                  src={s.video}
                  poster={s.image || undefined}
                  muted
                  playsInline
                  autoPlay={k === 0}
                  loop={n < 2}
                  preload={k === 0 ? "auto" : "metadata"}
                  onTimeUpdate={(e) => active && e.currentTarget.duration && setProgress(e.currentTarget.currentTime / e.currentTarget.duration)}
                  onEnded={() => active && n > 1 && !paused && go(i + 1)}
                  className="absolute inset-0 h-full w-full object-cover object-[68%_50%] md:object-center"
                />
              )}
            </div>
            {/* legibility scrims */}
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,4,10,.78)_0%,rgba(8,4,10,.45)_38%,transparent_70%)]" />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/55 to-transparent" />

            {/* copy */}
            <div className="container-lux relative flex h-full items-center">
              <div className={cn("max-w-[640px] transition-all duration-1000", active ? "translate-y-0 opacity-100 delay-300" : "translate-y-6 opacity-0")}>
                {s.eyebrow && <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.42em] text-white/75">{s.eyebrow}</p>}
                <h2 className="whitespace-pre-line font-display text-[clamp(42px,6.4vw,104px)] font-semibold leading-[0.95] tracking-[-0.01em] [text-shadow:0_4px_30px_rgba(0,0,0,.35)]">
                  {s.title}
                </h2>
                {s.subtitle && <p className="mt-5 max-w-[46ch] text-[clamp(15px,1.25vw,19px)] leading-relaxed text-white/85">{s.subtitle}</p>}
                <Link
                  href={s.href || "/perfumes"}
                  tabIndex={active ? 0 : -1}
                  className="group mt-8 inline-flex h-12 items-center gap-2 border border-white/80 bg-white px-7 text-[12.5px] font-bold uppercase tracking-[0.24em] text-[#160b17] transition hover:bg-transparent hover:text-white"
                >
                  {s.cta || "Explore"} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      {n > 1 && (
        <>
          <div className="container-lux absolute inset-x-0 bottom-6 z-20 flex items-center gap-3">
            <span className="mr-1 font-display text-[15px] tracking-widest text-white/80">
              {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </span>
            {slides.map((s, k) => (
              <button key={s.id} type="button" onClick={() => go(k)} aria-label={`Slide ${k + 1}: ${s.title}`} aria-current={k === i} className="group py-3">
                <span className="block h-[3px] w-10 overflow-hidden rounded-full bg-white/30 sm:w-16">
                  <span className="block h-full bg-white" style={{ width: k < i ? "100%" : k === i ? `${progress * 100}%` : "0%" }} />
                </span>
              </button>
            ))}
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play slideshow" : "Pause slideshow"} className="ml-2 grid h-8 w-8 place-items-center rounded-full border border-white/40 text-white/90 hover:bg-white/15">
              {paused ? <Play size={13} /> : <Pause size={13} />}
            </button>
            <span className="ml-auto mr-16 hidden gap-2 md:flex lg:mr-20">
              <button type="button" onClick={() => go(i - 1)} aria-label="Previous slide" className="grid h-12 w-12 place-items-center rounded-full border border-white/40 bg-black/20 backdrop-blur transition hover:bg-white hover:text-black">
                <ChevronLeft size={22} />
              </button>
              <button type="button" onClick={() => go(i + 1)} aria-label="Next slide" className="grid h-12 w-12 place-items-center rounded-full border border-white/40 bg-black/20 backdrop-blur transition hover:bg-white hover:text-black">
                <ChevronRight size={22} />
              </button>
            </span>
          </div>
        </>
      )}
    </section>
  );
}
