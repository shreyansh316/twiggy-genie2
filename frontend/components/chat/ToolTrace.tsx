"use client";

import { useEffect, useState } from "react";
import { CookingPot } from "@/components/ui/Doodles";
import { Check, ChevronRight, MinusCircle, Navigation, Star, Timer, X } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import { useSession } from "@/lib/session";
import type { Dish, RestaurantResult } from "@/lib/types";
import { argsSummary, toolLabel, type ToolRow } from "./model";

function StatusIcon({ s }: { s: ToolRow["status"] }) {
  if (s === "running") return <Spinner size={14} className="text-leaf" />;
  if (s === "done") return <Check size={14} strokeWidth={2} className="check-pop text-leaf" aria-hidden="true" />;
  if (s === "guardrail") return <MinusCircle size={14} strokeWidth={1.8} className="check-pop text-muted" aria-hidden="true" />;
  return <X size={14} strokeWidth={2} className="text-chilli" aria-hidden="true" />;
}

const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Restaurants (or one menu) a tool returned, in the shape the log shows. */
function found(t: ToolRow): { rest: Partial<RestaurantResult>; dishes: Dish[] }[] {
  const r = obj(t.result);
  if (t.name === "search_restaurants" && Array.isArray(r.results)) {
    return (r.results as RestaurantResult[]).slice(0, 2).map((x) => ({ rest: x, dishes: x.matching_dishes ?? [] }));
  }
  if (t.name === "get_menu" && Array.isArray(r.dishes)) {
    return [{ rest: r as Partial<RestaurantResult>, dishes: (r.dishes as Dish[]).filter((d) => d.allowed !== false) }];
  }
  return [];
}

function spice(n: number) {
  return n > 0 ? "●".repeat(Math.min(n, 5)) : "";
}

