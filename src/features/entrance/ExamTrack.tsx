"use client";

import { useEffect, useRef } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import styles from "./Entrance.module.css";

const STATIONS = [
  { title: "Notes", sub: "chapter-wise, AIE made" },
  { title: "DPP", sub: "daily practice paper" },
  { title: "Weekly test", sub: "rank inside batch" },
  { title: "Mock exam", sub: "exam-day pattern" },
  { title: "Counselling", sub: "option entry help" },
];

/**
 * Five stations on a line. The line fills with scroll (from the section's top at
 * 80% of the screen until its centre reaches the screen centre); each station
 * lights up with a small pop when the line reaches it. In the HTML and with
 * reduced motion the line is simply full.
 */
export function ExamTrack() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed()) return;
    const dots = Array.from(el.querySelectorAll<HTMLElement>("[data-station]"));
    let frame = 0;

    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.8;
      const end = vh * 0.5 - r.height / 2;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end)));
      el.style.setProperty("--p", p.toFixed(4));
      dots.forEach((d, i) => {
        const lit = p >= i / (dots.length - 1) - 0.001;
        if (lit !== (d.dataset.lit === "on")) d.dataset.lit = lit ? "on" : "off";
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    el.dataset.live = "";
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      delete el.dataset.live;
      el.style.removeProperty("--p");
    };
  }, []);

  return (
    <div ref={ref} className={styles.track}>
      <i className={styles.trackRail} aria-hidden="true">
        <i className={styles.trackFill} />
      </i>
      <ol className={styles.trackList} aria-label="Your track to exam day">
      {STATIONS.map((s, i) => (
        <li key={s.title} className={styles.station}>
          <span className={styles.stationDot} data-station data-lit="on" aria-hidden="true">
            {i + 1}
          </span>
          <span className={styles.stationTitle}>{s.title}</span>
          <span className={styles.stationSub}>{s.sub}</span>
        </li>
      ))}
      </ol>
    </div>
  );
}
