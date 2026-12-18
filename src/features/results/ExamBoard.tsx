"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { SplitFlap } from "@/components/motion/SplitFlap";
import { onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { STATUS_LABEL, changedExams, fmtDate, formatIst, type AieExam } from "./results";
import styles from "./Results.module.css";

const POLL_MS = 60_000;
const FIRST = 8;

/** "My score": up to the search card, cursor in the first field to fill. */
function goToSearch(e: MouseEvent<HTMLAnchorElement>) {
  const card = document.getElementById("my-result");
  if (!card) return;
  e.preventDefault();
  card.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "auto", block: "start" });
  card.querySelector<HTMLElement>("input:not([readonly]), [tabindex='-1']")?.focus({ preventScroll: true });
}

/**
 * Exams held at AIE as a departure board: name, class, date, status; never
 * marks. Letters flip once on first scroll-in. Every minute (tab visible) the
 * list is re-read; a new or changed row blinks 3 times and is announced.
 */
export function ExamBoard({ initial, updatedAt }: { initial: AieExam[]; updatedAt: string | null }) {
  const [exams, setExams] = useState(initial);
  const [updated, setUpdated] = useState(updatedAt);
  const [all, setAll] = useState(false);
  const [play, setPlay] = useState(0);
  const [blink, setBlink] = useState<Record<string, number>>({});
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const current = useRef(initial);

  useEffect(() => {
    const el = root.current;
    if (!el || !motionAllowed()) return;
    return onceInView(el, () => setPlay(1));
  }, []);

  useEffect(() => {
    let stopped = false;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/results/exams", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const j = (await res.json()) as { exams: AieExam[]; updatedAt: string | null };
        const changed = changedExams(current.current, j.exams);
        current.current = j.exams;
        setExams(j.exams);
        setUpdated(j.updatedAt);
        if (changed.length) {
          const now = Date.now();
          setBlink((b) => ({ ...b, ...Object.fromEntries(changed.map((c) => [c, now])) }));
          setAnnounce(
            j.exams
              .filter((e) => changed.includes(e.code))
              .map((e) => `${e.name}: ${STATUS_LABEL[e.status]}`)
              .join(". "),
          );
        }
      } catch {
        /* offline: keep what we have */
      }
    };
    const timer = window.setInterval(poll, POLL_MS);
    const onVisible = () => !document.hidden && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <section ref={root} className={styles.board} aria-label="Exams held at AIE">
      {exams.length === 0 ? (
        <p className={styles.boardEmpty}>
          <strong>No exam results announced yet.</strong>
          Exams held at AIE will be listed here, with their result status.
        </p>
      ) : (
        <>
          <div className={styles.boardHead} aria-hidden="true">
            <span>Exam</span>
            <span>Class</span>
            <span>Held on</span>
            <span>Status</span>
          </div>
          <ul role="list" className={styles.boardList}>
            {(all ? exams : exams.slice(0, FIRST)).map((e, i) => {
              const flip = Math.min(i, FIRST) * 45;
              const inner = (
                <>
                  <span className={styles.bName}>
                    <SplitFlap text={e.name} play={play} delay={flip} />
                  </span>
                  {e.audience && (
                    <span className={styles.bWhat}>
                      <SplitFlap text={e.audience} play={play} delay={flip + 40} />
                    </span>
                  )}
                  <time className={styles.bDate} dateTime={e.heldOn}>
                    {fmtDate(e.heldOn)}
                  </time>
                  <span className={styles.bStatus}>
                    <span className={styles.status} data-status={e.status}>
                      {e.status === "out" && <i className={styles.liveDot} aria-hidden="true" />}
                      {STATUS_LABEL[e.status]}
                    </span>
                  </span>
                  {e.status === "out" && (
                    <span className={styles.bGo}>
                      My score
                      <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">
                        <path d="M11 18V4M5 10l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </span>
                  )}
                </>
              );
              const row = { className: styles.row, "data-blink": blink[e.code] || undefined };
              return (
                <li key={e.code}>
                  {e.status === "out" ? (
                    <a href="#my-result" onClick={goToSearch} {...row} key={blink[e.code] ?? 0}>
                      {inner}
                    </a>
                  ) : (
                    <div {...row} key={blink[e.code] ?? 0}>
                      {inner}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {exams.length > FIRST && (
            <button type="button" className={styles.boardMore} aria-expanded={all} onClick={() => setAll((v) => !v)}>
              {all ? "Show fewer exams" : `Show all ${exams.length} exams`}
            </button>
          )}
          {updated && (
            <p className={styles.updated}>
              Last updated{" "}
              <time dateTime={updated} suppressHydrationWarning>
                {formatIst(updated)}
              </time>
            </p>
          )}
        </>
      )}
      <p className="visually-hidden" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
