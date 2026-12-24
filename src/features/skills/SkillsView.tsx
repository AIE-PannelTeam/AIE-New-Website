"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EnquirySheet } from "@/features/programs/EnquirySheet";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { waLink } from "@/lib/whatsapp";
import { BlueprintDrawing } from "./BlueprintDrawing";
import { Certificate } from "./Certificate";
import { Lanes } from "./Lanes";
import { courseTitle, LANES, skillPath, SKILLS_TITLE, type LaneKey, type SkillCourse, type SkillsData } from "./skills";
import { SyllabusSheet } from "./SyllabusSheet";
import styles from "./Skills.module.css";

const canTransition = () => motionAllowed() && typeof document.startViewTransition === "function";
const cardOf = (slug: string) => document.querySelector<HTMLElement>(`[data-course="${CSS.escape(slug)}"]`);
const slugFromPath = () => {
  const m = /^\/skills\/([a-z0-9-]+)\/?$/.exec(window.location.pathname);
  return m ? m[1]! : null;
};

type Join = { course: SkillCourse | null } | null;

/**
 * Skill Courses page below the header. `initial` = slug from /skills/{slug}
 * (sheet open in the server HTML). Opening a card pushes /skills/{slug};
 * Back, ×, Esc or the scrim close it again.
 */
export function SkillsView({
  data,
  initial,
  whatsapp,
  phone,
}: {
  data: SkillsData;
  initial: string | null;
  whatsapp: string | null;
  phone: string | null;
}) {
  const [open, setOpen] = useState<string | null>(initial);
  const [fallbackAnim, setFallbackAnim] = useState(false);
  const [lane, setLane] = useState<LaneKey>("civil");
  const [join, setJoin] = useState<Join>(null);
  const pushed = useRef(false);
  const course = open ? (data.courses.find((c) => c.slug === open) ?? null) : null;
  const laneInfo = LANES.find((l) => l.key === lane)!;

  // Back / forward: the URL decides whether the sheet is open.
  useEffect(() => {
    const onPop = () => {
      pushed.current = false;
      setOpen(slugFromPath());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Tab title follows the open course (first title comes from metadata).
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current && open === initial) return;
    touched.current = true;
    document.title = course ? courseTitle(course.name) : SKILLS_TITLE;
  }, [open, initial, course]);

  const openCourse = (slug: string, from: HTMLElement) => {
    window.history.pushState(null, "", skillPath(slug));
    pushed.current = true;
    if (canTransition()) {
      setFallbackAnim(false);
      from.style.viewTransitionName = "skill-sheet";
      document.startViewTransition(() => {
        from.style.viewTransitionName = "";
        flushSync(() => setOpen(slug));
      });
    } else {
      setFallbackAnim(motionAllowed());
      setOpen(slug);
    }
  };

  const closeSheet = useCallback(() => {
    const slug = open;
    const finish = () => {
      if (pushed.current) {
        pushed.current = false;
        window.history.back(); // popstate closes the sheet
      } else {
        window.history.replaceState(null, "", "/skills");
        setOpen(null);
      }
    };
    const card = slug ? cardOf(slug) : null;
    if (!card || !canTransition() || !pushed.current) {
      finish();
      return;
    }
    // Sheet shrinks back into its card.
    pushed.current = false;
    const t = document.startViewTransition(() => {
      flushSync(() => setOpen(null));
      card.style.viewTransitionName = "skill-sheet";
    });
    void t.finished.finally(() => {
      card.style.viewTransitionName = "";
      window.history.back();
    });
  }, [open]);

  const onVisible = useCallback((k: LaneKey) => setLane(k), []);

  const joinCourse = join?.course ?? null;
  const askHref = course ? waLink(whatsapp, `Hi AIE, I want to know about the ${course.name} course.`) : null;

  return (
    <div className={styles.page} data-route-line={laneInfo.line}>
      <section className={styles.hero} aria-labelledby="skills-title">
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <div className={styles.headline}>
              <h1 id="skills-title" className={styles.h1}>
                <span className={styles.h1a}>Drawn on paper.</span>
                <span className={styles.h1b}>Built by you.</span>
              </h1>
              {/* pencil outline drawn over the real text, then faded away (full motion only) */}
              <p className={`${styles.h1} ${styles.pencilCopy}`} aria-hidden="true">
                <span className={styles.h1a}>Drawn on paper.</span>
                <span className={styles.h1b}>Built by you.</span>
              </p>
            </div>
            <p className={styles.sub}>Offline job-skill courses for CSE, Civil and Mechanical students.</p>
          </div>
          <div className={styles.drawingWrap}>
            <BlueprintDrawing drawing={laneInfo.drawing} tag={laneInfo.tag} />
          </div>
        </div>
      </section>

      <div className={styles.lanesSection}>
        <div className="container">
          <Lanes courses={data.courses} onOpen={openCourse} onVisible={onVisible} />
        </div>
      </div>

      <Certificate note={data.certificateNote} photoUrl={data.projectPhotoUrl} onJoin={() => setJoin({ course: null })} />

      {course && (
        <SyllabusSheet
          course={course}
          waHref={askHref}
          phone={phone}
          onClose={closeSheet}
          onJoin={() => setJoin({ course })}
          fallbackAnim={fallbackAnim}
        />
      )}

      <EnquirySheet
        open={join !== null}
        channel="form"
        source="skills"
        title={joinCourse ? `Join this batch · ${joinCourse.name}` : "Join the next batch"}
        intro={
          joinCourse
            ? `Course: ${joinCourse.name}. Our team will call you with the batch date and timing.`
            : "Tell us how to reach you. Our team will call you with the next batch for your course."
        }
        payload={{
          subjects: [
            {
              id: null,
              name: joinCourse ? joinCourse.name : "Skill course: next batch",
              fee: null,
              unit: "full_course",
            },
          ],
          timing: "job_skill",
          sourcePage: joinCourse ? skillPath(joinCourse.slug) : "/skills",
        }}
        waHref={null}
        waAlt={waLink(whatsapp, joinCourse ? `Hi AIE, I want to join the ${joinCourse.name} course.` : "Hi AIE, I want to join the next skill-course batch.")}
        phone={phone}
        onClose={() => setJoin(null)}
      />
    </div>
  );
}
