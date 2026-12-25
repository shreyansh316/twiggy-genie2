import type { ReactNode } from "react";

/** Green title band used at the top of signed-in pages. Content below overlaps it with -mt-10. */
export function PageBand({ title, sub }: { title: string; sub?: ReactNode }) {
  return (
    <div className="bg-leaf text-rice">
      <div className="band-enter mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-8 md:pt-10">
        <h1 className="font-display text-[26px] font-bold leading-tight">
          {title}
        </h1>
        {sub && <p className="mt-0.5 text-sm text-rice/75">{sub}</p>}
      </div>
    </div>
  );
}

export const panelClass =
  "overflow-hidden rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgba(22,48,31,0.06),0_8px_24px_-12px_rgba(22,48,31,0.18)]";
