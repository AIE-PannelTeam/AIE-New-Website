"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { RevealOnScroll } from "@/components/motion/RevealOnScroll";
import { isOnScreen, onceInView, useInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { LINE_STAGES, type HomeLine } from "./homeLines";
import { LineArt, type LineColour } from "./LineArt";
import { useStage } from "./StageContext";
import styles from "./LineCards.module.css";

/** The four tracks under the cards, outer ones turning lower so they never cross. */
const WIDE: Array<[LineColour, string]> = [
  ["school", "M158-40V66l42 42h406l34 34v60"],
  ["inter", "M490-40V30l38 38h92l31 31v103"],
  ["diploma", "M822-40V30l-38 38h-92l-31 31v103"],
  ["skill", "M1154-40V66l-42 42H706l-34 34v60"],
];

/** S4: one poster per line, then the four lines become one and run into the ticket below. */
export function LineCards({ lines }: { lines: HomeLine[] }) {
  const { stage } = useStage();
  const sectionRef = useRef<HTMLElement>(null);
  const mergeRef = useRef<HTMLDivElement>(null);
  const seen = useInView(sectionRef, "-25% 0px");

  // Draw the tracks once, when they scroll into view.
  useEffect(() => {
    const el = mergeRef.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    el.dataset.lines = "pending";
    return onceInView(el, () => {
      el.dataset.lines = "done";
    });
  }, []);

  return (
    <section ref={sectionRef} className={styles.section} aria-labelledby="lines-title">
      <div className="container">
        <h2 id="lines-title" className={styles.title}>
          Four lines. One destination.
        </h2>
        <ul role="list" className={styles.grid}>
          {lines.map((c, i) => {
            const active = LINE_STAGES[c.key].includes(stage);
            return (
              <RevealOnScroll as="li" key={c.key} delay={i * 80} className={styles.item}>
                <Link
                  href={c.href}
                  className={`${styles.card} ${styles[c.key]}`}
                  data-line-card
                  data-active={active || undefined}
                  data-play={(seen && active) || undefined}
                >
                  <span className={styles.art}>
                    <LineArt line={c.key} />
                    {active && <span className={styles.here}>You are here</span>}
                  </span>
                  <span className={styles.body}>
                    <span className={styles.cardTitle}>{c.title}</span>
                    <span className={styles.text}>{c.text}</span>
                    <span className={styles.more}>
                      Open this line <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </Link>
              </RevealOnScroll>
            );
          })}
        </ul>
        <div ref={mergeRef} className={styles.merge} aria-hidden="true">
          <svg viewBox="0 0 1312 200" className={styles.wide}>
            {WIDE.map(([line, d]) => (
              <path key={line} d={d} pathLength={1} className={`${styles.track} ${styles[line]}`} />
            ))}
          </svg>
          <svg viewBox="0 0 60 100" className={styles.narrow}>
            {WIDE.map(([line], i) => (
              <path key={line} d={`M${15 + i * 10} 0v102`} pathLength={1} className={`${styles.track} ${styles[line]}`} />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
