"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import type { Choice, ChoiceGroup } from "./admission";
import styles from "./Admission.module.css";

/**
 * One blank of the sentence with a list of choices. A select-only combobox:
 * focus stays on the blank, the arrow keys move through the chips. The chosen
 * chip's text flies up into the blank.
 */
export function ChoiceBlank<T extends Choice>({
  id,
  label,
  placeholder,
  groups,
  value,
  open,
  error,
  onOpen,
  onPick,
}: {
  id: string;
  label: string;
  placeholder: string;
  groups: Array<Omit<ChoiceGroup, "choices"> & { choices: T[] }>;
  value: T | null;
  open: boolean;
  error: ReactNode;
  onOpen: (open: boolean) => void;
  onPick: (choice: T) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const from = useRef<DOMRect | null>(null);
  const [moved, setMoved] = useState<number | null>(null);

  const all = groups.flatMap((g) => g.choices);
  const active = moved ?? Math.max(0, all.findIndex((c) => c.key === value?.key));

  const show = (next: boolean) => {
    setMoved(null);
    onOpen(next);
  };
  const pick = (c: T) => {
    from.current = document.getElementById(`${id}-${c.key}`)?.getBoundingClientRect() ?? null;
    setMoved(null);
    onPick(c);
  };

  // the words travel from the chip into the blank
  useLayoutEffect(() => {
    const start = from.current;
    const el = text.current;
    from.current = null;
    if (!start || !el || !motionAllowed()) return;
    const end = el.getBoundingClientRect();
    el.animate(
      [
        {
          transform: `translate(${start.left + start.width / 2 - end.left - end.width / 2}px, ${start.top + start.height / 2 - end.top - end.height / 2}px) scale(0.65)`,
        },
        { transform: "none" },
      ],
      { duration: 350, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [value]);

  useEffect(() => {
    if (!open) return;
    panel.current?.scrollIntoView({ block: "nearest", behavior: motionAllowed() ? "smooth" : "auto" });
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) onOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
    // onOpen is stable enough: it only sets state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (step) {
      e.preventDefault();
      if (!open) return show(true);
      setMoved((active + step + all.length) % all.length);
    } else if (open && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      setMoved(e.key === "Home" ? 0 : all.length - 1);
    } else if (open && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      const c = all[active];
      if (c) pick(c);
    } else if (open && e.key === "Escape") {
      e.preventDefault();
      show(false);
    } else if (open && e.key === "Tab") {
      show(false);
    }
  };

  return (
    <div className={styles.row}>
      <label htmlFor={id} id={`${id}-label`} className={styles.words}>
        {label}
      </label>
      <div ref={wrap} className={styles.blankWrap}>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && all[active] ? `${id}-${all[active].key}` : undefined}
          aria-labelledby={`${id}-label`}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={Boolean(error) || undefined}
          aria-required="true"
          className={styles.blank}
          data-filled={value ? "" : undefined}
          onClick={() => show(!open)}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => e.key === " " && e.preventDefault()}
        >
          <span ref={text} className={styles.blankText} data-empty={value ? undefined : ""}>
            {value?.label ?? placeholder}
          </span>
          <svg className={styles.caret} width="14" height="10" viewBox="0 0 14 10" aria-hidden="true">
            <path d="M0 0h14L7 10z" fill="currentColor" />
          </svg>
        </button>
        <div ref={panel} id={`${id}-list`} role="listbox" aria-label={label} className={styles.choices} hidden={!open}>
          {open &&
            groups.map((g, gi) => (
              <div key={g.title ?? "all"} role="group" aria-label={g.title ?? label} className={styles.choiceGroup}>
                {g.title && (
                  <span className={styles.choiceTitle} aria-hidden="true">
                    {g.title}
                  </span>
                )}
                {g.choices.map((c, i) => {
                  const n = all.indexOf(c);
                  return (
                    <span
                      key={c.key}
                      id={`${id}-${c.key}`}
                      role="option"
                      aria-selected={c.key === value?.key}
                      aria-label={c.label}
                      className={styles.chip}
                      data-active={n === active || undefined}
                      style={{ animationDelay: `${Math.min(gi * 45 + i * 30, 300)}ms` }}
                      // keep the focus on the blank
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(c)}
                    >
                      {c.short}
                    </span>
                  );
                })}
              </div>
            ))}
        </div>
        {error && (
          <span id={`${id}-error`} className={styles.error}>
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
