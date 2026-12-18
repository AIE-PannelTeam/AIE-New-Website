"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { LOOKUP_MESSAGES, fmtDate, fmtMarks, lookupSchema, type LookupResponse, type ScoreRow } from "./results";
import styles from "./Results.module.css";

type Found = { name: string; batch: string | null; scores: ScoreRow[] };

/**
 * "Show my result". Step 1 asks for the ID only; marks are NEVER shown from
 * the ID alone: step 2 asks for date of birth + last 4 digits of the
 * registered mobile, checked on the server. The result lives only in this
 * component (not in the URL, not stored, not cached).
 */
export function ResultSearch() {
  const ids = useId();
  const card = useRef<HTMLDivElement>(null);
  const prevHeight = useRef<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [id, setId] = useState("");
  const [dob, setDob] = useState("");
  const [last4, setLast4] = useState("");
  const [fieldError, setFieldError] = useState<Partial<Record<"id" | "dob" | "last4", string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<Found | null>(null);

  /** The card grows/shrinks smoothly (400 ms) between states. */
  const measure = () => {
    if (card.current && motionAllowed()) prevHeight.current = card.current.getBoundingClientRect().height;
  };
  useLayoutEffect(() => {
    const el = card.current;
    const from = prevHeight.current;
    prevHeight.current = null;
    if (!el || from === null) return;
    const to = el.getBoundingClientRect().height;
    if (Math.abs(to - from) < 2) return;
    el.animate([{ height: `${from}px`, overflow: "hidden" }, { height: `${to}px`, overflow: "hidden" }], {
      duration: 400,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  }, [step, busy, found, error]);

  // move focus to the result once it appears (screen readers read the name first);
  // on phones the form has scrolled, so bring the name back below the fixed header
  useEffect(() => {
    const el = resultRef.current;
    if (!found || !el) return;
    el.focus({ preventScroll: true });
    const top = el.getBoundingClientRect().top;
    const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (top < clear) window.scrollBy({ top: top - clear, behavior: motionAllowed() ? "smooth" : "auto" });
  }, [found]);

  const toStep2 = (e: FormEvent) => {
    e.preventDefault();
    const r = lookupSchema.shape.id.safeParse(id);
    if (!r.success) {
      setFieldError({ id: r.error.issues[0]?.message });
      return;
    }
    measure();
    setFieldError({});
    setError(null);
    setStep(2);
    requestAnimationFrame(() => document.getElementById(`${ids}-dob`)?.focus());
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const company = String(new FormData(e.currentTarget).get("company") ?? "");
    const parsed = lookupSchema.safeParse({ id, dob, last4, company });
    if (!parsed.success) {
      const f: Record<string, string> = {};
      for (const i of parsed.error.issues) f[String(i.path[0])] ??= i.message;
      setFieldError(f);
      return;
    }
    measure();
    setFieldError({});
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/results/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        cache: "no-store",
      });
      const body = (await res.json()) as LookupResponse;
      measure();
      if (body.status === "ok") {
        setFound({ name: body.name, batch: body.batch, scores: body.scores });
        setLast4("");
        setDob("");
      } else {
        setError(body.message);
      }
    } catch {
      measure();
      setError(LOOKUP_MESSAGES.unavailable);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    measure();
    setFound(null);
    setStep(1);
    setId("");
    setDob("");
    setLast4("");
    setError(null);
    requestAnimationFrame(() => document.getElementById(`${ids}-id`)?.focus());
  };

  const hasRank = found?.scores.some((s) => s.rank !== null) ?? false;

  return (
    <div ref={card} id="my-result" className={styles.searchCard}>
      {!found && (
        <form className={styles.searchForm} onSubmit={step === 1 ? toStep2 : submit} noValidate autoComplete="off">
          <div className={styles.field}>
            <label htmlFor={`${ids}-id`} className={styles.label}>
              AIE student ID or hall ticket number
            </label>
            <div className={styles.idRow} data-step={step}>
              <TextInput
                id={`${ids}-id`}
                className={styles.input}
                value={id}
                onValue={setId}
                readOnly={step === 2}
                placeholder="Enter your AIE student ID or hall ticket number"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={30}
                aria-invalid={!!fieldError.id}
                aria-describedby={fieldError.id ? `${ids}-id-err` : undefined}
              />
              {step === 1 ? (
                <Button type="submit" variant="brand" size="lg" className={styles.go}>
                  Show my result
                </Button>
              ) : (
                <button type="button" className={styles.change} onClick={reset}>
                  Change ID
                </button>
              )}
            </div>
            {fieldError.id && (
              <p id={`${ids}-id-err`} className={styles.fieldError}>
                {fieldError.id}
              </p>
            )}
          </div>

          {step === 2 && (
            <fieldset className={styles.verify}>
              <legend className={styles.verifyLegend}>Confirm it&apos;s you</legend>
              <p className={styles.verifyHelp}>Your marks are private. Enter the details the office has on record.</p>
              <div className={styles.verifyGrid}>
                <div className={styles.field}>
                  <label htmlFor={`${ids}-dob`} className={styles.label}>
                    Date of birth
                  </label>
                  <input
                    id={`${ids}-dob`}
                    type="date"
                    className={styles.input}
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    max="2100-01-01"
                    aria-invalid={!!fieldError.dob}
                    aria-describedby={fieldError.dob ? `${ids}-dob-err` : undefined}
                  />
                  {fieldError.dob && (
                    <p id={`${ids}-dob-err`} className={styles.fieldError}>
                      {fieldError.dob}
                    </p>
                  )}
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${ids}-last4`} className={styles.label}>
                    Last 4 digits of your registered mobile
                  </label>
                  <input
                    id={`${ids}-last4`}
                    className={styles.input}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    value={last4}
                    onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    aria-invalid={!!fieldError.last4}
                    aria-describedby={fieldError.last4 ? `${ids}-last4-err` : undefined}
                  />
                  {fieldError.last4 && (
                    <p id={`${ids}-last4-err`} className={styles.fieldError}>
                      {fieldError.last4}
                    </p>
                  )}
                </div>
              </div>
              {/* honeypot */}
              <input type="text" name="company" tabIndex={-1} autoComplete="off" className={styles.hp} aria-hidden="true" />
              <Button type="submit" variant="brand" size="lg" loading={busy} className={styles.go}>
                Show my result
              </Button>
            </fieldset>
          )}

          {busy && (
            <div className={styles.skeleton} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
          <noscript>
            <p className={styles.verifyHelp}>Score lookup needs JavaScript. Please call the office for your marks.</p>
          </noscript>
          <p role="alert" className={error ? styles.formError : "visually-hidden"}>
            {error}
          </p>
        </form>
      )}

      {found && (
        <div className={styles.result} data-print-area tabIndex={-1} ref={resultRef}>
          <div className={styles.resultHead}>
            <div>
              <h2 className={styles.resultName}>{found.name}</h2>
              {found.batch && <p className={styles.resultBatch}>{found.batch}</p>}
            </div>
            <div className={styles.resultActions} data-no-print>
              {found.scores.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  Save as PDF
                </Button>
              )}
              <button type="button" className={styles.change} onClick={reset}>
                Check another ID
              </button>
            </div>
          </div>
          {found.scores.length === 0 ? (
            <p className={styles.empty}>No scores published yet.</p>
          ) : (
            <table className={styles.scores}>
              <caption className="visually-hidden">AIE test scores for {found.name}</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Marks</th>
                  {hasRank && <th scope="col">Batch rank</th>}
                </tr>
              </thead>
              <tbody>
                {found.scores.map((s, i) => (
                  <tr key={`${s.date}-${s.subject}-${i}`} style={{ "--i": i } as CSSProperties}>
                    <td>{fmtDate(s.date)}</td>
                    <td>
                      {s.subject}
                      {s.exam && <span className={styles.scoreExam}>{s.exam}</span>}
                    </td>
                    <td className={styles.mono}>
                      {fmtMarks(s.marks)} / {fmtMarks(s.max)}
                    </td>
                    {hasRank && <td className={styles.mono}>{s.rank ?? "—"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
