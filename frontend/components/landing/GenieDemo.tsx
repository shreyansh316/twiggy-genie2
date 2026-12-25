"use client";

/**
 * Landing demo that plays like a looping video: a scripted, real-component run of Genie handling a
 * request end to end (type → tools tick in → dishes slide in → cart fills → preview → "Yes" →
 * tracking), then the next request. Built with motion; pauses off-screen, on the Pause control, and
 * shows the finished frame (no autoplay) under reduced motion.
 */
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, Pause, Play, Search, ShieldCheck, ShoppingBag, Timer } from "lucide-react";
import Image from "next/image";
import { type GenieMood } from "@/components/brand/Genie";
import { GenieAvatar } from "@/components/brand/GenieAvatar";
import { LampMark } from "@/components/brand/Lamp";
import { Ticker } from "@/components/landing/MotionBits";
import { foodAlt, foodSrc, type FoodKey } from "@/lib/food";

type ToolKind = "search" | "menu" | "check" | "cart";
interface Scene {
  tab: string;
  ask: string;
  tools: { kind: ToolKind; running: string; done: string; detail: string }[];
  reply: string;
  dishes: { name: string; rest: string; price: number; food: FoodKey; tag?: string }[];
  restaurant: string;
  cart: { name: string; qty: number; price: number; dish: number }[];
  delivery: number;
  budget?: number;
  eta: string;
}

const SCENES: Scene[] = [
  {
    tab: "Biryani for 4",
    ask: "Biryani for 4 under ₹1200, Hyderabad",
    tools: [
      { kind: "search", running: "Searching Hyderabad", done: "Found 9 restaurants", detail: "biryani · open now" },
      { kind: "menu", running: "Reading menus", done: "Read 3 menus", detail: "86 dishes" },
      { kind: "check", running: "Fitting the budget", done: "Feeds 4 under ₹1,200", detail: "family packs first" },
      { kind: "cart", running: "Adding to cart", done: "Added 3 items", detail: "Bawarchi Gali" },
    ],
    reply: "A family pack feeds 4 with room to spare. Paneer tikka and salan on the side, still under budget.",
    dishes: [
      { name: "Veg dum biryani, family", rest: "Bawarchi Gali", price: 649, food: "biryani" },
      { name: "Paneer tikka", rest: "Bawarchi Gali", price: 249, food: "paneer" },
      { name: "Mirchi ka salan", rest: "Bawarchi Gali", price: 149, food: "kadai" },
    ],
    restaurant: "Bawarchi Gali",
    cart: [
      { name: "Veg dum biryani, family", qty: 1, price: 649, dish: 0 },
      { name: "Paneer tikka", qty: 1, price: 249, dish: 1 },
      { name: "Mirchi ka salan", qty: 1, price: 149, dish: 2 },
    ],
    delivery: 49,
    budget: 1200,
    eta: "35 min",
  },
  {
    tab: "Spicy, Jain, 30 min",
    ask: "Something spicy and Jain, here in 30 minutes",
    tools: [
      { kind: "search", running: "Searching nearby", done: "Found 6 restaurants", detail: "spicy · under 30 min" },
      { kind: "menu", running: "Reading menus", done: "Read 2 menus", detail: "51 dishes" },
      { kind: "check", running: "Checking Jain", done: "7 dishes kept out", detail: "onion, garlic" },
      { kind: "cart", running: "Adding to cart", done: "Added 2 items", detail: "Juhu Tawa" },
    ],
    reply: "Juhu Tawa makes its pav bhaji Jain-style, no onion or garlic, and it lands in about 24 minutes.",
    dishes: [
      { name: "Jain pav bhaji", rest: "Juhu Tawa", price: 219, food: "pavbhaji", tag: "Extra spicy" },
      { name: "Jain samosa", rest: "Juhu Tawa", price: 89, food: "samosa" },
      { name: "Jain kadai sabzi", rest: "Rasoi Ghar", price: 249, food: "kadai" },
    ],
    restaurant: "Juhu Tawa",
    cart: [
      { name: "Jain pav bhaji", qty: 1, price: 219, dish: 0 },
      { name: "Jain samosa", qty: 2, price: 89, dish: 1 },
    ],
    delivery: 29,
    eta: "24 min",
  },
  {
    tab: "Paneer, no dairy?",
    ask: "Paneer for two, but no dairy?",
    tools: [
      { kind: "search", running: "Searching paneer", done: "Found 7 restaurants", detail: "paneer · 2 people" },
      { kind: "menu", running: "Reading menus", done: "Read 3 menus", detail: "94 dishes" },
      { kind: "check", running: "Checking dairy", done: "Paneer is dairy", detail: "12 dishes kept out" },
      { kind: "cart", running: "Adding to cart", done: "Added a safe swap", detail: "Mainland Masala" },
    ],
    reply: "Paneer is cheese, so it's dairy. I swapped in tofu: same tikka masala, cooked dairy-free.",
    dishes: [
      { name: "Tofu tikka masala", rest: "Mainland Masala", price: 289, food: "curry", tag: "Swap for paneer" },
      { name: "Hakka noodles", rest: "Mainland Masala", price: 199, food: "noodles" },
      { name: "Kadai tofu", rest: "Mainland Masala", price: 269, food: "kadai" },
    ],
    restaurant: "Mainland Masala",
    cart: [
      { name: "Tofu tikka masala", qty: 1, price: 289, dish: 0 },
      { name: "Hakka noodles", qty: 1, price: 199, dish: 1 },
    ],
    delivery: 39,
    eta: "32 min",
  },
];

