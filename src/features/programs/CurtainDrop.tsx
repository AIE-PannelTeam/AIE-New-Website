"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isOnScreen, onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import styles from "./Programs.module.css";

/**
 * Lets the ticket down like a curtain, once, when the page opens (CSS only, so
 * it starts with the first paint). On tablets the ticket is lower down the
 * page, so there the curtain waits until it is scrolled to.
 */
export function CurtainDrop({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    el.dataset.wait = "true";
    return onceInView(el, () => {
      delete el.dataset.wait;
    });
  }, []);
  return (
    <div ref={ref} className={styles.curtain}>
      <div className={styles.cloth}>{children}</div>
      <span className={styles.roll} aria-hidden="true" />
    </div>
  );
}
