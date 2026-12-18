"use client";

import { Button } from "@/components/ui/Button";
import { useBuilder } from "./BuilderContext";
import styles from "./Programs.module.css";

/** Closing band: the short way, for a student who cannot decide here. Carries the choice to the admission form. */
export function NotSure() {
  const { sel } = useBuilder();
  // the form asks for a class (8, 9, 10), not a board, so School carries nothing over; Degree is not on the form
  const q = new URLSearchParams({ level: sel.level, ...(sel.stream ? { stream: sel.stream } : {}) });
  const href =
    sel.level === "skill" ? "/admission?interest=skill" : sel.level === "school" || sel.level === "degree" ? "/admission" : `/admission?${q}`;
  return (
    <section className={styles.notSure} aria-labelledby="not-sure-title">
      <div className={`container ${styles.notSureRow}`}>
        <div>
          <h2 id="not-sure-title" className={styles.notSureTitle}>
            Not sure what to pick?
          </h2>
          <p className={styles.notSureText}>Finish one sentence on the admission page and the office will call you.</p>
        </div>
        <Button href={href} variant="brand" size="lg">
          Go to admission
        </Button>
      </div>
    </section>
  );
}
