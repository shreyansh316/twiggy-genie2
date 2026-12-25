"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Square } from "lucide-react";

export interface ComposerHandle {
  focus: () => void;
}

export const Composer = forwardRef<
  ComposerHandle,
  { onSend: (text: string) => void; onStop: () => void; streaming: boolean }
>(function Composer({ onSend, onStop, streaming }, ref) {
  const [value, setValue] = useState("");
  const ta = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({ focus: () => ta.current?.focus() }));

  // auto-grow 56 → 160px
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(160 - 16, Math.max(40, el.scrollHeight))}px`;
  }, [value]);

  const send = () => {
    const t = value.trim();
    if (!t || streaming) return;
    onSend(t);
    setValue("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="flex min-h-[68px] w-full items-center gap-3 px-4 py-3 md:px-8"
    >
      <label htmlFor="genie-input" className="sr-only">
        Message Genie
      </label>
      <textarea
        id="genie-input"
        ref={ta}
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        placeholder="Ask for anything, like 'spicy veg under ₹300'"
        className="max-h-36 min-h-10 flex-1 resize-none bg-transparent py-2 text-base leading-6 text-ink placeholder:text-muted focus:outline-none"
      />
      {streaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop Genie"
          className="press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-md)] border-[1.5px] border-leaf text-leaf hover:bg-leaf-50"
        >
          <Square size={14} strokeWidth={2} className="fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          aria-label="Send"
          disabled={!value.trim()}
          className="btn-g3 press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:!border-0"
        >
          <ArrowUp size={20} strokeWidth={2} />
        </button>
      )}
    </form>
  );
});
