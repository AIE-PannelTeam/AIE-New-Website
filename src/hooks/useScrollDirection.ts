"use client";
import { useEffect, useState } from "react";

export interface ScrollState {
  /** scrolled past `threshold` px */
  scrolled: boolean;
  /** true while scrolling down (past the threshold) */
  goingDown: boolean;
}

export function useScrollDirection(threshold = 80): ScrollState {
  const [state, setState] = useState<ScrollState>({ scrolled: false, goingDown: false });
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;
      if (Math.abs(delta) < 6 && y > threshold) return; // ignore jitter
      lastY = y;
      setState((prev) => {
        const next = { scrolled: y > threshold, goingDown: y > threshold && delta > 0 };
        return prev.scrolled === next.scrolled && prev.goingDown === next.goingDown ? prev : next;
      });
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return state;
}
