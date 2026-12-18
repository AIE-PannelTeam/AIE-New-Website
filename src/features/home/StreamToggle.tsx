"use client";

import type { InterStream } from "@/lib/data/types";
import { useStage } from "./StageContext";
import styles from "./Hero.module.css";

const STREAMS: Array<{ id: InterStream; label: string }> = [
  { id: "mpc", label: "MPC" },
  { id: "mec-cec", label: "CEC" },
];

/** Shown only for "I'm in Intermediate": MPC goes via EAPCET, CEC stays on board coaching (id kept as "mec-cec" for old links). */
export function StreamToggle() {
  const { stage, stream, setStream } = useStage();
  if (stage !== "intermediate") return null;
  return (
    <div className={styles.streamRow}>
      <span id="stream-label" className={styles.streamLabel}>
        Your group:
      </span>
      <div role="radiogroup" aria-labelledby="stream-label" className={styles.toggle}>
        {STREAMS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={stream === s.id}
            className={styles.toggleBtn}
            onClick={() => setStream(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
