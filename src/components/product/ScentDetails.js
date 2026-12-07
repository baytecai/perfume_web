import Link from "next/link";
import { CalendarHeart, Clock3, Droplets, Leaf, MapPin, Ruler, Sun, Snowflake, CloudRain, Wind } from "lucide-react";
import { CONCENTRATION_INFO } from "@/lib/utils";
import { FAMILY_SWATCH } from "@/components/listing/params";
import { familyTheme, guideFor } from "@/lib/perfume-config";
import FormatIcon from "./FormatIcon";

const LEVEL = {
  longevity: { Short: 1, Medium: 2, Long: 3, "Very Long": 4 },
  sillage: { Light: 1, Moderate: 2, Strong: 3, Enormous: 4 },
};
const HOURS = { Short: "1–3 hrs", Medium: "4–6 hrs", Long: "6–10 hrs", "Very Long": "10+ hrs" };
const SEASON_ICON = { Summer: Sun, Winter: Snowflake, Monsoon: CloudRain, "All Season": CalendarHeart };

function Meter({ label, value, level, max = 4, color, icon: Icon, note }) {
  if (!value) return null;
  return (
    <div>
      <div className="flex items-center justify-between text-[12.5px]">
        <span className="flex items-center gap-1.5 font-semibold text-bone-2">
          <Icon size={14} className="text-mute" /> {label}
        </span>
        <span className="font-extrabold text-bone">
          {value}
          {note ? <span className="ml-1 font-medium text-mute">· {note}</span> : null}
        </span>
      </div>
      <div className="mt-1.5 grid gap-1" style={{ gridTemplateColumns: `repeat(${max}, 1fr)` }}>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className="h-2 rounded-full" style={{ background: i < level ? color : "var(--color-ink-3)", opacity: i < level ? 0.55 + (i / max) * 0.45 : 1 }} />
        ))}
      </div>
    </div>
  );
}

