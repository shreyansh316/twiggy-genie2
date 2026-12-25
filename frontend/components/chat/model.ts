import type { Dish, Order, OrderPreview, RestaurantResult } from "@/lib/types";

export type ToolStatus = "running" | "done" | "failed" | "guardrail";

export interface ToolRow {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: ToolStatus;
  result?: unknown;
  startedAt: number;
  endedAt?: number;
}

export type RichCard =
  | { kind: "restaurants"; key: string; results: RestaurantResult[] }
  | { kind: "menu"; key: string; name: string; dishes: Dish[] }
  | { kind: "guardrail"; key: string; message: string }
  | { kind: "preview"; key: string; preview: OrderPreview }
  | { kind: "tracking"; key: string; order: Order };

export interface UserTurn {
  role: "user";
  id: string;
  text: string;
}

export interface GenieTurn {
  role: "genie";
  id: string;
  tools: ToolRow[];
  text: string;
  cards: RichCard[];
  error?: string;
  streaming: boolean;
  startedAt: number;
  endedAt?: number;
  /** the user message that produced this turn, for "Try again" */
  prompt?: string;
  /** restored from history: previews never go live again */
  restored?: boolean;
  /** restored turn had an order we couldn't rebuild: show "Order details are in Orders" */
  restoredNote?: boolean;
}

export type Turn = UserTurn | GenieTurn;

/* ───────── History persistence (REVIEW-1 S4) ───────── */

const CACHE_PREFIX = "twiggy.turns.";

/** Keep the rich turns locally so cards come back after a reload. */
export function saveTurns(conversationId: string | null, turns: Turn[]) {
  if (!conversationId || typeof window === "undefined") return;
  const slim = turns
    .filter((t) => t.role === "user" || !t.streaming)
    .slice(-40)
    .map((t) => (t.role === "genie" ? { ...t, tools: t.tools.map((r) => ({ ...r, result: undefined })) } : t));
  try {
    window.localStorage.setItem(CACHE_PREFIX + conversationId, JSON.stringify(slim));
  } catch {
    /* quota: ignore, server history still works */
  }
}

export function loadTurns(conversationId: string): Turn[] | null {
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + conversationId);
    if (!raw) return null;
    const turns = JSON.parse(raw) as Turn[];
    return turns.map((t) => (t.role === "genie" ? { ...t, streaming: false, restored: true } : t));
  } catch {
    return null;
  }
}

export function clearTurns(conversationId: string | null) {
  if (conversationId) window.localStorage.removeItem(CACHE_PREFIX + conversationId);
}

const parseMaybe = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

/**
 * Rebuild turns from server history. Understands plain text plus Anthropic-style
 * (tool_use / tool_result blocks) and OpenAI-style (tool_calls / role "tool") messages.
 */
export function turnsFromHistory(messages: { role: string; content: unknown; [k: string]: unknown }[]): Turn[] {
  const out: Turn[] = [];
  const pending = new Map<string, { name: string; turn: GenieTurn }>();
  let cur: GenieTurn | null = null;
  const genie = () => {
    if (!cur) {
      cur = { role: "genie", id: uid(), text: "", tools: [], cards: [], streaming: false, startedAt: 0, restored: true };
      out.push(cur);
    }
    return cur;
  };
  const addResult = (id: string, result: unknown, isError: boolean) => {
    const p = pending.get(id);
    if (!p) return;
    const r = parseMaybe(result);
    const ok = !isError && !(r && typeof r === "object" && "error" in (r as object));
    const card = cardFor(p.name, ok, r, `${p.turn.id}-${id}`);
    const row = p.turn.tools.find((t) => t.id === id);
    if (row) row.status = guardrailMessage(ok, r) ? "guardrail" : ok ? "done" : "failed";
    if (card) p.turn.cards.push(card);
  };

  for (const m of messages) {
    if (m.role === "user") {
      if (Array.isArray(m.content) && m.content.some((b) => asObj(b).type === "tool_result")) {
        for (const b of m.content) {
          const o = asObj(b);
          if (o.type !== "tool_result") continue;
          let c: unknown = o.content;
          if (Array.isArray(c)) c = c.map((x) => asObj(x).text ?? "").join("");
          addResult(String(o.tool_use_id), c, o.is_error === true);
        }
        continue;
      }
      const text = historyText(m.content).trim();
      if (!text) continue;
      cur = null;
      out.push({ role: "user", id: uid(), text });
    } else if (m.role === "assistant") {
      const g = genie();
      const text = historyText(m.content).trim();
      if (text) g.text = g.text ? `${g.text}\n\n${text}` : text;
      const blocks = Array.isArray(m.content) ? m.content : [];
      for (const b of blocks) {
        const o = asObj(b);
        if (o.type === "tool_use") {
          const id = String(o.id);
          g.tools.push({ id, name: String(o.name), args: asObj(o.input), status: "done", startedAt: 0, endedAt: 0 });
          pending.set(id, { name: String(o.name), turn: g });
        }
      }
      const calls = Array.isArray(m.tool_calls) ? m.tool_calls : [];
      for (const c of calls) {
        const o = asObj(c);
        const fn = asObj(o.function);
        const id = String(o.id);
        const name = String(fn.name ?? o.name ?? "");
        g.tools.push({ id, name, args: asObj(parseMaybe(fn.arguments)), status: "done", startedAt: 0, endedAt: 0 });
        pending.set(id, { name, turn: g });
      }
    } else if (m.role === "tool") {
      addResult(String(m.tool_call_id ?? ""), m.content, false);
    }
  }
  for (const t of out)
    if (t.role === "genie" && t.tools.some((r) => r.name === "place_order") && !t.cards.some((c) => c.kind === "tracking"))
      t.restoredNote = true;
  return out.filter((t) => t.role === "user" || t.text || t.cards.length || t.tools.length);
}

