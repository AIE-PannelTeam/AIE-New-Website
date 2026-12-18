"use client";

import { useRef, useState, type CSSProperties } from "react";
import { confettiFrom } from "@/components/motion/confetti";
import { useLocalIds } from "@/hooks/useLocalIds";
import { STEPS_KEY, type CounsellingStep } from "./careers";
import styles from "./Careers.module.css";

/**
 * EAPCET counselling steps. Tapping a step ticks it (saved on this phone only)
 * and shows its 2-line tip if the office added one. The line fills up to the
 * last step done in order; finishing all seven fires confetti once.
 */
export function CounsellingTrack({ steps, counsellingUrl }: { steps: CounsellingStep[]; counsellingUrl: string | null }) {
  const [done, setDone] = useLocalIds(STEPS_KEY);
  const [active, setActive] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const doneSet = new Set(done);

  let reached = -1;
  while (reached + 1 < steps.length && doneSet.has(steps[reached + 1]!.id)) reached++;
  const fill = steps.length > 1 ? Math.max(0, reached) / (steps.length - 1) : 0;
  const allDone = steps.length > 0 && steps.every((s) => doneSet.has(s.id));

  const toggle = (s: CounsellingStep) => {
    const next = doneSet.has(s.id) ? done.filter((id) => id !== s.id) : [...done, s.id];
    setDone(next);
    setActive(s.id);
    const nowAll = steps.every((x) => next.includes(x.id));
    if (nowAll && !allDone) {
      const last = list.current?.querySelector(`[data-step="${steps[steps.length - 1]!.id}"]`);
      if (last) confettiFrom(last);
    }
  };

  const activeStep = steps.find((s) => s.id === active);
  const activeIndex = activeStep ? steps.indexOf(activeStep) : -1;

  return (
    <section className={styles.paperSection} aria-labelledby="counselling-title">
      <div className="container">
        <h2 id="counselling-title" className={styles.paperH2}>
          EAPCET counselling, step by step
        </h2>
        <p className={styles.paperSub}>Tick each step. Your progress is saved on this phone.</p>

        <div className={styles.steps} style={{ "--fill": fill, "--count": steps.length } as CSSProperties}>
          <i className={styles.stepsRail} aria-hidden="true">
            <i className={styles.stepsFill} />
          </i>
          <ol ref={list} className={styles.stepList}>
            {steps.map((s, i) => {
              const isDone = doneSet.has(s.id);
              return (
                <li key={s.id} className={styles.step}>
                  <button
                    type="button"
                    className={styles.stepBtn}
                    aria-pressed={isDone}
                    data-step={s.id}
                    onClick={() => toggle(s)}
                  >
                    <span className={styles.stepDot} data-done={isDone || undefined} aria-hidden="true">
                      {isDone ? (
                        <svg width="16" height="16" viewBox="0 0 16 16">
                          <path d="M3 8.5l3 3 7-7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className={styles.stepTitle}>
                      {s.title}
                      <span className="visually-hidden">{isDone ? ", done" : ", not done yet"}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <p className="visually-hidden" aria-live="polite">
          {done.length} of {steps.length} steps done.
        </p>

        {activeStep?.help && (
          <div key={activeStep.id} className={styles.stepHelp}>
            <p className="label">
              Step {activeIndex + 1} · {activeStep.title}
            </p>
            <p>{activeStep.help}</p>
          </div>
        )}

        <p className={styles.official}>
          Confirm dates on the official notification.
          {counsellingUrl && (
            <>
              {" "}
              <a href={counsellingUrl} target="_blank" rel="noopener noreferrer">
                Official counselling website
              </a>
            </>
          )}
          {done.length > 0 && (
            <button type="button" className={styles.textBtn} onClick={() => setDone([])}>
              Reset steps
            </button>
          )}
        </p>
      </div>
    </section>
  );
}
