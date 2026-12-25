"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";

export type GenieMood = "idle" | "thinking" | "streaming" | "done" | "error" | "wave";

/**
 * Genie, the mascot (from the user's character sheet): mint smoke body with a sky-blue
 * shadow, a smoky tail, coral turban with a pearl, sparkly navy eyes, blush and a red bow tie.
 *
 * Everything below the face is simulated, not keyframed:
 * - The body wanders and hops. Its outline is a ring of springs, so it wobbles like jelly,
 *   splats on landing and stretches on take-off.
 * - The tail is a verlet rope hanging from the body. It trails every move, drifts on a
 *   noisy "air current", curls one way or the other (or not at all) and its width flickers
 *   like smoke. Soft puffs peel off the tip.
 * The sim writes path data straight to the DOM (no React re-render per frame), pauses when
 * offscreen, and renders one settled still frame under reduced motion.
 */

const C = {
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

const TURBAN =
  "M22 42C18 25.5 32 14 50 14C68 14 82 25.5 78 42C71 37.6 61 35.6 50 35.6C39 35.6 29 37.6 22 42Z";
const TURBAN_BAND =
  "M22 42C29 37.6 39 35.6 50 35.6C61 35.6 71 37.6 78 42C77.6 44 77 45.6 76 47C69 43 60 41.2 50 41.2C40 41.2 31 43 24 47C23 45.6 22.4 44 22 42Z";

const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x + r * 0.22} ${y - r * 0.22} ${x + r} ${y}Q${x + r * 0.22} ${y + r * 0.22} ${x} ${y + r}Q${x - r * 0.22} ${y + r * 0.22} ${x - r} ${y}Q${x - r * 0.22} ${y - r * 0.22} ${x} ${y - r}Z`;

// ───────────────────────────── simulation ─────────────────────────────

type P = { x: number; y: number };
const N_BODY = 28;
const N_TAIL = 11;
const PIVOT = { x: 50, y: 92 }; // squash/tilt pivot (bottom of the body)
const ROOT = { x: 50, y: 86 }; // where the tail leaves the body (hidden under it)

/** Cheap smooth pseudo-noise in about [-1, 1]. */
const noise = (x: number) => Math.sin(x) * 0.6 + Math.sin(x * 2.31 + 1.7) * 0.3 + Math.sin(x * 5.13 + 0.4) * 0.1;

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** Closed Catmull-Rom spline through the points, as cubic Béziers. */
function closedPath(pts: P[]) {
  const n = pts.length;
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d + "Z";
}

/** Pear half-width at height v (0 = top under the turban, 1 = where the body flows into the tail). */
const PROFILE: [number, number][] = [[0, 7], [0.07, 17], [0.2, 23.5], [0.38, 26], [0.6, 27.5], [0.78, 24], [0.92, 16], [1, 9]];
function profile(v: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [v1, h1] = PROFILE[i];
    if (v <= v1) {
      const [v0, h0] = PROFILE[i - 1];
      return h0 + ((v - v0) / (v1 - v0)) * (h1 - h0);
    }
  }
  return PROFILE[PROFILE.length - 1][1];
}

type Mood = GenieMood;
const MOTION: Record<Mood, { hop: number; period: number; wander: number; sway: number; droop: number }> = {
  idle: { hop: 5, period: 1.35, wander: 5, sway: 3, droop: 0 },
  wave: { hop: 5, period: 1.35, wander: 4, sway: 3, droop: 0 },
  thinking: { hop: 2, period: 0.8, wander: 2.5, sway: 7, droop: 0 },
  streaming: { hop: 3, period: 0.55, wander: 2, sway: 2, droop: 0 },
  done: { hop: 11, period: 0.85, wander: 3, sway: 4, droop: 0 },
  error: { hop: 1.2, period: 2.2, wander: 1, sway: 1, droop: 3 },
};

class GenieSim {
  t = 0;
  hx = 0; hy = 0; vx = 0; vy = 0; ax = 0; ay = 0;
  sx = 1; sy = 1; tilt = 0;
  off = new Float64Array(N_BODY);
  offV = new Float64Array(N_BODY);
  tail: P[] = [];
  prev: P[] = [];
  puffs = [0, 1, 2].map((i) => ({ x: 64, y: 98, vx: 0, vy: 0, age: i / 3, r: 0, o: 0 }));
  seed: number;

  constructor(seed: number) {
    this.seed = seed;
    for (let j = 0; j < N_TAIL; j++) {
      const p = { x: ROOT.x + j * 0.6, y: ROOT.y + j * 3.4 };
      this.tail.push({ ...p });
      this.prev.push({ ...p });
    }
  }

  /** Body point i in local (pre-transform) coordinates: a pear profile, jelly offsets applied radially. */
  bodyPoint(i: number): P {
    const half = N_BODY / 2;
    const right = i < half;
    const v = right ? i / (half - 1) : 1 - (i - half) / (half - 1); // 0 = top, 1 = bottom
    const p = { x: 50 + (right ? 1 : -1) * profile(v), y: 29 + 63 * v };
    const r = 1 + this.off[i] / 26;
    return { x: 50 + (p.x - 50) * r, y: 62 + (p.y - 62) * r };
  }

  /** Local → world (the upper-body group transform). */
  toWorld(p: P): P {
    const dx = (p.x - PIVOT.x) * this.sx, dy = (p.y - PIVOT.y) * this.sy;
    const a = (this.tilt * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    return { x: PIVOT.x + dx * ca - dy * sa + this.hx, y: PIVOT.y + dx * sa + dy * ca + this.hy };
  }

  step(dt: number, mood: Mood, live: boolean) {
    const m = MOTION[mood];
    this.t += dt;
    const t = this.t + this.seed;

    // 1. Where the body wants to be: wander around + hop.
    const phase = (t / m.period) % 1;
    const hop = live ? -m.hop * Math.pow(Math.sin(Math.PI * phase), 0.85) : 0;
    const wx = live ? m.wander * (noise(t * 0.55) + 0.35 * Math.sin(t * 1.7)) : 0;
    const wy = live ? m.wander * 0.35 * noise(t * 0.4 + 3) : 0;
    const nx = wx, ny = hop + wy + m.droop;
    const nvx = (nx - this.hx) / dt, nvy = (ny - this.hy) / dt;
    this.ax = (nvx - this.vx) / dt;
    this.ay = (nvy - this.vy) / dt;
    this.vx = nvx; this.vy = nvy; this.hx = nx; this.hy = ny;

    // 2. Squash & stretch from vertical speed, lean into horizontal speed.
    const stretch = Math.max(-0.1, Math.min(0.1, -this.vy * 0.0035));
    this.sy += (1 + stretch - this.sy) * 0.35;
    this.sx += (1 - stretch * 0.7 - this.sx) * 0.35;
    const sway = live ? m.sway * Math.sin(t * (mood === "thinking" ? 2.2 : 0.9)) : 0;
    this.tilt += (sway + this.vx * 0.25 - this.tilt) * 0.15;

    // 3. Jelly outline: each rim point is a damped spring pushed by inertia.
    const axc = Math.max(-900, Math.min(900, this.ax)), ayc = Math.max(-900, Math.min(900, this.ay));
    for (let i = 0; i < N_BODY; i++) {
      const bp = this.bodyPoint(i);
      const rl = Math.hypot(bp.x - 50, bp.y - 62) || 1;
      const nxp = (bp.x - 50) / rl, nyp = (bp.y - 62) / rl;
      const inertia = -(axc * nxp + ayc * nyp) * 0.004; // material lags behind the acceleration
      const wobble = live ? 0.25 * Math.sin(t * 3.1 + i * 0.9) : 0;
      const acc = -170 * this.off[i] - 9 * this.offV[i] + inertia * 60 + wobble * 20;
      this.offV[i] += acc * dt;
      this.off[i] = Math.max(-3.2, Math.min(3.2, this.off[i] + this.offV[i] * dt));
    }

    // 4. Tail: a rope whose segments spring toward a living rest curve (straight, S-sway or curl,
    //    changing over time) while keeping momentum, so it trails every move and never locks into one shape.
    const root = this.toWorld(ROOT);
    this.tail[0] = root;
    this.prev[0] = { ...root };
    const curl = live ? 0.3 + 0.26 * noise(t * 0.33 + 11) : 0.3; // tip curl, strong to none
    const bend = live ? 0.14 * noise(t * 0.5 + 2) : 0.04; // S-bend in the upper half
    let ang = Math.PI / 2 - this.vx * 0.006 + (this.tilt * Math.PI) / 180; // hang down, lean away from motion
    for (let j = 1; j < N_TAIL; j++) {
      const k = j / (N_TAIL - 1);
      ang += k < 0.5 ? -bend : curl * Math.pow((k - 0.5) / 0.5, 1.2);
      ang += live ? 0.1 * noise(t * 3.2 + j * 1.7) : 0; // smoke flicker
      const L = 5.6 * (1 - k * 0.3);
      const a = this.tail[j - 1], p = this.tail[j], q = this.prev[j];
      const rest = { x: a.x + Math.cos(ang) * L, y: a.y + Math.sin(ang) * L };
      const vx = (p.x - q.x) * 0.82, vy = (p.y - q.y) * 0.82;
      this.prev[j] = { ...p };
      p.x += vx + (rest.x - p.x) * 0.2;
      p.y += vy + (rest.y - p.y) * 0.2;
      const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1;
      p.x = a.x + (dx / d) * L;
      p.y = a.y + (dy / d) * L;
    }

    // 5. Smoke puffs: born at the tip, drift off with the tail's motion, grow and fade.
    const tip = this.tail[N_TAIL - 1], pre = this.tail[N_TAIL - 2];
    for (const pf of this.puffs) {
      pf.age += dt / 2.2;
      if (pf.age >= 1) {
        pf.age -= 1;
        pf.x = tip.x; pf.y = tip.y;
        pf.vx = (tip.x - pre.x) * 2.2 + 3; pf.vy = (tip.y - pre.y) * 1.2 - 3;
      }
      pf.x += pf.vx * dt; pf.y += pf.vy * dt;
      pf.vy -= 2 * dt; // smoke rises
      pf.r = 1.6 + pf.age * 3.2;
      pf.o = live ? Math.sin(Math.PI * pf.age) * 0.7 : 0;
    }
  }

  bodyD() {
    const pts: P[] = [];
    for (let i = 0; i < N_BODY; i++) pts.push(this.bodyPoint(i));
    return closedPath(pts);
  }

  /** Tapered ribbon along the rope; `scale` < 1 makes the inner highlight strand. */
  tailD(scale: number, flicker: number) {
    const left: P[] = [], right: P[] = [];
    for (let j = 0; j < N_TAIL; j++) {
      const a = this.tail[Math.max(0, j - 1)], b = this.tail[Math.min(N_TAIL - 1, j + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const k = j / (N_TAIL - 1);
      const jitter = 1 + 0.14 * noise(flicker * 7 + j * 1.3);
      const w = (22 * Math.pow(1 - k, 0.85) + 0.8) * scale * jitter;
      const p = this.tail[j];
      left.push({ x: p.x + nx * w * 0.5, y: p.y + ny * w * 0.5 });
      right.push({ x: p.x - nx * w * 0.5, y: p.y - ny * w * 0.5 });
    }
    const tip = this.tail[N_TAIL - 1];
    return closedPath([...left, { x: tip.x, y: tip.y }, ...right.reverse()]);
  }
}

/** The settled still pose, used for the first render (and server markup). */
function settledSim() {
  const s = new GenieSim(0);
  for (let i = 0; i < 90; i++) s.step(1 / 60, "idle", false);
  return s;
}
const INITIAL = (() => {
  const s = settledSim();
  return { body: s.bodyD(), tail: s.tailD(1, 0), tailInner: s.tailD(0.38, 0) };
})();

// ───────────────────────────── component ─────────────────────────────

export function Genie({
  size = 40,
  mood = "idle",
  className = "",
  label,
}: {
  size?: number;
  mood?: GenieMood;
  /** kept for older call sites; the character reads on both light and dark backgrounds */
  tone?: "light" | "dark";
  className?: string;
  label?: string;
}) {
  const live = !(useReducedMotion() ?? false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const smokeId = `gsmoke-${uid}`;
  const softId = `gsoft-${uid}`;
  const smoky = live && size >= 48;
  const thinking = mood === "thinking";

  const svgRef = useRef<SVGSVGElement>(null);
  const upperRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGPathElement>(null);
  const shadowRef = useRef<SVGPathElement>(null);
  const tailRef = useRef<SVGPathElement>(null);
  const tailInnerRef = useRef<SVGPathElement>(null);
  const tailGroupRef = useRef<SVGGElement>(null);
  const puffRefs = useRef<(SVGCircleElement | null)[]>([]);
  const moodRef = useRef(mood);
  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  // Each Genie owns its sim, created on mount (the first paint uses the shared settled pose).
  const simRef = useRef<GenieSim | null>(null);

  useEffect(() => {
    const sim = (simRef.current ??= settledSim());
    sim.seed = (uid.length * 7.31) % 10; // de-sync multiple Genies on one page
    const draw = () => {
      upperRef.current?.setAttribute(
        "transform",
        `translate(${f(sim.hx)} ${f(sim.hy)}) rotate(${f(sim.tilt)} ${PIVOT.x} ${PIVOT.y}) translate(${PIVOT.x} ${PIVOT.y}) scale(${sim.sx.toFixed(3)} ${sim.sy.toFixed(3)}) translate(${-PIVOT.x} ${-PIVOT.y})`,
      );
      const bd = sim.bodyD();
      bodyRef.current?.setAttribute("d", bd);
      shadowRef.current?.setAttribute("d", bd);
      tailRef.current?.setAttribute("d", sim.tailD(1, sim.t));
      tailInnerRef.current?.setAttribute("d", sim.tailD(0.38, sim.t + 3));
      tailGroupRef.current?.setAttribute("opacity", (0.9 + 0.1 * noise(sim.t * 9)).toFixed(3));
      sim.puffs.forEach((pf, i) => {
        const el = puffRefs.current[i];
        if (!el) return;
        el.setAttribute("cx", f(pf.x));
        el.setAttribute("cy", f(pf.y));
        el.setAttribute("r", f(pf.r));
        el.setAttribute("opacity", pf.o.toFixed(2));
      });
    };

    if (!live) {
      draw();
      return;
    }

    let raf = 0;
    let last = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    });
    function tick(now: number) {
      if (!visible) {
        raf = 0;
        return;
      }
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
      last = now;
      sim.step(dt, moodRef.current, true);
      draw();
      raf = requestAnimationFrame(tick);
    }
    if (svgRef.current) io.observe(svgRef.current);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [live, uid]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 100 118"
      width={size}
      height={Math.round(size * 1.18)}
      className={`shrink-0 overflow-visible ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        {smoky && (
          <filter id={smokeId} x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" result="n">
              <animate attributeName="baseFrequency" values="0.05;0.07;0.05" dur="3.5s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        )}
        <filter id={softId} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.5" />
        </filter>
      </defs>

      {/* Smoke puffs off the tail tip */}
      {live && size >= 40 && (
        <g filter={`url(#${softId})`}>
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              ref={(el) => {
                puffRefs.current[i] = el;
              }}
              r="0"
              opacity="0"
              fill={i === 1 ? C.mint : C.sky}
            />
          ))}
        </g>
      )}

      {/* Tail: simulated rope, flickering width and opacity */}
      <g ref={tailGroupRef} filter={smoky ? `url(#${smokeId})` : undefined}>
        <path ref={tailRef} fill={C.sky} d={INITIAL.tail} />
        <path ref={tailInnerRef} fill={C.mint} opacity=".42" d={INITIAL.tailInner} />
      </g>

      {/* Thinking: thought puffs rising */}
      {thinking && live && (
        <g fill={C.mintHi}>
          {[0, 1, 2].map((i) => (
            <motion.circle
              key={i}
              cx={82 + i * 4}
              cy={34 - i * 7}
              r={2.2 + i * 1.1}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1, 1, 0.8] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25, times: [0, 0.25, 0.75, 1] }}
            />
          ))}
        </g>
      )}

      {/* Upper body: transform and outline driven by the sim */}
      <g ref={upperRef}>
        {/* Jelly body: sky shadow behind, mint on top, soft highlight */}
        <path ref={shadowRef} fill={C.sky} d={INITIAL.body} transform="translate(-2.4 2.6)" />
        <path ref={bodyRef} fill={C.mint} d={INITIAL.body} />
        <path fill={C.mintHi} opacity=".8" d="M58 34.4C64.6 36.4 69.4 41 70.4 47C67 42.6 62.6 39.6 57 38.4Z" />

        {/* Face */}
        <Face mood={mood} live={live} />

        {/* Bow tie */}
        <path fill={C.bow} d="M50 71.5L42.4 67.7C41 67.1 40 67.9 40 69.3V73.7C40 75.1 41 75.9 42.4 75.3Z" />
        <path fill={C.bow} d="M50 71.5L57.6 67.7C59 67.1 60 67.9 60 69.3V73.7C60 75.1 59 75.9 57.6 75.3Z" />
        <rect x="47.6" y="69.1" width="4.8" height="4.8" rx="1.6" fill={C.coralDeep} />

        {/* Arms: stubby mitts that strike a pose per mood */}
        <Arm side="left" mood={mood} live={live} />
        <Arm side="right" mood={mood} live={live} />

        {/* Turban, scaled to fit the head */}
        <g transform="translate(50 44) scale(0.8 0.8) translate(-50 -44)">
        <path fill={C.coral} d={TURBAN} />
        <g fill="none" stroke={C.coralDeep} strokeWidth="1.5" strokeLinecap="round" opacity=".7">
          <path d="M31 35.6C33 27 40 20.6 48 19" />
          <path d="M38.6 35.6C40.4 29 44.6 24.6 50 23" />
          <path d="M69 35.6C67 27 60 20.6 52 19" />
          <path d="M61.4 35.6C59.6 29 55.4 24.6 50 23" />
        </g>
        <path fill={C.coralHi} opacity=".7" d="M34 24.4C38 19.6 44 17.2 50 17.2C45.4 18.8 40.6 21.6 37.2 26.4Z" />
        <path fill={C.coralDeep} d={TURBAN_BAND} />
        <motion.path
          fill={C.coral}
          d="M44.6 17.6C43.6 12.2 46.6 8.6 50 8.6C53.4 8.6 56.4 12.2 55.4 17.6C53.6 16.6 46.4 16.6 44.6 17.6Z"
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={live ? { rotate: [-6, 6, -6] } : undefined}
          transition={{ duration: MOTION[mood].period * 2, repeat: Infinity, ease: "easeInOut" }}
        />
        <ellipse cx="50" cy="26" rx="3.6" ry="4.2" fill={C.pearl} />
        <ellipse cx="48.9" cy="24.6" rx="1" ry="1.3" fill="#fff" />
        </g>
      </g>
    </svg>
  );
}

