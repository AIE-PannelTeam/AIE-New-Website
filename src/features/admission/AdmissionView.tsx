"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from "react";
import { TextInput } from "@/components/ui/TextInput";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { telHref } from "@/lib/format";
import { ADMISSION_CONSENT, enquirySchema, type EnquiryInput } from "@/lib/validation/enquiry";
import { waLink } from "@/lib/whatsapp";
import { branchChoice, INTERESTS, interestsFor, likelyMinor, messageText, studyGroups, type AdmissionData, type Choice, type Study } from "./admission";
import { ChoiceBlank } from "./ChoiceBlank";
import { flyPlane, PLANE_PATH } from "./flyPlane";
import { PhonePreview, type Reply } from "./PhonePreview";
import { VisitUs } from "./VisitUs";
import styles from "./Admission.module.css";

type Field = "name" | "study" | "interest" | "branch" | "mobile";
const ORDER: Field[] = ["name", "study", "interest", "branch", "mobile"];
/** The plane (800 ms) and the typing dots (700 ms) finish before the reply shows. */
const SHOW_MS = 1500;
const TIMEOUT_MS = 25_000;

const isPhone = () => window.matchMedia("(max-width: 767px)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function WaGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.2.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3Z"
      />
    </svg>
  );
}

export function AdmissionView({ data, phones, whatsapp }: { data: AdmissionData; phones: string[]; whatsapp: string | null }) {
  const ids = useId();
  const fieldId = (f: string) => `${ids}-${f}`;
  const groups = studyGroups(data.streams);
  const branches = data.branches.map(branchChoice);
  const only = branches.length === 1 ? branches[0]! : null;

  const [name, setName] = useState("");
  const [study, setStudy] = useState<Study | null>(null);
  const [interest, setInterest] = useState<Choice | null>(null);
  const [branch, setBranch] = useState<Choice | null>(only);
  const [mobile, setMobile] = useState("");
  const [minor, setMinor] = useState(false);
  const [minorTouched, setMinorTouched] = useState(false);
  const [guardianName, setGuardianName] = useState("");
  const [guardianMobile, setGuardianMobile] = useState("");
  const [consent, setConsent] = useState(false);

  const [open, setOpen] = useState<Field | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [stage, setStage] = useState<"draft" | "sending" | "sent">("draft");
  const [typing, setTyping] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);

  const form = useRef<HTMLFormElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLElement>(null);
  const sendIcon = useRef<SVGSVGElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const run = useRef(0);

  const sentence = { name, study, interest, branch };
  const filled: Record<Field, boolean> = {
    name: name.trim().length > 1,
    study: Boolean(study),
    interest: Boolean(interest),
    branch: Boolean(branch),
    mobile: /\d{10}$/.test(mobile.replace(/[\s-]/g, "")),
  };
  const count = ORDER.filter((f) => filled[f]).length;

  // links from other pages: /admission?level=diploma&stream=cse&interest=ecet&branch=malakpet (or level=diploma-cse)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const key = [q.get("level"), q.get("stream")].filter(Boolean).join("-");
    const s = studyGroups(data.streams)
      .flatMap((g) => g.choices)
      .find((c) => c.key === key);
    const i = INTERESTS.find((c) => c.key === q.get("interest"));
    const b = data.branches.find((c) => c.slug === q.get("branch"));
    /* eslint-disable react-hooks/set-state-in-effect */
    if (s) {
      setStudy(s);
      setMinor(likelyMinor(s));
    }
    if (i && (!s || interestsFor(s).some((c) => c.key === i.key))) setInterest(i);
    if (b) setBranch(branchChoice(b));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [data]);

  useEffect(() => {
    if (stage !== "sent") return;
    done.current?.focus({ preventScroll: true });
    // the reply must be seen: below the form on phones, maybe scrolled past on wide screens
    phone.current?.scrollIntoView({ block: isPhone() ? "start" : "nearest", behavior: motionAllowed() ? "smooth" : "auto" });
  }, [stage]);

  const clear = (k: string) => setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([n]) => n !== k)) : e));
  const begin = () => {
    if (started.current) return;
    started.current = true;
    track("enquiry_start", { source: "admission", channel: "form" });
  };

  /** Moves to the next empty blank; a list opens by itself. */
  const advance = (after: Field, now: Partial<Record<Field, boolean>> = {}) => {
    const state = { ...filled, [after]: true, ...now };
    const next = ORDER.slice(ORDER.indexOf(after) + 1).find((f) => !state[f]);
    setOpen(next && next !== "name" && next !== "mobile" ? next : null);
    if (next) document.getElementById(fieldId(next))?.focus();
  };

  const pickStudy = (s: Study) => {
    setStudy(s);
    clear("study");
    if (!minorTouched) setMinor(likelyMinor(s));
    const keep = !interest || interestsFor(s).some((c) => c.key === interest.key);
    if (!keep) setInterest(null);
    advance("study", { interest: Boolean(interest) && keep });
  };

  const onEnter = (f: Field, ok: boolean) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" || !ok || ORDER.every((x) => x === f || filled[x])) return;
    e.preventDefault(); // not the end yet: go to the next blank instead of sending
    advance(f);
  };

  // phones: keep the field in the middle when the keyboard comes up
  const centre = (e: FocusEvent<HTMLElement>) => {
    begin();
    const el = e.target;
    if (isPhone() && el.matches("input:not([type='checkbox'])")) {
      window.setTimeout(() => el.scrollIntoView({ block: "center", behavior: motionAllowed() ? "smooth" : "auto" }), 250);
    }
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (stage !== "draft") return;
    const input: EnquiryInput = {
      form: "admission",
      channel: "form",
      name,
      mobile,
      isMinor: minor,
      guardianName: minor ? guardianName : "",
      guardianMobile: minor ? guardianMobile : "",
      consent: consent as true,
      level: study?.level,
      stream: study?.label,
      interest: interest?.label ?? "",
      branch: branch?.key ?? null,
      sourcePage: "/admission",
      company: String(new FormData(form.current!).get("company") ?? ""),
    };
    const check = enquirySchema.safeParse(input);
    const next: Record<string, string> = {};
    if (!check.success) for (const i of check.error.issues) next[String(i.path[0])] ??= i.message;
    // Zod checks the choices only after the rest is right: show every missing blank at once
    if (!study) next.study ??= "Choose what you study.";
    if (!interest) next.interest ??= "Choose what you want.";
    if (!branch) next.branch ??= "Choose a branch.";
    if (minor && guardianName.trim().length < 2) next.guardianName ??= "Enter your parent or guardian's name.";
    if (minor && !/[6-9]\d{9}$/.test(guardianMobile.replace(/[\s-]/g, ""))) next.guardianMobile ??= "Enter a 10-digit mobile number.";
    setOpen(null);
    setFailure(null);
    setErrors(next);
    const first = [...ORDER, "guardianName", "guardianMobile", "consent"].find((f) => next[f]);
    if (first) {
      document.getElementById(fieldId(first))?.focus();
      return;
    }

    // the request leaves now; the plane flies while it travels
    const id = ++run.current;
    const full = motionAllowed();
    const t0 = performance.now();
    setStage("sending");
    if (full && sendIcon.current && bubble.current) {
      void flyPlane(sendIcon.current, bubble.current).then(() => {
        if (run.current === id) setTyping(true);
      });
    }
    let problem = "We could not send your request. Please call us.";
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const out = (await res.json().catch(() => ({}))) as Partial<Reply> & { error?: string; fields?: Record<string, string> };
      if (res.ok && out.publicId) {
        track("enquiry_submit", { source: "admission", channel: "form" });
        if (full) await wait(Math.max(0, SHOW_MS - (performance.now() - t0)));
        run.current++;
        setTyping(false);
        setReply({ publicId: out.publicId, duplicate: Boolean(out.duplicate) });
        setStage("sent");
        return;
      }
      if (out.fields) setErrors(out.fields);
      if (out.error) problem = out.error;
    } catch {
      problem = "No connection. Nothing you wrote is lost.";
    }
    run.current++;
    setTyping(false);
    setStage("draft");
    setFailure(problem);
  };

  const again = () => {
    setName("");
    setStudy(null);
    setInterest(null);
    setMobile("");
    setMinor(false);
    setMinorTouched(false);
    setGuardianName("");
    setGuardianMobile("");
    setConsent(false);
    setReply(null);
    setStage("draft");
    requestAnimationFrame(() => document.getElementById(fieldId("name"))?.focus());
  };

  const error = (f: string) =>
    errors[f] ? (
      <span id={`${fieldId(f)}-error`} className={styles.error}>
        {errors[f]}
      </span>
    ) : null;
  const aria = (f: string) => ({
    id: fieldId(f),
    "aria-invalid": Boolean(errors[f]) || undefined,
    "aria-describedby": errors[f] ? `${fieldId(f)}-error` : undefined,
  });

  /** A blank to type in. */
  const typed = (f: "name" | "mobile" | "guardianName" | "guardianMobile", label: string, value: string, set: (v: string) => void, placeholder: string) => {
    const tel = f === "mobile" || f === "guardianMobile";
    const ok = tel ? /\d{10}$/.test(value.replace(/[\s-]/g, "")) : value.trim().length > 1;
    return (
      <div className={styles.row}>
        <label htmlFor={fieldId(f)} className={styles.words}>
          {label}
        </label>
        <div className={styles.blankWrap}>
          <span className={styles.blank} data-filled={value ? "" : undefined}>
            {tel && value && (
              <span className={styles.prefix} aria-hidden="true">
                +91
              </span>
            )}
            <TextInput
              {...aria(f)}
              name={f}
              type={tel ? "tel" : "text"}
              inputMode={tel ? "numeric" : undefined}
              autoComplete={f === "name" ? "name" : f === "mobile" ? "tel-national" : "off"}
              maxLength={tel ? 15 : 60}
              required
              value={value}
              placeholder={placeholder}
              className={styles.input}
              onValue={(text) => {
                set(tel ? text.replace(/[^\d+\s-]/g, "") : text);
                clear(f);
              }}
              onKeyDown={f === "name" || f === "mobile" ? onEnter(f, ok) : undefined}
            />
          </span>
          {error(f)}
        </div>
      </div>
    );
  };

  const waHref = reply ? waLink(whatsapp, messageText(sentence, reply.publicId)) : null;
  // before sending: the same request as a WhatsApp message (whatever is filled in so far)
  const waDraft = waLink(whatsapp, count > 0 ? messageText(sentence) : "Hello AIE, I want to know about admission.");
  const callHref = phones[0] ? telHref(phones[0]) : null;

  return (
    <>
      <section className={styles.hero} aria-labelledby="admission-title">
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.left}>
            <h1 id="admission-title" className={styles.h1}>
              Just finish the sentence.
            </h1>

            <form ref={form} noValidate onSubmit={submit} onFocus={centre} className={styles.form} data-hide-bar>
              <fieldset disabled={stage !== "draft"} className={styles.fields}>
                <legend className="visually-hidden">Admission request</legend>
                {typed("name", "Hi, I am", name, setName, "Your name")}
                <ChoiceBlank
                  id={fieldId("study")}
                  label="and I study"
                  placeholder="Your class"
                  groups={groups}
                  value={study}
                  open={open === "study"}
                  error={errors.study}
                  onOpen={(o) => setOpen(o ? "study" : null)}
                  onPick={pickStudy}
                />
                <ChoiceBlank
                  id={fieldId("interest")}
                  label="I want"
                  placeholder="Coaching or course"
                  groups={[{ title: null, choices: interestsFor(study) }]}
                  value={interest}
                  open={open === "interest"}
                  error={errors.interest}
                  onOpen={(o) => setOpen(o ? "interest" : null)}
                  onPick={(c) => {
                    setInterest(c);
                    clear("interest");
                    advance("interest");
                  }}
                />
                <ChoiceBlank
                  id={fieldId("branch")}
                  label="at the"
                  placeholder="Nearest branch"
                  groups={[{ title: null, choices: branches }]}
                  value={branch}
                  open={open === "branch"}
                  error={errors.branch}
                  onOpen={(o) => setOpen(o ? "branch" : null)}
                  onPick={(c) => {
                    setBranch(c);
                    clear("branch");
                    advance("branch");
                  }}
                />
                {typed("mobile", "Call me on", mobile, setMobile, "Mobile number")}

                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={minor}
                    onChange={(e) => {
                      setMinor(e.target.checked);
                      setMinorTouched(true);
                      setConsent(false); // the sentence below changes: agree to the new one
                    }}
                  />
                  <span>I am under 18</span>
                </label>

                {minor && (
                  <div className={styles.guardian}>
                    {typed("guardianName", "My parent or guardian is", guardianName, setGuardianName, "Their name")}
                    {typed("guardianMobile", "on", guardianMobile, setGuardianMobile, "Their mobile number")}
                  </div>
                )}

                <label className={styles.check}>
                  <input
                    {...aria("consent")}
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      clear("consent");
                    }}
                  />
                  <span>{minor ? ADMISSION_CONSENT.minor : ADMISSION_CONSENT.adult}</span>
                </label>
                {error("consent")}
                <p className={styles.policy}>
                  How we use your details: <Link href="/privacy">Privacy Policy</Link>
                </p>

                {/* honeypot */}
                <div className={styles.hp} aria-hidden="true">
                  <label>
                    Company
                    <input name="company" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
              </fieldset>

              {failure && (
                <div className={styles.failure} role="alert">
                  <p>{failure}</p>
                  <div className={styles.failBtns}>
                    <button type="submit" className={styles.smallBtn}>
                      Try again
                    </button>
                    {callHref && (
                      <a href={callHref} className={styles.smallBtn} onClick={() => track("call_click", { source: "admission_error" })}>
                        Call us
                      </a>
                    )}
                  </div>
                </div>
              )}

              {reply ? (
                <div ref={done} tabIndex={-1} className={styles.done}>
                  <p className={styles.doneTitle}>{reply.duplicate ? "We already have this request." : "Request sent."}</p>
                  <p>
                    Enquiry number <strong className={styles.number}>{reply.publicId}</strong>
                  </p>
                  <p>Keep this number. Our counsellor will call {data.callbackTime ? `within ${data.callbackTime}` : "you soon"}.</p>
                  <div className={styles.doneActions}>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.waBtn}
                        onClick={() => track("whatsapp_click", { source: "admission" })}
                      >
                        <WaGlyph />
                        Continue on WhatsApp
                      </a>
                    )}
                    <button type="button" className={styles.smallBtn} onClick={again}>
                      Send another request
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles.sendRow}>
                  <button type="submit" className={styles.send} aria-disabled={stage === "sending"} data-ready={count === ORDER.length || undefined}>
                    <span>{stage === "sending" ? "Sending your request" : "Send my admission request"}</span>
                    <svg ref={sendIcon} width="22" height="22" viewBox="0 0 24 24" className={styles.sendIcon} data-gone={stage === "sending" || undefined} aria-hidden="true">
                      <path d={PLANE_PATH} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                    </svg>
                  </button>
                  <div>
                    <p className={styles.note}>5 blanks. No password. No long form.</p>
                    <span className={styles.progress} aria-hidden="true">
                      {ORDER.map((f) => (
                        <i key={f} data-on={filled[f] || undefined} />
                      ))}
                    </span>
                  </div>
                </div>
              )}
              {stage === "draft" && waDraft && (
                <p className={styles.waRow}>
                  Prefer WhatsApp?{" "}
                  <a
                    href={waDraft}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.waBtn}
                    onClick={() => track("whatsapp_click", { source: "admission" })}
                  >
                    <WaGlyph />
                    Send this on WhatsApp
                  </a>
                </p>
              )}
              <noscript>
                <p className={styles.failure}>This form needs JavaScript. Please call us instead.</p>
              </noscript>
            </form>
          </div>

          <PhonePreview
            sentence={sentence}
            stage={stage}
            typing={typing}
            reply={reply}
            callbackTime={data.callbackTime}
            demoSlot={data.demoSlot}
            waHref={waHref}
            onWhatsApp={() => track("whatsapp_click", { source: "admission" })}
            bubbleRef={bubble}
            phoneRef={phone}
          />
        </div>
      </section>

      <VisitUs branches={data.branches} chosen={branch?.key ?? null} phones={phones} />
    </>
  );
}
