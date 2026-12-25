"use client";

import { useEffect, useState } from "react";
import { flash } from "@/lib/api";

/** Bottom-centre Curry-leaf toast, 2.4s. */
export function Toast({ message, onDone }: { message: string | null; onDone?: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => onDone?.(), 2400);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="toast-enter fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-[10px] bg-leaf px-5 py-2.5 text-sm font-medium text-rice shadow-[var(--sh-3)]"
    >
      {message}
    </div>
  );
}

/** Shows any one-shot flash message left by a redirect. */
export function FlashToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setMsg(flash.take()), 0);
    return () => clearTimeout(t);
  }, []);
  return <Toast message={msg} onDone={() => setMsg(null)} />;
}
