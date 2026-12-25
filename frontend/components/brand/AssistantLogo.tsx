import { BRAND_ICONS } from "@/lib/brand-icons";

/** Official assistant marks (simple-icons paths), drawn in one colour so they sit inside our palette. */
export function AssistantLogo({
  name,
  size = 28,
  className = "",
}: {
  name: keyof typeof BRAND_ICONS;
  size?: number;
  className?: string;
}) {
  const title = name === "claude" ? "Claude" : name === "openai" ? "ChatGPT" : "Gemini";
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={title} className={`shrink-0 ${className}`}>
      <path d={BRAND_ICONS[name]} fill="currentColor" />
    </svg>
  );
}
