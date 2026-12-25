import { vegKind } from "@/lib/format";

/** FSSAI square diet mark, 14×14. Shape carries meaning, not just colour. */
export function VegMark({ type, className = "" }: { type: string | null | undefined; className?: string }) {
  const k = vegKind(type);
  const label = k === "nonveg" ? "Non-veg" : k === "egg" ? "Egg" : "Veg";
  const color = k === "nonveg" ? "var(--chilli)" : k === "egg" ? "var(--muted)" : "var(--leaf)";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] ${className}`}
      style={{ borderColor: color }}
    >
      {k === "nonveg" ? (
        <svg width="7" height="6" viewBox="0 0 7 6" aria-hidden="true">
          <path d="M3.5 0 7 6H0z" fill={color} />
        </svg>
      ) : (
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      )}
    </span>
  );
}

export function SpiceDots({ level }: { level: number }) {
  const l = Math.max(0, Math.min(5, Math.round(level || 0)));
  return (
    <span role="img" aria-label={`Spice ${l} of 5`} className="inline-flex items-center gap-[3px]">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= l ? "bg-chilli" : "bg-line-strong"}`} />
      ))}
    </span>
  );
}

export function GenieAvatar({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`font-display inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-sm font-bold text-leaf ${className}`}
    >
      g
    </span>
  );
}