/** One restaurant as a small card, its dishes indented under it; the ones within budget get ticked in turn. */
function Finds({ t, budget }: { t: ToolRow; budget: number | null }) {
  const groups = found(t);
  const [shown, setShown] = useState(0);
  const total = groups.reduce((n, g) => n + Math.min(g.dishes.length, 3), 0);
  useEffect(() => {
    if (shown >= total) return;
    const id = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 250 : 180);
    return () => clearTimeout(id);
  }, [shown, total]);
  if (!groups.length) return null;

  let k = 0;
  return (
    <div className="fade-enter mb-1.5 ml-[26px] mr-2 space-y-1.5">
      {groups.map(({ rest, dishes }) => {
        const top = dishes.slice(0, 3);
        const fits = top.filter((d) => budget == null || d.price <= budget).slice(0, 2).map((d) => d.id);
        return (
          <div key={String(rest.id)} className="rounded-[8px] border border-line bg-rice/50 px-3 py-2">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-[13px] font-semibold text-ink">{rest.name}</p>
              <p className="tnum flex shrink-0 items-center gap-2.5 text-[12px] text-muted">
                {rest.rating != null && (
                  <span className="flex items-center gap-0.5">
                    <Star size={11} strokeWidth={2} className="fill-current" aria-hidden="true" />
                    {Number(rest.rating).toFixed(1)}
                  </span>
                )}
                {rest.eta_minutes != null && (
                  <span className="flex items-center gap-0.5">
                    <Timer size={11} strokeWidth={2} aria-hidden="true" />
                    {rest.eta_minutes} min
                  </span>
                )}
                {rest.distance_km != null && (
                  <span className="flex items-center gap-0.5">
                    <Navigation size={11} strokeWidth={2} aria-hidden="true" />
                    {Number(rest.distance_km).toFixed(1)} km
                  </span>
                )}
              </p>
            </div>
            <ul className="mt-1 space-y-0.5 border-l border-line pl-3">
              {top.map((d) => {
                const i = k++;
                const visible = i < shown;
                const ticked = visible && fits.includes(d.id);
                return (
                  <li
                    key={String(d.id)}
                    className={`grid grid-cols-[14px_1fr_auto] items-center gap-2 text-[12.5px] transition-opacity duration-200 ${
                      visible ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <span className="flex justify-center">
                      {ticked ? (
                        <Check size={12} strokeWidth={2.6} className="check-pop text-leaf" aria-hidden="true" />
                      ) : (
                        <span className="size-1 rounded-full bg-line-strong" />
                      )}
                    </span>
                    <span className={`truncate ${ticked ? "font-medium text-ink" : "text-muted"}`}>
                      {d.name}
                      <span className="ml-1.5 text-[11px] text-muted">
                        {d.veg_type === "veg" || d.veg_type === "jain" ? "veg" : String(d.veg_type).replace("_", "-")}
                        {d.spice_level ? <span className="ml-1 tracking-tighter text-chilli">{spice(d.spice_level)}</span> : null}
                      </span>
                    </span>
                    <span className={`tnum ${ticked ? "font-semibold text-ink" : "text-muted"}`}>₹{d.price}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function Row({ t, budget }: { t: ToolRow; budget: number | null }) {
  const [open, setOpen] = useState(false);
  const summary = argsSummary(t.args);
  const label = toolLabel(t);
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="grid h-9 w-full grid-cols-[16px_auto_1fr_14px] items-center gap-2 rounded-[var(--r-sm)] px-2.5 text-left transition-colors duration-[var(--dur-fast)] hover:bg-leaf-50"
      >
        <span className="flex items-center justify-center">
          <StatusIcon s={t.status} />
        </span>
        <span key={label} className="fade-enter truncate text-sm font-medium text-ink">
          {label}
        </span>
        <span className="t-mono truncate text-muted">{summary}</span>
        <ChevronRight
          size={14}
          strokeWidth={1.5}
          aria-hidden="true"
          className={`text-muted transition-transform duration-[var(--dur-base)] ${open ? "rotate-90" : ""}`}
        />
      </button>
      {t.status === "done" && <Finds t={t} budget={budget} />}
      {open && (
        <div className="fade-enter mx-2.5 mb-1 mt-0.5 max-h-60 overflow-auto rounded-[var(--r-sm)] bg-disabled-bg p-3">
          <p className="t-caption text-muted">
            {t.name}
            {t.endedAt ? ` · ${((t.endedAt - t.startedAt) / 1000).toFixed(1)}s` : ""}
          </p>
          <pre className="t-mono mt-1 whitespace-pre-wrap break-words text-ink">{JSON.stringify(t.args ?? {}, null, 2)}</pre>
        </div>
      )}
    </li>
  );
}

/** Per-turn work log: open while Genie works, folds to one line 1.5s after it finishes. */
export function ToolTrace({ tools, turnDone }: { tools: ToolRow[]; turnDone: boolean }) {
  const { user } = useSession();
  const running = tools.some((t) => t.status === "running");
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const [autoCollapsed, setAutoCollapsed] = useState(turnDone);

  useEffect(() => {
    if (!turnDone || running) return;
    const t = setTimeout(() => setAutoCollapsed(true), 1500);
    return () => clearTimeout(t);
  }, [running, turnDone]);

  const open = userOpen ?? (running || !autoCollapsed);
  const setOpen = (fn: (o: boolean) => boolean) => setUserOpen(fn(open));

  if (!tools.length) return null;

  const start = Math.min(...tools.map((t) => t.startedAt));
  const end = Math.max(...tools.map((t) => t.endedAt ?? t.startedAt));
  const secs = ((end - start) / 1000).toFixed(1);
  const kept = tools.filter((t) => t.status === "guardrail").length;
  // the per-dish budget Genie searched with, else the profile budget
  const priced = [...tools].reverse().find((t) => typeof t.args?.max_price === "number");
  const budget = (priced?.args.max_price as number | undefined) ?? user?.budget ?? null;

  return (
    <div className="mb-2 max-w-[560px] rounded-[10px] border border-line bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-9 w-full items-center gap-1.5 px-3 text-left text-sm transition-colors hover:bg-ink/[0.03]"
      >
        {running ? (
          <span className="flex items-center gap-2 font-semibold text-ink"><CookingPot size={20} />Lifting lids…</span>
        ) : (
          <>
            <ChevronRight
              size={14}
              strokeWidth={1.5}
              aria-hidden="true"
              className={`text-muted transition-transform duration-[var(--dur-base)] ${open ? "rotate-90" : ""}`}
            />
            <span className="tnum text-muted">
              {tools.length} step{tools.length === 1 ? "" : "s"} · {secs}s{kept ? ` · ${kept} kept out` : ""}
            </span>
          </>
        )}
      </button>
      {open && (
        <ul className="fade-enter space-y-0.5 border-t border-line p-1">
          {tools.map((t) => (
            <Row key={t.id} t={t} budget={budget} />
          ))}
        </ul>
      )}
    </div>
  );
}
