"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

/**
 * Photo-real atomiser plume drawn on a <canvas> over the product photo.
 *
 * Modelled on high-speed photos of a perfume spray: a jet of thousands of sub-pixel droplets leaves
 * the nozzle fast, the cone opens as air drag slows it, the fine fraction lingers and drifts on
 * turbulence while the heavier droplets fall away. A soft volumetric haze rides along the plume.
 *
 * Formats get different physics: spray (fine cone), pocket (short), mist (wide body-mist cloud),
 * hair (gentle falling veil), jet (deodorant: dense continuous stream), oil (attar / roll-on sheen).
 *
 * origin: nozzle position in % of the IMAGE (not the box); imageAspect: width/height of the photo,
 * so the point stays on the nozzle whatever object-cover crop the container applies.
 * ref.burst() fires one actuation.
 */
const PRESETS = {
  spray: { n: 5200, frames: 9, speed: [16, 26], cone: 0.13, open: 0.0035, drag: 0.93, life: [50, 105], size: [0.3, 1.15], haze: 0.55, fall: 0.012 },
  pocket: { n: 3200, frames: 7, speed: [13, 21], cone: 0.12, open: 0.003, drag: 0.925, life: [40, 85], size: [0.3, 1.05], haze: 0.4, fall: 0.012 },
  mist: { n: 7000, frames: 13, speed: [10, 19], cone: 0.3, open: 0.006, drag: 0.94, life: [80, 150], size: [0.35, 1.4], haze: 0.9, fall: 0.006 },
  hair: { n: 4600, frames: 12, speed: [8, 15], cone: 0.26, open: 0.005, drag: 0.945, life: [90, 160], size: [0.35, 1.3], haze: 0.75, fall: 0.02 },
  jet: { n: 9000, frames: 38, speed: [20, 30], cone: 0.06, open: 0.0025, drag: 0.94, life: [40, 80], size: [0.35, 1.2], haze: 0.7, fall: 0.008 },
  oil: { n: 320, frames: 30, speed: [0.2, 0.9], cone: Math.PI, open: 0, drag: 0.9, life: [120, 200], size: [1.2, 3.2], haze: 0, fall: 0 },
};

export const MODE_FOR_FORMAT = {
  "Spray Bottle": "spray",
  Miniature: "pocket",
  "Pocket Spray": "pocket",
  "Body Mist": "mist",
  "Hair Mist": "hair",
  Deodorant: "jet",
  "Gift Set": "spray",
  "Room & Car": "mist",
  Attar: "oil",
  "Roll-on": "oil",
  "Solid Perfume": "oil",
};

/** Fallback nozzle position (% of a centred 4:5 bottle photo) when the admin hasn't set one. */
export const DEFAULT_ORIGIN = {
  spray: { x: 54, y: 30 },
  pocket: { x: 53, y: 28 },
  mist: { x: 54, y: 28 },
  hair: { x: 54, y: 28 },
  jet: { x: 54, y: 24 },
  oil: { x: 50, y: 34 },
};

const rand = (a, b) => a + Math.random() * (b - a);
// gaussian-ish (sum of 3 uniforms) so the cone is dense in the core and feathered at the edge
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

