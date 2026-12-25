"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Eye, MousePointer2, Wrench } from "lucide-react";
import { MCP_URL, mcpSnippet, type McpApp } from "@/lib/mcpConfig";

/**
 * Looping, GIF-like screens for the MCP guide, drawn in code so they stay sharp and light.
 * Each screen is a pure function of p (0..1) inside one loop.
 */
function useLoop(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduced = useReducedMotion() ?? false;
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!inView || reduced) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      setP((v) => (v + (now - last) / ms) % 1);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, ms]);
  return { ref, p: reduced ? 0.8 : p };
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const win = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const KEY = "eyJhbGciOi…Twiggy…x7Q2";

/** A plain window frame. Title text only, no app branding. */
function Frame({ title, dark = false, children }: { title: string; dark?: boolean; children: ReactNode }) {
  return (
    <div
      className={`overflow-hidden rounded-[12px] border shadow-[0_24px_60px_-28px_rgba(22,48,31,0.45)] ${
        dark ? "border-ink bg-ink text-rice" : "border-line bg-surface"
      }`}
    >
      <div className={`flex h-9 items-center gap-2 border-b px-3 ${dark ? "border-rice/10" : "border-line bg-rice/60"}`}>
        <span className="size-2.5 rounded-full bg-chilli/70" />
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className={`ml-2 truncate text-[12px] font-medium ${dark ? "text-rice/60" : "text-muted"}`}>{title}</span>
      </div>
      <div className="relative h-[300px] overflow-hidden">{children}</div>
    </div>
  );
}

function Cursor({ x, y, down }: { x: number; y: number; down?: boolean }) {
  return (
    <MousePointer2
      size={22}
      aria-hidden="true"
      className="pointer-events-none absolute z-10 fill-ink text-surface drop-shadow transition-transform duration-100"
      style={{ left: `${x}%`, top: `${y}%`, transform: down ? "scale(0.85)" : "none" }}
    />
  );
}

