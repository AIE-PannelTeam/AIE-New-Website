"use client";
import { useSyncExternalStore } from "react";

/**
 * true when full motion is allowed. Reads <html data-motion>, set before
 * first paint by MOTION_SCRIPT (reduced-motion preference or low-end device).
 * On the server and during hydration it returns false, so nothing animates
 * until the client has decided.
 */
function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onChange = () => {
    if (mq.matches) document.documentElement.dataset.motion = "reduced";
    cb();
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const getSnapshot = () => document.documentElement.dataset.motion === "full";
const getServerSnapshot = () => false;

export function useMotionAllowed(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Same check, for code outside React (effects, event handlers). */
export function motionAllowed(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.motion === "full";
}