const MistCanvas = forwardRef(function MistCanvas({ origin, imageAspect = 0.8, dir = -0.06, mode = "spray", tint = "#ffffff", className = "" }, ref) {
  const canvas = useRef(null);
  const state = useRef({ parts: [], haze: [], emit: 0, raf: 0 });
  const cfg = PRESETS[mode] || PRESETS.spray;
  const live = useRef({ origin, imageAspect, dir, mode, tint, cfg });
  live.current = { origin, imageAspect, dir, mode, tint, cfg };

  useImperativeHandle(ref, () => ({
    burst() {
      state.current.emit = live.current.cfg.frames;
      if (!state.current.raf) state.current.raf = requestAnimationFrame(step);
    },
  }));

  function step() {
    const c = canvas.current;
    const s = state.current;
    if (!c) return;
    const { origin: o, imageAspect: ar, dir: d0, mode: m, tint: col, cfg: k } = live.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // object-cover mapping: image % → container px
    const dw = Math.max(w, h * ar);
    const dh = dw / ar;
    const ox = (w - dw) / 2 + (o.x / 100) * dw;
    const oy = (h - dh) / 2 + (o.y / 100) * dh;
    const sc = dh / 1000; // physics tuned for a 1000px-tall photo
    const oil = m === "oil";
    // plume heads towards the side with more room
    const dir = oil ? 0 : ox > w * 0.62 ? Math.PI - d0 : d0;

    if (s.emit > 0) {
      s.emit--;
      const per = Math.round(k.n / k.frames);
      const pulse = 0.65 + 0.35 * Math.sin((1 - s.emit / k.frames) * Math.PI); // actuation peaks mid-press
      for (let i = 0; i < per * pulse; i++) {
        if (oil) {
          const a = rand(0, Math.PI * 2);
          const v = rand(k.speed[0], k.speed[1]) * sc;
          s.parts.push({ x: ox + rand(-14, 14) * sc, y: oy + rand(-6, 6) * sc, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, r: rand(k.size[0], k.size[1]) * sc * 1.4, life: 0, max: rand(k.life[0], k.life[1]), seed: Math.random() * 1000, spread: 0 });
          continue;
        }
        const a = dir + gauss() * k.cone;
        const v = rand(k.speed[0], k.speed[1]) * sc * (0.75 + Math.random() * 0.5);
        const big = Math.random() < 0.06;
        s.parts.push({
          x: ox + rand(-1.5, 1.5) * sc,
          y: oy + rand(-1.5, 1.5) * sc,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          r: (big ? rand(1.2, 2.1) : rand(k.size[0], k.size[1])) * Math.max(0.8, sc * 1.25),
          big,
          life: 0,
          max: rand(k.life[0], k.life[1]) * (big ? 0.6 : 1),
          seed: Math.random() * 1000,
          spread: gauss(),
        });
      }
      if (k.haze > 0) {
        for (let j = 0; j < 2; j++) {
          const a = dir + gauss() * k.cone * 0.6;
          const v = rand(k.speed[0], k.speed[1]) * sc * 0.55;
          s.haze.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6 * sc, life: 0, max: rand(80, 140) });
        }
      }
    }

    // volumetric haze
    ctx.globalCompositeOperation = col === "#ffffff" ? "lighter" : "source-over";
    for (let i = s.haze.length - 1; i >= 0; i--) {
      const p = s.haze[i];
      p.life++;
      p.vx *= 0.95;
      p.vy = p.vy * 0.95 - 0.01 * sc;
      p.x += p.vx;
      p.y += p.vy;
      p.r += (1.6 + p.life * 0.012) * sc;
      const t = p.life / p.max;
      if (t >= 1) {
        s.haze.splice(i, 1);
        continue;
      }
      const al = k.haze * 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.4)) * (1 - t);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, hexA(col, al));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // droplets
    ctx.fillStyle = col;
    for (let i = s.parts.length - 1; i >= 0; i--) {
      const p = s.parts[i];
      p.life++;
      const t = p.life / p.max;
      if (t >= 1) {
        s.parts.splice(i, 1);
        continue;
      }
      p.vx *= k.drag;
      p.vy *= k.drag;
      if (!oil) {
        // cone keeps opening as the jet slows; turbulence grows with age; heavier drops fall
        const nx = -Math.sin(dir);
        const ny = Math.cos(dir);
        const open = p.spread * k.open * p.life * sc * 10;
        p.vx += nx * open * 0.05 + Math.sin(p.seed + p.life * 0.11) * 0.05 * sc * t * 3;
        p.vy += ny * open * 0.05 + Math.cos(p.seed * 1.7 + p.life * 0.08) * 0.05 * sc * t * 3 + (p.big ? k.fall * 4 : p.r < 0.7 ? 0 : k.fall) * sc * 10 * 0.1;
      }
      p.x += p.vx;
      p.y += p.vy;
      const fade = oil ? Math.sin(Math.PI * Math.min(1, t * 1.2)) * 0.6 : (t < 0.04 ? t / 0.04 : Math.pow(1 - t, 1.6)) * (p.big ? 0.9 : 0.75);
      if (fade <= 0.01) continue;
      ctx.globalAlpha = fade;
      if (p.r < 0.9) ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * 1.6);
      else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (s.parts.length || s.haze.length || s.emit > 0) s.raf = requestAnimationFrame(step);
    else {
      s.raf = 0;
      ctx.clearRect(0, 0, w, h);
    }
  }

  useEffect(() => {
    const s = state.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
});

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export default MistCanvas;