// ───────────────────────────── arms & face ─────────────────────────────

/** Mirror an arm path drawn for the left side onto the right side. */
const mirror = (d: string) => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 === 0 ? String(Math.round((100 - parseFloat(n)) * 10) / 10) : n));
};

type ArmAnim = { d: string[]; duration: number; repeatDelay?: number; delay?: number };

/** Arm keyframes, drawn for the LEFT arm (shoulder at 23,63). The right arm mirrors them unless given. */
const ARM: Record<GenieMood, { left: ArmAnim; right?: ArmAnim }> = {
  idle: {
    left: { d: ["M23 63Q16 63 12 57", "M23 63Q15 66 11 62", "M23 63Q16 63 12 57"], duration: 2.6 },
    right: { d: ["M23 63Q15 66 11 62", "M23 63Q16 63 12 57", "M23 63Q15 66 11 62"], duration: 2.6 },
  },
  wave: {
    left: { d: ["M23 63Q16 63 12 57", "M23 63Q15 66 11 62", "M23 63Q16 63 12 57"], duration: 2.6 },
    right: { d: ["M23 63Q14 56 13 45", "M23 63Q12 58 7 48", "M23 63Q14 56 13 45", "M23 63Q12 58 7 48", "M23 63Q14 56 13 45"], duration: 1.1, repeatDelay: 1.2 },
  },
  thinking: {
    // left hand rests on the belly, right hand up to the chin
    left: { d: ["M23 63Q25 74 35 73", "M23 63Q25 73 34 74", "M23 63Q25 74 35 73"], duration: 2.4 },
    right: { d: ["M23 63Q24 73 40 67", "M23 63Q24 72 41 66", "M23 63Q24 73 40 67"], duration: 1.6 },
  },
  streaming: {
    // talking with its hands
    left: { d: ["M23 63Q15 62 13 54", "M23 63Q16 67 12 66", "M23 63Q15 62 13 54"], duration: 0.9 },
    right: { d: ["M23 63Q16 67 12 66", "M23 63Q15 62 13 54", "M23 63Q16 67 12 66"], duration: 0.9 },
  },
  done: {
    // celebrating: both arms up, pumping
    left: { d: ["M23 63Q17 52 18 41", "M23 63Q14 53 12 44", "M23 63Q17 52 18 41"], duration: 0.7 },
  },
  error: {
    // hands to cheeks
    left: { d: ["M23 63Q23 61 31 59", "M23 63Q23 62 31 60", "M23 63Q23 61 31 59"], duration: 1.4 },
  },
};

