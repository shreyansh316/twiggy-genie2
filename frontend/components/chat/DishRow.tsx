import type { ReactNode } from "react";
import { SpiceDots, VegMark } from "@/components/ui/Marks";
import { WhyBlocked } from "@/components/ui/Badges";
import { FoodImage } from "@/components/ui/FoodImage";
import { containsLine, rupees } from "@/lib/format";
import { foodFor, foodSrc } from "@/lib/food";

/** 56px dish row: FSSAI mark | name + meta | price (or Why blocked? when kept out). */
export function DishRow({
  name,
  vegType,
  spice,
  allergens = [],
  price,
  allowed = true,
  blockedReason,
  qty,
  trailing,
  jain,
  thumb = true,
}: {
  name: string;
  vegType: string;
  spice?: number;
  allergens?: string[];
  price?: number;
  allowed?: boolean;
  blockedReason?: string | null;
  qty?: number;
  trailing?: ReactNode;
  jain?: boolean;
  thumb?: boolean;
}) {
  const meta = containsLine(allergens);
  // When a list shows thumbnails, every row keeps the slot so rows line up.
  // Dishes with no matching photo get a plain letter tile, never a wrong photo.
  const food = thumb ? foodFor(name) : null;
  const showThumb = !!thumb;
  const hasPhoto = !!foodSrc(food);
  const isJain = jain ?? String(vegType).toLowerCase() === "jain";
  return (
    <div
      className={`grid min-h-14 items-center gap-x-3 py-2 ${showThumb ? "grid-cols-[40px_14px_1fr_auto]" : "grid-cols-[14px_1fr_auto]"}`}
    >
      {showThumb &&
        (hasPhoto ? (
          <FoodImage
            food={food}
            sizes="40px"
            icon={18}
            decorative
            className={`h-10 w-10 rounded-[6px] ${allowed ? "" : "opacity-70 grayscale-[0.7]"}`}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`grid h-10 w-10 place-items-center rounded-[6px] bg-leaf-50 font-display text-base font-bold text-leaf ${allowed ? "" : "opacity-70"}`}
          >
            {name.trim().charAt(0).toUpperCase()}
          </span>
        ))}
      <VegMark type={vegType} />
      <div className="min-w-0">
        <p className={`truncate text-sm font-medium ${allowed ? "text-ink" : "text-muted"}`}>
          {qty && qty > 1 ? <span className="tnum">{qty} × </span> : null}
          {name}
          {isJain && <span className="ml-1.5 text-xs font-normal text-muted">Jain</span>}
        </p>
        {(spice || meta) && (
          <p className="t-caption mt-0.5 flex items-center gap-2 text-muted">
            {spice ? <SpiceDots level={spice} /> : null}
            {meta && <span className="truncate">{meta}</span>}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1">
        {allowed ? (
          price !== undefined && <span className="tnum text-sm font-semibold text-ink">{rupees(price)}</span>
        ) : (
          <WhyBlocked reason={blockedReason} />
        )}
        {trailing}
      </div>
    </div>
  );
}
