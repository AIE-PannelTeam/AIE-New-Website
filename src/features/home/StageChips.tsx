"use client";

import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { CHIPS } from "@/components/line-map/data";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { track } from "@/lib/analytics/track";
import { useStage } from "./StageContext";
import styles from "./Hero.module.css";

/** "Where are you now" radiogroup. Gold fill slides between chips (FLIP, 250ms). */
export function StageChips() {
  const { stage, setStage } = useStage();
  const listRef = useRef<HTMLDivElement>(null);
  const lastRect = useRef<DOMRect | null>(null);

  useLayoutEffect(() => {
    const ind = listRef.current?.querySelector<HTMLElement>('[aria-checked="true"] [data-ind]');
    if (!ind) return;
    const next = ind.getBoundingClientRect();
    const prev = lastRect.current;
    lastRect.current = next;
    if (!prev || !motionAllowed() || (prev.left === next.left && prev.top === next.top)) return;
    ind.style.transition = "none";
    ind.style.transformOrigin = "0 0";
    ind.style.transform = `translate(${prev.left - next.left}px, ${prev.top - next.top}px) scaleX(${prev.width / next.width})`;
    void ind.offsetWidth; // apply the inverted state before animating back
    ind.style.transition = "transform 250ms var(--ease-out)";
    ind.style.transform = "";
  }, [stage]);

  // keep the stored rect fresh after resizes (chips may re-wrap)
  useLayoutEffect(() => {
    const onResize = () => {
      lastRect.current = listRef.current?.querySelector('[aria-checked="true"] [data-ind]')?.getBoundingClientRect() ?? null;
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const choose = (i: number, focus = false) => {
    const chip = CHIPS[(i + CHIPS.length) % CHIPS.length]!;
    if (chip.stage !== stage) {
      setStage(chip.stage);
      track("route_chip_select", { stage: chip.stage });
    }
    if (focus) listRef.current?.querySelector<HTMLElement>(`[data-stage="${chip.stage}"]`)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (delta) {
      e.preventDefault();
      choose(i + delta, true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      choose(e.key === "Home" ? 0 : CHIPS.length - 1, true);
    }
  };

  return (
    <div ref={listRef} role="radiogroup" aria-label="Where are you now" className={styles.chips}>
      {CHIPS.map((c, i) => {
        const checked = c.stage === stage;
        return (
          <button
            key={c.stage}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-stage={c.stage}
            className={styles.chip}
            onClick={() => choose(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {checked && <span data-ind className={styles.chipInd} aria-hidden="true" />}
            <span className={styles.chipText}>{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}
