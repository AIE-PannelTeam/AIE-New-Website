"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import styles from "./Skills.module.css";
import { STORAGE_IMAGE } from "@/lib/images";

const MAX_TILT = 8;

/**
 * "Leave with proof" card. The certificate is a clearly-marked SAMPLE. It
 * tilts with the mouse (±8°, desktop only) and a shine sweeps across once
 * when it scrolls into view (touch devices get the shine only).
 */
export function Certificate({
  note,
  photoUrl,
  onJoin,
}: {
  note: string | null;
  photoUrl: string | null;
  onJoin: () => void;
}) {
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = card.current;
    if (!el || !motionAllowed()) return;
    const stopShine = onceInView(el, () => el.setAttribute("data-shine", ""));
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return stopShine;

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--ry", `${(x * 2 * MAX_TILT).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * 2 * MAX_TILT).toFixed(2)}deg`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };
    const zone = el.parentElement!;
    zone.addEventListener("pointermove", onMove);
    zone.addEventListener("pointerleave", onLeave);
    return () => {
      stopShine();
      cancelAnimationFrame(frame);
      zone.removeEventListener("pointermove", onMove);
      zone.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section className={styles.proofSection} aria-labelledby="proof-title">
      <div className="container">
        <div className={styles.proof}>
          <div className={styles.proofText}>
            <h2 id="proof-title" className={styles.proofTitle}>
              Leave with proof,
              <br />
              not just attendance.
            </h2>
            {note && <p className={styles.proofNote}>{note}</p>}
            <Button variant="brand" size="lg" onClick={onJoin}>
              Join the next batch
            </Button>
          </div>

          <div className={styles.certZone}>
            <div ref={card} className={styles.cert} role="img" aria-label="Sample of the AIE course certificate">
              <p className={`label ${styles.certKicker}`}>Certificate</p>
              <p className={styles.certName}>Student Name</p>
              <p className={styles.certLine}>has completed a job-skill course at Ahmed&apos;s Institute of Excellence</p>
              <span className={styles.certSample} aria-hidden="true">
                Sample
              </span>
              <span className={styles.certShine} aria-hidden="true" />
            </div>
          </div>

          {photoUrl && (
            <div className={styles.photo}>
              <Image src={photoUrl} alt="Student project work at AIE" fill sizes="(min-width: 1200px) 300px, 90vw" {...STORAGE_IMAGE} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
