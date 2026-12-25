"use client";

import { useEffect, useState } from "react";
import { wakeNotice, warmUp } from "@/lib/api";

/**
 * Top-centre notice shown whenever a request runs long. The backend sleeps on its
 * free tier and the first call can take up to a minute, so this tells the user it's
 * waking, not broken. Also pings /health on mount to start the server early.
 */
export function WakeBanner() {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    warmUp();
    return wakeNotice.subscribe(setWaking);
  }, []);

  if (!waking) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="toast-enter fixed left-1/2 top-4 z-[70] flex max-w-[min(92vw,30rem)] -translate-x-1/2 items-start gap-3 rounded-[10px] border border-leaf/20 bg-leaf px-4 py-3 text-rice shadow-[var(--sh-3)]"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-rice/40 border-t-rice"
      />
      <p className="text-sm leading-snug">
        <span className="font-semibold">Waking the kitchen…</span> Our free server naps when it&apos;s
        quiet and can take up to a minute to start. Hang on — it&apos;s not broken.
      </p>
    </div>
  );
}
