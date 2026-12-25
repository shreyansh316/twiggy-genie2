/**
 * The Twiggy Genie mark: a magic lamp whose lid doubles as a food cloche, with a Chilli wisp of
 * smoke rising from the spout and ending in a puff. The puff is the brand's accent dot.
 * Solid geometry so it still reads at 16–24px.
 */
export const LAMP_BODY = [
  "M6.5 27H35C35 34 28.8 38.2 20.8 38.2C12.8 38.2 6.5 34 6.5 27Z",
  "M10.5 25.4C10.5 19.8 15 16.6 20.8 16.6C26.6 16.6 31 19.8 31 25.4Z",
  "M32 28.2C38.5 28.6 40.8 23.4 45.2 20.4C46.4 19.6 47.4 20.9 46.6 21.9C43 26.6 41.4 34.2 33.2 35Z",
  "M14.6 39.4H27L28.6 43H13Z",
];
export const LAMP_HANDLE = "M7.6 28.8C1.8 28.4 0.8 36 7.4 35.4";
export const LAMP_WISP = "M45.8 17.4C43.4 14.8 46.6 12.6 44.6 9.4";
export const LAMP_KNOB = { cx: 20.8, cy: 13.4, r: 2.5 };
export const LAMP_PUFF = { cx: 42.6, cy: 6.2, r: 3 };

export function LampMark({
  size = 28,
  tone = "light",
  className = "",
  label,
}: {
  size?: number;
  /** light = Curry-leaf lamp (for Rice backgrounds); dark = Rice lamp (for green backgrounds). */
  tone?: "light" | "dark";
  className?: string;
  label?: string;
}) {
  const ink = tone === "light" ? "var(--leaf)" : "var(--rice)";
  const accent = tone === "light" ? "var(--chilli)" : "var(--chilli-300)";
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`lamp shrink-0 ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <g fill={ink}>
        {LAMP_BODY.map((d) => (
          <path key={d} d={d} />
        ))}
        <circle {...LAMP_KNOB} />
        <path d={LAMP_HANDLE} fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      </g>
      <g className="lamp-smoke">
        <path d={LAMP_WISP} fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
        <circle {...LAMP_PUFF} fill={accent} />
      </g>
    </svg>
  );
}

/** Static SVG string for icon.svg / apple-icon (Rice lamp on a Curry-leaf tile). */
export function lampTileSvg(px = 32) {
  const body = LAMP_BODY.map((d) => `<path d="${d}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#1F3D2B"/><g transform="translate(2.4 2.6) scale(.9)"><g fill="#FFF7EE">${body}<circle cx="20.8" cy="13.4" r="2.5"/><path d="${LAMP_HANDLE}" fill="none" stroke="#FFF7EE" stroke-width="3.2" stroke-linecap="round"/></g><path d="${LAMP_WISP}" fill="none" stroke="#F26B45" stroke-width="2.6" stroke-linecap="round"/><circle cx="42.6" cy="6.2" r="3" fill="#F26B45"/></g></svg>`;
}
