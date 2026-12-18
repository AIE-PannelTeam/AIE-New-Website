import type { Branch } from "./admission";
import styles from "./Admission.module.css";

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="13" ry="4" className={styles.pinShadow} />
      <g className={styles.pin}>
        <path d="M0 0c-4-13-20-20-20-37a20 20 0 0 1 40 0C20-20 4-13 0 0z" className={styles.mapInk} />
        <circle cx="0" cy="-37" r="8" className={styles.mapGold} />
      </g>
    </g>
  );
}

function Place({ x, y, children, anchor = "start" }: { x: number; y: number; children: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className={styles.mapLabel}>
      {children}
    </text>
  );
}

/**
 * A hand-drawn landmark map (not to scale) that needs nothing from Google. The
 * Malakpet one shows what is really around the institute: the landmarks in its
 * address and the metro station. A branch without an address gets plain streets.
 */
export function BranchSketch({ branch }: { branch: Branch }) {
  const landmarks = branch.slug === "malakpet" && branch.address?.includes("Sahifa Masjid") && branch.address.includes("SBI");
  return (
    <svg viewBox="0 0 608 210" preserveAspectRatio="xMidYMid slice" className={styles.sketch} aria-hidden="true">
      <rect width="608" height="210" className={styles.mapGround} />
      {landmarks ? (
        <>
          <path d="M470 220C480 150 530 130 520 70S560 10 560-10" className={styles.mapWater} />
          <g className={styles.mapBlock}>
            <rect x="20" y="76" width="92" height="50" rx="6" />
            <rect x="20" y="140" width="92" height="60" rx="6" />
            <rect x="126" y="140" width="76" height="60" rx="6" />
            <rect x="400" y="84" width="74" height="46" rx="6" />
            <rect x="388" y="144" width="66" height="56" rx="6" />
            <rect x="40" y="-10" width="150" height="34" rx="6" />
            <rect x="330" y="-10" width="120" height="30" rx="6" />
          </g>
          <path d="M-10 50H618" className={styles.mapRoad} strokeWidth="24" />
          <path d="M274 50C292 110 316 150 330 220" className={styles.mapRoad} strokeWidth="18" />
          <path d="M274 50V-10" className={styles.mapRoad} strokeWidth="18" />
          <circle cx="274" cy="50" r="17" className={styles.mapRoundabout} />
          {/* metro station */}
          <path d="M340 34H464" className={styles.mapMetro} />
          <circle cx="402" cy="34" r="7" className={styles.mapStation} />
          <Place x={402} y={20} anchor="middle">
            Malakpet Metro
          </Place>
          <Place x={138} y={55}>
            Chaderghat Road
          </Place>
          {/* opposite: the masjid */}
          <g transform="translate(336 92)">
            <path d="M0 30V16c0-9 8-13 14-20 6 7 14 11 14 20v14zM33 30V2l3-6 3 6v28z" className={styles.mapInk} />
          </g>
          <Place x={336} y={140}>
            Sahifa Masjid
          </Place>
          {/* beside: the bank */}
          <g transform="translate(232 150)">
            <path d="M0 10 16 0l16 10zM2 12h5v13H2zM13 12h5v13h-5zM25 12h5v13h-5zM0 27h32v4H0z" className={styles.mapInk} />
          </g>
          <Place x={248} y={196} anchor="middle">
            SBI Bank
          </Place>
          <Pin x={262} y={128} />
          <Place x={234} y={112} anchor="end">
            AIE
          </Place>
        </>
      ) : (
        <>
          <g className={styles.mapBlock}>
            <rect x="30" y="20" width="130" height="56" rx="6" />
            <rect x="190" y="-10" width="90" height="86" rx="6" />
            <rect x="390" y="24" width="120" height="52" rx="6" />
            <rect x="40" y="124" width="100" height="90" rx="6" />
            <rect x="170" y="124" width="112" height="60" rx="6" />
            <rect x="380" y="124" width="80" height="70" rx="6" />
            <rect x="490" y="124" width="100" height="50" rx="6" />
          </g>
          <path d="M-10 100H618" className={styles.mapRoad} strokeWidth="24" />
          <path d="M332 -10C332 60 350 140 330 220" className={styles.mapRoad} strokeWidth="20" />
          <Pin x={334} y={104} />
        </>
      )}
    </svg>
  );
}