export const uid = () => Math.random().toString(36).slice(2, 10);

const asObj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** Is this failed tool result a Safety Shield block (not a real error)? */
export function guardrailMessage(ok: boolean, result: unknown): string | null {
  const r = asObj(result);
  const msg = typeof r.message === "string" ? r.message : typeof result === "string" ? result : "";
  if (r.error === "blocked_by_guardrail") return msg || "This doesn't match your safety profile.";
  if (/not added:/i.test(msg)) return msg;
  if (!ok && /guardrail/i.test(String(r.error ?? ""))) return msg || "This doesn't match your safety profile.";
  return null;
}

/** Turn a tool result into zero or one rich card. */
export function cardFor(name: string, ok: boolean, result: unknown, key: string): RichCard | null {
  const g = guardrailMessage(ok, result);
  if (g) return { kind: "guardrail", key, message: g };
  if (!ok) return null;
  const r = asObj(result);
  switch (name) {
    // search_restaurants / get_menu show inside the work log (ToolTrace), not as cards
    case "preview_order":
      return r.confirmation_id ? { kind: "preview", key, preview: r as unknown as OrderPreview } : null;
    case "place_order": {
      const order = (r.order ? r.order : r) as Order;
      return order && order.order_id !== undefined ? { kind: "tracking", key, order } : null;
    }
    default:
      return null;
  }
}

/* ───────── Human tool names ───────── */

const RUNNING: Record<string, string> = {
  search_restaurants: "Searching restaurants",
  get_menu: "Reading the menu",
  add_to_cart: "Adding to cart",
  view_cart: "Checking your cart",
  preview_order: "Preparing your order preview",
  place_order: "Placing your order",
  track_order: "Checking order status",
  cancel_order: "Cancelling order",
};

const STATUS_WORD: Record<string, string> = {
  PLACED: "placed",
  ACCEPTED: "accepted",
  PREPARING: "preparing",
  OUT_FOR_DELIVERY: "out for delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
};

export function toolLabel(t: ToolRow): string {
  if (t.status === "running") return RUNNING[t.name] ?? "Working on it";
  if (t.status === "guardrail") return "Skipped a dish that doesn't fit you";
  if (t.status === "failed") return FAILED[t.name] ?? "That step didn't work";
  const r = asObj(t.result);
  switch (t.name) {
    case "search_restaurants": {
      const n = Array.isArray(r.results) ? r.results.length : 0;
      if (n === 0) {
        // The backend explains empty searches; show its first sentence, else a hopeful line.
        const note = typeof r.note === "string" ? r.note.split(/[.;]/)[0] : "";
        return note || "Nothing matched, looking wider";
      }
      return `Found ${n} restaurant${n === 1 ? "" : "s"}`;
    }
    case "get_menu":
      return r.name ? `Read menu · ${r.name}` : "Read the menu";
    case "add_to_cart":
      return "Added to cart";
    case "view_cart":
      return "Checked cart";
    case "preview_order":
      return "Order preview ready";
    case "place_order":
      return "Order placed";
    case "track_order": {
      const s = String(r.status ?? asObj(r.order).status ?? "");
      return s ? `Status: ${STATUS_WORD[s] ?? s.toLowerCase()}` : "Checked order status";
    }
    case "cancel_order":
      return "Order cancelled";
    default:
      return "Done";
  }
}

const FAILED: Record<string, string> = {
  search_restaurants: "Search didn't work",
  get_menu: "Couldn't read the menu",
  add_to_cart: "Couldn't add to cart",
  view_cart: "Couldn't check the cart",
  preview_order: "Couldn't prepare the preview",
  place_order: "Order not placed",
  track_order: "Couldn't check the status",
  cancel_order: "Couldn't cancel",
};

/** One-line args summary: `"spicy" · veg · ≤₹300` */
export function argsSummary(args: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(args || {})) {
    if (v === null || v === undefined || v === "" || v === false) continue;
    const key = k.toLowerCase();
    if (Array.isArray(v)) {
      if (v.length) parts.push(v.map((x) => (typeof x === "object" ? "…" : String(x))).join(", "));
    } else if (typeof v === "number") {
      if (/price|budget|cost|amount/.test(key)) parts.push(`≤₹${v}`);
      else if (/time|eta|minute/.test(key)) parts.push(`≤${v} min`);
      else if (/spice/.test(key)) parts.push(`spice ${v}`);
      else if (/qty|quantity/.test(key)) parts.push(`×${v}`);
      else if (/id$/.test(key)) parts.push(`#${v}`);
      else parts.push(`${k.replace(/_/g, " ")} ${v}`);
    } else if (typeof v === "boolean") {
      parts.push(k.replace(/_/g, " "));
    } else if (typeof v === "string") {
      if (/query|q|text|craving|search/.test(key)) parts.push(`"${v}"`);
      else if (/id$/.test(key)) parts.push(`#${v}`);
      else parts.push(v);
    } else {
      parts.push(k.replace(/_/g, " "));
    }
  }
  return parts.join(" · ");
}

/** Pull plain text out of a stored history message (string or content-block array). */
export function historyText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((b) => {
        const o = asObj(b);
        return o.type === "text" && typeof o.text === "string" ? o.text : "";
      })
      .filter(Boolean)
      .join("\n");
  }
  const o = asObj(content);
  return typeof o.text === "string" ? o.text : "";
}