function Arm({ side, mood, live }: { side: "left" | "right"; mood: GenieMood; live: boolean }) {
  const spec = ARM[mood];
  const anim = side === "left" ? spec.left : (spec.right ?? spec.left);
  const ds = side === "left" ? anim.d : anim.d.map(mirror);
  const transition = live
    ? { duration: anim.duration, repeat: Infinity, ease: "easeInOut" as const, repeatDelay: anim.repeatDelay ?? 0 }
    : { duration: 0 };
  const target = live ? { d: ds } : { d: ds[0] };
  return (
    <g fill="none" strokeLinecap="round">
      <motion.path
        d={ds[0]}
        stroke={C.sky}
        strokeWidth="8.6"
        transform="translate(-0.6 1.5)"
        animate={target}
        transition={transition}
      />
      <motion.path d={ds[0]} stroke={C.mint} strokeWidth="7.4" animate={target} transition={transition} />
    </g>
  );
}

function Face({ mood, live }: { mood: GenieMood; live: boolean }) {
  const thinking = mood === "thinking";
  const happy = mood === "done";
  const worried = mood === "error";
  const talking = mood === "streaming";
  const idleish = mood === "idle" || mood === "wave";

  // Blinks for both eyes; on idle the right eye also throws a slow wink.
  const leftBlink = { scaleY: [1, 0.1, 1, 1, 0.1, 1, 1], times: [0, 0.03, 0.06, 0.4, 0.43, 0.46, 1] };
  const rightBlink = idleish
    ? {
        scaleY: [1, 0.1, 1, 1, 0.1, 1, 1, 0.1, 0.1, 1, 1],
        times: [0, 0.03, 0.06, 0.4, 0.43, 0.46, 0.7, 0.73, 0.84, 0.87, 1],
      }
    : leftBlink;
  const blink = (b: typeof leftBlink) =>
    live
      ? { animate: { scaleY: b.scaleY }, transition: { duration: 7, times: b.times, repeat: Infinity } }
      : {};
  const eye = (cx: number, b: typeof leftBlink) => (
    <motion.g style={{ transformBox: "fill-box", transformOrigin: "center" }} {...blink(b)}>
      <ellipse cx={cx} cy="52" rx="4.3" ry="5.2" fill={C.navy} />
      {!worried && (
        <g fill={C.pearl}>
          <path d={sparkle(cx + 0.6, 51.2, 2.4)} />
          <circle cx={cx - 1.6} cy="54.6" r=".9" />
        </g>
      )}
    </motion.g>
  );

  return (
    <g>
      {/* Eyes */}
      <motion.g animate={thinking ? { x: 1.8, y: -2.4 } : { x: 0, y: 0 }} transition={{ type: "spring", stiffness: 180, damping: 15 }}>
        {happy ? (
          <g fill="none" stroke={C.navy} strokeWidth="2.6" strokeLinecap="round">
            <path d="M37 52.5Q41 47 45 52.5" />
            <path d="M55 52.5Q59 47 63 52.5" />
          </g>
        ) : (
          <>
            {eye(41, leftBlink)}
            {eye(59, rightBlink)}
          </>
        )}
      </motion.g>

      {/* Brows only when they add feeling */}
      {(thinking || worried) && (
        <g fill="none" stroke={C.navy} strokeWidth="1.8" strokeLinecap="round">
          {thinking ? (
            <>
              <motion.path d="M36 44Q41 40.5 46 43" animate={live ? { y: [0, -1.2, 0] } : undefined} transition={{ duration: 1.6, repeat: Infinity }} />
              <path d="M54 45Q59 44.2 64 45" />
            </>
          ) : (
            <>
              <path d="M36.5 45.5Q41 44 45 42" />
              <path d="M63.5 45.5Q59 44 55 42" />
            </>
          )}
        </g>
      )}

      {/* Blush */}
      <ellipse cx="33.6" cy="58.6" rx={happy ? 4 : 3.4} ry={happy ? 2.6 : 2.2} fill={C.blush} opacity={happy ? 1 : 0.85} />
      <ellipse cx="66.4" cy="58.6" rx={happy ? 4 : 3.4} ry={happy ? 2.6 : 2.2} fill={C.blush} opacity={happy ? 1 : 0.85} />

      {/* Mouth */}
      {worried ? (
        <motion.ellipse
          cx="50"
          cy="61.6"
          rx="2.2"
          ry="2.6"
          fill={C.navy}
          animate={live ? { ry: [2.6, 3.1, 2.6] } : undefined}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      ) : thinking ? (
        <path d="M46.5 62.4Q50.5 60.6 54 62.2" fill="none" stroke={C.navy} strokeWidth="2" strokeLinecap="round" />
      ) : (
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }}
          animate={live && talking ? { scaleY: [0.45, 1, 0.6, 0.95, 0.45] } : { scaleY: happy ? 1.25 : 1, scaleX: happy ? 1.15 : 1 }}
          transition={talking ? { duration: 0.8, repeat: Infinity, ease: "easeInOut" } : { type: "spring", stiffness: 200, damping: 14 }}
        >
          <path fill={C.navy} d="M45 58.6C45 58.6 55 58.6 55 58.6C55 62.4 52.8 64.8 50 64.8C47.2 64.8 45 62.4 45 58.6Z" />
          <path fill={C.tongue} d="M47 62.8C48.4 61.6 51.6 61.6 53 62.8C52.2 64 51.2 64.6 50 64.6C48.8 64.6 47.8 64 47 62.8Z" />
        </motion.g>
      )}
    </g>
  );
}
