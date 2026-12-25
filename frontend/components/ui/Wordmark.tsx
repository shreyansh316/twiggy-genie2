import Link from "next/link";
import { LampMark } from "@/components/brand/Lamp";

/**
 * Logo lock-up: the lamp mark, then "twiggy" in Bricolage 800 (tight) and "genie" in Fraunces
 * italic (SOFT/WONK), tucked in close and lifted a touch so the two words read as one name with
 * two voices. On hover the lamp's smoke puffs up.
 */
const SIZES = {
  header: { mark: 30, text: "text-[20px] sm:text-[23px]", gap: "gap-1.5" },
  panel: { mark: 38, text: "text-[29px]", gap: "gap-2" },
  footer: { mark: 44, text: "text-[34px]", gap: "gap-2" },
} as const;

export function Wordmark({
  href,
  tone = "light",
  size = "header",
  className = "",
}: {
  href?: string;
  tone?: "light" | "dark";
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const s = SIZES[size];
  const inner = (
    <>
      <LampMark size={s.mark} tone={tone} className="-mt-1" />
      <span className={`${s.text} leading-none whitespace-nowrap`}>
        <span
          className={`font-display font-extrabold tracking-[-0.045em] ${tone === "light" ? "text-leaf" : "text-rice"}`}
        >
          twiggy
        </span>
        <span
          className={`font-voice ml-[0.14em] inline-block -translate-y-[0.06em] text-[1.04em] ${
            tone === "light" ? "text-chilli" : "text-chilli-300"
          }`}
        >
          genie
        </span>
      </span>
    </>
  );
  const cls = `logo inline-flex items-center ${s.gap} ${className}`;
  return href ? (
    <Link href={href} aria-label="Twiggy Genie home" className={`${cls} rounded-[var(--r-sm)]`}>
      {inner}
    </Link>
  ) : (
    <span role="img" aria-label="Twiggy Genie" className={cls}>
      {inner}
    </span>
  );
}
