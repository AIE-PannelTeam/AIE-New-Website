import type { ReactNode } from "react";
import styles from "./StreamArt.module.css";

const TEETH = ((Math.PI * 48) / 16).toFixed(2);

/**
 * One small drawing per stream (by slug). Used on the step 1 tiles and, large,
 * on the ticket. Each makes one short move when its stream is chosen.
 */
const ART: Record<string, ReactNode> = {
  // school boards: things from a school bag
  ssc: (
    <g className={styles.lift}>
      <path d="M48 18C38 10 22 10 10 14v42c12-4 28-4 38 4 10-8 26-8 38-4V14C74 10 58 10 48 18z" className={styles.tint} />
      <path d="M48 18v42M20 27c7-1 12 0 18 3M20 39c7-1 12 0 18 3M76 27c-7-1-12 0-18 3M76 39c-7-1-12 0-18 3" className={styles.line} />
    </g>
  ),
  icse: (
    <>
      <path d="M30 67h36M48 58v9M66 10a32 32 0 0 1-6 48" className={styles.line} />
      <circle cx="42" cy="33" r="23" className={styles.tint} />
      <g className={styles.spin}>
        <circle cx="42" cy="33" r="23" fill="none" />
        <ellipse cx="42" cy="33" rx="10" ry="23" className={styles.line} />
        <path d="M19 33h46" className={styles.line} />
      </g>
    </>
  ),
  cbse: (
    <>
      <path d="M12 10v52h52z" className={styles.tint} />
      <path d="M24 38v12h12z" className={styles.ink} />
      <g className={styles.lift}>
        <path d="M68 8h14v38l-7 14-7-14z" className={styles.tint} />
        <path d="M68 18h14M68 46h14" className={styles.line} />
      </g>
    </>
  ),
  mpc: (
    <>
      <g className={styles.spin}>
        {[0, 60, 120].map((a) => (
          <ellipse key={a} cx="48" cy="36" rx="35" ry="12" className={styles.line} transform={`rotate(${a} 48 36)`} />
        ))}
      </g>
      <circle cx="48" cy="36" r="8" className={styles.tint} />
    </>
  ),
  mec: (
    <>
      <path d="M14 50h14v14H14zM64 32h14v32H64z" className={styles.tint} />
      <path d="M39 42h14v22H39z" className={styles.ink} />
      <path d="M12 38 36 24l16 5 30-20M69 8h14v14" pathLength={1} className={`${styles.line} ${styles.draw}`} />
    </>
  ),
  cec: (
    <>
      <path d="M22 32v24M39 32v24M57 32v24M74 32v24" className={styles.line} />
      <path d="M8 63h80" className={styles.line} />
      <path d="M48 8 86 28H10z" className={`${styles.tint} ${styles.lift}`} />
    </>
  ),
  // BiPC: a leaf (biology) beside a flask
  bipc: (
    <>
      <path d="M14 62C12 34 30 14 58 10c2 28-14 50-44 52z" className={`${styles.tint} ${styles.lift}`} />
      <path d="M14 62 46 26" pathLength={1} className={`${styles.line} ${styles.draw}`} />
      <path d="M66 26v16L56 62h32L78 42V26M62 26h20" className={styles.line} />
      <path d="M60 54h24" className={`${styles.line} ${styles.thin}`} />
    </>
  ),
  cse: (
    <>
      <path d="M8 10h80v52H8z" className={styles.tint} />
      <path d="M32 24 20 36l12 12M64 24l12 12-12 12M54 20 42 52" pathLength={1} className={`${styles.line} ${styles.draw}`} />
    </>
  ),
  civil: (
    <>
      <path d="M30 66V8M14 66h32M10 20h74M30 8 10 20M30 8l54 12" className={styles.line} />
      <g className={styles.swing}>
        <path d="M70 20v20" className={styles.line} />
        <path d="M60 40h20v14H60z" className={styles.tint} />
      </g>
    </>
  ),
  mechanical: (
    <g className={styles.spin}>
      <circle cx="48" cy="36" r="24" className={styles.teeth} strokeDasharray={`${TEETH} ${TEETH}`} />
      <circle cx="48" cy="36" r="20" className={styles.tint} />
      <circle cx="48" cy="36" r="6.5" className={styles.ink} />
    </g>
  ),
  eee: <path d="M55 4 24 41h20l-5 27 33-39H51z" className={`${styles.tint} ${styles.pop}`} />,
  ece: (
    <>
      <path d="M38 6v60M58 6v60M16 26h64M16 46h64" pathLength={1} className={`${styles.line} ${styles.draw}`} />
      <path d="M28 16h40v40H28z" className={styles.tint} />
      <path d="M41 29h14v14H41z" className={styles.ink} />
    </>
  ),
  ai: (
    <>
      <path
        d="M16 20 48 10M16 20l32 16M16 20l32 42M16 52l32 10M16 52l32-16M16 52l32-42M48 10l32 26M48 36h32M48 62l32-26"
        pathLength={1}
        className={`${styles.line} ${styles.thin} ${styles.draw}`}
      />
      {[
        [16, 20],
        [16, 52],
        [48, 10],
        [48, 36],
        [48, 62],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="7" className={styles.ink} />
      ))}
      <circle cx="80" cy="36" r="9" className={styles.tint} />
    </>
  ),
  // B.Sc Computer Science: a database
  "bsc-cs": (
    <>
      <path d="M22 14v44c0 6 12 10 26 10s26-4 26-10V14" className={styles.tint} />
      <ellipse cx="48" cy="14" rx="26" ry="9" className={styles.tint} />
      <path d="M22 29c0 6 12 10 26 10s26-4 26-10M22 44c0 6 12 10 26 10s26-4 26-10" pathLength={1} className={`${styles.line} ${styles.draw}`} />
    </>
  ),
};

/** Degree courses use the drawing of the nearest stream. */
const ALIAS: Record<string, string> = { bca: "cse", "bsc-ds": "mec", "bsc-aiml": "ai", "bcom-computers": "cec" };

/** A stream the office adds later gets the open book until it has its own drawing. */
export function StreamArt({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg viewBox="0 0 96 72" className={[styles.art, className].filter(Boolean).join(" ")} aria-hidden="true">
      {ART[slug] ?? ART[ALIAS[slug] ?? ""] ?? ART.ssc}
    </svg>
  );
}
