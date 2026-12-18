"use client";

import { useRef, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { waLink } from "@/lib/whatsapp";
import { levelTab, TIMINGS, type CatalogSubject, type TimingKey } from "./catalog";
import { useBuilder } from "./BuilderContext";
import { BUILDER_PANEL_ID } from "./LevelTabs";
import { StreamArt } from "./StreamArt";
import { availableTimings, chosenTiming, formatINR, semesterOptions, UNIT_TEXT, visibleSubjects } from "./ticket";
import styles from "./Programs.module.css";

/** Stagger index for the level-change entrance (50ms apart). */
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/** One stop on the builder's line: the number turns into a tick when the step is done. */
function Step({
  n,
  title,
  done,
  aside,
  locked,
  children,
}: {
  n: number;
  title: string;
  done: boolean;
  aside?: ReactNode;
  /** shown, but waits for an earlier step: the hint says which */
  locked?: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.step} data-done={done || undefined} data-locked={locked ? "" : undefined}>
      <div className={styles.stepHead}>
        <span className={styles.stepDot} aria-hidden="true">
          {done ? (
            <svg width="18" height="18" viewBox="0 0 16 16">
              <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            n
          )}
        </span>
        <h2 className={styles.stepTitle}>{title}</h2>
        {aside && !locked && <div className={styles.stepAside}>{aside}</div>}
      </div>
      {locked ? <p className={styles.stepWait}>{locked}</p> : children}
    </div>
  );
}