/* ── Step 1: copy your key from the Twiggy key page ── */
export function ScreenKey() {
  const { ref, p } = useLoop(5200);
  const move = win(p, 0.15, 0.45);
  const clicked = p > 0.5;
  return (
    <div ref={ref}>
      <Frame title="twiggly.vercel.app/connect">
        <div className="px-5 py-5">
          <p className="font-display text-lg font-bold text-ink">Use with MCP</p>
          <p className="mt-4 text-[13px] font-semibold text-ink">1. Server address</p>
          <div className="mt-1.5 truncate rounded-[6px] border border-line bg-rice px-3 py-1.5 font-mono text-[12px] text-ink">{MCP_URL}</div>
          <p className="mt-4 text-[13px] font-semibold text-ink">2. Your access key</p>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="min-w-0 flex-1 truncate rounded-[6px] border border-line bg-rice px-3 py-1.5 font-mono text-[12px] text-ink">{KEY}</div>
            <span className="grid size-8 place-items-center rounded-[6px] border border-line-strong text-ink">
              <Eye size={14} aria-hidden="true" />
            </span>
            <span
              className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] border px-2.5 text-[12px] font-semibold transition-colors ${
                clicked ? "border-leaf bg-leaf-50 text-leaf" : "border-line-strong text-ink"
              }`}
            >
              {clicked ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {clicked ? "Copied" : "Copy"}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-muted">Lasts 7 days. Keep it to yourself.</p>
        </div>
        <Cursor x={30 + move * 56} y={80 - move * 22} down={p > 0.46 && p < 0.52} />
      </Frame>
    </div>
  );
}

/* ── Step 2: paste into the app (one screen per app) ── */
export function ScreenPaste({ app }: { app: McpApp }) {
  const { ref, p } = useLoop(app === "code" ? 5600 : 6400);
  const text = mcpSnippet(app, KEY);
  if (app === "code") {
    const typed = Math.round(win(p, 0.08, 0.55) * text.length);
    const done = p > 0.62;
    return (
      <div ref={ref}>
        <Frame title="Terminal" dark>
          <div className="px-4 py-4 font-mono text-[12.5px] leading-relaxed">
            <p className="break-all">
              <span className="text-chilli-300">$ </span>
              {text.slice(0, typed)}
              {!done && <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-rice" />}
            </p>
            {done && (
              <>
                <p className="mt-2 text-rice/70">Added HTTP MCP server twiggy with URL: {MCP_URL}</p>
                <p className="mt-3">
                  <span className="text-chilli-300">$ </span>claude
                </p>
              </>
            )}
            {p > 0.75 && (
              <p className="mt-2 text-[#9fd3ae]">
                <Check size={13} className="mr-1 inline" aria-hidden="true" />
                twiggy · connected · 8 tools
              </p>
            )}
          </div>
        </Frame>
      </div>
    );
  }
  const file = app === "desktop" ? "claude_desktop_config.json" : app === "cursor" ? "~/.cursor/mcp.json" : ".vscode/mcp.json";
  const lines = text.split("\n");
  const shown = Math.round(win(p, 0.12, 0.55) * lines.length);
  const saved = p > 0.62;
  return (
    <div ref={ref}>
      <Frame title={`${file}${saved ? "" : " •"}`}>
        <div className="flex h-full">
          <div className="w-9 shrink-0 border-r border-line bg-rice/50 py-3 text-right font-mono text-[11px] leading-[1.65] text-muted/70">
            {lines.map((_, i) => (
              <div key={i} className="pr-2">
                {i + 1}
              </div>
            ))}
          </div>
          <pre className="min-w-0 flex-1 overflow-hidden px-3 py-3 font-mono text-[11.5px] leading-[1.65] text-ink">
            {lines.map((l, i) => (
              <div key={i} className="overflow-hidden text-ellipsis whitespace-pre" style={{ opacity: i < shown ? 1 : 0, transform: `translateY(${i < shown ? 0 : 4}px)`, transition: "opacity .25s, transform .25s" }}>
                {l || " "}
              </div>
            ))}
          </pre>
        </div>
        {saved && (
          <div className="check-pop absolute bottom-3 right-3 flex items-center gap-1.5 rounded-[8px] bg-leaf px-3 py-1.5 text-[12px] font-semibold text-rice">
            <Check size={13} aria-hidden="true" />
            Saved
          </div>
        )}
      </Frame>
    </div>
  );
}

/* ── Step 3: restart, Twiggy shows up with 8 tools ── */
export function ScreenConnected() {
  const { ref, p } = useLoop(5000);
  const restarting = p < 0.3;
  const on = p > 0.45;
  const tools = ["search_restaurants", "get_menu", "add_to_cart", "view_cart", "preview_order", "place_order", "track_order", "cancel_order"];
  return (
    <div ref={ref}>
      <Frame title="Connectors">
        {restarting ? (
          <div className="grid h-full place-items-center">
            <p className="flex items-center gap-2 text-sm text-muted">
              <span className="size-3 animate-spin rounded-full border-2 border-line-strong border-t-leaf" />
              Restarting, loading tools…
            </p>
          </div>
        ) : (
          <div className="px-5 py-4">
            <div className="flex items-center justify-between rounded-[10px] border border-line px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Wrench size={15} aria-hidden="true" />
                twiggy
              </span>
              <span className={`flex items-center gap-2 text-[12px] font-semibold ${on ? "text-leaf" : "text-muted"}`}>
                {on ? "8 tools" : "connecting…"}
                <span className={`relative h-5 w-9 rounded-full transition-colors duration-300 ${on ? "bg-leaf" : "bg-line-strong"}`}>
                  <span className={`absolute top-0.5 size-4 rounded-full bg-surface transition-all duration-300 ${on ? "left-[18px]" : "left-0.5"}`} />
                </span>
              </span>
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
              {tools.map((t, i) => (
                <li
                  key={t}
                  className="flex items-center gap-1.5 font-mono text-[11.5px] text-ink"
                  style={{ opacity: win(p, 0.48 + i * 0.04, 0.54 + i * 0.04) }}
                >
                  <Check size={12} className="text-leaf" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Frame>
    </div>
  );
}

/* ── Step 4: ask for food, Claude calls Twiggy, waits for yes ── */
export function ScreenOrder() {
  const { ref, p } = useLoop(9000);
  const ask = "Order me a veg dinner for two on Twiggy, under ₹600";
  const typed = Math.round(win(p, 0.02, 0.18) * ask.length);
  const calls = ["search_restaurants", "get_menu", "add_to_cart", "preview_order"];
  return (
    <div ref={ref}>
      <Frame title="New chat">
        <div className="flex h-full flex-col gap-2.5 px-4 py-4 text-[13px]">
          <div className="ml-auto max-w-[85%] rounded-[12px] rounded-br-[4px] bg-leaf-50 px-3 py-2 text-ink">
            {ask.slice(0, typed) || " "}
          </div>
          {p > 0.22 && (
            <div className="flex flex-wrap gap-1.5">
              {calls.map((c, i) => {
                const o = win(p, 0.22 + i * 0.07, 0.27 + i * 0.07);
                return (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-rice px-2 py-0.5 font-mono text-[11px] text-ink"
                    style={{ opacity: o }}
                  >
                    {o >= 1 ? <Check size={11} className="text-leaf" aria-hidden="true" /> : <span className="size-2 animate-pulse rounded-full bg-chilli" />}
                    twiggy · {c}
                  </span>
                );
              })}
            </div>
          )}
          {p > 0.52 && (
            <div className="rise-enter max-w-[92%] rounded-[12px] border border-line bg-surface px-3 py-2 text-ink">
              From <b>Tadka Cafe 56</b>: Paneer Butter Masala, Jeera Rice, Gulab Jamun. <b>₹512</b>, about 34 min. Shall I place it?
            </div>
          )}
          {p > 0.68 && <div className="rise-enter ml-auto rounded-[12px] rounded-br-[4px] bg-leaf-50 px-3 py-2 text-ink">Yes</div>}
          {p > 0.78 && (
            <div className="rise-enter flex items-center gap-2 text-ink">
              <span className="inline-flex items-center gap-1 rounded-[6px] border border-leaf/30 bg-leaf-50 px-2 py-0.5 font-mono text-[11px] text-leaf">
                <Check size={11} aria-hidden="true" />
                twiggy · place_order
              </span>
              Placed. Order TW7K2Q is on its way.
            </div>
          )}
        </div>
      </Frame>
    </div>
  );
}
