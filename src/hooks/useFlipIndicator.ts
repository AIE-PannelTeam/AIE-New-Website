"use client";
import { useLayoutEffect, useRef, type DependencyList, type RefObject } from "react";
import { motionAllowed } from "./useMotionAllowed";

/**
 * Slides a "selected" pill from the old item to the new one (FLIP, transform only).
 * The pill is rendered inside the selected item; `selector` finds it in `root`.
 */
export function useFlipIndicator(
  root: RefObject<HTMLElement | null>,
  selector: string,
  deps: DependencyList,
  transition = "transform 350ms var(--ease-in-out)",
) {
  const last = useRef<DOMRect | null>(null);

  useLayoutEffect(() => {
    const ind = root.current?.querySelector<HTMLElement>(selector);
    if (!ind) return;
    const next = ind.getBoundingClientRect();
    const prev = last.current;
    last.current = next;
    if (!prev || !motionAllowed() || (prev.left === next.left && prev.top === next.top)) return;
    ind.style.transition = "none";
    ind.style.transformOrigin = "0 0";
    ind.style.transform = `translate(${prev.left - next.left}px, ${prev.top - next.top}px) scaleX(${prev.width / next.width})`;
    void ind.offsetWidth;
    ind.style.transition = transition;
    ind.style.transform = "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useLayoutEffect(() => {
    const onResize = () => {
      last.current = root.current?.querySelector(selector)?.getBoundingClientRect() ?? null;
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [root, selector]);
}
