"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useMotionAllowed } from "@/hooks/useMotionAllowed";
import { usePageVisibility } from "@/hooks/usePageVisibility";
import { examYear, getCountdown, pad2, type Countdown as CountdownValue } from "./exams";
import styles from "./Entrance.module.css";

/**
 * One flip card. When the value changes the top half folds down (0 -> -90deg,
 * 150ms) and the new bottom half folds in (90 -> 0deg, 150ms). Only the card
 * whose value changed flips; with reduced motion the number just changes.
 */
function FlipCard({ value, unit, animate }: { value: string; unit: string; animate: boolean }) {
  const [last, setLast] = useState(value);
  const [flip, setFlip] = useState<{ from: string; to: string; n: number } | null>(null);

  // "store the previous value" pattern: react to a new value during render, no effect needed
  if (value !== last) {
    setLast(value);
    setFlip(animate ? { from: last, to: value, n: (flip?.n ?? 0) + 1 } : null);
  }

  return (
    <div className={styles.flipCard}>
      <div className={styles.face} aria-hidden="true">
        <div className={`${styles.half} ${styles.upper}`}>
          <span>{value}</span>
        </div>
        <div className={`${styles.half} ${styles.lower}`}>
          <span>{flip ? flip.from : value}</span>
        </div>
        {flip && (
          <>
            <div key={`t${flip.n}`} className={`${styles.half} ${styles.upper} ${styles.flapTop}`}>
              <span>{flip.from}</span>
            </div>
            <div
              key={`b${flip.n}`}
              className={`${styles.half} ${styles.lower} ${styles.flapBottom}`}
              onAnimationEnd={() => setFlip(null)}
            >
              <span>{flip.to}</span>
            </div>
          </>
        )}
        <i className={styles.split} />
      </div>
      <span className={styles.unit}>{unit}</span>
    </div>
  );
}

/** Server clock offset, measured once per visit and again when the tab comes back. */
async function measureOffset(): Promise<number | null> {
  try {
    const t0 = Date.now();
    const res = await fetch("/api/time", { cache: "no-store" });
    const { now } = (await res.json()) as { now?: number };
    const t1 = Date.now();
    return typeof now === "number" ? now - (t0 + t1) / 2 : null;
  } catch {
    return null;
  }
}

/**
 * Exam countdown (Asia/Kolkata). The first render uses the server's time so the
 * HTML and hydration match; the browser then corrects to the live server clock.
 * Ticks only while the tab is visible.
 */
export function Countdown({
  date,
  examName,
  serverNow,
  whatsappHref,
  onNotify,
}: {
  date: string | null;
  examName: string;
  serverNow: number;
  whatsappHref: string | null;
  onNotify: () => void;
}) {
  const [now, setNow] = useState(serverNow);
  const offset = useRef(0);
  const visible = usePageVisibility();
  const animate = useMotionAllowed();
  const value: CountdownValue = getCountdown(date, now);
  const ticking = value.kind === "future" || value.kind === "today";

  useEffect(() => {
    if (!visible || !ticking) return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = () => {
      const t = Date.now() + offset.current;
      setNow(t);
      timer = setTimeout(tick, 1000 - (t % 1000) + 5);
    };
    timer = setTimeout(tick, 0);
    void measureOffset().then((o) => {
      if (stopped || o === null) return;
      offset.current = o;
      clearTimeout(timer);
      tick();
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [visible, ticking]);

  if (value.kind === "tba") {
    return (
      <div className={styles.stateCard}>
        <p className={styles.stateTitle}>Exam date to be announced</p>
        <p className={styles.stateText}>The countdown starts as soon as the official {examName} date is notified.</p>
        {whatsappHref ? (
          <Button href={whatsappHref} variant="whatsapp" size="md">
            Get notified on WhatsApp
          </Button>
        ) : (
          <Button variant="accent" size="md" onClick={onNotify}>
            Get notified
          </Button>
        )}
      </div>
    );
  }

  if (value.kind === "past") {
    return (
      <div className={styles.stateCard}>
        <p className={styles.stateTitle}>Exam completed. Counselling help is open.</p>
        <p className={styles.stateText}>Get help with option entry and choosing the right college.</p>
        <Link href="/careers" className={styles.stateLink}>
          Get counselling help <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  }

  if (value.kind === "today") {
    return (
      <div className={styles.stateCard}>
        <p className={styles.stateTitle}>It&apos;s {examName} day. All the best!</p>
      </div>
    );
  }

  const parts = [
    { v: String(value.days).padStart(2, "0"), unit: "Days" },
    { v: pad2(value.hours), unit: "Hours" },
    { v: pad2(value.minutes), unit: "Minutes" },
    { v: pad2(value.seconds), unit: "Seconds" },
  ];

  return (
    <div>
      <div className={styles.countdown} role="timer" aria-label={`Time left until ${examName}`}>
        {parts.map((p) => (
          <FlipCard key={p.unit} value={p.v} unit={p.unit} animate={animate} />
        ))}
      </div>
      <p className="visually-hidden">
        {value.days} days, {value.hours} hours and {value.minutes} minutes left until {examName}.
      </p>
      <p className={styles.note}>
        Countdown to {examName} {examYear(date)} · date set by AIE office after official notification
      </p>
    </div>
  );
}
