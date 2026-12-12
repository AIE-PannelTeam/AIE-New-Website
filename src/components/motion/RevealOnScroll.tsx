"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { isOnScreen, onceInView } from "@/hooks/useInView";
import { motionAllowed } from "@/hooks/useMotionAllowed";

interface Props {
  as?: ElementType;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Fades + lifts content in once (translateY 32 -> 0) when it scrolls into view.
 * Content is visible in the HTML; it is hidden only after JS runs, only when
 * below the fold, and never with reduced motion.
 */
export function RevealOnScroll({ as: Tag = "div", delay = 0, className, style, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed() || isOnScreen(el)) return;
    el.dataset.reveal = "pending";
    return onceInView(el, () => {
      el.dataset.reveal = "done";
    });
  }, []);

  return (
    <Tag ref={ref} className={className} style={{ ...style, ["--reveal-delay" as string]: `${delay}ms` }}>
      {children}
    </Tag>
  );
}
