"use client";

import { GenieAvatar } from "@/components/brand/GenieAvatar";

export type MarkState = "idle" | "thinking" | "streaming" | "done" | "error";

/** Chat avatar: Genie's round badge. Kept as a thin wrapper so existing call sites stay the same. */
export function GenieMark({
  size = 32,
  state = "idle",
  label,
  className = "",
}: {
  size?: number;
  state?: MarkState;
  variant?: "color" | "reversed";
  label?: string;
  className?: string;
}) {
  return <GenieAvatar size={size} mood={state} label={label} className={className} />;
}
