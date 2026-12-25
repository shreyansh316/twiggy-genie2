"use client";

import Link from "next/link";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { Popover } from "./Popover";
import { allergenLabel, allergenWord, capitalise, DIET_LABEL, hasSafetyProfile, shieldSummary } from "@/lib/format";
import type { Diet, OrderStatus } from "@/lib/types";

/** "Why blocked?" link + portalled popover with blocked_reason verbatim. */
export function WhyBlocked({ reason, align = "end" }: { reason?: string | null; align?: "start" | "end" }) {
  return (
    <Popover
      label="Why Genie kept this out"
      hover
      align={align}
      triggerClassName="press hit-44 inline-flex h-6 items-center gap-1 text-xs font-semibold text-leaf underline decoration-leaf/30 underline-offset-[3px] hover:decoration-leaf"
      trigger={
        <>
          <ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" />
          Why blocked?
        </>
      }
    >
      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
        <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" className="text-leaf" />
        Genie kept this off your plate
      </p>
      <p className="mt-1 text-sm text-muted">{capitalise(reason) || "It doesn't match your safety profile."}</p>
      <Link
        href="/profile"
        className="mt-3 inline-block text-sm font-medium text-leaf underline underline-offset-[3px] hover:text-chilli"
      >
        Change safety profile
      </Link>
    </Popover>
  );
}

function fullAria(diet: Diet | null | undefined, allergens: string[]) {
  const d = diet ? DIET_LABEL[diet] : "No diet set";
  const a = allergens.length ? `no ${allergens.map(allergenWord).join(", ")}` : "no allergies set";
  return `Safety Shield: ${d}, ${a}`;
}

/**
 * Safety Shield badge. ≥640: "Veg · No peanut, dairy +1"; <640: "Veg · 2 allergies" (REVIEW-1 M3).
 */
export function ShieldBadge({
  diet,
  allergens,
  interactive = true,
}: {
  diet: Diet | null | undefined;
  allergens: string[];
  interactive?: boolean;
}) {
  const set = hasSafetyProfile({ diet, allergens } as never);
  if (!set) {
    const cls =
      "press inline-flex h-8 items-center gap-1.5 text-[13px] font-semibold text-chilli underline decoration-chilli/30 underline-offset-[3px] hover:decoration-chilli";
    const inner = (
      <>
        <ShieldAlert size={16} strokeWidth={1.5} aria-hidden="true" />
        <span className="sm:hidden">Set profile</span>
        <span className="hidden sm:inline">Set your safety profile</span>
      </>
    );
    return interactive ? (
      <Link href="/profile" className={cls}>
        {inner}
      </Link>
    ) : (
      <span className={cls}>{inner}</span>
    );
  }

  const n = allergens.length;
  const short = [diet ? DIET_LABEL[diet] : null, n ? `${n} ${n === 1 ? "allergy" : "allergies"}` : null]
    .filter(Boolean)
    .join(" · ");
  const long = shieldSummary(diet, allergens);
  const aria = fullAria(diet, allergens);

  const pill =
    "inline-flex h-8 max-w-full items-center gap-1.5 text-[13px] font-semibold text-leaf";
  const inner = (
    <>
      <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
      <span className="tnum truncate sm:hidden">{short}</span>
      <span className="tnum hidden truncate sm:inline">{long}</span>
    </>
  );

  if (!interactive)
    return (
      <span className={pill} role="img" aria-label={aria}>
        {inner}
      </span>
    );

  return (
    <Popover
      label="Your Safety Shield"
      align="start"
      triggerAriaLabel={aria}
      triggerClassName={`${pill} press hover:text-chilli`}
      trigger={inner}
    >
      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
        <ShieldCheck size={16} strokeWidth={1.5} className="text-leaf" aria-hidden="true" />
        Safety Shield is on
      </p>
      <dl className="mt-2 space-y-1.5 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted">Diet</dt>
          <dd className="font-medium text-ink">{diet ? DIET_LABEL[diet] : "Not set"}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">Never</dt>
          <dd className="font-medium text-ink">{n ? allergens.map(allergenLabel).join(", ") : "No allergies set"}</dd>
        </div>
      </dl>
      <p className="mt-2 text-sm text-muted">Every dish is checked against this before it reaches your cart.</p>
      <Link
        href="/profile"
        className="mt-3 inline-block text-sm font-medium text-leaf underline underline-offset-[3px] hover:text-chilli"
      >
        Edit in profile
      </Link>
    </Popover>
  );
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: "Placed",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function statusLabel(s: OrderStatus) {
  return STATUS_LABEL[s] ?? capitalise(String(s).toLowerCase().replace(/_/g, " "));
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const tone =
    status === "DELIVERED"
      ? { box: "text-leaf", dot: "bg-leaf" }
      : status === "CANCELLED"
        ? { box: "text-muted", dot: "bg-muted" }
        : { box: "text-chilli", dot: "bg-chilli animate-pulse" };
  return (
    <span
      key={status}
      className={`pop-enter inline-flex h-6 shrink-0 items-center gap-1.5 text-[13px] font-semibold ${tone.box}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${tone.dot}`} />
      {statusLabel(status)}
    </span>
  );
}