type Step =
  | { k: "type"; d: number }
  | { k: "tool"; i: number; d: number }
  | { k: "reply"; d: number }
  | { k: "dish"; i: number; d: number }
  | { k: "cart"; i: number; d: number }
  | { k: "preview"; d: number }
  | { k: "yes"; d: number }
  | { k: "track"; i: number; d: number }
  | { k: "hold"; d: number };

function stepsFor(s: Scene): Step[] {
  return [
    { k: "type", d: s.ask.length * 36 + 500 },
    ...s.tools.map((_, i) => ({ k: "tool" as const, i, d: 640 })),
    { k: "reply", d: 900 },
    ...s.dishes.map((_, i) => ({ k: "dish" as const, i, d: 360 })),
    ...s.cart.map((_, i) => ({ k: "cart" as const, i, d: 520 })),
    { k: "preview", d: 1700 },
    { k: "yes", d: 900 },
    { k: "track", i: 0, d: 900 },
    { k: "track", i: 1, d: 1100 },
    { k: "track", i: 2, d: 1500 },
    { k: "hold", d: 1600 },
  ];
}

const TOOL_ICON = { search: Search, menu: BookOpen, check: ShieldCheck, cart: ShoppingBag };
const TRACK = ["Placed", "Preparing", "On the way"];
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const rise = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring", stiffness: 320, damping: 28 } } as const;

