"use client";

import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { EnquirySheet } from "@/features/programs/EnquirySheet";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { useScrollLock } from "@/hooks/useScrollLock";
import {
  branchesOf,
  DEPT_META,
  FIRST_PAGE,
  filterByBranch,
  filterByStream,
  initials,
  isStream,
  showingText,
  STREAM_META,
  streamsOf,
  type Stream,
  type Teacher,
} from "./about";
import styles from "./About.module.css";
import { STORAGE_IMAGE } from "@/lib/images";
import { waLink } from "@/lib/whatsapp";

const isWide = () => window.matchMedia("(min-width: 768px)").matches;
const canSwing = () => motionAllowed() && window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;

function Avatar({ t, className }: { t: Teacher; className?: string }) {
  return (
    <div className={[styles.photo, className].filter(Boolean).join(" ")}>
      {t.photoUrl ? (
        <Image src={t.photoUrl} alt={`Photo of ${t.name}`} fill sizes="(min-width: 1024px) 276px, 45vw" {...STORAGE_IMAGE} className={styles.photoImg} />
      ) : (
        <span className={styles.initials} aria-hidden="true">
          {initials(t.name)}
        </span>
      )}
    </div>
  );
}

/** Phones: the card's back opens as a bottom sheet instead of flipping. */
function TeacherSheet({ t, onBook, onClose }: { t: Teacher; onBook: () => void; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useScrollLock(true);
  useFocusTrap(panel, true, onClose);
  return (
    <div className={styles.sheetRoot}>
      <div className={styles.sheetScrim} onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} className={styles.sheet}>
        <button type="button" className={styles.sheetClose} onClick={onClose}>
          <span className="visually-hidden">Close</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <p className={`label ${styles.backKicker}`}>Ask me about</p>
        <ul role="list" className={styles.topics}>
          {t.topics.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <h2 id={titleId} className={styles.backName}>
          {t.name}
        </h2>
        {t.qualification && <p className={styles.backQual}>{t.qualification}</p>}
        <Button variant="accent" size="lg" className={styles.backBtn} onClick={onBook}>
          Book a doubt session
        </Button>
      </div>
    </div>
  );
}

/**
 * "Our faculty" on the Instructors page: hanging ID cards; the stream chips filter by what each teacher takes. Filter chips glide cards to their new
 * places (GSAP Flip), cards swing a little when scrolling stops (desktop), and
 * a card with topics flips to "Ask me about" (phones: bottom sheet).
 */
export function FacultyWall({ teachers, phone, whatsapp = null }: { teachers: Teacher[]; phone: string | null; whatsapp?: string | null }) {
  const streams = streamsOf(teachers);
  const branches = branchesOf(teachers);
  const [dept, setDept] = useState<Stream | "all">("all");
  const [branch, setBranch] = useState<string | "all">("all");
  const [showAll, setShowAll] = useState(false);
  const [flipped, setFlipped] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Teacher | null>(null);
  const [book, setBook] = useState<Teacher | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const focusAfterFlip = useRef<string | null>(null);

  const matching = filterByBranch(filterByStream(teachers, dept), branch);
  const shown = showAll ? matching : matching.slice(0, FIRST_PAGE);
  const shownIds = new Set(shown.map((t) => t.id));

  // Deep link: /instructors?stream=diploma#faculty
  useEffect(() => {
    const d = new URLSearchParams(window.location.search).get("stream");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isStream(d) && teachers.some((t) => t.subjects[d])) setDept(d);
  }, [teachers]);

  /** Remember where every card is, then change the filter; the layout effect animates the move. */
  const capture = () => {
    if (!motionAllowed() || !list.current) return;
    gsap.registerPlugin(Flip);
    flipState.current = Flip.getState(list.current.querySelectorAll("[data-card]"));
  };

  useLayoutEffect(() => {
    const state = flipState.current;
    flipState.current = null;
    if (!state) return;
    Flip.from(state, {
      duration: 0.45,
      ease: "power2.inOut",
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3, delay: 0.15 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.2 }),
    });
  }, [dept, branch, showAll]);

  const choose = (d: Stream | "all") => {
    if (d === dept) return;
    capture();
    setFlipped(null);
    setDept(d);
    const url = new URL(window.location.href);
    if (d === "all") url.searchParams.delete("stream");
    else url.searchParams.set("stream", d);
    window.history.replaceState(window.history.state, "", url);
  };

  const chooseBranch = (b: string | "all") => {
    if (b === branch) return;
    capture();
    setFlipped(null);
    setBranch(b);
  };

  // Flip focus: the hidden face is inert, so move focus to the face that is now showing.
  useEffect(() => {
    const id = focusAfterFlip.current;
    if (!id || !list.current) return;
    focusAfterFlip.current = null;
    list.current.querySelector<HTMLElement>(`[data-focus="${id}"]`)?.focus();
  }, [flipped]);

  const open = (t: Teacher) => {
    if (!isWide()) {
      setSheet(t);
      return;
    }
    focusAfterFlip.current = `back-${t.id}`;
    setFlipped(t.id);
  };
  const close = (t: Teacher) => {
    focusAfterFlip.current = `front-${t.id}`;
    setFlipped(null);
  };

  // Esc turns an open card back
  useEffect(() => {
    if (!flipped) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const t = teachers.find((x) => x.id === flipped);
      if (t) close(t);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, teachers]);

  // Hanging swing (desktop): scroll speed pushes the cards up to 3°, a spring brings them back.
  useEffect(() => {
    const wall = list.current;
    if (!wall || !canSwing()) return;
    let angle = 0;
    let vel = 0;
    let target = 0;
    let raf = 0;
    let lastY = window.scrollY;
    let lastScroll = performance.now();
    let lastFrame = 0;

    const step = (t: number) => {
      const dt = Math.min(0.05, (t - lastFrame) / 1000);
      lastFrame = t;
      vel += (-60 * (angle - target) - 9 * vel) * dt; // ~800 ms settle
      angle += vel * dt;
      target *= 0.8; // scroll stopped: the push fades, the spring swings back to 0
      if (Math.abs(angle) < 0.02 && Math.abs(vel) < 0.02 && Math.abs(target) < 0.02) {
        wall.style.setProperty("--swing", "0deg");
        raf = 0;
        return;
      }
      wall.style.setProperty("--swing", `${angle.toFixed(3)}deg`);
      raf = requestAnimationFrame(step);
    };
    const onScroll = () => {
      const now = performance.now();
      const v = (window.scrollY - lastY) / Math.max(8, now - lastScroll); // px per ms
      lastY = window.scrollY;
      lastScroll = now;
      target = Math.max(-3, Math.min(3, -v * 1.6));
      if (!raf) {
        lastFrame = now;
        raf = requestAnimationFrame(step);
      }
    };
    // only while the wall is on screen
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        lastY = window.scrollY;
        window.addEventListener("scroll", onScroll, { passive: true });
      } else window.removeEventListener("scroll", onScroll);
    });
    io.observe(wall);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (teachers.length === 0) return null;

  return (
    <section id="faculty" className={styles.faculty} aria-labelledby="faculty-title">
      <div className="container">
        <h2 id="faculty-title" className={styles.h2}>
          Our faculty
        </h2>
        <p className={styles.facultySub}>
          {teachers.length} teachers, from school to engineering. Pick a stream to see who teaches it
          {branches.length > 1 ? ", or a branch to see who teaches there." : "."}
        </p>

        {branches.length > 1 && (
          <div className={styles.chips} role="group" aria-label="Filter by branch">
            {(["all", ...branches] as const).map((b) => (
              <button key={b} type="button" className={styles.chip} aria-pressed={branch === b} onClick={() => chooseBranch(b)}>
                {b === "all" ? "All branches" : b}
              </button>
            ))}
          </div>
        )}

        {streams.length > 1 && (
          <div className={styles.chips} role="group" aria-label="Filter by stream">
            {(["all", ...streams] as const).map((d) => (
              <button
                key={d}
                type="button"
                className={styles.chip}
                aria-pressed={dept === d}
                style={d === "all" ? undefined : ({ "--dept": STREAM_META[d].color } as CSSProperties)}
                onClick={() => choose(d)}
              >
                {d === "all" ? "All" : STREAM_META[d].label}
              </button>
            ))}
          </div>
        )}
        <p className="visually-hidden" aria-live="polite">
          {showingText(shown.length)}
        </p>

        <ul ref={list} role="list" className={styles.wall}>
          {teachers.map((t) => {
            const on = flipped === t.id;
            const flips = t.topics.length > 0;
            return (
              <li
                key={t.id}
                data-card
                data-gone={shownIds.has(t.id) ? undefined : ""}
                className={styles.slot}
                style={{ "--dept": DEPT_META[t.department].color } as CSSProperties}
              >
                <div className={styles.hanger}>
                  <span className={styles.clip} aria-hidden="true" />
                  <div className={styles.flipper} data-flipped={on || undefined}>
                    <div className={styles.front} inert={on}>
                      <span className={styles.bar} aria-hidden="true" />
                      <Avatar t={t} />
                      <h3 className={styles.name}>{t.name}</h3>
                      <p className={styles.role}>{t.role}</p>
                      {t.qualification && <p className={styles.qual}>{t.qualification}</p>}
                      {t.branch && <p className={styles.branch}>{t.branch} branch</p>}
                      {flips && (
                        <button
                          type="button"
                          className={styles.flipBtn}
                          data-focus={`front-${t.id}`}
                          aria-expanded={on}
                          aria-label={`Ask me about: ${t.name}`}
                          onClick={() => open(t)}
                        >
                          Ask me about
                          <span aria-hidden="true"> ↻</span>
                        </button>
                      )}
                    </div>
                    {flips && (
                      <div className={styles.back} inert={!on} aria-hidden={!on}>
                        <p className={`label ${styles.backKicker}`}>Ask me about</p>
                        <ul role="list" className={styles.topics}>
                          {t.topics.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                        <div className={styles.backFoot}>
                          <p className={styles.backName}>{t.name}</p>
                          {t.qualification && <p className={styles.backQual}>{t.qualification}</p>}
                          <Button
                            variant="accent"
                            size="sm"
                            className={styles.backBtn}
                            data-focus={`back-${t.id}`}
                            onClick={() => setBook(t)}
                          >
                            Book a doubt session
                          </Button>
                          <button type="button" className={styles.backClose} aria-label={`Turn back ${t.name}’s card`} onClick={() => close(t)}>
                            Turn back
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {matching.length > FIRST_PAGE && !showAll && (
          <div className={styles.more}>
            <Button
              variant="outline"
              onClick={() => {
                capture();
                setShowAll(true);
              }}
            >
              Show all {matching.length} teachers
            </Button>
          </div>
        )}
      </div>

      {sheet && (
        <TeacherSheet
          t={sheet}
          onClose={() => setSheet(null)}
          onBook={() => {
            setBook(sheet);
            setSheet(null);
          }}
        />
      )}

      <EnquirySheet
        open={book !== null}
        channel="callback"
        source="about_faculty"
        title="Book a doubt session"
        intro={book ? `With ${book.name}. We'll call you to fix a time.` : undefined}
        payload={{
          subjects: book ? [{ id: null, name: `Doubt session: ${book.name}`, fee: null, unit: "full_course" }] : [],
          sourcePage: "/about#faculty",
        }}
        waHref={null}
        waAlt={book ? waLink(whatsapp, `Hi AIE, I want to book a doubt session with ${book.name}.`) : null}
        phone={phone}
        onClose={() => setBook(null)}
      />
    </section>
  );
}
