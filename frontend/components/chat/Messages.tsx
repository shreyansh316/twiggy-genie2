"use client";

import { GenieAvatar } from "@/components/brand/GenieAvatar";
import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { GenieMark, type MarkState } from "@/components/ui/GenieMark";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderTrackingCard } from "@/components/orders/OrderTracking";
import { GuardrailNotice, MenuCard, OrderPreviewCard, RestaurantCards, type PreviewState } from "./Cards";
import { Markdown } from "./Markdown";
import { ToolTrace } from "./ToolTrace";
import type { GenieTurn, RichCard, UserTurn } from "./model";

export const FRIENDLY_ERROR = "Genie can't reach the kitchen right now. Try again in a moment.";
const SHOW_RAW = process.env.NODE_ENV !== "production";

export function UserBubble({ turn }: { turn: UserTurn }) {
  return (
    <div className="card-enter flex justify-end">
      <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-[var(--r-lg)] rounded-br-[6px] bg-leaf px-4 py-2.5 text-rice shadow-[var(--sh-1)]">
        {turn.text}
      </p>
    </div>
  );
}

function Thinking({ tools }: { tools: boolean }) {
  return (
    <span className="inline-flex h-6 items-center gap-2" role="status">
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <span className="typing-dot" />
        <span className="typing-dot" style={{ animationDelay: "0.15s" }} />
        <span className="typing-dot" style={{ animationDelay: "0.3s" }} />
      </span>
      <span key={tools ? "t" : "p"} className="fade-enter text-sm text-muted">
        {tools ? "Lifting lids…" : "Plating it up…"}
      </span>
    </span>
  );
}

function markState(turn: GenieTurn): MarkState {
  if (turn.error) return "error";
  if (turn.streaming) {
    const toolsRunning = turn.tools.some((t) => t.status === "running");
    return !turn.text || toolsRunning ? "thinking" : "streaming";
  }
  return turn.startedAt ? "done" : "idle";
}

