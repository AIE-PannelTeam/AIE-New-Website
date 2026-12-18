import type { ReactNode } from "react";
import type { EventType } from "./events";
import styles from "./EventArt.module.css";

/** Petal angles for the celebration flower. */
const turn = (n: number) => Array.from({ length: n }, (_, i) => (360 / n) * i);

/** Gear teeth are a dashed ring: `teeth` equal dashes and gaps. */
const teeth = (r: number, n: number) => `${((Math.PI * r) / n).toFixed(2)} ${((Math.PI * r) / n).toFixed(2)}`;

function Gear({ x, y, r, n, back = false }: { x: number; y: number; r: number; n: number; back?: boolean }) {
  return (
    <g className={back ? styles.spinBack : styles.spin}>
      <circle cx={x} cy={y} r={r} className={styles.inkLine} strokeWidth={r * 0.36} strokeDasharray={teeth(r, n)} />
      <circle cx={x} cy={y} r={r * 0.86} className={styles.ink} />
      <circle cx={x} cy={y} r={r * 0.4} className={styles.paper} />
      <circle cx={x} cy={y - r * 0.62} r={r * 0.1} className={styles.paper} />
    </g>
  );
}

const ART: Record<EventType, ReactNode> = {
  workshop: (
    <>
      <Gear x={98} y={110} r={62} n={10} />
      <Gear x={187} y={184} r={38} n={7} back />
    </>
  ),
  seminar: (
    <>
      {[34, 62, 90, 118].map((r, i) => (
        <path key={r} d={`M${120 - r} 62a${r} ${r} 0 0 0 ${r * 2} 0`} className={`${styles.inkLine} ${styles.wave}`} strokeWidth="9" style={{ animationDelay: `${i * 180}ms` }} />
      ))}
      <circle cx="120" cy="62" r="17" className={styles.paper} />
      {[30, 75, 120, 165, 210].map((x) => (
        <path key={x} d={`M${x - 20} 226a20 20 0 0 1 40 0z`} className={styles.ink} />
      ))}
    </>
  ),
  guest_lecture: (
    <>
      <path d="M120 -10 30 226h180z" className={`${styles.paper} ${styles.swing}`} opacity="0.75" />
      <rect x="99" y="72" width="42" height="74" rx="21" className={styles.ink} />
      <path d="M84 116a36 36 0 0 0 72 0" className={styles.inkLine} strokeWidth="9" />
      <path d="M120 152v60M88 216h64" className={styles.inkLine} strokeWidth="9" strokeLinecap="round" />
    </>
  ),
  celebration: (
    <>
      <g className={styles.spin}>
        <circle cx="120" cy="118" r="98" fill="none" />
        {turn(12).map((a) => (
          <ellipse key={a} cx="120" cy="52" rx="13" ry="34" className={a % 60 === 0 ? styles.paper : styles.ink} transform={`rotate(${a} 120 118)`} />
        ))}
      </g>
      <g className={styles.spinBack}>
        {turn(8).map((a) => (
          <circle key={a} cx="120" cy="90" r="7" className={styles.ink} transform={`rotate(${a} 120 118)`} />
        ))}
      </g>
      <circle cx="120" cy="118" r="13" className={styles.paper} />
    </>
  ),
  competition: (
    <>
      <path d="M22 226v-58h66v58z" className={styles.ink} />
      <path d="M88 226V128h66v98z" className={styles.paper} />
      <path d="M154 226v-40h66v40z" className={styles.ink} />
      <path
        d="M121 22l14 29 32 5-23 22 5 32-28-15-28 15 5-32-23-22 32-5z"
        className={`${styles.ink} ${styles.bounce}`}
      />
    </>
  ),
  sports: (
    <>
      <path d="M0 226h240" className={styles.inkLine} strokeWidth="9" />
      <path d="M30 226a90 90 0 0 1 180 0" className={styles.paperLine} strokeWidth="6" strokeDasharray="4 13" strokeLinecap="round" />
      <g className={styles.arc}>
        <circle cx="120" cy="136" r="31" className={styles.ink} />
        <path d="M98 114q22 22 0 44M142 114q-22 22 0 44" className={styles.colourLine} strokeWidth="5" />
      </g>
    </>
  ),
  orientation: (
    <>
      <path d="M-10 60h88l52 52v130M250 44h-70l-50 68" className={styles.inkLine} strokeWidth="12" strokeLinejoin="round" />
      <path d="M-10 188h74l66-76h120" className={styles.paperLine} strokeWidth="12" strokeLinejoin="round" />
      {[
        [40, 60],
        [40, 188],
        [206, 44],
        [206, 112],
        [130, 196],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="11" className={styles.station} />
      ))}
      <circle cx="130" cy="112" r="24" className={`${styles.ink} ${styles.pulse}`} opacity="0.35" />
      <circle cx="130" cy="112" r="20" className={styles.ink} />
      <circle cx="130" cy="112" r="8" className={styles.paper} />
    </>
  ),
  other: (
    <>
      <rect x="36" y="52" width="112" height="132" rx="8" className={styles.ink} transform="rotate(-12 92 118)" />
      <rect x="88" y="60" width="112" height="132" rx="8" className={styles.paper} transform="rotate(8 144 126)" />
      <rect x="99" y="72" width="90" height="82" className={styles.ink} transform="rotate(8 144 126)" />
    </>
  ),
};

/** Flat poster drawing for one kind of event. Its colour comes from `color`; it only moves while a parent has data-play or is hovered. */
export function EventArt({ type, className }: { type: EventType; className?: string }) {
  return (
    <svg viewBox="0 0 240 226" preserveAspectRatio="xMidYMax slice" className={[styles.art, className].filter(Boolean).join(" ")} aria-hidden="true">
      {ART[type]}
    </svg>
  );
}
