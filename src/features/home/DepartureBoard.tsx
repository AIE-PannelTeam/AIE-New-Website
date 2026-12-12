"use client";

import { useEffect, useRef, useState } from "react";
import { SplitFlap } from "@/components/motion/SplitFlap";
import { isOnScreen, onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { usePageVisibility } from "@/hooks/usePageVisibility";
import { track } from "@/lib/analytics/track";
import type { Notice, NoticeType } from "@/lib/data/types";
import { formatBoardDate, formatPhone, telHref } from "@/lib/format";
import styles from "./DepartureBoard.module.css";

const TYPE_LABEL: Record<NoticeType, string> = {
  new_batch: "New batch",
  result: "Result",
  test: "Test",
  event: "Event",
};

const POLL_MS = 60_000;
const ROW_STAGGER_MS = 150;
const HIGHLIGHT_MS = 2000;

function Row({ n, play, delay, fresh }: { n: Notice; play: number; delay: number; fresh: boolean }) {
  const cells = (
    <>
      <SplitFlap text={TYPE_LABEL[n.type]} play={play} delay={delay} className={styles.type} />
      <SplitFlap text={n.title} play={play} delay={delay} className={styles.title} />
      <SplitFlap text={formatBoardDate(n.date)} play={play} delay={delay} className={styles.date} />
      <SplitFlap text={n.status} play={play} delay={delay} className={styles.status} />
    </>
  );
  const external = n.link ? /^https?:/.test(n.link) : false;
  return (
    <li className={styles.rowWrap} data-fresh={fresh || undefined}>
      {n.link ? (
        <a
          href={n.link}
          className={styles.row}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {cells}
        </a>
      ) : (
        <div className={styles.row}>{cells}</div>
      )}
    </li>
  );
}

/** S5 board: split-flap on scroll-in, polls every 60s, flips only new rows. */
export function DepartureBoard({ initial, phone }: { initial: Notice[]; phone: string | null }) {
  const [notices, setNotices] = useState(initial);
  const [play, setPlay] = useState<Record<string, number>>({});
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const listRef = useRef<HTMLUListElement>(null);
  const known = useRef(new Set(initial.map((n) => n.id)));
  const visible = usePageVisibility();

  // Flip every row once when the board scrolls into view.
  useEffect(() => {
    const el = listRef.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    return onceInView(el, () => {
      setPlay(Object.fromEntries(initial.map((n) => [n.id, 1])));
    });
  }, [initial]);

  // Live updates: poll while the tab is visible.
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/notices", { cache: "no-store" });
        if (!res.ok) return;
        const { notices: next } = (await res.json()) as { notices: Notice[] };
        if (cancelled) return;
        const added = next.filter((n) => !known.current.has(n.id)).map((n) => n.id);
        next.forEach((n) => known.current.add(n.id));
        setNotices(next);
        if (added.length) {
          if (motionAllowed()) setPlay((p) => ({ ...p, ...Object.fromEntries(added.map((id) => [id, (p[id] ?? 0) + 1])) }));
          setFresh(new Set(added));
          window.setTimeout(() => !cancelled && setFresh(new Set()), HIGHLIGHT_MS);
        }
      } catch {
        /* offline or server error: keep what is on screen */
      }
    };
    const id = window.setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [visible]);

  return (
    <ul ref={listRef} role="list" className={styles.board} aria-live="polite">
      {notices.length === 0 ? (
        <li className={styles.rowWrap}>
          {phone ? (
            <a href={telHref(phone)} className={`${styles.row} ${styles.empty}`} onClick={() => track("call_click", { source: "board" })}>
              <span className={styles.type}>No new updates · Call us</span>
              <span className={styles.status}>{formatPhone(phone)}</span>
            </a>
          ) : (
            <div className={`${styles.row} ${styles.empty}`}>
              <span className={styles.type}>No new updates</span>
            </div>
          )}
        </li>
      ) : (
        notices.map((n, i) => (
          <Row key={n.id} n={n} play={play[n.id] ?? 0} delay={i * ROW_STAGGER_MS} fresh={fresh.has(n.id)} />
        ))
      )}
    </ul>
  );
}
