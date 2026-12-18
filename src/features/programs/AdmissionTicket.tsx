"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TickerNumber } from "@/components/motion/TickerNumber";
import { Button } from "@/components/ui/Button";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { telHref } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { levelTab, programLine, timingByKey } from "./catalog";
import { useBuilder } from "./BuilderContext";
import { EnquirySheet, type Channel } from "./EnquirySheet";
import { StreamArt } from "./StreamArt";
import {
  branchName,
  chosenTiming,
  computeTotal,
  formatINR,
  streamName,
  studyDetail,
  ticketCode,
  UNIT_SUFFIX,
  whatsappTicketMessage,
  type TicketLine,
  type Total,
} from "./ticket";
import styles from "./Ticket.module.css";

/** Text for the total, e.g. "₹12,000", "₹2,500 / month" or "Fee on request". */
export function totalText(total: Total): string {
  if (total.status === "empty") return "₹0";
  if (total.status === "request") return "Fee on request";
  return total.parts.map((p) => `${formatINR(p.amount)}${UNIT_SUFFIX[p.unit]}`).join(" + ");
}

/** Decorative barcode drawn from the ticket code (same code = same bars). */
function Barcode({ code }: { code: string }) {
  const bars: Array<{ x: number; w: number }> = [];
  let x = 0;
  let seed = [...code].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  while (x < 360) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const w = 2 + ((seed >>> 16) % 4);
    bars.push({ x, w });
    x += w + 2 + ((seed >>> 8) % 4);
  }
  return (
    <svg className={styles.barcode} viewBox="0 0 360 64" preserveAspectRatio="none" aria-hidden="true">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y="0" width={b.w} height="64" />
      ))}
    </svg>
  );
}

