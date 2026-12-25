"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/** Scroll reveal: IntersectionObserver, threshold .2, once. */
export function Reveal({
  children,
  i = 0,
  as: Tag = "div",
  className = "",
  style,
}: {
  children: ReactNode;
  i?: number;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ ["--i" as string]: Math.min(i, 5), ...style }}>
      {children}
    </Tag>
  );
}

/** Key word set in Fraunces italic: the brand's typographic contrast (no underlines, no gradient text). */
export function Voice({ children, tone = "chilli" }: { children: ReactNode; tone?: "chilli" | "leaf" | "rice" }) {
  const color = tone === "chilli" ? "text-chilli" : tone === "leaf" ? "text-leaf" : "text-chilli-300";
  return <span className={`font-voice ${color} pr-[0.04em]`}>{children}</span>;
}
