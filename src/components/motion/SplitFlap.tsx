"use client";

import { useEffect, useRef } from "react";
import styles from "./SplitFlap.module.css";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const TICK_MS = 60;

/**
 * Departure-board text. Renders the final text (server + screen readers);
 * each time `play` changes to a new truthy value, every character flips
 * through 2-3 random glyphs before settling, rippling left to right.
 * The caller decides when to play (scroll-in, live update) and checks motion.
 */
export function SplitFlap({ text, play, delay = 0, className }: { text: string; play: number; delay?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !play) return;
    const target = text.toUpperCase();
    const settleAt = Array.from(target, (_, i) => 2 + Math.floor(Math.random() * 2) + Math.floor(i / 4));
    const last = Math.max(0, ...settleAt);
    let tick = 0;
    let interval: number | undefined;

    const render = () => {
      el.textContent = Array.from(target, (ch, i) =>
        ch === " " || tick >= settleAt[i]! ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      ).join("");
    };

    const start = window.setTimeout(() => {
      render();
      interval = window.setInterval(() => {
        tick++;
        render();
        if (tick >= last) window.clearInterval(interval);
      }, TICK_MS);
    }, delay);

    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
      el.textContent = target;
    };
  }, [play, text, delay]);

  return (
    <span className={[styles.flap, className].filter(Boolean).join(" ")}>
      <span className="visually-hidden">{text}</span>
      <span ref={ref} aria-hidden="true">
        {text.toUpperCase()}
      </span>
    </span>
  );
}
