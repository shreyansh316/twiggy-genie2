"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/Badges";
import { Skeleton } from "@/components/ui/Skeleton";
import { Api } from "@/lib/api";
import { friendlyDate, rupees } from "@/lib/format";
import { FoodImage } from "@/components/ui/FoodImage";
import { foodForRestaurant } from "@/lib/food";
import type { Order } from "@/lib/types";
import { MiniBar, TrackingBody, isLive } from "./OrderTracking";

const panel =
  "overflow-hidden rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgba(22,48,31,0.06),0_8px_24px_-12px_rgba(22,48,31,0.18)]";

export function OrdersSkeleton({ padded = false }: { padded?: boolean }) {
  const rows = (
    <div className={`${panel} divide-y divide-line`} aria-busy="true" aria-label="Loading orders">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-11 w-11 rounded-[8px]" />
          <div className="flex-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="mt-2 h-3.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
  if (!padded) return rows;
  return (
    <div>
      <div className="h-36 bg-leaf" />
      <div className="mx-auto -mt-10 max-w-[1200px] px-4 md:px-8">{rows}</div>
    </div>
  );
}

function OrderCard({ order: initial, index }: { order: Order; index: number }) {
  // Local copy after a cancel; the list's 4s poll wins once it's at least as fresh.
  const [override, setOrder] = useState<Order | null>(null);
  const order = override && String(override.updated_at) >= String(initial.updated_at) ? override : initial;
  const [open, setOpen] = useState(false);
  const live = isLive(order.status);

  const count = order.items?.reduce((s, it) => s + (it.quantity || 1), 0) ?? 0;

  return (
    <li className="card-enter" style={{ ["--i" as string]: Math.min(index, 5) }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid w-full grid-cols-[44px_1fr_auto] items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-rice/60 md:grid-cols-[44px_1fr_150px_100px_20px] md:px-6"
      >
        <FoodImage
          food={foodForRestaurant(order.restaurant?.name ?? "", "")}
          sizes="44px"
          icon={18}
          decorative
          className="h-11 w-11 rounded-[8px]"
        />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-ink">{order.restaurant?.name}</p>
          <p className="tnum mt-0.5 truncate text-[13px] text-muted">
            {friendlyDate(order.placed_at)} · {count} item{count === 1 ? "" : "s"}
            <span className="md:hidden"> · {rupees(order.total)}</span>
          </p>
          {live && (
            <div className="mt-2 flex max-w-[280px] items-center gap-3">
              <div className="flex-1">
                <MiniBar status={order.status} />
              </div>
              <span className="tnum text-[13px] font-semibold text-ink">
                {Math.max(0, Math.round(order.minutes_remaining ?? order.eta_minutes))} min
              </span>
            </div>
          )}
        </div>
        <div className="flex justify-end md:justify-start">
          <StatusBadge status={order.status} />
        </div>
        <span className="tnum hidden text-right text-[15px] font-semibold text-ink md:block">{rupees(order.total)}</span>
        <ChevronDown
          size={18}
          strokeWidth={1.5}
          aria-hidden="true"
          className={`hidden text-muted transition-transform duration-[var(--dur-base)] md:block ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="fade-enter grid gap-6 border-t border-line bg-rice/40 px-5 py-5 md:grid-cols-[1fr_1.2fr] md:px-6 md:pl-[84px]">
          <div>
            <ul className="divide-y divide-line text-sm">
              {order.items?.map((it, i) => (
                <li key={i} className="flex justify-between gap-4 py-2 first:pt-0">
                  <span className="text-ink">
                    <span className="tnum text-muted">{it.quantity} ×</span> {it.name}
                  </span>
                  {(it.line_total ?? it.unit_price) !== undefined && (
                    <span className="tnum text-ink">{rupees(it.line_total ?? (it.unit_price ?? 0) * it.quantity)}</span>
                  )}
                </li>
              ))}
              <li className="flex justify-between gap-4 py-2 font-semibold text-ink">
                <span>Total</span>
                <span className="tnum">{rupees(order.total)}</span>
              </li>
            </ul>
            <p className="mt-3 text-[13px] text-muted">
              To <span className="text-ink">{order.address}</span> · Order{" "}
              <span className="font-mono text-ink">#{order.order_id}</span>
            </p>
          </div>
          <div className="min-w-0">
            <TrackingBody order={order} onChange={setOrder} compact />
          </div>
        </div>
      )}
    </li>
  );
}

export function OrdersList() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(
    () =>
      Api.orders().then(
        (r) => {
          setOrders(r.orders ?? []);
          setErr(null);
        },
        (e: Error) => setErr(e.message),
      ),
    [],
  );

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const anyLive = !!orders?.some((o) => isLive(o.status));
  useEffect(() => {
    if (!anyLive) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [anyLive, load]);

  if (err && !orders)
    return (
      <div>
        <Banner>
          {err}{" "}
          <button type="button" onClick={load} className="font-semibold underline underline-offset-[3px]">
            Retry
          </button>
        </Banner>
      </div>
    );
  if (!orders) return <OrdersSkeleton />;

  if (!orders.length)
    return (
      <div className={`${panel} flex flex-col items-center px-6 py-14 text-center`}>
        <h2 className="font-display text-xl font-bold text-ink">No orders yet</h2>
        <p className="mt-1 text-sm text-muted">Tell Genie what you feel like and it&apos;ll show up here.</p>
        <ButtonLink href="/chat" variant="primary" size="sm" className="mt-5">
          Start ordering
        </ButtonLink>
      </div>
    );

  const sorted = [...orders].sort((a, b) => +new Date(b.placed_at) - +new Date(a.placed_at));
  const live = sorted.filter((o) => isLive(o.status));
  const past = sorted.filter((o) => !isLive(o.status));

  const group = (title: string, list: Order[], offset: number) => (
    <section className={`${panel} rise-enter`}>
      <h2 className="border-b border-line px-5 py-3 text-[13px] font-semibold text-muted md:px-6">
        {title} <span className="tnum font-normal">· {list.length}</span>
      </h2>
      <ul className="divide-y divide-line">
        {list.map((o, i) => (
          <OrderCard key={o.order_id} order={o} index={i + offset} />
        ))}
      </ul>
    </section>
  );

  return (
    <div className="space-y-5">
      {err && <Banner>{err}</Banner>}
      {live.length > 0 && group("On the way", live, 0)}
      {past.length > 0 && group(live.length ? "Earlier" : "All orders", past, live.length)}
    </div>
  );
}