/** Roving-focus radiogroup: pills, or tiles with a drawing. */
function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  art = false,
  row = false,
}: {
  label: string;
  options: Array<{ value: T; label: string; note?: string }>;
  value: T | null;
  onChange: (v: T) => void;
  art?: boolean;
  /** all on one line, equal widths (semesters) */
  row?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const next = options[(i + d + options.length) % options.length]!;
    onChange(next.value);
    ref.current?.querySelector<HTMLElement>(`[data-value="${next.value}"]`)?.focus();
  };
  const focusIndex = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={art ? styles.tiles : row ? `${styles.pills} ${styles.pillRow}` : styles.pills}
      style={row ? ({ "--n": options.length } as CSSProperties) : undefined}
      data-n={row ? options.length : undefined}
    >
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          data-value={o.value}
          aria-label={row ? o.label : undefined}
          aria-checked={o.value === value}
          tabIndex={i === focusIndex ? 0 : -1}
          className={art ? styles.tile : styles.pill}
          style={stagger(i)}
          data-enter
          data-art-hover={art || undefined}
          data-art-play={(art && o.value === value) || undefined}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {art && <StreamArt slug={o.value} className={styles.tileArt} />}
          {o.note ? (
            <span className={styles.pillStack}>
              <span className={styles.pillLabel}>{o.label}</span>
              <span className={styles.pillNote}>{o.note}</span>
            </span>
          ) : row ? (
            <ShortLabel label={o.label} />
          ) : (
            o.label
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * "Semester 3" that shrinks to "Sem 3" and then "3" when the row is narrow
 * (container queries in Programs.module.css). The button carries the full name (aria-label).
 */
function ShortLabel({ label }: { label: string }) {
  const m = /^Semester (\d+)$/.exec(label);
  if (!m) return <>{label}</>;
  return (
    <>
      <span className={styles.semWord}>
        Sem<span className={styles.semRest}>ester</span>{" "}
      </span>
      {m[1]}
    </>
  );
}

function SchemeStep({ n }: { n: number }) {
  const { catalog, sel, setScheme } = useBuilder();
  return (
    <Step n={n} title="Choose your scheme" done={sel.scheme !== null}>
      <PillGroup
        label="Scheme"
        options={catalog.schemes.map((x) => ({ value: x.slug, label: x.label, note: x.note }))}
        value={sel.scheme}
        onChange={setScheme}
      />
    </Step>
  );
}

function StreamStep({ n }: { n: number }) {
  const { catalog, sel, setStream } = useBuilder();
  const tab = levelTab(sel.level);
  const streams = catalog.streams[sel.level];
  return (
    <Step
      n={n}
      title={`Choose your ${tab.step1.toLowerCase()}`}
      done={sel.stream !== ""}
      locked={tab.schemes && !sel.scheme ? "Choose your scheme first." : undefined}
    >
      <PillGroup art label={tab.step1} options={streams.map((s) => ({ value: s.slug, label: s.name }))} value={sel.stream || null} onChange={setStream} />
    </Step>
  );
}

function SemesterStep({ n }: { n: number }) {
  const { catalog, sel, setSemester } = useBuilder();
  const tab = levelTab(sel.level);
  const options = semesterOptions(catalog, sel);
  const locked = tab.schemes && (!sel.scheme || !sel.stream) ? `Choose your ${sel.scheme ? "branch" : "scheme and branch"} first.` : undefined;
  return (
    <Step n={n} title={options.length === 1 ? "Choose your year" : "Choose your semester"} done={sel.semester !== null} locked={locked}>
      <PillGroup
        row
        label="Semester"
        options={options.map((o) => ({ value: String(o.value), label: o.label }))}
        value={sel.semester === null ? null : String(sel.semester)}
        onChange={(v) => setSemester(Number(v))}
      />
    </Step>
  );
}

function TickIcon({ on }: { on: boolean }) {
  return (
    <span className={styles.toggle} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 16 16">
        {on ? (
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        )}
      </svg>
    </span>
  );
}

const EXAMPLE = {
  school: "e.g. Maths",
  intermediate: "e.g. Economics",
  diploma: "e.g. Engineering Mathematics",
  engineering: "e.g. Engineering Mathematics",
  degree: "e.g. Data Structures",
  skill: "e.g. AutoCAD",
};
const ALL = "All subjects";

/** Shown when the office has not listed subjects for this choice yet. */
function CustomSubject() {
  const { sel, setCustom, draft: text, setDraft, whatsapp } = useBuilder();
  const wa = waLink(whatsapp, `Hello AIE, I want coaching for: ${text || "(subject)"}. Level: ${levelTab(sel.level).label}.`);
  return (
    <div className={styles.custom} data-enter style={stagger(0)}>
      <form
        className={styles.customForm}
        onSubmit={(e) => {
          e.preventDefault();
          setCustom(text);
        }}
      >
        <label htmlFor="custom-subject" className={styles.customLabel}>
          Tell us your subject
        </label>
        <div className={styles.customRow}>
          <TextInput
            id="custom-subject"
            className={styles.input}
            value={text}
            maxLength={80}
            placeholder={EXAMPLE[sel.level]}
            onValue={setDraft}
          />
          <Button type="submit" variant="brand" size="md" disabled={!text.trim()}>
            {sel.custom ? "Update ticket" : "Add to ticket"}
          </Button>
          {sel.custom !== ALL && (
            <Button variant="outline" size="md" onClick={() => setCustom(ALL)}>
              I want all subjects
            </Button>
          )}
        </div>
      </form>
      {wa && (
        <Button href={wa} variant="whatsapp" size="md" onClick={() => track("whatsapp_click", { source: "programs_custom" })}>
          Ask on WhatsApp
        </Button>
      )}
    </div>
  );
}

const KIND_TAG: Record<CatalogSubject["kind"], string | null> = { theory: null, lab: "Lab", elective: "Elective", project: "Project" };

/** Diploma: theory first, then electives (one of each pair), then labs and project work. */
const GROUPS: Array<{ title: string | null; kinds: Array<CatalogSubject["kind"]> }> = [
  { title: null, kinds: ["theory"] },
  { title: "Electives: pick one for each paper (A, B or C)", kinds: ["elective"] },
];

function SubjectCard({ s, i }: { s: CatalogSubject; i: number }) {
  const { sel, toggleSubject } = useBuilder();
  const on = sel.subjectIds.includes(s.id);
  const meta = [
    s.code,
    KIND_TAG[s.kind],
    s.batchDays ? `${s.batchDays} days` : null,
    s.fee !== null ? `${formatINR(s.fee)} ${UNIT_TEXT[s.unit]}` : "Fee on request",
  ]
    .filter(Boolean)
    .join(" · ");
  const onCard = (e: MouseEvent<HTMLButtonElement>) => {
    const nameEl = e.currentTarget.querySelector<HTMLElement>("[data-name]");
    toggleSubject(s.id, !on && nameEl && motionAllowed() ? { rect: nameEl.getBoundingClientRect(), text: nameEl.textContent ?? "" } : undefined);
  };
  return (
    <li data-enter style={stagger(i)}>
      <button type="button" aria-pressed={on} className={styles.subject} onClick={onCard}>
        <span className={styles.subjectText}>
          <span data-name className={styles.subjectName}>
            {s.name}
          </span>
          <span className={styles.subjectMeta}>{meta}</span>
        </span>
        <TickIcon on={on} />
      </button>
    </li>
  );
}

function SubjectsStep({ n }: { n: number }) {
  const { catalog, sel, lines, selectAll } = useBuilder();
  const tab = levelTab(sel.level);
  const subjects = visibleSubjects(catalog, sel);
  // "Select all": every subject, but not the electives (one of each paper is picked by hand)
  const all = subjects.filter((s) => s.kind !== "elective");
  const allOn = all.length > 0 && all.every((s) => sel.subjectIds.includes(s.id));
  const waiting = tab.schemes && sel.semester === null;
  const grouped = subjects.some((s) => s.kind !== "theory");

  let i = 0;
  return (
    <Step
      n={n}
      title={sel.level === "skill" ? "Pick your course" : waiting || subjects.length ? "Your subjects" : "Add your subjects"}
      done={lines.length > 0}
      locked={waiting ? "Pick your semester and its subjects come here." : undefined}
      aside={
        all.length >= 3 &&
        !allOn &&
        sel.level !== "skill" && (
          <button type="button" className={styles.linkBtn} onClick={() => selectAll(all.map((s) => s.id))}>
            Select all
          </button>
        )
      }
    >
      {subjects.length === 0 ? (
        <CustomSubject />
      ) : (
        <>
          {tab.schemes && (
            <p className={styles.stepNote}>Tap the subjects you want{grouped ? ", and pick your electives below" : ""}. Each one goes on your ticket.</p>
          )}
          {GROUPS.map((g) => {
            const list = subjects.filter((s) => g.kinds.includes(s.kind));
            if (list.length === 0) return null;
            return (
              <div key={g.kinds.join()} className={styles.subjectGroup}>
                {g.title && grouped && <h3 className={styles.subLabel}>{g.title}</h3>}
                <ul role="list" className={styles.subjects}>
                  {list.map((s) => (
                    <SubjectCard key={s.id} s={s} i={i++} />
                  ))}
                </ul>
              </div>
            );
          })}
        </>
      )}
    </Step>
  );
}

/** Clock at the batch's time. Choosing the card runs the hands round to it once more (600ms). */
function Clock({ time, on }: { time: readonly [number, number]; on: boolean }) {
  const [h, m] = time;
  const turn = on ? 360 : 0;
  return (
    <svg className={styles.clock} width="58" height="58" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="25" className={styles.clockFace} />
      <line x1="28" y1="28" x2="28" y2="16" className={styles.clockHour} style={{ transform: `rotate(${(h % 12) * 30 + m * 0.5 + turn}deg)` }} />
      <line x1="28" y1="28" x2="28" y2="10" className={styles.clockMin} style={{ transform: `rotate(${m * 6 + turn * 2}deg)` }} />
      <circle cx="28" cy="28" r="2.5" className={styles.clockPin} />
    </svg>
  );
}

/** The scene behind each clock. The main thing in it rises when the card is chosen. */
const SCENE: Record<TimingKey, ReactNode> = {
  night: (
    <>
      <path d="M24 16h.1M66 12h.1M84 70h.1M34 84h.1M150 18h.1M112 84h.1" className={styles.stars} />
      <path d="M126 16a26 26 0 1 0 18 40 22 22 0 0 1-18-40z" className={`${styles.sceneWhite} ${styles.rise}`} />
    </>
  ),
  job: (
    <>
      <path d="M94 26h54v40H94z" className={styles.sceneWhite} />
      <path d="M109 38l-7 8 7 8M133 38l7 8-7 8M125 35l-8 22" className={`${styles.sceneInkLine} ${styles.rise}`} />
      <path d="M88 70h66l4 9H84z" className={styles.sceneInk} />
    </>
  ),
  day: (
    <>
      <g className={styles.rise}>
        <circle cx="116" cy="56" r="20" className={styles.sceneWhite} />
        <path d="M116 25V14M138 34l8-8M94 34l-8-8M147 56h9" className={styles.sceneRay} />
      </g>
    </>
  ),
};

/** Timing (only when the level has more than one, i.e. Degree) and branch location. */
function WhenWhereStep({ n }: { n: number }) {
  const { catalog, sel, setTiming, setBranch } = useBuilder();
  const offered = availableTimings(catalog, sel);
  const timings = offered.length > 1 ? TIMINGS.filter((t) => offered.includes(t.url)) : [];
  const timing = chosenTiming(catalog, sel);
  const ref = useRef<HTMLDivElement>(null);
  const focusIndex = Math.max(0, timings.findIndex((t) => t.url === sel.timing));

  const onKey = (e: KeyboardEvent, i: number) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const next = timings[(i + d + timings.length) % timings.length]!;
    setTiming(next.url as TimingKey);
    ref.current?.querySelector<HTMLElement>(`[data-timing="${next.url}"]`)?.focus();
  };

  return (
    <Step
      n={n}
      title={timings.length ? "Pick a timing and place" : "Where will you study?"}
      done={(timings.length === 0 || timing !== null) && sel.branch !== null}
    >
      {timings.length > 0 && (
        <div ref={ref} role="radiogroup" aria-label="Timing" className={styles.timings}>
          {timings.map((t, i) => {
            const on = sel.timing === t.url;
            return (
              <div key={t.url} className={styles.timingCell} data-enter style={stagger(i)}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={i === focusIndex ? 0 : -1}
                  data-timing={t.url}
                  className={styles.timing}
                  onClick={() => setTiming(t.url)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  <span className={styles.scene} data-scene={t.url}>
                    <svg viewBox="0 0 160 96" preserveAspectRatio="xMaxYMax meet" className={styles.sky} aria-hidden="true">
                      {SCENE[t.url]}
                    </svg>
                    <Clock time={t.clock} on={on} />
                  </span>
                  <span className={styles.timingText}>
                    <span className={styles.timingLabel}>{t.label}</span>
                    <span className={styles.timingNote}>{t.note}</span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {catalog.branches.length > 0 && (
        <div className={styles.branchRow}>
          <h3 className={styles.subLabel}>Branch location</h3>
          <PillGroup
            label="Branch location"
            options={catalog.branches.map((b) => ({ value: b.slug, label: b.name }))}
            value={sel.branch}
            onChange={setBranch}
          />
        </div>
      )}
    </Step>
  );
}

/**
 * The builder panel (controlled by the level tabs). Re-keyed when the visitor
 * changes the level, so cards stagger in. Not when the link sets the level
 * after load: that would take the focus out of a box being typed in.
 */
export function BuilderSteps() {
  const { catalog, sel, levelChanges } = useBuilder();
  const tab = levelTab(sel.level);
  // Diploma: scheme -> branch -> semester -> subjects -> place. A level without
  // streams in the database (Degree for now) starts at its subjects.
  const steps: Array<[string, (p: { n: number }) => ReactNode]> = [];
  if (tab.schemes) steps.push(["scheme", SchemeStep]);
  if (catalog.streams[sel.level].length > 0) steps.push(["stream", StreamStep]);
  if (tab.schemes || tab.semesters > 0) steps.push(["semester", SemesterStep]);
  steps.push(["subjects", SubjectsStep], ["place", WhenWhereStep]);

  return (
    <div
      id={BUILDER_PANEL_ID}
      role="tabpanel"
      aria-labelledby={`level-tab-${sel.level}`}
      className={styles.panel}
      data-animate={levelChanges > 0 || undefined}
      key={levelChanges}
    >
      {steps.map(([key, S], i) => (
        <S key={key} n={i + 1} />
      ))}
    </div>
  );
}
