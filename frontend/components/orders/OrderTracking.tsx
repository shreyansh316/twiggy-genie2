"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Field";
import { StatusBadge, statusLabel } from "@/components/ui/Badges";
import { Api } from "@/lib/api";
import { DeliveryScene } from "@/components/ui/Doodles";
import type { Order, OrderStatus } from "@/lib/types";

export const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "PLACED", label: "Placed" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PREPARING", label: "Preparing" },
  { key: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { key: "DELIVERED", label: "Delivered" },
];

export const isLive = (s: OrderStatus) => s !== "DELIVERED" && s !== "CANCELLED";

export function stepIndex(s: OrderStatus) {
  return STEPS.findIndex((x) => x.key === s);
}

/** Poll an order every 4s until it is delivered or cancelled. */
export function useOrderPolling(initial: Order) {
  const [order, setOrder] = useState(initial);
  const live = isLive(order.status);
  useEffect(() => {
    if (!live) return;
    const ctrl = new AbortController();
    const t = setInterval(() => {
      Api.order(order.order_id, ctrl.signal)
        .then(setOrder)
        .catch(() => {});
    }, 4000);
    return () => {
      clearInterval(t);
      ctrl.abort();
    };
  }, [live, order.order_id]);
  return [order, setOrder] as const;
}

/** 5-step progress. Horizontal ≥ md, vertical on mobile. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const cancelled = status === "CANCELLED";
  const cur = cancelled ? -1 : stepIndex(status);
  const delivered = status === "DELIVERED";
  return (
    <ol className="flex flex-col gap-0 md:flex-row md:items-start" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = !cancelled && (i < cur || (delivered && i === cur));
        const current = !cancelled && !delivered && i === cur;
        const last = i === STEPS.length - 1;
        const nextDone = !cancelled && (i < cur);
        return (
          <li
            key={s.key}
            className={`relative flex items-start gap-3 md:flex-col md:gap-2 ${last ? "md:flex-none" : "min-h-10 md:min-h-0 md:flex-1"}`}
            aria-current={current ? "step" : undefined}
          >
            {/* connector to the next node */}
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute left-[5px] top-[18px] h-[calc(100%-16px)] w-0.5 md:left-[18px] md:top-[5px] md:h-0.5 md:w-[calc(100%-24px)] ${
                  nextDone ? "bg-leaf" : "bg-line"
                } transition-colors duration-[var(--dur-slow)]`}
              />
            )}
            <span className="relative mt-1 flex h-3 w-3 shrink-0 md:mt-0">
              {current && <span aria-hidden="true" className="ring-pulse absolute inset-0 rounded-full bg-chilli-50" />}
              <span
                className={`relative h-3 w-3 rounded-full transition-colors duration-[var(--dur-slow)] ${
                  done
                    ? "bg-leaf"
                    : current
                      ? "bg-chilli ring-4 ring-chilli-50"
                      : "border-[1.5px] border-line-strong bg-surface"
                }`}
              />
            </span>
            <span className={`t-caption whitespace-nowrap ${current ? "font-semibold text-ink" : "text-muted"}`}>
              {s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Compact 5-segment bar for the orders list. */
export function MiniBar({ status }: { status: OrderStatus }) {
  const cur = stepIndex(status);
  return (
    <div className="flex w-full gap-1" aria-hidden="true">
      {STEPS.map((s, i) => (
        <span
          key={s.key}
          className={`h-1 flex-1 rounded-full ${i < cur ? "bg-leaf" : i === cur ? "bg-chilli" : "bg-line"}`}
        />
      ))}
    </div>
  );
}

/** Body of the tracking card: progress, ETA line, cancel. Shared by chat card and orders page. */
export function TrackingBody({ order, onChange, compact = false }: { order: Order; onChange: (o: Order) => void; compact?: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const keepRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);

  const cancel = useCallback(async () => {
    setBusy(true);
    setErr(null);
    try {
      const o = await Api.cancelOrder(order.order_id);
      onChange(o);
      setConfirming(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [order.order_id, onChange]);

  const delivered = order.status === "DELIVERED";
  const cancelled = order.status === "CANCELLED";
  // Confetti only if we watched it arrive (it was live when this card mounted).
  const [wasLive] = useState(() => isLive(order.status));

  return (
    <div className="relative">
      {delivered && wasLive && <Confetti />}
      <div className={compact ? "mb-3" : "mt-4 mb-3"}>
        <DeliveryScene
          status={order.status}
          minutesLeft={order.minutes_remaining ?? order.eta_minutes}
          eta={order.eta_minutes}
        />
      </div>
      <div>
        <OrderProgress status={order.status} />
      </div>
      <div className="mt-4" aria-live="polite">
        {delivered ? (
          <p className="text-[15px] font-semibold text-leaf">Delivered. Enjoy your meal!</p>
        ) : cancelled ? (
          <p className="text-sm text-muted">This order was cancelled. You won&apos;t be charged.</p>
        ) : (
          <p className="flex items-baseline gap-2">
            <span className="tnum font-display text-2xl font-bold text-ink">{Math.max(0, Math.round(order.minutes_remaining ?? order.eta_minutes))} min</span>
            <span className="text-sm text-muted">estimated arrival · {statusLabel(order.status)}</span>
          </p>
        )}
      </div>
      {err && (
        <div className="mt-3">
          <Banner>{err}</Banner>
        </div>
      )}
      {order.can_cancel && !cancelled && (
        <div className="mt-4 min-h-11">
          {confirming ? (
            <div className="fade-enter flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-medium text-ink">Cancel this order?</span>
              <Button ref={keepRef} variant="secondary" size="sm" onClick={() => setConfirming(false)} disabled={busy}>
                Keep it
              </Button>
              <Button variant="ghost" size="sm" className="text-chilli hover:text-chilli-700" onClick={cancel} loading={busy}>
                Yes, cancel
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirming(true)} className="-ml-3.5">
              Cancel order
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function OrderTrackingCard({ initial }: { initial: Order }) {
  const [order, setOrder] = useOrderPolling(initial);
  return (
    <div className="card-enter w-full max-w-[560px] rounded-[10px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(22,48,31,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-ink">{order.status === "CANCELLED" ? "Order cancelled" : order.status === "DELIVERED" ? "Delivered" : "Order's in. Kitchen's on it."}</h3>
          <p className="truncate text-[13px] text-muted">
            {order.restaurant?.name} · <span className="font-mono">#{order.order_id}</span>
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <TrackingBody order={order} onChange={setOrder} />
    </div>
  );
}

/**
 * One-shot confetti for the delivered moment: 14 small shapes, 900ms, transform/opacity only.
 * Only fires when the order turns DELIVERED while you're watching (not for old delivered orders).
 */
function Confetti() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 1000);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  const colors = ["var(--chilli-300)", "var(--leaf)", "var(--leaf-500)", "var(--chilli)"];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-24 z-10 h-0 w-0">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 70 + (i % 3) * 22;
        return (
          <span
            key={i}
            className="confetti-bit"
            style={
              {
                width: i % 2 ? 6 : 8,
                height: i % 2 ? 6 : 4,
                borderRadius: i % 3 === 0 ? 999 : 2,
                background: colors[i % colors.length],
                ["--dx"]: `${Math.cos(a) * r}px`,
                ["--dy"]: `${Math.sin(a) * r - 20}px`,
                ["--rz"]: `${(i % 2 ? 1 : -1) * 220}deg`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
