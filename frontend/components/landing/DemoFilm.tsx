"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, MousePointer2, Pause, Play, RotateCcw, ShieldCheck, X } from "lucide-react";
import { DeliveryScene } from "@/components/ui/Doodles";
import { foodAlt, foodFor, foodSrc } from "@/lib/food";
import type { OrderStatus } from "@/lib/types";

/**
 * A six-chapter "film" of one real order, drawn live (no video file).
 * Everything on stage is a pure function of the playhead, so chapters can be scrubbed.
 */

const CHAPTER_MS = 4000; // 1.6× faster than the first cut
const CHAPTERS = [
  { key: "ask", title: "You ask once", sub: "One sentence. Genie pulls out the rules." },
  { key: "search", title: "It searches near you", sub: "Open kitchens in Mumbai, nearest and best first." },
  { key: "check", title: "Every dish is checked", sub: "Your diet and allergies, before anything reaches the cart." },
  { key: "cart", title: "The cart fills to budget", sub: "A full meal for two, without going over." },
  { key: "yes", title: "Nothing happens without your yes", sub: "A one-time code, valid for five minutes, used once." },
  { key: "track", title: "Then it's on its way", sub: "Live status until it reaches your door." },
] as const;
const TOTAL = CHAPTER_MS * CHAPTERS.length;

const ASK = "Dinner for 2, veg, no peanuts, under ₹600";
const RULES = ["2 people", "Veg", "No peanut", "Up to ₹600"];

const RESTAURANTS = [
  { n: "Tadka Cafe 56", r: 4.7, eta: 34, km: 2.1, good: true },
  { n: "Desi Kitchen 74", r: 4.6, eta: 41, km: 3.4, good: true },
  { n: "Chaat Darbar 92", r: 4.5, eta: 29, km: 1.6, good: true },
  { n: "Spice Route 12", r: 4.4, eta: 58, km: 7.9, good: false, why: "too far" },
  { n: "Curry Leaf 31", r: 4.3, eta: 0, km: 2.8, good: false, why: "closed" },
  { n: "Masala Box 7", r: 4.2, eta: 47, km: 4.2, good: false, why: "lower rated" },
  { n: "Bombay Bites 88", r: 4.1, eta: 0, km: 1.9, good: false, why: "closed" },
  { n: "Rasoi 19", r: 4.0, eta: 52, km: 6.1, good: false, why: "too far" },
  { n: "Urban Tiffin 44", r: 3.9, eta: 39, km: 3.0, good: false, why: "lower rated" },
];

const DISHES: { n: string; p: number; ok: boolean; why?: string }[] = [
  { n: "Paneer Butter Masala", p: 289, ok: true },
  { n: "Butter Chicken", p: 319, ok: false, why: "non-veg" },
  { n: "Jeera Rice", p: 149, ok: true },
  { n: "Peanut Chikki", p: 89, ok: false, why: "contains peanut" },
  { n: "Gulab Jamun", p: 74, ok: true },
  { n: "Kadai Paneer", p: 699, ok: false, why: "over your budget" },
];
const PICKED = DISHES.filter((d) => d.ok);
const TOTAL_PRICE = PICKED.reduce((s, d) => s + d.p, 0); // 512

