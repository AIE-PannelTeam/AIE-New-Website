"use client";
import { useEffect, useState, type RefObject } from "react";

/** Tracks whether an element is on screen (for pausing loops). */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = "0px"): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

/**
 * Calls onEnter once when the element's top reaches 80% of the viewport
 * (Prompt 00: scroll-in animations run once, trigger "top 80%").
 * Returns a cleanup function.
 */
export function onceInView(el: Element, onEnter: () => void): () => void {
  const io = new IntersectionObserver(
    (entries) => {
      // also fire for content the visitor jumped past (End key, anchor links)
      if (entries.some((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)) {
        io.disconnect();
        onEnter();
      }
    },
    { rootMargin: "0px 0px -20% 0px" },
  );
  io.observe(el);
  return () => io.disconnect();
}

/** true if any part of el is inside the viewport right now. */
export function isOnScreen(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.top < window.innerHeight && r.bottom > 0;
}
