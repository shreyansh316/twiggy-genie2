"use client";

import type { OrderStatus } from "@/lib/types";

/**
 * Small hand-drawn scenes that move with real progress.
 * Colours come from the 3-colour palette only (leaf, chilli, rice) plus line greys.
 * All motion lives in globals.css under "Doodles" and stops for reduced motion.
 */

/** Where the rider is on the road (0 = kitchen, 1 = your door). */
export function rideProgress(status: OrderStatus, minutesLeft: number, eta: number) {
  if (status === "DELIVERED") return 1;
  if (status !== "OUT_FOR_DELIVERY") return 0;
  // Out for delivery covers the last 40% of the ETA.
  const leg = Math.max(1, eta * 0.4);
  return Math.min(0.97, Math.max(0.04, 1 - minutesLeft / leg));
}

/** Kitchen → road → home, with a scooter that rides along as the order moves. */
export function DeliveryScene({
  status,
  minutesLeft,
  eta,
}: {
  status: OrderStatus;
  minutesLeft: number;
  eta: number;
}) {
  const p = rideProgress(status, minutesLeft, eta);
  const cooking = status === "ACCEPTED" || status === "PREPARING" || status === "PLACED";
  const riding = status === "OUT_FOR_DELIVERY";
  const done = status === "DELIVERED";
  const cancelled = status === "CANCELLED";
  // Road runs from x=70 to x=330 in the 400-wide drawing.
  const x = 70 + p * 230;

  return (
    <svg
      viewBox="0 0 400 92"
      className={`doodle w-full ${cancelled ? "opacity-40 grayscale" : ""}`}
      role="img"
      aria-label={
        done ? "Delivered to your door" : riding ? "Rider on the way" : cooking ? "Kitchen is cooking" : "Order cancelled"
      }
    >
      {/* ground */}
      <line x1="8" y1="78" x2="392" y2="78" stroke="var(--line-strong)" strokeWidth="1.5" strokeLinecap="round" />

      {/* kitchen */}
      <g transform="translate(14 30)">
        <rect x="0" y="14" width="46" height="34" rx="3" fill="var(--rice)" stroke="var(--leaf)" strokeWidth="2" />
        <path d="M-4 16 L23 0 L50 16" fill="none" stroke="var(--leaf)" strokeWidth="2" strokeLinejoin="round" />
        <rect x="32" y="2" width="7" height="10" fill="var(--leaf)" />
        <rect x="8" y="26" width="13" height="22" rx="1.5" fill="var(--leaf)" />
        <rect x="27" y="24" width="12" height="10" rx="1.5" fill="none" stroke="var(--leaf)" strokeWidth="1.6" />
        {cooking && (
          <g className="steam" stroke="var(--chilli)" strokeWidth="1.8" fill="none" strokeLinecap="round">
            <path d="M35 -2 q-4 -5 0 -10 q4 -5 0 -10" />
            <path d="M35 -2 q-4 -5 0 -10 q4 -5 0 -10" />
          </g>
        )}
      </g>

      {/* road */}
      <line
        x1="70"
        y1="70"
        x2="330"
        y2="70"
        stroke="var(--line-strong)"
        strokeWidth="2"
        strokeDasharray="6 7"
        strokeLinecap="round"
        className={riding ? "road-run" : ""}
      />
      {/* travelled part */}
      <line
        x1="70"
        y1="70"
        x2={x}
        y2="70"
        stroke="var(--leaf)"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="road-fill"
      />

      {/* home */}
      <g transform="translate(338 34)">
        <path d="M0 18 L24 0 L48 18" fill="none" stroke="var(--leaf)" strokeWidth="2" strokeLinejoin="round" />
        <rect x="5" y="16" width="38" height="28" rx="3" fill="var(--rice)" stroke="var(--leaf)" strokeWidth="2" />
        <rect x="19" y="28" width="10" height="16" rx="1.5" fill={done ? "var(--chilli)" : "var(--leaf)"} />
        {done && (
          <g className="pop-heart" transform="translate(24 -8)">
            <path
              d="M0 4 C-6 -3 -12 3 0 11 C12 3 6 -3 0 4Z"
              fill="var(--chilli)"
            />
          </g>
        )}
      </g>

      {/* rider: sits at the kitchen while cooking, rides the road, parks at home */}
      {!cancelled && (
        <g className="rider" style={{ transform: `translateX(${x - 70}px)` }}>
          <g transform="translate(52 44)" className={riding ? "rider-bob" : ""}>
            {/* delivery box */}
            <rect x="0" y="4" width="14" height="12" rx="2" fill="var(--chilli)" />
            {/* body + head */}
            <path d="M16 18 L22 6" stroke="var(--leaf)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="23.5" cy="3" r="4" fill="var(--leaf)" />
            {/* scooter */}
            <path d="M4 20 H26 L31 12" fill="none" stroke="var(--leaf)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <g className={riding ? "wheel-spin" : ""} style={{ transformOrigin: "6px 24px" }}>
              <circle cx="6" cy="24" r="4.5" fill="var(--rice)" stroke="var(--leaf)" strokeWidth="2" />
              <line x1="6" y1="20" x2="6" y2="28" stroke="var(--leaf)" strokeWidth="1.2" />
            </g>
            <g className={riding ? "wheel-spin" : ""} style={{ transformOrigin: "28px 24px" }}>
              <circle cx="28" cy="24" r="4.5" fill="var(--rice)" stroke="var(--leaf)" strokeWidth="2" />
              <line x1="28" y1="20" x2="28" y2="28" stroke="var(--leaf)" strokeWidth="1.2" />
            </g>
            {riding && (
              <g className="speed-lines" stroke="var(--line-strong)" strokeWidth="1.5" strokeLinecap="round">
                <line x1="-10" y1="10" x2="-4" y2="10" />
                <line x1="-14" y1="16" x2="-6" y2="16" />
              </g>
            )}
          </g>
        </g>
      )}
    </svg>
  );
}

/** A pot whose lid jiggles and steams: Genie at work. */
export function CookingPot({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="doodle shrink-0">
      <g className="steam-sm" stroke="var(--chilli)" strokeWidth="1.4" fill="none" strokeLinecap="round">
        <path d="M9 7 q-1.5 -2 0 -4" />
        <path d="M15 7 q-1.5 -2 0 -4" />
      </g>
      <g className="lid-jiggle">
        <path d="M5 11 H19" stroke="var(--leaf)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="9.2" r="1.3" fill="var(--leaf)" />
      </g>
      <path d="M5.5 12.5 H18.5 V17 a3 3 0 0 1 -3 3 H8.5 a3 3 0 0 1 -3 -3Z" fill="var(--leaf)" />
      <path d="M3 13.5 H5.5 M18.5 13.5 H21" stroke="var(--leaf)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