function Line({ line, leaving, onRemove }: { line: TicketLine; leaving?: boolean; onRemove?: () => void }) {
  return (
    <li className={styles.line} data-line={line.key} data-leaving={leaving || undefined}>
      <span className={styles.lineName}>{line.name}</span>
      <span className={styles.lineFee}>{line.fee === null ? "Fee on request" : `${formatINR(line.fee)}${UNIT_SUFFIX[line.unit]}`}</span>
      {onRemove && (
        <button type="button" className={styles.remove} onClick={onRemove} tabIndex={leaving ? -1 : 0}>
          <span className="visually-hidden">Remove {line.name}</span>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </li>
  );
}

/**
 * The admission ticket. `aside` = sticky desktop/tablet ticket (prints in on
 * load, receives flying subject names); `sheet` = the same ticket inside the
 * mobile bottom sheet.
 */
export function AdmissionTicket({ variant }: { variant: "aside" | "sheet" }) {
  const { catalog, sel, lines, whatsapp, phone, toggleSubject, setCustom, flight } = useBuilder();
  const ref = useRef<HTMLDivElement>(null);
  const total = computeTotal(lines);
  const code = ticketCode(sel);
  const stream = streamName(catalog, sel);
  const title = [levelTab(sel.level).label, stream].filter(Boolean).join(" · ");
  const timing = chosenTiming(catalog, sel);
  const detail = studyDetail(catalog, sel);
  const sub = [timing ? timingByKey(timing).label : null, branchName(catalog, sel.branch) || null].filter(Boolean).join(" · ");
  const message = whatsappTicketMessage(catalog, sel);
  const wa = waLink(whatsapp, message);
  const askWa = waLink(whatsapp, "Hello AIE, I need help choosing my subjects and batch.");

  // ---------- lines leaving: collapse + fade 200ms before they unmount
  const prevLines = useRef<TicketLine[]>(lines);
  const [leaving, setLeaving] = useState<TicketLine[]>([]);
  useEffect(() => {
    const now = new Set(lines.map((l) => l.key));
    const gone = prevLines.current.filter((l) => !now.has(l.key));
    prevLines.current = lines;
    if (!gone.length || !motionAllowed()) return;
    setLeaving((cur) => [...cur.filter((l) => !now.has(l.key)), ...gone]);
    const t = window.setTimeout(() => setLeaving((cur) => cur.filter((l) => !gone.some((g) => g.key === l.key))), 220);
    return () => window.clearTimeout(t);
  }, [lines]);

  // ---------- new lines: "print" left -> right; after a flight lands when one is in the air
  const seen = useRef<Set<string> | null>(null);
  const lastFlight = useRef(0);
  useLayoutEffect(() => {
    const root = ref.current;
    const keys = new Set(lines.map((l) => l.key));
    const before = seen.current;
    seen.current = keys;
    if (!root || !before || !motionAllowed()) return;

    const visible = root.getBoundingClientRect().width > 0;
    for (const key of keys) {
      if (before.has(key)) continue;
      const el = root.querySelector<HTMLElement>(`[data-line="${key}"]`);
      if (!el) continue;
      const flying = variant === "aside" && visible && flight && flight.n !== lastFlight.current && `s${flight.id}` === key;
      if (flying) {
        lastFlight.current = flight.n;
        flyInto(flight.text, flight.from, el);
      }
      el.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
        duration: 250,
        delay: flying ? 470 : 0,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      });
    }
  }, [lines, flight, variant]);

  // ---------- tear on send, re-join when the visitor comes back
  const [torn, setTorn] = useState(false);
  useEffect(() => {
    if (!torn) return;
    let hidden = false;
    const onVis = () => {
      if (document.visibilityState === "hidden") hidden = true;
      else if (hidden) setTorn(false);
    };
    document.addEventListener("visibilitychange", onVis);
    const t = window.setTimeout(() => !hidden && setTorn(false), 2600);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.clearTimeout(t);
    };
  }, [torn]);

  // ---------- enquiry sheet
  const [sheet, setSheet] = useState<Channel | null>(null);
  const closeSheet = useCallback(() => setSheet(null), [setSheet]);
  const onSent = useCallback((ch: Channel) => {
    if (ch === "whatsapp" && motionAllowed()) setTorn(true);
  }, []);

  const empty = lines.length === 0;
  const shown = [...lines, ...leaving.filter((l) => !lines.some((x) => x.key === l.key))];

  return (
    <div ref={ref} className={styles.ticket} data-variant={variant} data-route-line={programLine(sel.level, sel.stream)}>
      <div className={styles.top}>
        <div className={styles.head}>
          <div>
            <p className={`label ${styles.kicker}`}>Admission ticket</p>
            <p className={styles.sub}>{sub || "Pick a timing and branch location."}</p>
          </div>
          {/* re-keyed: the drawing is stamped again for each new choice */}
          <span key={`${sel.level}-${sel.stream}`} className={styles.stamp} data-art-play>
            <StreamArt slug={sel.stream} />
          </span>
        </div>
        <p className={styles.title}>{title}</p>
        {detail && <p className={styles.detail}>{detail}</p>}

        {shown.length > 0 && (
          <ul role="list" className={styles.lines} aria-label="Subjects on your ticket">
            {shown.map((l) => {
              const isLeaving = !lines.some((x) => x.key === l.key);
              return (
                <Line
                  key={l.key}
                  line={l}
                  leaving={isLeaving}
                  onRemove={isLeaving ? undefined : () => (l.subjectId === null ? setCustom("") : toggleSubject(l.subjectId))}
                />
              );
            })}
          </ul>
        )}
      </div>

      <div className={styles.perf} aria-hidden="true" />

      <div className={styles.stub} data-torn={torn || undefined}>
        <p className={`label ${styles.totalLabel}`}>
          Total · {lines.length} {lines.length === 1 ? "subject" : "subjects"}
        </p>
        {empty ? (
          <p className={styles.zero}>Pick at least one subject.</p>
        ) : total.status === "ok" && total.parts.length === 1 ? (
          <p className={styles.total} aria-live="polite">
            <TickerNumber text={formatINR(total.parts[0]!.amount)} />
            {UNIT_SUFFIX[total.parts[0]!.unit] && <span className={styles.totalUnit}>{UNIT_SUFFIX[total.parts[0]!.unit]}</span>}
          </p>
        ) : total.status === "ok" ? (
          <ul role="list" className={styles.totalParts} aria-live="polite">
            {total.parts.map((p) => (
              <li key={p.unit}>
                <TickerNumber text={formatINR(p.amount)} />
                <span className={styles.totalUnit}>{UNIT_SUFFIX[p.unit] || " for subjects"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.totalRequest} aria-live="polite">
            Fee on request
          </p>
        )}

        <Barcode code={code} />
        <p className={styles.code}>{code}</p>

        <div className={styles.actions}>
          {wa ? (
            <Button variant="whatsapp" size="md" disabled={empty} onClick={() => setSheet("whatsapp")}>
              Send ticket on WhatsApp
            </Button>
          ) : (
            <Button variant="accent" size="md" disabled={empty} onClick={() => setSheet("form")}>
              Send admission request
            </Button>
          )}
          <Button variant="outline-dark" size="md" disabled={empty} onClick={() => setSheet("callback")}>
            Request a callback
          </Button>
          {empty && (askWa || phone) && (
            <a
              className={styles.ask}
              href={askWa ?? telHref(phone!)}
              {...(askWa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              onClick={() => track(askWa ? "whatsapp_click" : "call_click", { source: "programs_counsellor" })}
            >
              Ask a counsellor
            </a>
          )}
        </div>
        <p className={styles.note}>Final fee is confirmed at the branch.</p>
      </div>

      <EnquirySheet
        open={sheet !== null}
        channel={sheet ?? "form"}
        waHref={wa}
        phone={phone}
        onClose={closeSheet}
        onSent={onSent}
        payload={{
          level: sel.level,
          stream: sel.stream,
          scheme: sel.scheme,
          semester: sel.semester,
          subjects: lines.map((l) => ({ id: l.subjectId, name: l.name, fee: l.fee, unit: l.unit })),
          timing: timing ? timingByKey(timing).type : null,
          branch: sel.branch,
          ticketCode: code,
          sourcePage: "/programs",
        }}
      />
    </div>
  );
}

/** Clone of the subject name that arcs into the ticket line (500ms). */
function flyInto(text: string, from: DOMRect, target: HTMLElement) {
  const to = target.querySelector<HTMLElement>("[class]")?.getBoundingClientRect() ?? target.getBoundingClientRect();
  if (to.bottom < 0 || to.top > window.innerHeight) return;
  const ghost = document.createElement("span");
  ghost.textContent = text;
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = styles.ghost!;
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px` });
  document.body.appendChild(ghost);
  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const anim = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 90}px) scale(0.9)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.82)`, opacity: 0.2 },
    ],
    { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
  anim.onfinish = () => ghost.remove();
  anim.oncancel = () => ghost.remove();
}
