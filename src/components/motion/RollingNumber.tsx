"use client";

import { useEffect, useRef } from "react";
import { isOnScreen, onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import styles from "./RollingNumber.module.css";

/**
 * Odometer number. The server HTML already shows the real value (each column
 * is parked on its final digit). If the number starts below the fold, the
 * columns roll one full turn back to the same digit once (900ms, stagger 90ms).
 */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const digits = String(value).split("");

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    // Park each column on its real digit one full turn earlier, so the roll
    // never shows a 0 or a wrong number before it starts.
    const cols = Array.from(el.querySelectorAll<HTMLElement>("[data-col]"));
    const finals = cols.map((c) => c.style.transform);
    cols.forEach((c) => {
      const d = Number(c.dataset.col);
      c.style.transition = "none";
      c.style.transform = `translateY(-${(d / (11 + d)) * 100}%)`;
    });
    return onceInView(el, () => {
      cols.forEach((c, i) => {
        c.style.transition = "";
        c.style.transitionDelay = `${i * 90}ms`;
        c.style.transform = finals[i]!;
      });
    });
  }, [value]);

  return (
    <span ref={ref} className={[styles.num, className].filter(Boolean).join(" ")}>
      <span className="visually-hidden">{value}</span>
      <span className={styles.cols} aria-hidden="true">
        {digits.map((ch, i) => {
          const d = Number(ch);
          if (Number.isNaN(d)) return <span key={i}>{ch}</span>;
          const stack = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, ...Array.from({ length: d + 1 }, (_, k) => k)];
          return (
            <span key={i} className={styles.window}>
              <span data-col={d} className={styles.col} style={{ transform: `translateY(-${(10 + d) / stack.length * 100}%)` }}>
                {stack.map((n, k) => (
                  <span key={k}>{n}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
