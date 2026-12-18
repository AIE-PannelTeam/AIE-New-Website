import type { ReactNode } from "react";
import styles from "./LineArt.module.css";

export type LineColour = "school" | "inter" | "diploma" | "skill";

const ticks = Array.from({ length: 9 }, (_, i) => -80 + i * 20);

/** One drawing per line, on the line's own colour. Every loop ends exactly where it rests. */
const ART: Record<LineColour, ReactNode> = {
  // geometry: a compass arm draws the circle
  school: (
    <>
      <path d="M-26 210a84 84 0 0 1 168 0z" className={styles.ink} />
      {ticks.map((a) => (
        <path key={a} d="M58 140v-4" className={styles.paperLine} strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 58 210)`} />
      ))}
      <path d="M226 32 281.4 128H170.6z" className={styles.paper} />
      <circle cx="226" cy="96" r="64" className={styles.inkLine} strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
      <circle cx="226" cy="96" r="64" pathLength={1} transform="rotate(-50 226 96)" className={`${styles.inkLine} ${styles.circle}`} strokeWidth="9" />
      <g transform="rotate(40 226 96)">
        <g className={styles.arm}>
          <path d="M226 96V30" className={styles.inkLine} strokeWidth="7" strokeLinecap="round" />
          <path d="M226 34l-9-18V-8h18v24z" className={styles.paper} stroke="var(--c-brand-deep)" strokeWidth="5" strokeLinejoin="round" />
        </g>
      </g>
      <circle cx="226" cy="96" r="9" className={styles.ink} />
    </>
  ),
  // physics: electrons going round the nucleus
  inter: (
    <>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} 160 100)`}>
          <ellipse cx="160" cy="100" rx="96" ry="34" className={styles.inkLine} strokeWidth="8" />
          <ellipse cx="160" cy="100" rx="96" ry="34" pathLength={1} strokeDasharray="0 1" strokeLinecap="round" className={`${styles.paperLine} ${styles.electron}`} strokeWidth="24" />
        </g>
      ))}
      <circle cx="160" cy="100" r="19" className={styles.paper} />
      <circle cx="160" cy="100" r="8" className={styles.ink} />
    </>
  ),
  // structures: a train crosses the truss bridge
  diploma: (
    <>
      <path d="M0 182q20-10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" className={styles.paperLine} strokeWidth="6" />
      <g className={styles.train}>
        <path d="M98 94h106q22 0 30 32H98z" className={styles.paper} />
        <path d="M110 104h20v12h-20zM140 104h20v12h-20zM170 104h20v12h-20zM200 104h8q8 2 11 12h-19z" className={styles.ink} />
      </g>
      <path d="M-10 131h340" className={styles.inkLine} strokeWidth="11" />
      <path d="M22 131 66 56h188l44 75M66 56l47 75 47-75 47 75 47-75" className={styles.inkLine} strokeWidth="8" strokeLinejoin="round" />
      <path d="M58 136h16v70H58zM246 136h16v70h-16z" className={styles.ink} />
    </>
  ),
  // job skills: the code on the left builds the model on the right
  skill: (
    <>
      <rect x="34" y="28" width="252" height="150" rx="14" className={styles.paper} />
      <path d="M34 54V42a14 14 0 0 1 14-14h224a14 14 0 0 1 14 14v12z" className={styles.ink} />
      <path d="M50 41h.1M64 41h.1M78 41h.1" className={styles.colourLine} strokeWidth="8" strokeLinecap="round" />
      {[
        [52, 74, 58],
        [64, 92, 76],
        [64, 110, 48],
        [64, 128, 66],
        [52, 146, 36],
      ].map(([x, y, w], i) => (
        <rect key={y} x={x} y={y} width={w} height="9" rx="4.5" className={`${i % 2 ? styles.colour : styles.ink} ${styles.type}`} style={{ animationDelay: `${i * 220}ms` }} />
      ))}
      <path
        d="M216 76 256 98v44l-40 22-40-22V98zM176 98l40 22 40-22M216 120v44"
        pathLength={1}
        className={`${styles.inkLine} ${styles.model}`}
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </>
  ),
};

/** Phones crop the drawing to about a square: where to crop, or (Job Skills) fit it whole. */
const FIT: Partial<Record<LineColour, string>> = { school: "xMaxYMid slice", skill: "xMidYMid meet" };

export function LineArt({ line }: { line: LineColour }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio={FIT[line] ?? "xMidYMid slice"} className={styles.art} aria-hidden="true">
      {ART[line]}
    </svg>
  );
}
