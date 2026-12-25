"use client";

/**
 * Small motion patterns copied in (in the spirit of Magic UI / Aceternity), kept dependency-light:
 * - Ticker: a number that springs to its new value (rupees or plain)
 * - CountUp: counts up once when scrolled into view
 * - Spotlight: a card whose glow follows the pointer
 * - Rotator: cycles through lines with a vertical slide
 */
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function Ticker({ value, rupee = true, className = "" }: { value: number; rupee?: boolean; className?: string }) {
  const reduced = useReducedMotion();
  const mv = useSpring(value, { stiffness: 140, damping: 22 });
  const [shown, setShown] = useState(value);
  useMotionValueEvent(mv, "change", (v) => setShown(v));
  useEffect(() => {
    if (reduced) mv.jump(value);
    else mv.set(value);
  }, [value, reduced, mv]);
  const n = reduced ? value : shown;
  return <span className={`tnum ${className}`}>{rupee ? inr(n) : Math.round(n).toLocaleString("en-IN")}</span>;
}

export function CountUp({ to, className = "" }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  // Timer-driven (not rAF) so it still finishes in throttled/background tabs.
  useEffect(() => {
    if (reduced) {
      const id = setTimeout(() => setShown(to), 0);
      return () => clearTimeout(id);
    }
    if (!inView) return;
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.min((Date.now() - start) / 900, 1);
      setShown(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [inView, reduced, to]);
  return (
    <span ref={ref} className={`tnum ${className}`}>
      {shown.toLocaleString("en-IN")}
    </span>
  );
}

export function Spotlight({
  children,
  className = "",
  style,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: "div" | "li" | "article";
}) {
  return (
    <Tag
      className={`spotlight ${className}`}
      style={style}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </Tag>
  );
}

export function Rotator({ items, every = 2600, className = "" }: { items: ReactNode[]; every?: number; className?: string }) {
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setI((n) => (n + 1) % items.length), every);
    return () => clearInterval(id);
  }, [items.length, every, reduced]);
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={i}
          className="block"
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -28, opacity: 0, transition: { duration: 0.22 } }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
        >
          {items[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
