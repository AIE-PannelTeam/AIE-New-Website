"use client";

import { useRef, type KeyboardEvent } from "react";
import { useFlipIndicator } from "@/hooks/useFlipIndicator";
import { LEVEL_TABS } from "./catalog";
import { useBuilder } from "./BuilderContext";
import styles from "./Programs.module.css";

export const BUILDER_PANEL_ID = "batch-builder-panel";

/** Level tabs. The accent pill slides between tabs (FLIP 350ms in-out). */
export function LevelTabs() {
  const { sel, setLevel } = useBuilder();
  const ref = useRef<HTMLDivElement>(null);
  useFlipIndicator(ref, '[aria-selected="true"] [data-ind]', [sel.level]);

  const go = (i: number) => {
    const tab = LEVEL_TABS[(i + LEVEL_TABS.length) % LEVEL_TABS.length]!;
    setLevel(tab.slug);
    ref.current?.querySelector<HTMLElement>(`[data-level="${tab.slug}"]`)?.focus();
  };

  const onKey = (e: KeyboardEvent, i: number) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) {
      e.preventDefault();
      go(i + d);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      go(e.key === "Home" ? 0 : LEVEL_TABS.length - 1);
    }
  };

  return (
    <div ref={ref} role="tablist" aria-label="Your level" className={styles.tabs}>
      {LEVEL_TABS.map((t, i) => {
        const on = t.slug === sel.level;
        return (
          <button
            key={t.slug}
            id={`level-tab-${t.slug}`}
            type="button"
            role="tab"
            data-level={t.slug}
            aria-selected={on}
            aria-controls={BUILDER_PANEL_ID}
            tabIndex={on ? 0 : -1}
            className={styles.tab}
            onClick={() => setLevel(t.slug)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {on && <span data-ind className={styles.tabInd} aria-hidden="true" />}
            <span className={styles.tabText}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
