"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { isOnScreen, onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { StreamArt } from "@/features/programs/StreamArt";
import { courseMeta, daysRange, LANES, weekTicks, type Lane as LaneInfo, type LaneKey, type SkillCourse } from "./skills";
import styles from "./Skills.module.css";

const FROM: Record<LaneKey, string> = {
  cse: "translateX(-40px)",
  civil: "translateY(40px)",
  mech: "translateX(40px)",
};

/** One course card: a ruler with one tick per week, name, days and fee. Hover / focus lifts it and fills the ruler. */
function CourseCard({ course, onOpen }: { course: SkillCourse; onOpen: (slug: string, from: HTMLElement) => void }) {
  const weeks = course.weeks.length;
  const last = course.weeks[weeks - 1];
  return (
    <li className={styles.card} data-course={course.slug}>
      {course.days !== null && (
        <span className={styles.ruler} aria-hidden="true">
          {Array.from({ length: weekTicks(course.days) }, (_, i) => (
            <i key={i} style={{ "--i": i } as CSSProperties} />
          ))}
        </span>
      )}
      <h3 className={styles.cardName}>{course.name}</h3>
      <p className={styles.cardMeta}>{courseMeta(course)}</p>
      {weeks > 0 && last && (
        <p className={styles.cardFinal}>
          Week {weeks}: {last.title}
        </p>
      )}
      <button
        type="button"
        className={styles.cardBtn}
        aria-haspopup="dialog"
        aria-label={`View syllabus: ${course.name}`}
        onClick={(e) => onOpen(course.slug, e.currentTarget.closest("li")!)}
      >
        View syllabus <span aria-hidden="true">→</span>
      </button>
    </li>
  );
}

/** One lane: header line draws, then cards slide in from the lane's side (once, below the fold only). */
function Lane({
  lane,
  courses,
  onOpen,
  onVisible,
}: {
  lane: LaneInfo;
  courses: SkillCourse[];
  onOpen: (slug: string, from: HTMLElement) => void;
  onVisible: (key: LaneKey) => void;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    el.dataset.anim = "pending";
    return onceInView(el, () => {
      const line = el.querySelector<HTMLElement>("[data-rule]");
      line?.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
      el.querySelectorAll<HTMLElement>("[data-course]").forEach((c, i) =>
        c.animate([{ opacity: 0, transform: FROM[lane.key] }, { opacity: 1, transform: "none" }], {
          duration: 500,
          delay: 300 + i * 70,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        }),
      );
      delete el.dataset.anim;
    });
  }, [lane.key]);

  // Which lane is in the middle of the screen: the hero drawing follows it.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && onVisible(lane.key), {
      rootMargin: "-45% 0px -45% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [lane.key, onVisible]);

  if (courses.length === 0) return null;
  const id = `lane-${lane.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section ref={ref} className={styles.lane} aria-labelledby={id} style={{ "--lane": lane.colour } as CSSProperties}>
      <div className={styles.laneHead}>
        <span className={styles.laneArt} aria-hidden="true">
          <StreamArt slug={lane.art} />
        </span>
        <div>
          <h2 id={id} className={styles.laneTitle}>
            {lane.label}
          </h2>
          <p className={styles.laneSub}>
            {[`${courses.length} ${courses.length === 1 ? "course" : "courses"}`, daysRange(courses)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <i data-rule className={styles.laneRule} aria-hidden="true" />
      </div>
      <ul role="list" className={styles.cards}>
        {courses.map((c) => (
          <CourseCard key={c.slug} course={c} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

export function Lanes({
  courses,
  onOpen,
  onVisible,
}: {
  courses: SkillCourse[];
  onOpen: (slug: string, from: HTMLElement) => void;
  onVisible: (key: LaneKey) => void;
}) {
  const known = new Set(LANES.map((l) => l.department));
  const other = courses.filter((c) => !known.has(c.department));
  return (
    <div className={styles.lanes}>
      {LANES.map((lane) => (
        <Lane key={lane.key} lane={lane} courses={courses.filter((c) => c.department === lane.department)} onOpen={onOpen} onVisible={onVisible} />
      ))}
      {other.length > 0 && (
        <Lane
          lane={{ ...LANES[1]!, department: "Other", label: "More courses", art: "ssc" }}
          courses={other}
          onOpen={onOpen}
          onVisible={() => undefined}
        />
      )}
    </div>
  );
}