/** Scent profile card: family, concentration, longevity, projection, season, occasions, traits. */
export function ScentProfile({ p }) {
  const [glow] = familyTheme(p.family);
  const conc = CONCENTRATION_INFO[p.concentration];
  const SeasonIcon = SEASON_ICON[p.season] || CalendarHeart;
  if (!p.family && !p.concentration && !p.longevity && !p.sillage) return null;
  return (
    <section className="mt-5 overflow-hidden rounded-[24px] border border-line bg-white" aria-labelledby="profile-title">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-white sm:px-5" style={{ background: `linear-gradient(100deg, ${glow}, ${familyTheme(p.family)[2]})` }}>
        <h2 id="profile-title" className="font-display text-[22px] font-semibold leading-none">Scent profile</h2>
        {p.family && (
          <Link href={`/perfumes?family=${encodeURIComponent(p.family)}`} className="rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold backdrop-blur hover:bg-white/30">
            {p.family}
          </Link>
        )}
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        {p.concentration && <Meter label="Strength" value={p.concentration} level={conc?.level || 3} max={5} color="#7c3aed" icon={Droplets} note={conc ? `${conc.oil} oil` : null} />}
        <Meter label="Longevity" value={p.longevity} level={LEVEL.longevity[p.longevity] || 2} color="#d81b72" icon={Clock3} note={HOURS[p.longevity]} />
        <Meter label="Projection" value={p.sillage} level={LEVEL.sillage[p.sillage] || 2} color="#ff8a3d" icon={Wind} />
        {p.season && (
          <div className="flex items-center justify-between rounded-2xl bg-ink-2 px-3 py-2.5 text-[12.5px]">
            <span className="flex items-center gap-1.5 font-semibold text-bone-2">
              <SeasonIcon size={14} className="text-gold" /> Best season
            </span>
            <span className="font-extrabold text-bone">{p.season}</span>
          </div>
        )}
      </div>
      {(p.occasions?.length > 0 || p.traits?.length > 0) && (
        <div className="flex flex-wrap gap-1.5 border-t border-line px-4 py-3 sm:px-5">
          {p.occasions?.map((o) => (
            <Link key={o} href={`/perfumes?occasion=${encodeURIComponent(o)}`} className="rounded-full bg-gold-3 px-3 py-1 text-[12px] font-bold text-gold-2 hover:bg-gold hover:text-white">
              {o}
            </Link>
          ))}
          {p.traits?.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-mint px-3 py-1 text-[12px] font-bold text-forest">
              <Leaf size={12} /> {t}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

const TIERS = [
  ["notesTop", "Top notes", "First impression · 0–15 min", "#ffd166", "#ff9f1c"],
  ["notesHeart", "Heart notes", "The character · 30 min – 3 hrs", "#ff7eb6", "#d81b72"],
  ["notesBase", "Base notes", "The dry-down · all day", "#a77bff", "#4a1650"],
];

/** Animated notes pyramid (pure CSS). */
export function NotesPyramid({ p }) {
  const has = TIERS.some(([k]) => p[k]?.length);
  if (!has) return null;
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#2a0b33,#4a1650_45%,#7b1f5c)] p-5 text-white sm:p-8" aria-labelledby="notes-title">
      <div aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#ff7eb6] opacity-30 blur-3xl" />
      <div aria-hidden className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-[#ffb84d] opacity-20 blur-3xl" />
      <div className="relative">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-sun">Olfactory pyramid</div>
        <h2 id="notes-title" className="mt-1 font-display text-[34px] font-semibold leading-none sm:text-[44px]">
          How it <em className="text-gold-grad">unfolds</em>
        </h2>
        <div className="mt-6 space-y-3">
          {TIERS.map(([k, label, time, c1, c2], i) =>
            p[k]?.length ? (
              <div
                key={k}
                className="group mx-auto flex flex-col gap-3 rounded-[22px] border border-white/15 bg-white/[.07] p-4 backdrop-blur transition hover:bg-white/[.12] sm:flex-row sm:items-center motion-safe:animate-[rise_.8s_ease-out_both]"
                style={{ width: `${72 + i * 14}%`, minWidth: "min(100%, 300px)", animationDelay: `${i * 0.15}s` }}
              >
                <div className="flex shrink-0 items-center gap-3 sm:w-[210px]">
                  <span className="grid h-11 w-11 place-items-center rounded-full text-[15px] font-extrabold text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[15px] font-extrabold">{label}</span>
                    <span className="block text-[11.5px] text-white/65">{time}</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p[k].map((n) => (
                    <Link
                      key={n}
                      href={`/perfumes?q=${encodeURIComponent(n)}`}
                      className="rounded-full px-3.5 py-1.5 text-[13px] font-bold text-bone shadow transition hover:-translate-y-0.5"
                      style={{ background: `linear-gradient(135deg, #fff, ${c1}55)` }}
                    >
                      {n}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null
          )}
        </div>
      </div>
    </section>
  );
}

/** How to apply this format: distance, pulse points, tip. */
export function HowToApply({ p }) {
  const g = guideFor(p.format);
  return (
    <section className="rounded-[32px] border border-line bg-[linear-gradient(140deg,#fff6ef,#fdf0ff)] p-5 sm:p-8" aria-labelledby="apply-title">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-gold shadow">
          <FormatIcon format={p.format} size={24} />
        </span>
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold">{p.format || "Spray Bottle"}</div>
          <h2 id="apply-title" className="font-display text-[30px] font-semibold leading-none text-bone sm:text-[38px]">How to wear it</h2>
        </div>
      </div>
      <p className="mt-4 text-[14.5px] text-bone-2">{g.summary}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-mute"><Ruler size={13} /> Distance</div>
          <div className="mt-1 text-[18px] font-extrabold text-bone">{g.distance}</div>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm sm:col-span-2">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-mute"><MapPin size={13} /> Pulse points</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {g.spots.map((s) => (
              <span key={s} className="rounded-full px-3 py-1 text-[12.5px] font-bold text-white" style={{ background: FAMILY_SWATCH[p.family] || "#d81b72" }}>
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 rounded-2xl border border-dashed border-gold/40 bg-white/70 p-4 text-[13.5px] text-bone-2">
        <b className="text-gold-2">Tip:</b> {g.tip}
      </p>
    </section>
  );
}
