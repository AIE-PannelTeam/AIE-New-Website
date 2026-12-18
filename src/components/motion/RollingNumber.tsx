"use client";

import { useEffect, useRef } from "react";
import { onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import styles from "./RollingNumber.module.css";

/**
 * Odometer number that counts up from 0. Each column holds 0-9 and then 0 up
 * to its digit; it rolls from the first 0 to the digit (one full turn and a
 * bit), right-hand columns a little later, once, when it comes into view
 * (also when it is on screen at load). The HTML holds the real value: without
 * JavaScript or with reduced motion the number simply stands there.
 */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const digits = String(value).split("");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motionAllowed()) {
      el.dataset.rolled = "";
      return;
    }
    return onceInView(el, () => {
      // next frame, so the parked 0 is painted before the roll starts
      requestAnimationFrame(() => {
        el.dataset.rolled = "";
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
              <span
                className={styles.col}
                style={{ transform: `translateY(-${((10 + d) / stack.length) * 100}%)`, transitionDelay: `${i * 140}ms` }}
              >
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
