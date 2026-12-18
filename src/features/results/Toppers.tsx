"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { confettiFrom } from "@/components/motion/confetti";
import { initials } from "@/features/about/about";
import { onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { examsOf, podium, topperGroup, yearsOf, type Topper } from "./results";
import styles from "./Results.module.css";

const CONFETTI_KEY = "aie.results.confetti";

function Face({ t }: { t: Topper }) {
  return (
    <span className={styles.face}>
      {t.photoUrl ? (
        <Image src={t.photoUrl} alt="" fill sizes="120px" unoptimized className={styles.faceImg} />
      ) : (
        <span aria-hidden="true">{initials(t.name)}</span>
      )}
    </span>
  );
}

/** Podium entrance; put the returned ref on the podium. Rise: 3, then 2, then 1; photos drop in; confetti over rank 1 once per visit. */
function useRise(playKey: string, confetti: boolean) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el || !motionAllowed()) return;
    el.dataset.anim = "pending";
    let timer = 0;
    const stop = onceInView(el, () => {
      el.dataset.anim = "run";
      timer = window.setTimeout(() => {
        // "done" drops the animation, so rotating the phone or resizing never replays it
        el.dataset.anim = "done";
        const photo = el.querySelector("[data-rank='1']")?.firstElementChild;
        if (confetti && photo && !sessionStorage.getItem(CONFETTI_KEY)) {
          sessionStorage.setItem(CONFETTI_KEY, "1");
          confettiFrom(photo, 32);
        }
      }, 1250);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [playKey, confetti]);
  return stage;
}

/** No published toppers yet: the podium waits with empty places. No invented names or marks. */
function PodiumPending() {
  const stage = useRise("pending", false);
  return (
    <>
      <div ref={stage} className={styles.podium} aria-hidden="true">
        <div className={styles.podiumList}>
          {[2, 1, 3].map((rank) => (
            <div key={rank} className={styles.step} data-rank={rank}>
              <span className={styles.face} data-empty="">
                <svg viewBox="0 0 48 48" className={styles.faceIcon}>
                  <circle cx="24" cy="18" r="8" />
                  <path d="M8 42a16 14 0 0 1 32 0z" />
                </svg>
              </span>
              <div className={styles.block}>
                <span className={styles.rankNo}>{rank}</span>
              </div>
              <p className={styles.caption}>
                <span className={styles.tName}>To be announced</span>
              </p>
            </div>
          ))}
        </div>
      </div>
      <p className={styles.pendingNote}>Our toppers will appear here once the office has checked their marks and they have agreed to be shown.</p>
    </>
  );
}

/**
 * "AIE toppers": only published (verified + consented) rows reach this
 * component. Ranks 1-3 for the chosen year + exam make a podium; fewer make
 * simple cards; none at all shows the empty podium.
 */
export function Toppers({ toppers }: { toppers: Topper[] }) {
  if (toppers.length > 0) return <TopperGroups toppers={toppers} />;
  return (
    <section className={styles.toppers} aria-labelledby="toppers-title">
      <div className="container">
        <ToppersTitle />
        <PodiumPending />
      </div>
    </section>
  );
}

function ToppersTitle() {
  return (
    <div>
      <h2 id="toppers-title" className={styles.h2}>
        AIE toppers
      </h2>
      <p className={styles.lead}>Only verified marks, published with student permission.</p>
    </div>
  );
}

function TopperGroups({ toppers }: { toppers: Topper[] }) {
  const ids = useId();
  const years = yearsOf(toppers);
  const [year, setYear] = useState(years[0]!);
  const examsThisYear = examsOf(toppers.filter((t) => t.year === year));
  const [examPick, setExamPick] = useState(examsThisYear[0]!);
  const exam = examsThisYear.includes(examPick) ? examPick : examsThisYear[0]!;
  const group = topperGroup(toppers, year, exam);
  const p = podium(group);
  const stage = useRise(`${year}-${exam}`, true);

  return (
    <section className={styles.toppers} aria-labelledby="toppers-title">
      <div className="container">
        <div className={styles.toppersHead}>
          <ToppersTitle />

          {(years.length > 1 || examsThisYear.length > 1) && (
            <div className={styles.topperFilters}>
              {years.length > 1 && (
                <div className={styles.selectWrap}>
                  <label htmlFor={`${ids}-y`} className={styles.selLabel}>
                    Year
                  </label>
                  <select id={`${ids}-y`} className={styles.select} value={year} onChange={(e) => setYear(Number(e.target.value))}>
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {examsThisYear.length > 1 && (
                <div className={styles.selectWrap}>
                  <label htmlFor={`${ids}-e`} className={styles.selLabel}>
                    Exam
                  </label>
                  <select id={`${ids}-e`} className={styles.select} value={exam} onChange={(e) => setExamPick(e.target.value)}>
                    {examsThisYear.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {p ? (
          <div ref={stage} className={styles.podium} key={`${year}-${exam}`}>
            <ol className={styles.podiumList} aria-label={`${exam} ${year} toppers`}>
              {p.map((t) => (
                <li key={t.id} className={styles.step} data-rank={t.rank}>
                  <Face t={t} />
                  <div className={styles.block} aria-hidden="true">
                    <span className={styles.rankNo}>{t.rank}</span>
                  </div>
                  <p className={styles.caption}>
                    <span className="visually-hidden">Rank {t.rank}: </span>
                    <span className={styles.tName}>
                      {t.name} · {t.exam}
                    </span>
                    <span className={styles.tMarks}>{t.marks}</span>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <ol className={styles.topperCards} aria-label={`${exam} ${year} toppers`}>
            {group.map((t) => (
              <li key={t.id} className={styles.topperCard}>
                <Face t={t} />
                <div>
                  <p className={styles.tCardRank}>Rank {t.rank}</p>
                  <p className={styles.tCardName}>{t.name}</p>
                  <p className={styles.tCardMeta}>
                    {t.exam} · {t.marks}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
