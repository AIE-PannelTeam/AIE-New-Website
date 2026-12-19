"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { confettiFrom } from "@/components/motion/confetti";
import { initials } from "@/features/about/about";
import { onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import {
  examsOf,
  filterToppers,
  isTopperCourse,
  podium,
  TOPPER_COURSE_META,
  TOPPER_COURSES,
  topperGroup,
  yearsOf,
  type Topper,
  type TopperBranches,
  type TopperCourse,
} from "./results";
import styles from "./Results.module.css";
import { STORAGE_IMAGE } from "@/lib/images";

const CONFETTI_KEY = "aie.results.confetti";

function Face({ t }: { t: Topper }) {
  return (
    <span className={styles.face}>
      {t.photoUrl ? (
        <Image src={t.photoUrl} alt="" fill sizes="120px" {...STORAGE_IMAGE} className={styles.faceImg} />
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

/** No published toppers (for this course / branch) yet: the podium waits with empty places. No invented names or marks. */
function PodiumPending({ note }: { note: string }) {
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
      <p className={styles.pendingNote}>{note}</p>
    </>
  );
}

/** A labelled dropdown in the filter row beside the heading. */
function Pick({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: Array<[value: string, text: string]> }) {
  return (
    <div className={styles.selectWrap}>
      <label htmlFor={id} className={styles.selLabel}>
        {label}
      </label>
      <select id={id} className={styles.select} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * "AIE toppers": only published (verified + consented) rows reach this
 * component. Filter by course (Diploma, Intermediate, ECET, EAPCET) and its
 * branch (the site's own streams); then year and exam when there is a choice.
 * Ranks 1-3 of one exam make a podium; otherwise simple cards; none shows the
 * empty podium.
 */
export function Toppers({ toppers, branches }: { toppers: Topper[]; branches: TopperBranches }) {
  const ids = useId();
  const [course, setCourse] = useState<TopperCourse>(() => TOPPER_COURSES.find((c) => toppers.some((t) => t.course === c)) ?? TOPPER_COURSES[0]);
  const [branch, setBranch] = useState("all");
  const [yearPick, setYearPick] = useState<number | null>(null);
  const [examPick, setExamPick] = useState("");

  const courseBranches = branches[course];
  const branchName = (slug: string | null) => courseBranches.find((b) => b.slug === slug)?.name ?? null;
  const label = branch === "all" ? TOPPER_COURSE_META[course].label : `${TOPPER_COURSE_META[course].label} · ${branchName(branch) ?? branch}`;

  const list = filterToppers(toppers, course, branch);
  const years = yearsOf(list);
  const year = yearPick !== null && years.includes(yearPick) ? yearPick : years[0];
  const examsThisYear = year === undefined ? [] : examsOf(list.filter((t) => t.year === year));
  const exam = examsThisYear.includes(examPick) ? examPick : examsThisYear[0];
  const group = year !== undefined && exam ? topperGroup(list, year, exam) : [];
  const p = podium(group);
  const stage = useRise(`${course}-${branch}-${year}-${exam}`, true);

  return (
    <section className={styles.toppers} aria-labelledby="toppers-title">
      <div className="container">
        <div className={styles.toppersHead}>
          <div>
            <h2 id="toppers-title" className={styles.h2}>
              AIE toppers
            </h2>
            <p className={styles.lead}>Only verified marks, published with student permission.</p>
          </div>

          <div className={styles.topperFilters} role="group" aria-label="Filter toppers">
            <Pick
              id={`${ids}-c`}
              label="Course"
              value={course}
              onChange={(v) => {
                if (!isTopperCourse(v)) return;
                setCourse(v);
                setBranch("all");
              }}
              options={TOPPER_COURSES.map((c) => [c, TOPPER_COURSE_META[c].label])}
            />
            {courseBranches.length > 0 && (
              <Pick
                id={`${ids}-b`}
                label="Branch"
                value={branch}
                onChange={setBranch}
                options={[["all", "All branches"], ...courseBranches.map((b): [string, string] => [b.slug, b.name])]}
              />
            )}
            {years.length > 1 && year !== undefined && (
              <Pick id={`${ids}-y`} label="Year" value={String(year)} onChange={(v) => setYearPick(Number(v))} options={years.map((y) => [String(y), String(y)])} />
            )}
            {examsThisYear.length > 1 && exam && (
              <Pick id={`${ids}-e`} label="Exam" value={exam} onChange={setExamPick} options={examsThisYear.map((x) => [x, x])} />
            )}
          </div>
        </div>

        <p className="visually-hidden" aria-live="polite">
          {list.length > 0 ? `Showing ${label} toppers` : `No ${label} toppers yet`}
        </p>

        {list.length === 0 || year === undefined || !exam ? (
          <PodiumPending
            note={
              toppers.length === 0
                ? "Our toppers will appear here once the office has checked their marks and they have agreed to be shown."
                : `No ${label} toppers yet. Pick another course or branch.`
            }
          />
        ) : p ? (
          <div ref={stage} className={styles.podium} key={`${course}-${branch}-${year}-${exam}`}>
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
                  <p className={styles.tCardMeta}>{[t.exam, branch === "all" ? branchName(t.branch) : null, t.marks].filter(Boolean).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
