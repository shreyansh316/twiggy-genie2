"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import type { GenieMood } from "@/components/brand/Genie";

/**
 * Chat avatar: a circle badge (like the round badges on the character sheet).
 * The turban covers the top half, Genie's pear-shaped head and shoulders fill the rest in mint,
 * with the bow tie peeking at the bottom edge. The face reacts to the chat state.
 */
const C = {
  ring: "#FCE3CF",
  mint: "#BFE6D4",
  mintHi: "#D9F2E6",
  sky: "#A7D3EC",
  coral: "#F07A50",
  coralDeep: "#D9543C",
  coralHi: "#F6A07C",
  pearl: "#FFF8F0",
  navy: "#1E2A45",
  blush: "#F4A3A0",
  tongue: "#F07A78",
  bow: "#D9473A",
};

export function GenieAvatar({
  size = 32,
  mood = "idle",
  className = "",
  label,
}: {
  size?: number;
  mood?: GenieMood;
  className?: string;
  label?: string;
}) {
  const live = !(useReducedMotion() ?? false);
  const clip = `gav-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const thinking = mood === "thinking";
  const talking = mood === "streaming";
  const happy = mood === "done";
  const worried = mood === "error";

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" fill={C.ring} />

        {/* Pear head & shoulders, with a sky shadow; bobs gently while thinking/talking */}
        <motion.g
          animate={live && (thinking || talking) ? { y: [0, -1.2, 0] } : { y: 0 }}
          transition={{ duration: talking ? 0.6 : 1.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            fill={C.sky}
            d="M10 32C10 22 19.5 16 32 16C44.5 16 54 22 54 32C54 40 55 45 59 50C62 54 63 60 63 66H1C1 60 2 54 5 50C9 45 10 40 10 32Z"
            transform="translate(-1.6 1.8)"
          />
          <path
            fill={C.mint}
            d="M10 32C10 22 19.5 16 32 16C44.5 16 54 22 54 32C54 40 55 45 59 50C62 54 63 60 63 66H1C1 60 2 54 5 50C9 45 10 40 10 32Z"
          />
          <path fill={C.mintHi} opacity=".7" d="M41 24C45 25.6 47.6 28.6 48.2 32.4C46 29.6 43.6 27.6 40.2 26.6Z" />

          {/* Eyes */}
          <motion.g animate={thinking ? { x: 1.4, y: -1.8 } : { x: 0, y: 0 }} transition={{ type: "spring", stiffness: 180, damping: 15 }}>
            {happy ? (
              <g fill="none" stroke={C.navy} strokeWidth="2.2" strokeLinecap="round">
                <path d="M21.5 38.5Q25 34 28.5 38.5" />
                <path d="M35.5 38.5Q39 34 42.5 38.5" />
              </g>
            ) : (
              <motion.g
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
                animate={live ? { scaleY: [1, 0.1, 1, 1] } : undefined}
                transition={{ duration: 4.2, times: [0, 0.03, 0.06, 1], repeat: Infinity }}
              >
                <ellipse cx="25" cy="38" rx="3.6" ry="4.4" fill={C.navy} />
                <ellipse cx="39" cy="38" rx="3.6" ry="4.4" fill={C.navy} />
                {!worried && (
                  <g fill={C.pearl}>
                    <circle cx="26.2" cy="36.6" r="1.4" />
                    <circle cx="40.2" cy="36.6" r="1.4" />
                    <circle cx="23.8" cy="40" r=".7" />
                    <circle cx="37.8" cy="40" r=".7" />
                  </g>
                )}
              </motion.g>
            )}
          </motion.g>
          <ellipse cx="18.6" cy="44" rx="3" ry="1.9" fill={C.blush} opacity=".9" />
          <ellipse cx="45.4" cy="44" rx="3" ry="1.9" fill={C.blush} opacity=".9" />

          {/* Mouth */}
          {worried ? (
            <ellipse cx="32" cy="46.4" rx="1.8" ry="2.1" fill={C.navy} />
          ) : thinking ? (
            <path d="M29 46.6Q32.4 45 35 46.4" fill="none" stroke={C.navy} strokeWidth="1.7" strokeLinecap="round" />
          ) : (
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }}
              animate={live && talking ? { scaleY: [0.45, 1, 0.6, 0.95, 0.45] } : { scaleY: happy ? 1.2 : 1 }}
              transition={talking ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
            >
              <path fill={C.navy} d="M28 44.4H36C36 47.4 34.3 49.4 32 49.4C29.7 49.4 28 47.4 28 44.4Z" />
              <path fill={C.tongue} d="M29.7 47.8C30.8 46.9 33.2 46.9 34.3 47.8C33.7 48.8 32.9 49.2 32 49.2C31.1 49.2 30.3 48.8 29.7 47.8Z" />
            </motion.g>
          )}

          {/* Bow tie peeking at the bottom */}
          <path fill={C.bow} d="M32 57.5L25.6 54.4C24.5 53.9 23.6 54.5 23.6 55.7V59.3C23.6 60.5 24.5 61.1 25.6 60.6Z" />
          <path fill={C.bow} d="M32 57.5L38.4 54.4C39.5 53.9 40.4 54.5 40.4 55.7V59.3C40.4 60.5 39.5 61.1 38.4 60.6Z" />
          <rect x="30" y="55.5" width="4" height="4" rx="1.3" fill={C.coralDeep} />

          {/* Turban, sized to sit on the head (a little overhang, not a sombrero) */}
          <g transform="translate(32 30) scale(0.82) translate(-32 -30)">
            <path fill={C.coral} d="M2 30C0 13 14 2 32 2C50 2 64 13 62 30C54 26 44 24.4 32 24.4C20 24.4 10 26 2 30Z" />
            <g fill="none" stroke={C.coralDeep} strokeWidth="1.4" strokeLinecap="round" opacity=".65">
              <path d="M11 25C13 16 21 9.4 30 8" />
              <path d="M20 24.4C21.6 18 26 13.4 32 12" />
              <path d="M53 25C51 16 43 9.4 34 8" />
              <path d="M44 24.4C42.4 18 38 13.4 32 12" />
            </g>
            <path fill={C.coralHi} opacity=".7" d="M15 13C19.6 8.4 25.6 5.8 32 5.6C27 7.4 22 10.2 18.4 14.8Z" />
            <path fill={C.coralDeep} d="M2 30C10 26 20 24.4 32 24.4C44 24.4 54 26 62 30C61.6 32 61 33.4 60.2 34.6C52.4 30.8 43 29.4 32 29.4C21 29.4 11.6 30.8 3.8 34.6C3 33.4 2.4 32 2 30Z" />
            <ellipse cx="32" cy="15.5" rx="3.3" ry="3.9" fill={C.pearl} />
            <ellipse cx="31" cy="14.2" rx=".9" ry="1.2" fill="#fff" />
          </g>
        </motion.g>
      </g>
    </svg>
  );
}