/** Same photo rules as the real app: a fitting photo, or a letter tile. */
function Thumb({ name, px }: { name: string; px: number }) {
  const key = foodFor(name);
  const src = foodSrc(key);
  return (
    <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-[6px] bg-leaf-50 font-display font-bold text-leaf" style={{ width: px, height: px, fontSize: px * 0.42 }}>
      {src ? <Image src={src} alt={foodAlt(key)} fill sizes={`${px}px`} className="object-cover" /> : name.charAt(0)}
    </span>
  );
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0..1 progress of a sub-window [a, b] inside a chapter's 0..1 progress. */
const win = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export function DemoFilm() {
  const reduced = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [t, setT] = useState(0);
  const [paused, setPaused] = useState(false);
  const playing = inView && !paused && !reduced;

  // Deep link: /demo?chapter=3 opens at that chapter; add &at=0.8 to hold a still frame there.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = Math.round(Number(q.get("chapter")));
    if (!(n >= 1 && n <= CHAPTERS.length)) return;
    const at = q.has("at") ? Math.min(0.99, Math.max(0, Number(q.get("at")) || 0)) : 0;
    const id = setTimeout(() => {
      setT((n - 1) * CHAPTER_MS + at * CHAPTER_MS + 1);
      if (q.has("at")) setPaused(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      setT((v) => (v + (now - last)) % TOTAL);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const ch = reduced ? CHAPTERS.length - 1 : Math.floor(t / CHAPTER_MS);
  const p = reduced ? 1 : (t % CHAPTER_MS) / CHAPTER_MS;
  const C = CHAPTERS[ch];

  return (
    <div ref={ref} className="overflow-hidden rounded-[var(--r-xl)] border border-line bg-surface shadow-[0_30px_80px_-30px_rgba(22,48,31,0.45)]">
      {/* rules rail: what Genie understood, pinned once chapter 1 extracts it */}
      <div className="flex min-h-14 flex-wrap items-center gap-2 border-b border-line bg-rice/60 px-4 py-3 md:px-6">
        <span className="mr-1 text-sm text-muted">Genie heard:</span>
        {RULES.map((r, i) => {
          const on = ch > 0 || win(p, 0.55 + i * 0.07, 0.62 + i * 0.07) > 0;
          return (
            <span
              key={r}
              className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 text-[13px] font-semibold transition-all duration-500 ${
                on ? "translate-y-0 border-leaf/25 bg-leaf-50 text-leaf opacity-100" : "translate-y-1 border-transparent opacity-0"
              }`}
            >
              {i === 2 && <ShieldCheck size={13} aria-hidden="true" />}
              {r}
            </span>
          );
        })}
      </div>

      {/* stage */}
      <div className="relative h-[600px] overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#fff_0%,var(--rice)_70%)] sm:h-[480px]">
        <div className="absolute left-4 top-4 z-10 md:left-6 md:top-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={C.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
            >
              <p className="t-mono text-xs text-chilli">
                {String(ch + 1).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")}
              </p>
              <p className="mt-1 font-display text-xl font-bold text-ink md:text-2xl">{C.title}</p>
              <p className="mt-0.5 max-w-[34ch] text-sm text-muted">{C.sub}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={C.key}
            className="absolute inset-0 px-4 pb-6 pt-28 md:px-6 md:pt-32"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.01 }}
            transition={{ duration: 0.4 }}
          >
            {ch === 0 && <SceneAsk p={p} />}
            {ch === 1 && <SceneSearch p={p} />}
            {ch === 2 && <SceneCheck p={p} />}
            {ch === 3 && <SceneCart p={p} />}
            {ch === 4 && <SceneYes p={p} />}
            {ch === 5 && <SceneTrack p={p} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* player controls */}
      <div className="flex items-center gap-3 border-t border-line bg-surface px-3 py-3 md:px-5">
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-label={playing ? "Pause" : "Play"}
          className="press grid size-10 shrink-0 place-items-center rounded-[var(--r-sm)] bg-leaf text-rice hover:bg-leaf-700"
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className="grid flex-1 grid-cols-6 gap-1.5">
          {CHAPTERS.map((c, i) => {
            const fill = i < ch ? 1 : i === ch ? p : 0;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setT(i * CHAPTER_MS + 1)}
                className="group flex flex-col gap-1.5 text-left"
                aria-label={`Chapter ${i + 1}: ${c.title}`}
                aria-current={i === ch ? "step" : undefined}
              >
                <span className="block h-1.5 overflow-hidden rounded-[2px] bg-line group-hover:bg-line-strong">
                  <span className="block h-full origin-left bg-chilli" style={{ transform: `scaleX(${fill})` }} />
                </span>
                <span className={`hidden truncate text-[12px] md:block ${i === ch ? "font-semibold text-ink" : "text-muted"}`}>
                  {c.title}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            setT(0);
            setPaused(false);
          }}
          aria-label="Play from the start"
          className="press grid size-10 shrink-0 place-items-center rounded-[var(--r-sm)] text-muted hover:bg-ink/5 hover:text-ink"
        >
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  );
}

/* ───────── 1. Ask: the sentence types out, then splits into rules ───────── */
function SceneAsk({ p }: { p: number }) {
  const typed = Math.round(win(p, 0.05, 0.45) * ASK.length);
  const split = win(p, 0.5, 0.75);
  return (
    <div className="flex h-full flex-col items-end justify-center gap-6">
      <div className="max-w-[560px] rounded-[18px] rounded-br-[6px] bg-leaf px-6 py-4 font-display text-xl font-semibold text-rice shadow-[var(--sh-3)] md:text-2xl">
        {ASK.slice(0, typed)}
        {typed < ASK.length && <span className="ml-0.5 inline-block h-6 w-0.5 translate-y-1 animate-pulse bg-rice" />}
      </div>
      <div className="flex w-full max-w-[560px] flex-wrap justify-end gap-2">
        {RULES.map((r, i) => {
          const o = win(split, i * 0.18, i * 0.18 + 0.4);
          return (
            <span
              key={r}
              className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-leaf/25 bg-surface px-3.5 text-[15px] font-semibold text-leaf shadow-[var(--sh-1)]"
              style={{ opacity: o, transform: `translateY(${(1 - o) * -24}px) scale(${0.9 + o * 0.1})` }}
            >
              <Check size={15} className="text-chilli" aria-hidden="true" />
              {r}
            </span>
          );
        })}
      </div>
      <p className="self-end text-sm text-muted" style={{ opacity: win(p, 0.8, 0.95) }}>
        Understood. These rules ride along with every step.
      </p>
    </div>
  );
}

/* ───────── 2. Search: tiles fill a grid; rejects fade, the best three light up ───────── */
function SceneSearch({ p }: { p: number }) {
  const sorted = win(p, 0.55, 0.75);
  const checked = Math.round(win(p, 0.05, 0.5) * 18);
  return (
    <div className="flex h-full flex-col">
      <p className="mb-3 text-right text-sm text-muted">
        Checked <span className="tnum font-semibold text-ink">{checked}</span> open kitchens near you
      </p>
      <div className="grid flex-1 grid-cols-2 gap-2.5 md:grid-cols-3">
        {RESTAURANTS.map((r, i) => {
          const inn = win(p, 0.04 + i * 0.045, 0.14 + i * 0.045);
          const dim = !r.good ? sorted : 0;
          const lit = r.good ? sorted : 0;
          return (
            <div
              key={r.n}
              className={`relative flex-col justify-between rounded-[10px] border bg-surface px-3.5 py-2.5 transition-colors duration-500 ${i >= 6 ? "hidden md:flex" : "flex"}`}
              style={{
                opacity: inn * (1 - dim * 0.65),
                transform: `translateY(${(1 - inn) * 14}px) scale(${1 + lit * 0.03})`,
                borderColor: lit > 0.5 ? "var(--leaf)" : "var(--line)",
                boxShadow: lit > 0.5 ? "0 10px 30px -14px rgba(31,61,43,.5)" : "none",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[15px] font-semibold text-ink">{r.n}</p>
                {lit > 0.5 && <Check size={16} className="shrink-0 text-chilli" aria-hidden="true" />}
              </div>
              <p className="t-mono mt-1 text-[12px] text-muted">
                ★ {r.r.toFixed(1)} · {r.eta ? `${r.eta} min` : "—"} · {r.km} km
              </p>
              {dim > 0.5 && <p className="mt-0.5 text-[12px] font-medium text-chilli">{r.why}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ───────── 3. Check: a scan line sweeps; each dish gets a verdict ───────── */
function SceneCheck({ p }: { p: number }) {
  const scan = win(p, 0.08, 0.8);
  return (
    <div className="relative mx-auto h-full max-w-[720px]">
      <ul className="flex flex-col gap-2">
        {DISHES.map((d, i) => {
          const at = (i + 0.6) / DISHES.length;
          const judged = scan >= at;
          return (
            <li
              key={d.n}
              className="flex min-h-[46px] items-center gap-3 rounded-[10px] border bg-surface px-3 py-1.5 transition-all duration-500"
              style={{
                borderColor: judged ? (d.ok ? "var(--leaf-100)" : "rgba(199,62,29,.35)") : "var(--line)",
                opacity: judged && !d.ok ? 0.75 : 1,
              }}
            >
              <Thumb name={d.n} px={32} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[15px] font-medium ${judged && !d.ok ? "text-muted line-through" : "text-ink"}`}>
                  {d.n}
                </span>
                {judged && (
                  <span className={`check-pop block text-[12px] font-semibold sm:hidden ${d.ok ? "text-leaf" : "text-chilli"}`}>
                    {d.ok ? "fits you" : d.why}
                  </span>
                )}
              </span>
              <span className="tnum text-sm text-muted">₹{d.p}</span>
              <span className="hidden w-[150px] items-center justify-end gap-1.5 text-[13px] font-semibold sm:flex">
                {judged &&
                  (d.ok ? (
                    <span className="check-pop flex items-center gap-1 text-leaf">
                      <Check size={16} /> fits you
                    </span>
                  ) : (
                    <span className="check-pop flex items-center gap-1 text-chilli">
                      <X size={16} /> {d.why}
                    </span>
                  ))}
              </span>
            </li>
          );
        })}
      </ul>
      {/* the scan line */}
      {scan > 0 && scan < 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-10 -translate-y-1/2"
          style={{
            top: `${scan * 100}%`,
            background: "linear-gradient(180deg, transparent, rgba(199,62,29,.12) 45%, rgba(199,62,29,.12) 55%, transparent)",
            borderTop: "1.5px solid rgba(199,62,29,.55)",
          }}
        />
      )}
    </div>
  );
}

/* ───────── 4. Cart: picked dishes drop in, budget bar fills ───────── */
function SceneCart({ p }: { p: number }) {
  const shown = PICKED.map((d, i) => ({ d, o: win(p, 0.08 + i * 0.16, 0.22 + i * 0.16) }));
  const running = shown.reduce((sum, { d, o }) => sum + d.p * o, 0);
  const pct = running / 600;
  return (
    <div className="mx-auto flex h-full max-w-[860px] flex-col gap-4 md:grid md:grid-cols-[1fr_280px] md:gap-6">
      <div className="flex flex-col gap-3">
        {shown.map(({ d, o }) => (
          <div
            key={d.n}
            className="flex items-center gap-4 rounded-[12px] border border-line bg-surface p-3 shadow-[var(--sh-1)]"
            style={{ opacity: o, transform: `translateY(${(1 - o) * -40}px) rotate(${(1 - o) * -3}deg)` }}
          >
            <Thumb name={d.n} px={64} />
            <div className="flex-1">
              <p className="font-semibold text-ink">{d.n}</p>
              <p className="text-sm text-muted">1 × ₹{d.p}</p>
            </div>
            <p className="tnum font-display text-lg font-bold text-ink">₹{d.p}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col rounded-[12px] border border-line bg-rice/70 p-5 md:justify-end">
        <p className="text-sm text-muted">Your budget</p>
        <p className="mt-1 font-display text-4xl font-extrabold text-ink">
          ₹<span className="tnum">{Math.round(running)}</span>
          <span className="text-lg font-semibold text-muted"> / ₹600</span>
        </p>
        <div className="mt-4 h-2.5 overflow-hidden rounded-[3px] bg-line">
          <div className="h-full origin-left bg-leaf" style={{ transform: `scaleX(${pct})` }} />
        </div>
        <p className="mt-3 text-sm text-muted" style={{ opacity: win(p, 0.65, 0.8) }}>
          A main, rice and dessert for two. ₹{600 - TOTAL_PRICE} to spare.
        </p>
      </div>
    </div>
  );
}

/* ───────── 5. Yes: the bill, a cursor clicks Confirm, the code is spent ───────── */
function SceneYes({ p }: { p: number }) {
  const move = win(p, 0.3, 0.55);
  const clicked = p > 0.58;
  const stamp = win(p, 0.62, 0.7);
  // cursor travels from the bottom-left of the card to the confirm button
  const cx = 18 + move * 62;
  const cy = 30 + move * 52;
  return (
    <div className="relative mx-auto h-full max-w-[520px]">
      <div className="rounded-[14px] border border-line bg-surface p-5 shadow-[var(--sh-3)]">
        <div className="flex items-center justify-between">
          <p className="font-display text-lg font-bold text-ink">Tadka Cafe 56</p>
          <p className={`t-mono text-[12px] ${clicked ? "text-muted line-through" : "text-leaf"}`}>cnf_7Kq2…x9</p>
        </div>
        <div className="mt-3 flex flex-col gap-1.5 text-[15px]">
          {PICKED.map((d) => (
            <div key={d.n} className="flex justify-between">
              <span className="text-ink">1 × {d.n}</span>
              <span className="tnum text-muted">₹{d.p}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <span className="font-semibold text-ink">Total</span>
          <span className="tnum font-display text-2xl font-extrabold text-ink">₹{TOTAL_PRICE}</span>
        </div>
        <button
          type="button"
          tabIndex={-1}
          className={`mt-4 h-12 w-full rounded-[var(--r-md)] font-semibold text-rice transition-all duration-200 ${
            clicked ? "scale-[0.98] bg-leaf" : "bg-chilli"
          }`}
        >
          {clicked ? "Order placed" : `Confirm order · ₹${TOTAL_PRICE}`}
        </button>
        <p className="mt-2 text-center text-[12px] text-muted">
          {clicked ? "Code used. It can't place a second order." : "Code valid for 5 minutes, one use."}
        </p>
      </div>
      {/* cursor */}
      {p > 0.25 && p < 0.75 && (
        <MousePointer2
          size={26}
          aria-hidden="true"
          className="absolute fill-ink text-surface drop-shadow"
          style={{ left: `${cx}%`, top: `${cy}%`, transform: clicked && p < 0.62 ? "scale(0.85)" : "none" }}
        />
      )}
      {/* stamp */}
      {stamp > 0 && (
        <div
          className="absolute right-[-8px] top-[-10px] rotate-[-10deg] rounded-[8px] border-[3px] border-chilli px-3 py-1 font-display text-2xl font-extrabold uppercase tracking-wide text-chilli"
          style={{ opacity: stamp, transform: `rotate(-10deg) scale(${1.6 - stamp * 0.6})` }}
        >
          Placed
        </div>
      )}
    </div>
  );
}

/* ───────── 6. Track: the delivery drawing plays out ───────── */
function SceneTrack({ p }: { p: number }) {
  const eta = 34;
  const status: OrderStatus =
    p < 0.12 ? "ACCEPTED" : p < 0.35 ? "PREPARING" : p < 0.85 ? "OUT_FOR_DELIVERY" : "DELIVERED";
  // during "out for delivery" the minutes run down over the last 40% of the ETA
  const left = status === "OUT_FOR_DELIVERY" ? eta * 0.4 * (1 - win(p, 0.35, 0.85)) : status === "DELIVERED" ? 0 : eta * 0.6;
  const steps: [OrderStatus, string][] = [
    ["ACCEPTED", "Accepted"],
    ["PREPARING", "Cooking"],
    ["OUT_FOR_DELIVERY", "On the way"],
    ["DELIVERED", "At your door"],
  ];
  const cur = steps.findIndex(([s]) => s === status);
  return (
    <div className="mx-auto flex h-full max-w-[820px] flex-col justify-center gap-6">
      <DeliveryScene status={status} minutesLeft={left} eta={eta} />
      <div className="grid grid-cols-4 gap-2">
        {steps.map(([s, l], i) => (
          <div key={s} className="flex flex-col gap-1.5">
            <span className={`h-1.5 rounded-[2px] transition-colors duration-500 ${i <= cur ? "bg-leaf" : "bg-line"}`} />
            <span className={`text-sm ${i === cur ? "font-semibold text-ink" : "text-muted"}`}>{l}</span>
          </div>
        ))}
      </div>
      <p className="text-center font-display text-2xl font-bold text-ink">
        {status === "DELIVERED" ? "Delivered. Enjoy your dinner." : `${Math.max(1, Math.round(left + (status === "OUT_FOR_DELIVERY" ? 0 : 0)))} min away`}
      </p>
    </div>
  );
}
