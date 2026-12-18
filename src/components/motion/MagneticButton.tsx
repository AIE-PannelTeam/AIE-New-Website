"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";

const REACH = 80; // px around the button where it starts to pull
const MAX = 6; // px of travel at most

/**
 * Pulls its child a few pixels towards the pointer when the pointer is within
 * 80px (desktop mouse only, full motion only); eases back in 200ms. Touch
 * devices keep the normal press effect of the button itself.
 */
export function MagneticButton({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionAllowed() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;

    const apply = () => {
      frame = 0;
      el.style.transform = x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : "";
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const outside = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (outside > REACH) {
        if (x || y) {
          x = 0;
          y = 0;
          el.style.transition = "transform 200ms var(--ease-out)";
          if (!frame) frame = requestAnimationFrame(apply);
        }
        return;
      }
      const pull = 1 - outside / REACH;
      x = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 2 + REACH))) * MAX * pull;
      y = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 2 + REACH))) * MAX * pull;
      el.style.transition = "transform 80ms linear";
      if (!frame) frame = requestAnimationFrame(apply);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      el.style.transform = "";
      el.style.transition = "";
    };
  }, []);

  return (
    <span ref={ref} className={className} style={{ display: "inline-flex" }}>
      {children}
    </span>
  );
}
