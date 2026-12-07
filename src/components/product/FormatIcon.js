/**
 * Line icons for each perfume format (lucide has no attar / roll-on / mist glyphs).
 * Drawn on a 24×24 grid with currentColor strokes so they inherit text colour.
 */
const P = {
  "Spray Bottle": (
    <>
      <rect x="6" y="9" width="10" height="12" rx="2.5" />
      <path d="M9 9V6.5h4V9M11 4.5h2.5" />
      <path d="M17.5 5.5l2-1M17.5 7.5h2.5M17.5 9.5l2 1" />
    </>
  ),
  "Pocket Spray": (
    <>
      <rect x="9" y="7" width="6" height="14" rx="3" />
      <path d="M10 7V4.5h4V7M9 15h6" />
      <path d="M16.5 4.5l2-.8M16.5 6h2.4" />
    </>
  ),
  Miniature: (
    <>
      <rect x="9" y="11" width="6" height="9" rx="1.6" />
      <path d="M10.5 11V8.5h3V11" />
      <circle cx="12" cy="15.5" r="1" />
    </>
  ),
  "Body Mist": (
    <>
      <rect x="7" y="9" width="8" height="12" rx="3" />
      <path d="M8.5 9l1-2h3l1 2" />
      <circle cx="18" cy="5" r="1.2" />
      <circle cx="20" cy="8.5" r="1" />
      <circle cx="17.5" cy="11" r="0.9" />
      <circle cx="20.5" cy="12.5" r="0.7" />
    </>
  ),
  "Hair Mist": (
    <>
      <rect x="4" y="10" width="6" height="11" rx="2.5" />
      <path d="M5 10l.8-2h2.4l.8 2" />
      <path d="M13 6c3 0 5 2 5 5s-1 5-1 8M15.5 6.5c2 1.5 2.5 4 1.8 7M20 9c.8 2 .6 4-.3 6" />
    </>
  ),
  Deodorant: (
    <>
      <rect x="8" y="8" width="8" height="13" rx="1.8" />
      <path d="M8 8c0-2.4 1.8-3.5 4-3.5S16 5.6 16 8M11 4.5V3h2v1.5" />
      <path d="M18 4.5h3M18 6.5h3M18 8.5h3" />
    </>
  ),
  Attar: (
    <>
      <path d="M8 21c-2-3-1.5-6 2-8V11h4v2c3.5 2 4 5 2 8z" />
      <path d="M12 11V7" />
      <path d="M12 2.5l2 2.5-2 2-2-2z" />
    </>
  ),
  "Roll-on": (
    <>
      <rect x="9" y="9" width="6" height="12" rx="2.5" />
      <path d="M10 9V7.5h4V9" />
      <circle cx="12" cy="5.5" r="1.8" />
    </>
  ),
  "Solid Perfume": (
    <>
      <ellipse cx="12" cy="16" rx="8" ry="3" />
      <path d="M4 16v1.5c0 1.7 3.6 3 8 3s8-1.3 8-3V16" />
      <path d="M5 11.5c1-2.5 4-4 7.5-4S19 9 20 11" />
    </>
  ),
  "Gift Set": (
    <>
      <rect x="3.5" y="10" width="17" height="11" rx="1.5" />
      <path d="M3.5 13.5h17M12 10v11" />
      <path d="M12 10c-1.5-3-5-3.5-5-1.5S10 10 12 10c2 0 5 .5 5-1.5S13.5 7 12 10z" />
    </>
  ),
  "Room & Car": (
    <>
      <path d="M8 21c-1.5-2.5-1.2-5 1.5-6.5V13h5v1.5c2.7 1.5 3 4 1.5 6.5z" />
      <path d="M11 13L8 3M12 13V2.5M13 13l3-10" />
    </>
  ),
};

export default function FormatIcon({ format, size = 20, className = "", strokeWidth = 1.6 }) {
  const body = P[format] || P["Spray Bottle"];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {body}
    </svg>
  );
}