export function GenieDemo() {
  const reduced = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { amount: 0.35 });
  const [scene, setScene] = useState(0);
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(0);
  const [paused, setPaused] = useState(false);

  const S = SCENES[scene];
  const steps = useMemo(() => stepsFor(S), [S]);
  const playing = inView && !paused && !reduced;
  const idx = reduced ? steps.length - 1 : step;
  const cur = steps[idx];

  // Advance the script
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      if (step + 1 < steps.length) setStep(step + 1);
      else {
        setScene((n) => (n + 1) % SCENES.length);
        setStep(0);
        setTyped(0);
      }
    }, steps[step].d);
    return () => clearTimeout(id);
  }, [playing, step, steps]);

  // Typing
  useEffect(() => {
    if (!playing || cur.k !== "type") return;
    const id = setInterval(() => setTyped((t) => Math.min(t + 1, S.ask.length)), 36);
    return () => clearInterval(id);
  }, [playing, cur.k, S.ask.length]);

  // Keep the newest message in view, like a real chat
  const chatRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    const t = setTimeout(() => el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" }), 60);
    return () => clearTimeout(t);
  }, [idx, scene, reduced]);

  const at = (k: Step["k"], i = 0) => {
    const j = steps.findIndex((s) => s.k === k && (!("i" in s) || s.i === i));
    return j >= 0 && idx >= j;
  };
  const after = (k: Step["k"], i = 0) => {
    const j = steps.findIndex((s) => s.k === k && (!("i" in s) || s.i === i));
    return j >= 0 && idx > j;
  };

  const typing = cur.k === "type";
  const askText = typing ? S.ask.slice(0, typed) : S.ask;
  const toolsShown = S.tools.filter((_, i) => at("tool", i)).length;
  const toolsDone = after("tool", S.tools.length - 1);
  const cartN = S.cart.filter((_, i) => at("cart", i)).length;
  const subtotal = S.cart.slice(0, cartN).reduce((a, c) => a + c.price * c.qty, 0);
  const total = subtotal + (cartN ? S.delivery : 0);
  const trackI = [0, 1, 2].filter((i) => at("track", i)).length - 1;

  const mood: GenieMood =
    cur.k === "tool" ? "thinking" : cur.k === "reply" ? "streaming" : trackI >= 0 ? "done" : "idle";

  const jump = (n: number) => {
    setScene(n);
    setStep(0);
    setTyped(0);
  };
  const progress = (idx + 1) / steps.length;

  return (
    <div ref={rootRef} className="relative">
      {/* Controls (outside the decorative region so they stay accessible) */}
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 md:flex-row md:items-center md:justify-between md:px-5">
        <div className="flex items-center gap-2.5">
          <LampMark size={30} />
          <div className="leading-tight">
            <p className="font-display text-[15px] font-bold text-ink">Genie</p>
            <p className="text-xs text-muted">Watch an order come together</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Example requests" className="no-scrollbar flex gap-1 overflow-x-auto rounded-[var(--r-md)] bg-leaf-50 p-1">
            {SCENES.map((sc, n) => (
              <button
                key={sc.tab}
                role="tab"
                aria-selected={n === scene}
                onClick={() => jump(n)}
                className={`relative h-9 shrink-0 rounded-[var(--r-sm)] px-3 text-[13px] font-semibold transition-colors ${
                  n === scene ? "text-rice" : "text-leaf hover:text-ink"
                }`}
              >
                {n === scene && (
                  <motion.span
                    layoutId="demo-tab"
                    className="absolute inset-0 rounded-[var(--r-sm)] bg-leaf"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{sc.tab}</span>
              </button>
            ))}
          </div>
          {!reduced && (
            <button
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play demo" : "Pause demo"}
              className="press hit-44 grid h-9 w-9 shrink-0 place-items-center rounded-[var(--r-sm)] border border-line text-leaf hover:bg-leaf-50"
            >
              {paused ? <Play size={16} strokeWidth={2} /> : <Pause size={16} strokeWidth={2} />}
            </button>
          )}
        </div>
      </div>
      {/* scrubber */}
      <div className="h-[3px] bg-leaf-50" aria-hidden="true">
        <motion.div
          className="h-full origin-left bg-chilli"
          animate={{ scaleX: progress }}
          transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
        />
      </div>

      <p className="sr-only">
        Example: you ask “{S.ask}”. Genie searches restaurants, reads menus, checks your needs, fills the cart from{" "}
        {S.restaurant} for {inr(S.cart.reduce((a, c) => a + c.price * c.qty, 0) + S.delivery)}, shows a preview, and
        places the order only after you say yes.
      </p>

      <div aria-hidden="true" className="grid lg:grid-cols-[1fr_330px]">
        {/* Chat column */}
        <div
          ref={chatRef}
          className="relative flex h-[480px] flex-col gap-3 overflow-hidden px-4 pb-5 pt-5 md:h-[520px] md:px-6"
          style={{ maskImage: "linear-gradient(to bottom, transparent 0, #000 40px)" }}
        >
          <div className="flex items-center gap-4 rounded-[var(--r-lg)] bg-g1 p-4 md:p-5">
            <GenieAvatar size={52} mood="idle" />
            <div>
              <p className="font-display text-xl font-bold text-ink md:text-2xl">
                Hi Aarav, what&apos;s the <span className="font-voice text-chilli">craving?</span>
              </p>
              <p className="mt-0.5 text-[13px] text-muted">Budget, time, diet, how many people. Say it all at once.</p>
            </div>
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={`ask-${scene}`} layout {...rise} className="flex justify-end">
              <p className="max-w-[80%] rounded-[18px] rounded-br-[6px] bg-leaf px-4 py-2.5 text-[15px] text-rice">
                {askText}
                {typing && <span className="caret ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-rice" />}
              </p>
            </motion.div>

            {toolsShown > 0 && (
              <motion.div key={`tools-${scene}`} layout {...rise} className="flex gap-2.5">
                <GenieAvatar size={32} mood={mood} className="mt-0.5" />
                <div className="w-full max-w-[460px] rounded-[var(--r-md)] border border-line bg-surface px-3 py-2 shadow-[var(--sh-1)]">
                  <p className="text-[13px] font-semibold text-leaf">
                    {toolsDone ? `Used ${S.tools.length} tools` : "Lifting lids…"}
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {S.tools.slice(0, toolsShown).map((t, i) => {
                      const Icon = TOOL_ICON[t.kind];
                      const done = after("tool", i);
                      return (
                        <motion.li
                          key={t.kind}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center gap-2 py-0.5 text-[13px]"
                        >
                          <Icon size={14} strokeWidth={1.75} className="shrink-0 text-leaf" />
                          <span className="text-ink">{done ? t.done : t.running}</span>
                          <span className="t-mono hidden truncate text-muted sm:inline">{t.detail}</span>
                          <span className="ml-auto grid h-4 w-4 shrink-0 place-items-center">
                            {done ? (
                              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-leaf">
                                <Check size={14} strokeWidth={2.5} />
                              </motion.span>
                            ) : (
                              <span className="h-3 w-3 animate-spin rounded-full border-2 border-leaf-100 border-t-leaf" />
                            )}
                          </span>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>
              </motion.div>
            )}

            {at("reply") && (
              <motion.div key={`reply-${scene}`} layout {...rise} className="pl-[40px]">
                <p className="max-w-[56ch] text-[15px] text-ink">{S.reply}</p>
                <div className="mt-2.5 grid grid-cols-3 gap-2 md:gap-3">
                  {S.dishes.map((d, i) =>
                    at("dish", i) ? (
                      <motion.div
                        key={d.name}
                        initial={{ opacity: 0, y: 18, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 24 }}
                        className="overflow-hidden rounded-[var(--r-md)] border border-line bg-surface shadow-[var(--sh-1)]"
                      >
                        <div className="relative aspect-[4/3] bg-leaf-50">
                          {foodSrc(d.food) && (
                            <Image src={foodSrc(d.food)!} alt={foodAlt(d.food)} fill sizes="200px" className="object-cover" />
                          )}
                          {d.tag && (
                            <span className="absolute left-1.5 top-1.5 rounded-[6px] bg-rice/95 px-1.5 py-0.5 text-[11px] font-semibold text-chilli-700">
                              {d.tag}
                            </span>
                          )}
                          <AnimatePresence>
                            {S.cart.some((c, ci) => c.dish === i && at("cart", ci)) && (
                              <motion.span
                                initial={{ scale: 0, rotate: -30 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ type: "spring", stiffness: 420, damping: 18 }}
                                className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-leaf text-rice"
                              >
                                <Check size={14} strokeWidth={2.5} />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>
                        <div className="p-2 md:p-2.5">
                          <p className="line-clamp-1 text-[13px] font-semibold text-ink md:text-sm">{d.name}</p>
                          <p className="flex justify-between gap-1 text-[12px] text-muted">
                            <span className="truncate">{d.rest}</span>
                            <span className="tnum font-semibold text-ink">{inr(d.price)}</span>
                          </p>
                        </div>
                      </motion.div>
                    ) : (
                      <div key={d.name} />
                    ),
                  )}
                </div>
              </motion.div>
            )}

            {at("preview") && (
              <motion.div key={`preview-${scene}`} layout {...rise} className="pl-[40px]">
                <div className="max-w-[420px] rounded-[var(--r-md)] border-[1.5px] border-leaf bg-surface p-3 shadow-[var(--sh-2)]">
                  <p className="text-[13px] font-semibold text-ink">
                    Ready when you are. {S.restaurant} · {S.cart.reduce((a, c) => a + c.qty, 0)} items ·{" "}
                    <span className="tnum">{inr(total)}</span>
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-[13px]">
                    <Timer size={14} strokeWidth={1.75} className="text-leaf" />
                    <span className="text-muted">Arrives in about {S.eta}</span>
                    <span
                      className={`ml-auto rounded-[var(--r-sm)] px-2.5 py-1 text-[12px] font-semibold ${
                        at("yes") ? "bg-leaf-50 text-leaf" : "btn-g3"
                      }`}
                    >
                      {at("yes") ? "Confirmed" : "Say “yes” to order"}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}

            {at("yes") && (
              <motion.div key={`yes-${scene}`} layout {...rise} className="flex justify-end">
                <p className="rounded-[18px] rounded-br-[6px] bg-leaf px-4 py-2.5 text-[15px] text-rice">
                  Yes, place the order
                </p>
              </motion.div>
            )}

            {trackI >= 0 && (
              <motion.div key={`track-${scene}`} layout {...rise} className="pl-[40px]">
                <div className="max-w-[420px] rounded-[var(--r-md)] border border-line bg-surface p-3 shadow-[var(--sh-1)]">
                  <p className="text-sm font-semibold text-ink">
                    Order’s in. <span className="font-voice text-chilli">Kitchen’s on it.</span>
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {TRACK.map((t, i) => (
                      <div key={t}>
                        <div className="h-1.5 overflow-hidden rounded-full bg-leaf-50">
                          <motion.div
                            className="h-full origin-left rounded-full bg-leaf"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: i <= trackI ? 1 : 0 }}
                            transition={{ duration: reduced ? 0 : 0.7, ease: "easeOut" }}
                          />
                        </div>
                        <p className={`mt-1 text-[12px] ${i <= trackI ? "font-semibold text-leaf" : "text-muted"}`}>{t}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Cart column */}
        <div className="border-t border-line bg-rice/60 p-4 lg:border-l lg:border-t-0 lg:p-5">
          <div className="flex items-baseline justify-between">
            <p className="font-display text-[17px] font-bold text-ink">Your cart</p>
            <p className="text-[13px] text-muted">{cartN ? S.restaurant : "Empty"}</p>
          </div>
          {cartN === 0 && (
            <div className="mt-3 flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-[var(--r-md)] border border-dashed border-line-strong text-center lg:min-h-[180px]">
              <p className="max-w-[24ch] text-[13px] text-muted">Empty for now. Genie is still looking.</p>
            </div>
          )}
          <ul className={`space-y-2 ${cartN ? "mt-3 min-h-[96px] lg:min-h-[180px]" : ""}`}>
            <AnimatePresence initial={false}>
              {S.cart.slice(0, cartN).map((c) => (
                <motion.li
                  key={`${scene}-${c.name}`}
                  layout
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 26 }}
                  className="flex items-center gap-2.5 rounded-[var(--r-md)] bg-surface p-2 shadow-[var(--sh-1)]"
                >
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[var(--r-sm)] bg-leaf-50">
                    {foodSrc(S.dishes[c.dish].food) && (
                      <Image src={foodSrc(S.dishes[c.dish].food)!} alt="" fill sizes="40px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{c.name}</span>
                    <span className="text-[12px] text-muted">Qty {c.qty}</span>
                  </span>
                  <span className="tnum text-[13px] font-semibold text-ink">{inr(c.price * c.qty)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="mt-3 space-y-1.5 border-t border-dashed border-line-strong pt-3 text-[13px]">
            <div className="flex justify-between text-muted">
              <span>Delivery</span>
              <span className="tnum">{cartN ? inr(S.delivery) : "₹0"}</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-semibold text-ink">Total</span>
              <Ticker value={total} className="font-display text-xl font-bold text-ink" />
            </div>
            {S.budget && (
              <div className="pt-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-leaf-50">
                  <motion.div
                    className="h-full origin-left rounded-full bg-leaf"
                    animate={{ scaleX: Math.min(total / S.budget, 1) }}
                    transition={{ duration: reduced ? 0 : 0.6, ease: "easeOut" }}
                  />
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  {inr(Math.max(S.budget - total, 0))} left of your {inr(S.budget)} budget
                </p>
              </div>
            )}
          </div>
          <p className="mt-4 rounded-[var(--r-md)] bg-leaf-50 px-3 py-2 text-[12px] leading-snug text-leaf">
            No checkout button here. Genie orders only after you say{" "}
            <span className="font-voice text-[14px] text-chilli">yes</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
