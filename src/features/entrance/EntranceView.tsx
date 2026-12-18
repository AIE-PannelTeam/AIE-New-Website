"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { Button } from "@/components/ui/Button";
import { EnquirySheet } from "@/features/programs/EnquirySheet";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { waLink } from "@/lib/whatsapp";
import { Countdown } from "./Countdown";
import { DppCard } from "./DppCard";
import { ExamTrack } from "./ExamTrack";
import { EXAM_SLUGS, examPath, examTitle, isExamSlug, type EntranceData, type ExamSlug } from "./exams";
import { HeatMap } from "./HeatMap";
import styles from "./Entrance.module.css";

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

type Sheet = { kind: "demo" | "notify" } | null;

/**
 * The whole Entrance page below the header. Switching exam changes the URL
 * (/entrance/ecet) without a reload: countdown, question, heat map and fee
 * cross-fade together (View Transition; plain fade where unsupported) and the
 * scroll position stays where it is.
 */
export function EntranceView({
  data,
  initial,
  whatsapp,
  phone,
  portalUrl,
}: {
  data: EntranceData;
  initial: ExamSlug;
  whatsapp: string | null;
  phone: string | null;
  portalUrl: string;
}) {
  const [slug, setSlug] = useState<ExamSlug>(initial);
  const [fade, setFade] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const lastRect = useRef<DOMRect | null>(null);
  const exam = data.exams.find((e) => e.slug === slug) ?? data.exams[0]!;

  // Back / forward between exams.
  useEffect(() => {
    const onPop = () => {
      const s = window.location.pathname.split("/")[2];
      setSlug(isExamSlug(s) ? s : "eapcet");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Tab title follows the exam once the visitor switches (the first title comes from metadata).
  const switched = useRef(false);
  useEffect(() => {
    if (!switched.current && slug === initial) return;
    switched.current = true;
    document.title = examTitle(slug);
  }, [slug, initial]);

  // Selected-chip fill slides to the new chip (250ms, transform only).
  useLayoutEffect(() => {
    const ind = chipsRef.current?.querySelector<HTMLElement>('[aria-checked="true"] [data-ind]');
    if (!ind) return;
    const next = ind.getBoundingClientRect();
    const prev = lastRect.current;
    lastRect.current = next;
    if (!prev || !motionAllowed() || (prev.left === next.left && prev.top === next.top)) return;
    ind.animate(
      [
        { transformOrigin: "0 0", transform: `translate(${prev.left - next.left}px, ${prev.top - next.top}px) scaleX(${prev.width / next.width})` },
        { transformOrigin: "0 0", transform: "none" },
      ],
      { duration: 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [slug]);

  const choose = (next: ExamSlug, focus = false) => {
    if (focus) chipsRef.current?.querySelector<HTMLElement>(`[data-exam="${next}"]`)?.focus();
    if (next === slug) return;
    window.history.pushState(null, "", examPath(next));
    const apply = () => flushSync(() => setSlug(next));
    if (motionAllowed() && typeof document.startViewTransition === "function") {
      setFade(false);
      document.startViewTransition(apply);
    } else {
      setFade(motionAllowed());
      apply();
    }
  };

  const onChipKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!delta) return;
    e.preventDefault();
    choose(EXAM_SLUGS[(i + delta + EXAM_SLUGS.length) % EXAM_SLUGS.length]!, true);
  };

  // EnquirySheet sends enquiry_start {source: "entrance"} when it opens.
  const openSheet = (kind: "demo" | "notify") => setSheet({ kind });

  const notifyWa = waLink(whatsapp, `Hi AIE, please tell me when the ${exam.name} exam date is announced.`);
  const swap = fade ? styles.fadeIn : undefined;
  const examNames = data.exams.map((e) => e.name).join(" · ");

  return (
    <>
      <section className={styles.hero} aria-labelledby="entrance-title">
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroMain}>
            <div ref={chipsRef} role="radiogroup" aria-label="Choose your exam" className={styles.examChips}>
              {data.exams.map((e, i) => {
                const checked = e.slug === slug;
                return (
                  <button
                    key={e.slug}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    tabIndex={checked ? 0 : -1}
                    data-exam={e.slug}
                    className={styles.examChip}
                    onClick={() => choose(e.slug)}
                    onKeyDown={(ev) => onChipKey(ev, i)}
                  >
                    {checked && <span data-ind className={styles.examChipInd} aria-hidden="true" />}
                    <span className={styles.examChipText}>{e.name}</span>
                  </button>
                );
              })}
            </div>

            <h1 id="entrance-title" className={styles.h1}>
              <span className={styles.h1a}>Every day counts.</span>
              <span className={styles.h1b}>Literally.</span>
              <span className="visually-hidden"> {exam.name} coaching at AIE, Hyderabad.</span>
            </h1>

            <div key={`cd-${slug}`} className={`${styles.countdownWrap} ${swap ?? ""}`}>
              <Countdown
                date={exam.date}
                examName={exam.name}
                serverNow={data.renderedAt}
                whatsappHref={notifyWa}
                onNotify={() => openSheet("notify")}
              />
            </div>
          </div>

          <div key={`dpp-${slug}`} className={`${styles.heroSide} ${swap ?? ""}`}>
            <DppCard question={exam.question} examName={exam.name} examSlug={slug} portalUrl={portalUrl} />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="heat-title">
        <div className="container">
          <h2 id="heat-title" className={styles.h2}>
            Chapter heat map
          </h2>
          <p className={styles.sectionSub}>
            Bigger and brighter = study first.
            {!exam.chapters.some((c) => c.priority !== null) &&
              exam.chapters.length > 0 &&
              " Priorities will be added from AIE's weightage blueprint, so for now every chapter is shown the same."}
          </p>
          <div key={`heat-${slug}`} className={swap}>
            <HeatMap examName={exam.name} subjects={exam.subjects} chapters={exam.chapters} portalUrl={portalUrl} />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="track-title">
        <div className="container">
          <h2 id="track-title" className={styles.h2}>
            Your track to exam day
          </h2>
          <ExamTrack />
        </div>
      </section>

      <section className={styles.ctaSection} aria-labelledby="cta-title">
        <div className="container">
          <div key={`cta-${slug}`} className={`${styles.cta} ${swap ?? ""}`}>
            <div>
              <h2 id="cta-title" className={styles.ctaTitle}>
                {exam.fee !== null ? (
                  <>
                    Full course <span className={styles.rupee}>₹</span> {rupees.format(exam.fee)}
                  </>
                ) : (
                  <>Full course · Fee on request</>
                )}
              </h2>
              <p className={styles.ctaSub}>
                {examNames} batches{data.batchLine ? ` · ${data.batchLine}` : ""}
              </p>
            </div>
            <MagneticButton>
              <Button variant="brand" size="lg" onClick={() => openSheet("demo")}>
                Book a demo
              </Button>
            </MagneticButton>
          </div>
        </div>
      </section>

      <EnquirySheet
        open={sheet !== null}
        channel="form"
        source={sheet?.kind === "notify" ? "entrance_notify" : "entrance"}
        title={sheet?.kind === "notify" ? `Get notified: ${exam.name} date` : `Book a demo · ${exam.name}`}
        intro={
          sheet?.kind === "notify"
            ? `We'll call or WhatsApp you when the official ${exam.name} date is out.`
            : `Exam: ${exam.name}. Our team will call you to fix a demo class.`
        }
        payload={{
          subjects: [
            {
              id: null,
              name: sheet?.kind === "notify" ? `${exam.name}: notify exam date` : `${exam.name}: demo class`,
              fee: null,
              unit: "full_course",
            },
          ],
          timing: "entrance",
          sourcePage: examPath(slug),
        }}
        waHref={null}
        phone={phone}
        onClose={() => setSheet(null)}
      />
    </>
  );
}
