"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import type { Drawing } from "./skills";
import styles from "./Skills.module.css";

/* ---------------------------------------------------------------- shapes (520 x 330 drawing) */

const plate = (y: number) => `M80 ${y} L260 ${y - 62} L440 ${y} L260 ${y + 62} Z`;

/** Five floor plates, bottom first, then the four vertical edges. */
const BUILDING = {
  strokes: [
    ...[262, 222, 182, 142, 102].map(plate),
    "M80 262 V102",
    "M260 324 V164",
    "M440 262 V102",
    "M260 200 V40",
  ],
  dot: { x: 260, y: 242 },
  leader: "M260 242 H470",
  labelAt: { x: 470, y: 234 },
};

const CODE = {
  strokes: [
    "M70 40 H450 V290 H70 Z", // window
    "M70 76 H450", // title bar
    "M92 58 h0.01 M112 58 h0.01 M132 58 h0.01", // three dots
    "M100 110 H250",
    "M124 140 H330",
    "M124 170 H290",
    "M148 200 H380",
    "M124 230 H260",
    "M100 260 H200",
  ],
  dot: { x: 330, y: 140 },
  leader: "M330 140 H470",
  labelAt: { x: 470, y: 132 },
};

function gear(cx: number, cy: number, ro: number, ri: number, teeth: number, phase = 0): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = phase + i * step;
    const corners = [
      [ri, a - step * 0.5],
      [ri, a - step * 0.22],
      [ro, a - step * 0.14],
      [ro, a + step * 0.14],
      [ri, a + step * 0.22],
    ] as const;
    for (const [r, t] of corners) pts.push(`${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
}

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`;

const GEARS = {
  strokes: [
    gear(200, 170, 110, 92, 14),
    circle(200, 170, 30),
    gear(358, 196, 64, 50, 9, 0.18),
    circle(358, 196, 18),
    "M200 170 L358 196",
  ],
  dot: { x: 358, y: 196 },
  leader: "M358 196 H470",
  labelAt: { x: 470, y: 188 },
};

const SHAPES: Record<Drawing, typeof BUILDING> = { building: BUILDING, code: CODE, gears: GEARS };

/* ---------------------------------------------------------------- component */

/** Resting state after the page-load draw: the first strokes (bottom 3 floors of the building) are inked, the rest still pencil. */
const REST = 0.4;
const LOAD_MS = 1200;

/**
 * Blueprint drawing for the hero. Every part has a faint dashed "pencil" copy;
 * the solid ink copy is drawn part by part from --p (0..1). On load it draws to
 * 40%; scrolling the hero (top -> bottom) inks the rest; at 100% the yellow dot
 * pops and its leader line draws. Changing lane erases the old drawing (250ms)
 * and draws the new one (600ms). Reduced motion / no JS: drawn in full.
 */
export function BlueprintDrawing({ drawing, tag }: { drawing: Drawing; tag: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [shown, setShown] = useState<{ drawing: Drawing; tag: string }>({ drawing, tag });
  const shape = SHAPES[shown.drawing];
  const n = shape.strokes.length;

  // Page-load draw + scroll-linked inking (motion allowed only).
  useEffect(() => {
    const el = svg.current;
    const hero = el?.closest("section");
    if (!el || !hero || !motionAllowed()) return;
    const start = performance.now();
    let frame = 0;
    let loadP = 0;

    const scrollP = () => {
      const r = hero.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    };
    const apply = () => {
      const p = Math.max(loadP, REST + (1 - REST) * scrollP());
      el.style.setProperty("--p", p.toFixed(4));
      el.toggleAttribute("data-done", p >= 0.999);
    };
    const loadTick = (t: number) => {
      const k = Math.min(1, (t - start) / LOAD_MS);
      loadP = REST * (1 - Math.pow(1 - k, 3));
      apply();
      if (k < 1) frame = requestAnimationFrame(loadTick);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };

    el.style.setProperty("--p", "0");
    frame = requestAnimationFrame(loadTick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Lane changed: erase what is drawn, swap, draw the new one.
  useEffect(() => {
    if (drawing === shown.drawing) return;
    const el = svg.current;
    if (!el || !motionAllowed()) {
      setShown({ drawing, tag });
      return;
    }
    const ink = Array.from(el.querySelectorAll<SVGPathElement>("[data-ink]"));
    const anims = ink.map((p) => p.animate([{}, { strokeDashoffset: 1 }], { duration: 250, easing: "ease-in", fill: "forwards" }));
    let cancelled = false;
    void Promise.all(anims.map((a) => a.finished.catch(() => undefined))).then(() => {
      if (cancelled) return;
      anims.forEach((a) => a.cancel());
      setShown({ drawing, tag });
    });
    return () => {
      cancelled = true;
    };
  }, [drawing, tag, shown.drawing]);

  // New drawing on screen: draw its ink from nothing up to where --p says.
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = svg.current;
    if (!el || !motionAllowed()) return;
    el.querySelectorAll<SVGPathElement>("[data-ink]").forEach((p, i) =>
      p.animate([{ strokeDashoffset: 1 }, {}], { duration: 600, delay: i * 25, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }),
    );
  }, [shown.drawing]);

  return (
    <svg ref={svg} viewBox="0 0 560 330" className={styles.drawing} role="img" aria-label={`Blueprint sketch: ${shown.tag}`}>
      <g className={styles.pencil}>
        {shape.strokes.map((d, i) => (
          <path key={`g${shown.drawing}${i}`} d={d} />
        ))}
      </g>
      <g className={styles.ink}>
        {shape.strokes.map((d, i) => (
          <path
            key={`i${shown.drawing}${i}`}
            data-ink
            d={d}
            pathLength={1}
            style={{ "--i": i, "--n": n } as CSSProperties}
          />
        ))}
      </g>
      <g className={styles.callout}>
        <path d={shape.leader} pathLength={1} className={styles.leader} />
        <circle cx={shape.dot.x} cy={shape.dot.y} r={6} className={styles.dot} />
        <text x={shape.labelAt.x} y={shape.labelAt.y} textAnchor="end" className={styles.calloutText}>
          {shown.tag}
        </text>
      </g>
    </svg>
  );
}
