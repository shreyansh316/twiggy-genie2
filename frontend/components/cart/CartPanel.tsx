"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Info, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { DishRow } from "@/components/chat/DishRow";
import { Api } from "@/lib/api";
import { rupees } from "@/lib/format";
import { useSession } from "@/lib/session";

export function CartPanel({ onAsk, onClose, busy }: { onAsk: () => void; onClose?: () => void; busy?: boolean }) {
  const { cart, cartLoading, setCart, user } = useSession();
  const [confirmClear, setConfirmClear] = useState(false);
  const [removing, setRemoving] = useState<string | number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const remove = async (id: string | number) => {
    setRemoving(id);
    setErr(null);
    try {
      setCart(await Api.removeCartItem(id));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setRemoving(null);
    }
  };
  const clear = async () => {
    setErr(null);
    try {
      setCart(await Api.clearCart());
      setConfirmClear(false);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const items = cart?.items ?? [];
  const empty = !cartLoading && items.length === 0;
  const budget = cart?.budget ?? user?.budget ?? null;
  const subtotal = cart?.subtotal ?? 0;
  const over = budget ? subtotal - budget : 0;
  const pct = budget ? Math.min(100, (subtotal / budget) * 100) : 0;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-5">
        <div className="min-w-0">
          <h2 className="t-h3 leading-6 text-ink">Your cart</h2>
          {cart?.restaurant && items.length > 0 && (
            <p className="t-caption truncate text-muted">
              {cart.restaurant.name}
              {cart.restaurant.is_open === false ? " · closed now" : ""}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {items.length > 0 &&
            (confirmClear ? (
              <span className="fade-enter flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
                  Keep
                </Button>
                <Button variant="ghost" size="sm" className="text-chilli hover:text-chilli-700" onClick={clear}>
                  Clear cart
                </Button>
              </span>
            ) : (
              <button
                type="button"
                aria-label="Clear cart"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--r-md)] text-muted transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            ))}
          {onClose && (
            <button
              type="button"
              aria-label="Close cart"
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--r-md)] text-ink transition-colors hover:bg-ink/5"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        {cartLoading ? (
          <div className="space-y-4 py-5" aria-busy="true" aria-label="Loading cart">
            {[0, 1, 2].map((i) => (
              <div key={i} className="grid grid-cols-[14px_1fr_48px] items-center gap-3">
                <Skeleton className="h-3.5 w-3.5" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-4" />
              </div>
            ))}
          </div>
        ) : empty ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
            <p className="font-display text-[28px] font-bold leading-8 tracking-[-0.02em] text-ink">
              Your cart&apos;s <span className="font-voice font-medium text-chilli">hungry.</span>
            </p>
            <p className="mt-2 max-w-[240px] text-sm text-muted">Ask for something and it&apos;ll land here.</p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-line pt-1">
              {items.map((it, i) => (
                <li
                  key={it.dish_id}
                  className={`card-enter transition-opacity ${removing === it.dish_id ? "opacity-50" : ""}`}
                  style={{ ["--i" as string]: Math.min(i, 5) }}
                >
                  <DishRow
                    name={it.name}
                    vegType={it.veg_type}
                    spice={it.spice_level}
                    allergens={it.allergens}
                    price={it.line_total}
                    qty={it.quantity}
                    allowed={it.allowed !== false}
                    blockedReason={it.blocked_reason}
                    trailing={
                      <button
                        type="button"
                        aria-label={`Remove ${it.name}`}
                        disabled={removing === it.dish_id}
                        onClick={() => remove(it.dish_id)}
                        className="hit-44 ml-1 inline-flex h-8 w-8 items-center justify-center rounded-[var(--r-sm)] text-muted transition-colors hover:bg-ink/5 hover:text-ink"
                      >
                        <X size={16} strokeWidth={1.5} />
                      </button>
                    }
                  />
                </li>
              ))}
            </ul>
          </>
        )}
        {err && <p className="py-3 text-sm text-chilli">{err}</p>}
      </div>

      {!cartLoading && !empty && cart && (
        <div className="shrink-0 space-y-3 border-t border-line p-5">
          <Line label="Subtotal">
            <span className="tnum font-semibold text-ink">{rupees(subtotal)}</span>
          </Line>
          {cart.eta_minutes ? (
            <Line label="Arrives in">
              <span className="tnum text-ink">~{cart.eta_minutes} min</span>
            </Line>
          ) : null}
          {budget ? (
            <div>
              <div
                className="h-1 overflow-hidden rounded-full bg-line"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={budget}
                aria-valuenow={subtotal}
                aria-label="Budget used"
              >
                <div
                  className={`h-full origin-left rounded-full transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] ${
                    over > 0 ? "bg-chilli" : "bg-leaf"
                  }`}
                  style={{ transform: `scaleX(${pct / 100})` }}
                />
              </div>
              <p className={`tnum mt-1.5 text-sm ${over > 0 ? "text-chilli" : "text-muted"}`}>
                {over > 0
                  ? `${rupees(over)} over your ${rupees(budget)} budget`
                  : `${rupees(budget - subtotal)} left of your ${rupees(budget)} budget`}
              </p>
            </div>
          ) : null}
          {cart.issues?.length > 0 && (
            <ul className="space-y-1.5">
              {cart.issues.map((iss, i) => (
                <li key={i} className="flex items-start gap-1.5 text-sm text-muted">
                  <Info size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                  {iss}
                </li>
              ))}
            </ul>
          )}
          <Button variant="secondary" size="md" className="w-full" onClick={onAsk} disabled={busy}>
            Ask Genie to review my order
          </Button>
        </div>
      )}
    </div>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between text-sm">
      <span className="text-muted">{label}</span>
      {children}
    </div>
  );
}

/** Right drawer (md–xl) / bottom sheet (<md) with focus trap and Esc. */
export function CartDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement as HTMLElement;
    const node = ref.current;
    const focusables = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])') ?? [],
      );
    setTimeout(() => focusables()[0]?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      restore.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="fade-enter absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        className="cart-sheet absolute inset-x-0 bottom-0 flex max-h-[85vh] min-h-[50vh] flex-col overflow-hidden rounded-t-[var(--r-xl)] bg-surface shadow-[var(--sh-3)] md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[360px] md:rounded-none md:border-l md:border-line"
      >
        <div className="flex justify-center pt-2 md:hidden" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-line-strong" />
        </div>
        {children}
      </div>
    </div>
  );
}