function ErrorRow({ turn, onRetry, busy, standalone }: { turn: GenieTurn; onRetry: (p: string) => void; busy: boolean; standalone: boolean }) {
  const raw = turn.error && turn.error !== FRIENDLY_ERROR ? turn.error : null;
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-start gap-x-2 gap-y-1 bg-chilli-50 ${
        standalone
          ? "card-enter w-fit max-w-[68ch] rounded-[var(--r-lg)] rounded-bl-[6px] px-3.5 py-3"
          : "mt-3 rounded-[var(--r-sm)] py-2 pl-2.5 pr-1"
      }`}
    >
      <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-chilli" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-chilli-700">{FRIENDLY_ERROR}</p>
        {raw && SHOW_RAW && <p className="mt-0.5 break-words font-mono text-xs leading-[18px] text-muted">{raw}</p>}
        {raw && !SHOW_RAW && (
          <details className="mt-0.5 text-xs text-muted">
            <summary className="cursor-pointer select-none">Details</summary>
            <p className="mt-1 break-words font-mono leading-[18px]">{raw}</p>
          </details>
        )}
      </div>
      {turn.prompt && (
        <button
          type="button"
          onClick={() => onRetry(turn.prompt!)}
          disabled={busy}
          className="press hit-44 -my-1 inline-flex h-9 items-center gap-1.5 rounded-[var(--r-sm)] px-2.5 text-sm font-semibold text-ink hover:bg-ink/5 disabled:text-muted"
        >
          <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

export function GenieMessage({
  turn,
  onRetry,
  onSend,
  previewState,
  onConfirm,
  onChangeSomething,
  busy,
}: {
  turn: GenieTurn;
  onRetry: (prompt: string) => void;
  onSend: (m: string) => void;
  previewState: (key: string) => PreviewState;
  onConfirm: (key: string) => void;
  onChangeSomething: () => void;
  busy: boolean;
}) {
  const toolsRunning = turn.tools.some((t) => t.status === "running");
  const showThinking = turn.streaming && !turn.text && !turn.error;
  const errorOnly = !!turn.error && !turn.text;
  const showBubble =
    showThinking || !!turn.text || (!turn.streaming && !turn.error && !turn.cards.length && !turn.tools.length);

  return (
    <div className="flex items-start gap-2.5">
      <GenieMark size={32} state={markState(turn)} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <ToolTrace tools={turn.tools} turnDone={!turn.streaming} />

        {showBubble && (
          <div className="card-enter max-w-[68ch] rounded-[var(--r-lg)] rounded-bl-[6px] border border-line bg-surface px-4 py-3 text-ink shadow-[var(--sh-1)] sm:w-fit">
            {showThinking ? (
              <Thinking tools={toolsRunning} />
            ) : turn.text ? (
              <Markdown text={turn.text} caret={turn.streaming} />
            ) : (
              <p className="text-muted">Stopped. Ask again whenever you&apos;re ready.</p>
            )}
            {turn.error && turn.text && <ErrorRow turn={turn} onRetry={onRetry} busy={busy} standalone={false} />}
          </div>
        )}
        {errorOnly && <ErrorRow turn={turn} onRetry={onRetry} busy={busy} standalone />}

        {turn.cards.length > 0 && (
          <div className="mt-3 space-y-3">
            {turn.cards.map((c) => (
              <Card
                key={c.key}
                card={c}
                onSend={onSend}
                previewState={previewState}
                onConfirm={onConfirm}
                onChangeSomething={onChangeSomething}
                busy={busy}
              />
            ))}
          </div>
        )}
        {turn.restoredNote && (
          <p className="mt-2 text-sm text-muted">
            Order details are in{" "}
            <Link href="/orders" className="font-medium text-leaf underline underline-offset-[3px] hover:text-chilli">
              Orders
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

function Card({
  card,
  onSend,
  previewState,
  onConfirm,
  onChangeSomething,
  busy,
}: {
  card: RichCard;
  onSend: (m: string) => void;
  previewState: (key: string) => PreviewState;
  onConfirm: (key: string) => void;
  onChangeSomething: () => void;
  busy: boolean;
}) {
  switch (card.kind) {
    case "restaurants":
      return <RestaurantCards results={card.results} onSend={onSend} disabled={busy} />;
    case "menu":
      return <MenuCard name={card.name} dishes={card.dishes} />;
    case "guardrail":
      return <GuardrailNotice message={card.message} />;
    case "preview":
      return (
        <OrderPreviewCard
          preview={card.preview}
          state={previewState(card.key)}
          onConfirm={() => onConfirm(card.key)}
          onChange={onChangeSomething}
        />
      );
    case "tracking":
      return <OrderTrackingCard initial={card.order} />;
  }
}

const PICKS = [
  "Biryani for 4 under ₹1,200",
  "Dosa breakfast, here in 30 min",
  "Something spicy under ₹300",
  "A light lunch, nothing fried",
  "Late-night momos for two",
  "A full thali under ₹250",
];

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Morning";
  if (h < 16) return "Lunch time";
  if (h < 19) return "Snack o'clock";
  return "Dinner time";
}

export function EmptyChat({ onPick, name }: { onPick: (t: string) => void; name?: string }) {
  const first = name?.trim().split(/\s+/)[0];
  return (
    <div className="flex min-h-[52vh] flex-col justify-end pb-6">
      <div className="hero-enter flex items-center gap-3.5" style={{ ["--i" as string]: 0 }}>
        <GenieAvatar size={48} mood="idle" label="Genie" />
        <div>
          <h2 className="font-display text-[22px] font-bold leading-tight text-ink md:text-[26px]" suppressHydrationWarning>
            {greeting()}
            {first ? `, ${first}` : ""}. What&apos;s the <span className="font-voice text-chilli">craving?</span>
          </h2>
          <p className="mt-0.5 text-sm text-muted">Budget, time, how many of you. Say it all in one go.</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {PICKS.map((p, i) => (
          <button
            key={p}
            type="button"
            onClick={() => onPick(p)}
            className="hero-enter press inline-flex h-9 items-center rounded-[var(--r-sm)] border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-leaf hover:bg-leaf-50"
            style={{ ["--i" as string]: i + 1 }}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <div className="space-y-3 pt-8" aria-busy="true" aria-label="Loading conversation">
      <div className="flex items-start gap-2.5">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-16 w-[60%] rounded-[var(--r-lg)]" />
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-11 w-[40%] rounded-[var(--r-lg)]" />
      </div>
      <div className="flex items-start gap-2.5">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-24 w-[70%] rounded-[var(--r-lg)]" />
      </div>
    </div>
  );
}
