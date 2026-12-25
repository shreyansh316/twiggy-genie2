"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const GAP = 6;
const PAD = 12;

/**
 * Portalled popover (REVIEW-1 M5): renders into document.body so scroll containers can't clip it.
 * Opens below, aligned to the trigger's end (or start), flips above when there's no room,
 * clamps 12px inside the viewport. Esc closes and returns focus to the trigger.
 */
export function Popover({
  trigger,
  children,
  label,
  align = "end",
  hover = false,
  triggerClassName = "",
  className = "",
  triggerAriaLabel,
}: {
  trigger: ReactNode;
  children: ReactNode;
  label: string;
  align?: "start" | "end";
  hover?: boolean;
  triggerClassName?: string;
  className?: string;
  triggerAriaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; origin: string } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const place = useCallback(() => {
    const b = btn.current?.getBoundingClientRect();
    const p = pop.current;
    if (!b || !p) return;
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = align === "end" ? b.right - w : b.left;
    left = Math.max(PAD, Math.min(left, vw - w - PAD));
    let top = b.bottom + GAP;
    let below = true;
    if (top + h > vh - PAD && b.top - GAP - h > PAD) {
      top = b.top - GAP - h;
      below = false;
    }
    setPos({ top, left, origin: `${align === "end" ? "right" : "left"} ${below ? "top" : "bottom"}` });
  }, [align]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !pop.current?.contains(t)) setOpen(false);
    };
    const onMove = () => place();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, place]);

  const fine = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const enter = () => {
    if (!hover || !fine()) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setOpen(true);
  };
  const leave = () => {
    if (!hover || !fine()) return;
    hoverTimer.current = setTimeout(() => setOpen(false), 140);
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="dialog"
        aria-label={triggerAriaLabel}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={enter}
        onMouseLeave={leave}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open &&
        createPortal(
          <div
            ref={pop}
            id={id}
            role="dialog"
            aria-label={label}
            onMouseEnter={enter}
            onMouseLeave={leave}
            style={{
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              transformOrigin: pos?.origin,
              visibility: pos ? "visible" : "hidden",
            }}
            className={`pop-enter fixed z-[70] w-max max-w-[280px] rounded-[var(--r-md)] border border-line bg-surface p-4 text-left shadow-[var(--sh-3)] ${className}`}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}
