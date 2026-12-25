"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, Info, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { rupees } from "@/lib/format";
import type { Dish, OrderPreview, RestaurantResult } from "@/lib/types";
import { DishRow } from "./DishRow";
import { FoodImage } from "@/components/ui/FoodImage";
import { foodForRestaurant } from "@/lib/food";

const cardCls = "rounded-[10px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(22,48,31,0.06)]";

/* ───────── Restaurants ───────── */

export function RestaurantCards({
  results,
  onSend,
  disabled,
}: {
  results: RestaurantResult[];
  onSend: (m: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
      {results.map((r, i) => (
        <article
          key={r.id}
          className={`${cardCls} card-enter flex w-[85%] shrink-0 snap-start flex-col md:w-auto`}
          style={{ ["--i" as string]: Math.min(i, 5) }}
        >
          <div className="flex items-center gap-3">
            <FoodImage
              food={foodForRestaurant(r.name, r.cuisine)}
              sizes="44px"
              icon={18}
              decorative
              className="h-11 w-11 shrink-0 rounded-[8px]"
            />
            <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold text-ink">{r.name}</h3>
          <p className="tnum mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
            <span>{r.cuisine}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5">
              <Star size={12} strokeWidth={1.5} aria-hidden="true" className="fill-current" />
              <span className="sr-only">Rated</span> {Number(r.rating).toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{r.eta_minutes} min</span>
            <span aria-hidden="true">·</span>
            <span>{Number(r.distance_km).toFixed(1)} km</span>
          </p>
            </div>
          </div>
          {r.matching_dishes?.length > 0 && (
            <div className="mt-3 flex-1 divide-y divide-line border-t border-line">
              {r.matching_dishes.slice(0, 3).map((d) => (
                <DishRow
                  key={d.id}
                  name={d.name}
                  vegType={d.veg_type}
                  spice={d.spice_level}
                  allergens={d.allergens}
                  price={d.price}
                  allowed={d.allowed !== false}
                  blockedReason={d.blocked_reason}
                />
              ))}
            </div>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSend(`Show me the menu of ${r.name}`)}
            className="mt-3 h-9 rounded-[6px] border border-line-strong text-sm font-semibold text-ink transition-colors hover:border-leaf hover:bg-leaf-50 disabled:opacity-50"
          >
            View full menu
          </button>
        </article>
      ))}
    </div>
  );
}

/* ───────── Menu ───────── */

export function MenuCard({ name, dishes }: { name: string; dishes: Dish[] }) {
  const allowed = useMemo(() => dishes.filter((d) => d.allowed !== false), [dishes]);
  const blocked = useMemo(() => dishes.filter((d) => d.allowed === false), [dishes]);
  const [showAll, setShowAll] = useState(false);
  const visibleBlocked = showAll ? blocked : blocked.slice(0, 3);
  return (
    <article className={`${cardCls} card-enter`}>
      <h3 className="text-[15px] font-semibold text-ink">{name}</h3>
      <p className="text-[13px] text-muted">
        {allowed.length} dish{allowed.length === 1 ? "" : "es"} fit your profile
      </p>
      <div className="mt-3 divide-y divide-line border-t border-line">
        {allowed.map((d) => (
          <DishRow
            key={d.id}
            name={d.name}
            vegType={d.veg_type}
            spice={d.spice_level}
            allergens={d.allergens}
            price={d.price}
          />
        ))}
      </div>
      {blocked.length > 0 && (
        <>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-[13px] font-medium text-muted">Not for you ({blocked.length})</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="divide-y divide-line">
            {visibleBlocked.map((d) => (
              <DishRow
                key={d.id}
                name={d.name}
                vegType={d.veg_type}
                spice={d.spice_level}
                allergens={d.allergens}
                allowed={false}
                blockedReason={d.blocked_reason}
              />
            ))}
          </div>
          {blocked.length > 3 && (
            <Button variant="ghost" size="sm" className="-ml-3.5 mt-1" onClick={() => setShowAll((s) => !s)}>
              {showAll ? "Show fewer" : `Show all ${blocked.length}`}
              <ChevronDown
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
                className={`transition-transform duration-[var(--dur-base)] ${showAll ? "rotate-180" : ""}`}
              />
            </Button>
          )}
        </>
      )}
    </article>
  );
}

/* ───────── Guardrail notice ───────── */

export function GuardrailNotice({ message }: { message: string }) {
  return (
    <div role="note" className="card-enter flex max-w-[560px] gap-2.5 rounded-[8px] border border-line bg-surface px-3.5 py-3">
      <Info size={16} strokeWidth={1.8} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
      <div>
        <p className="text-sm font-semibold text-ink">Left that out, it doesn&apos;t fit your profile</p>
        <p className="mt-0.5 text-[13px] text-muted">{message.charAt(0).toUpperCase() + message.slice(1)}</p>
      </div>
    </div>
  );
}

/* ───────── Order preview ───────── */

export type PreviewState = "active" | "placing" | "replaced" | "settled";

export function OrderPreviewCard({
  preview,
  state,
  onConfirm,
  onChange,
}: {
  preview: OrderPreview;
  state: PreviewState;
  onConfirm: () => void;
  onChange: () => void;
}) {
  const [ack, setAck] = useState(false);
  const restaurant = typeof preview.restaurant === "string" ? preview.restaurant : preview.restaurant?.name;
  const warnings = preview.warnings ?? [];
  const needsAck = !!preview.requires_acknowledgement && warnings.length > 0;
  const subtotal =
    preview.subtotal ??
    preview.items.reduce((s, it) => s + Number(it.line_total ?? (it.unit_price ?? it.price ?? 0) * it.quantity), 0);
  const replaced = state === "replaced";
  const showActions = state === "active" || state === "placing";

  return (
    <article
      aria-label="Review your order"
      className={`card-enter w-full max-w-[560px] rounded-[10px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(22,48,31,0.06)] transition-opacity duration-[var(--dur-slow)] ${
        replaced ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[15px] font-semibold text-ink">Your order from {restaurant}</h3>
        <span className="shrink-0 font-mono text-[11px] text-muted">{preview.confirmation_id}</span>
      </div>

      <ul className="mt-3 space-y-1.5 text-sm">
        {preview.items.map((it, i) => (
          <li key={i} className="flex items-baseline justify-between gap-4">
            <span className="text-ink">
              <span className="tnum text-muted">{it.quantity} ×</span> {it.name}
            </span>
            <span className="tnum font-medium text-ink">
              {rupees(it.line_total ?? (it.unit_price ?? it.price ?? 0) * it.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13px]">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Subtotal</dt>
          <dd className="tnum text-ink">{rupees(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="shrink-0 text-muted">Delivering to</dt>
          <dd className="line-clamp-2 text-right text-ink">{preview.address}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Arrives in</dt>
          <dd className="tnum text-ink">{preview.eta_minutes} min</dd>
        </div>
      </dl>
      <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-sm font-semibold text-ink">Total</span>
        <span className="tnum font-display text-xl font-bold text-ink">{rupees(preview.total)}</span>
      </div>

      {warnings.length > 0 && (
        <ul className="mt-4 space-y-2">
          {warnings.map((w, i) => (
            <li key={i} className="flex items-start gap-2 rounded-[var(--r-sm)] bg-chilli-50 px-3 py-2.5 text-sm text-chilli-700">
              <AlertTriangle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
              {w}
            </li>
          ))}
        </ul>
      )}

      {replaced && <p className="t-caption mt-4 text-muted">Replaced by a newer preview</p>}

      {showActions && (
        <>
          {needsAck && (
            <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                disabled={state === "placing"}
                className="h-5 w-5 shrink-0 cursor-pointer rounded-[4px] accent-[var(--leaf)]"
              />
              I&apos;ve read the warnings
            </label>
          )}
          <div className="mt-4 flex flex-col gap-2 md:flex-row-reverse">
            <Button
              variant="primary"
              size="sm"
              className="md:flex-1"
              disabled={(needsAck && !ack) || state === "placing"}
              loading={state === "placing"}
              onClick={onConfirm}
            >
              {state === "placing" ? "Placing…" : `Confirm order · ${rupees(preview.total)}`}
            </Button>
            <Button variant="secondary" size="sm" className="md:flex-1" disabled={state === "placing"} onClick={onChange}>
              Change something
            </Button>
          </div>
        </>
      )}
    </article>
  );
}
