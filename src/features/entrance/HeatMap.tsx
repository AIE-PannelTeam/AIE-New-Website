"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { isOnScreen, onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { PRIORITY_BADGE, PRIORITY_WORDS, sortChapters, type Chapter } from "./exams";
import styles from "./Entrance.module.css";

type Rects = Map<string, DOMRect>;

const tilesOf = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>("[data-tile]") ?? []);

function measure(root: HTMLElement | null): Rects {
  return new Map(tilesOf(root).map((el) => [el.dataset.tile!, el.getBoundingClientRect()]));
}

/** FLIP: tiles glide from where they were to where they are now. */
function flipFrom(root: HTMLElement | null, before: Rects, duration: number) {
  for (const el of tilesOf(root)) {
    const a = before.get(el.dataset.tile!);
    if (!a) continue;
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    const sx = a.width / b.width;
    const sy = a.height / b.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue;
    el.animate(
      [{ transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transformOrigin: "0 0", transform: "none" }],
      { duration, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
    );
  }
}

/** Scale .85 -> 1 + fade, one after another (biggest first: tiles are already in priority order). */
function popIn(root: HTMLElement | null, stagger: number, duration: number) {
  tilesOf(root).forEach((el, i) =>
    el.animate([{ opacity: 0, transform: "scale(0.85)" }, { opacity: 1, transform: "none" }], {
      duration,
      delay: i * stagger,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "backwards",
    }),
  );
}

/**
 * Chapter heat map. Bigger and brighter = study first. Priority comes only from
 * AIE's weightage blueprint (admin); while it is empty every tile is the same
 * size with no badge, so nothing pretends to be a ranking.
 */
export function HeatMap({
  examName,
  subjects,
  chapters,
  portalUrl,
}: {
  examName: string;
  subjects: string[];
  chapters: Chapter[];
  portalUrl: string;
}) {
  const [subject, setSubject] = useState(subjects[0] ?? "");
  const [open, setOpen] = useState<string | null>(null);
  const grid = useRef<HTMLUListElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ kind: "flip"; rects: Rects } | { kind: "pop" } | null>(null);
  const baseId = useId();

  const tiles = sortChapters(chapters.filter((c) => c.subject === subject));
  const ranked = tiles.some((t) => t.priority !== null);

  // Scroll-in, once: only when the grid starts below the fold.
  useEffect(() => {
    const el = grid.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    el.dataset.anim = "pending";
    return onceInView(el, () => {
      popIn(el, 60, 450);
      delete el.dataset.anim;
    });
  }, []);

  // Run the animation queued by the last click, after React has laid out the new tiles.
  useLayoutEffect(() => {
    const job = pending.current;
    pending.current = null;
    if (!job || !motionAllowed()) return;
    if (job.kind === "flip") flipFrom(grid.current, job.rects, 450);
    else popIn(grid.current, 40, 500);
  }, [open, subject]);

  // Esc closes the open tile and puts focus back on it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      pending.current = { kind: "flip", rects: measure(grid.current) };
      setOpen(null);
      grid.current?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(open)}"] button`)?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = (id: string, name: string) => {
    pending.current = { kind: "flip", rects: measure(grid.current) };
    const next = open === id ? null : id;
    setOpen(next);
    if (next) track("syllabus_open", { exam: examName, chapter: name });
  };

  const chooseSubject = (i: number, focus = false) => {
    const s = subjects[(i + subjects.length) % subjects.length]!;
    if (s !== subject) {
      pending.current = { kind: "pop" };
      setSubject(s);
      setOpen(null);
    }
    if (focus) chipsRef.current?.querySelector<HTMLElement>(`[data-subject="${CSS.escape(s)}"]`)?.focus();
  };

  const onChipKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!delta) return;
    e.preventDefault();
    chooseSubject(i + delta, true);
  };

  if (subjects.length === 0) {
    return <p className={styles.heatEmpty}>The {examName} chapter list is coming soon. Ask us for the syllabus.</p>;
  }

  return (
    <div>
      {subjects.length > 1 && (
        <div ref={chipsRef} role="radiogroup" aria-label="Subject" className={styles.subjectChips}>
          {subjects.map((s, i) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={s === subject}
              tabIndex={s === subject ? 0 : -1}
              data-subject={s}
              className={styles.subjectChip}
              onClick={() => chooseSubject(i)}
              onKeyDown={(e) => onChipKey(e, i)}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {tiles.length === 0 ? (
        <p className={styles.heatEmpty}>{subject} chapters are coming soon.</p>
      ) : (
        <>
          <ul ref={grid} role="list" className={styles.heat} data-ranked={ranked || undefined} data-open={open ? "" : undefined}>
            {tiles.map((t) => {
              const isOpen = open === t.id;
              const panelId = `${baseId}-${t.id}`;
              const notes = t.notesUrl;
              const practice = t.practiceUrl;
              return (
                <li key={t.id} data-tile={t.id} data-p={t.priority ?? undefined} data-expanded={isOpen || undefined} className={styles.tile}>
                  <button
                    type="button"
                    className={styles.tileBtn}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? panelId : undefined}
                    onClick={() => toggle(t.id, t.name)}
                  >
                    <span className={styles.tileName}>{t.name}</span>
                    {t.priority && (
                      <span className={`label ${styles.badge}`}>
                        {PRIORITY_BADGE[t.priority]}
                        <span className="visually-hidden">, {PRIORITY_WORDS[t.priority]}</span>
                      </span>
                    )}
                  </button>
                  {isOpen && (
                    <div id={panelId} className={styles.tilePanel}>
                      {t.subtopics.length > 0 ? (
                        <ul className={styles.subtopics}>
                          {t.subtopics.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.tileMuted}>Sub-topics will be listed soon.</p>
                      )}
                      <div className={styles.tileLinks}>
                        {notes && (
                          <a href={notes} className={styles.tileLink}>
                            Notes
                          </a>
                        )}
                        {(practice || portalUrl) && (
                          <a href={practice || portalUrl} className={styles.tileLink} target="_blank" rel="noopener noreferrer">
                            Practice
                          </a>
                        )}
                        <button type="button" className={styles.tileClose} onClick={() => toggle(t.id, t.name)}>
                          Close
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {ranked && (
            <ol className="visually-hidden" aria-label={`${subject} chapters in study order`}>
              {tiles.map((t) => (
                <li key={t.id}>
                  {t.name}: {t.priority ? PRIORITY_WORDS[t.priority] : "priority not set"}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
