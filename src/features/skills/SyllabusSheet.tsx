"use client";

import { useId, useRef, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";
import { formatPhone, telHref } from "@/lib/format";
import { courseMeta, formatDate, type SkillCourse } from "./skills";
import styles from "./Skills.module.css";

/**
 * Full-screen "paper" sheet with the course's syllabus. Empty fields are left
 * out; with no week list it says "Syllabus on request" and offers WhatsApp.
 * Close with ×, Esc or the browser's back button (the page handles the URL).
 */
export function SyllabusSheet({
  course,
  waHref,
  phone,
  onClose,
  onJoin,
  fallbackAnim,
}: {
  course: SkillCourse;
  waHref: string | null;
  phone: string | null;
  onClose: () => void;
  onJoin: () => void;
  /** play the scale + fade entrance (browsers without View Transitions) */
  fallbackAnim: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useScrollLock(true);
  useFocusTrap(panel, true, onClose);

  const b = course.nextBatch;
  const batchLine = b ? [b.date ? formatDate(b.date) : null, b.time, b.branch].filter(Boolean).join(" · ") : null;

  const ask = waHref ? (
    <Button href={waHref} variant="whatsapp" size="md">
      Ask on WhatsApp
    </Button>
  ) : phone ? (
    <Button href={telHref(phone)} variant="outline" size="md">
      Call {formatPhone(phone)}
    </Button>
  ) : null;

  return (
    <div className={styles.sheetRoot}>
      <div className={styles.sheetScrim} onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`${styles.sheet} ${fallbackAnim ? styles.sheetIn : ""}`}
        style={{ viewTransitionName: "skill-sheet" } as CSSProperties}
      >
        <div className={styles.sheetHead}>
          <div>
            <p className={`label ${styles.sheetKicker}`}>{course.department}</p>
            <h2 id={titleId} className={styles.sheetTitle}>
              {course.name}
            </h2>
            <p className={styles.sheetMeta}>{courseMeta(course)}</p>
          </div>
          <button type="button" className={styles.sheetClose} onClick={onClose}>
            <span className="visually-hidden">Close syllabus</span>
            <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className={styles.sheetBody}>
          <section aria-labelledby={`${titleId}-weeks`}>
            <h3 id={`${titleId}-weeks`} className={styles.sheetH3}>
              Week by week
            </h3>
            {course.weeks.length > 0 ? (
              <ol className={styles.weeks}>
                {course.weeks.map((w, i) => (
                  <li key={w.title + i} className={styles.week} style={{ "--i": i } as CSSProperties}>
                    <span className={`label ${styles.weekNo}`}>Week {i + 1}</span>
                    <span className={styles.weekTitle}>{w.title}</span>
                    {w.topics.length > 0 && <span className={styles.weekTopics}>{w.topics.join(" · ")}</span>}
                  </li>
                ))}
              </ol>
            ) : (
              <div className={styles.onRequest}>
                <p className={styles.onRequestTitle}>Syllabus on request</p>
                <p>Ask us and we&apos;ll send the week-by-week plan for {course.name}.</p>
                {ask}
              </div>
            )}
          </section>

          {(course.tools.length > 0 || course.eligibility || batchLine) && (
            <dl className={styles.facts}>
              {course.tools.length > 0 && (
                <div>
                  <dt className="label">Tools needed</dt>
                  <dd>{course.tools.join(", ")}</dd>
                </div>
              )}
              {course.eligibility && (
                <div>
                  <dt className="label">Who can join</dt>
                  <dd>{course.eligibility}</dd>
                </div>
              )}
              {batchLine && (
                <div>
                  <dt className="label">Next batch</dt>
                  <dd>{batchLine}</dd>
                </div>
              )}
            </dl>
          )}
        </div>

        <div className={styles.sheetActions}>
          <Button variant="brand" size="lg" onClick={onJoin}>
            Join this batch
          </Button>
          {course.weeks.length > 0 && ask}
        </div>
      </div>
    </div>
  );
}
