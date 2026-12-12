"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { Button } from "@/components/ui/Button";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { waLink } from "@/lib/whatsapp";
import { levelTab, TIMINGS, type TimingKey } from "./catalog";
import { useBuilder } from "./BuilderContext";
import { BUILDER_PANEL_ID } from "./LevelTabs";
import { availableTimings, formatINR, UNIT_TEXT, visibleSubjects } from "./ticket";
import styles from "./Programs.module.css";

/** Stagger index for the level-change entrance (50ms apart). */
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/** Roving-focus radiogroup made of pill buttons. */
function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T | null;
  onChange: (v: T) => void;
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
    <div ref={ref} role="radiogroup" aria-label={label} className={styles.pills}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          data-value={o.value}
          aria-checked={o.value === value}
          tabIndex={i === focusIndex ? 0 : -1}
          className={styles.pill}
          style={stagger(i)}
          data-enter
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function StepOne() {
  const { catalog, sel, setStream, setSemester } = useBuilder();
  const tab = levelTab(sel.level);
  const streams = catalog.streams[sel.level];
  return (
    <div className={styles.step}>
      <h2 className={`label ${styles.stepLabel}`} id="step-1">
        {tab.step1}
      </h2>
      <div className={styles.stepRow}>
        <PillGroup
          label={tab.step1.replace(/^1 · /, "")}
          options={streams.map((s) => ({ value: s.slug, label: s.name }))}
          value={sel.stream}
          onChange={setStream}
        />
        {tab.semesters > 0 && (
          <label className={styles.selectWrap} data-enter style={stagger(streams.length)}>
            <span className="visually-hidden">Semester</span>
            <select
              className={styles.select}
              value={sel.semester ?? ""}
              onChange={(e) => setSemester(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">All semesters</option>
              {Array.from({ length: tab.semesters }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  Semester {i + 1}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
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

/** Shown when the office has not listed subjects for this choice yet. */
function CustomSubject() {
  const { sel, setCustom, whatsapp } = useBuilder();
  const [text, setText] = useState(sel.custom);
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
          <input
            id="custom-subject"
            className={styles.input}
            value={text}
            maxLength={80}
            placeholder="e.g. Engineering Mathematics"
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" variant="brand" size="md" disabled={!text.trim()}>
            {sel.custom ? "Update ticket" : "Add to ticket"}
          </Button>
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

function StepTwo() {
  const { catalog, sel, toggleSubject, selectAll } = useBuilder();
  const subjects = visibleSubjects(catalog, sel);
  const allOn = subjects.length > 0 && subjects.every((s) => sel.subjectIds.includes(s.id));

  const onCard = (e: MouseEvent<HTMLButtonElement>, id: number) => {
    const on = sel.subjectIds.includes(id);
    const nameEl = e.currentTarget.querySelector<HTMLElement>("[data-name]");
    toggleSubject(id, !on && nameEl && motionAllowed() ? { rect: nameEl.getBoundingClientRect(), text: nameEl.textContent ?? "" } : undefined);
  };

  return (
    <div className={styles.step}>
      <div className={styles.stepHead}>
        <h2 className={`label ${styles.stepLabel}`}>2 · Subjects</h2>
        {subjects.length >= 4 && !allOn && (
          <button type="button" className={styles.linkBtn} onClick={() => selectAll(subjects.map((s) => s.id))}>
            Select all
          </button>
        )}
      </div>

      {subjects.length === 0 ? (
        <CustomSubject key={sel.custom} />
      ) : (
        <ul role="list" className={styles.subjects}>
          {subjects.map((s, i) => {
            const on = sel.subjectIds.includes(s.id);
            const meta = [s.batchDays ? `${s.batchDays} days` : null, s.fee !== null ? `${formatINR(s.fee)} ${UNIT_TEXT[s.unit]}` : "Fee on request"]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={s.id} data-enter style={stagger(i)}>
                <button type="button" aria-pressed={on} className={styles.subject} onClick={(e) => onCard(e, s.id)}>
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
          })}
        </ul>
      )}
    </div>
  );
}

/** Clock face; hands turn to the batch time when the card is chosen (600ms). */
function Clock({ time, on }: { time: readonly [number, number]; on: boolean }) {
  const [h, m] = time;
  const hourDeg = (h % 12) * 30 + m * 0.5;
  const minDeg = 360 + m * 6; // one full turn of the minute hand
  return (
    <svg className={styles.clock} width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="25" className={styles.clockFace} />
      <line x1="28" y1="28" x2="28" y2="15" className={styles.clockHour} style={{ transform: `rotate(${on ? hourDeg : 0}deg)` }} />
      <line x1="28" y1="28" x2="28" y2="9" className={styles.clockMin} style={{ transform: `rotate(${on ? minDeg : 0}deg)` }} />
      <circle cx="28" cy="28" r="2.5" className={styles.clockPin} />
    </svg>
  );
}

function StepThree() {
  const { catalog, sel, setTiming, setBranch } = useBuilder();
  const offered = availableTimings(catalog, sel);
  const timings = TIMINGS.filter((t) => offered.includes(t.url));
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
    <div className={styles.step}>
      <h2 className={`label ${styles.stepLabel}`}>3 · Timing</h2>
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
                  <Clock time={t.clock} on={on} />
                  <span className={styles.timingLabel}>{t.label}</span>
                  <span className={styles.timingNote}>{t.note}</span>
                </button>
                {t.url === "job" && on && (
                  <Link href="/skills" className={styles.timingLink}>
                    See job-skill courses →
                  </Link>
                )}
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
    </div>
  );
}

/** The builder panel (controlled by the level tabs). Re-keyed per level so cards stagger in. */
export function BuilderSteps() {
  const { sel } = useBuilder();
  const [animate, setAnimate] = useState(false);
  const first = useRef(sel.level);
  useEffect(() => {
    if (sel.level !== first.current) setAnimate(true);
  }, [sel.level]);

  return (
    <div
      id={BUILDER_PANEL_ID}
      role="tabpanel"
      aria-labelledby={`level-tab-${sel.level}`}
      className={styles.panel}
      data-animate={animate || undefined}
      key={sel.level}
    >
      <StepOne />
      <StepTwo />
      <StepThree />
    </div>
  );
}
