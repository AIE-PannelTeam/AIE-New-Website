"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";
import { AdmissionTicket, totalText } from "./AdmissionTicket";
import { useBuilder } from "./BuilderContext";
import { computeTotal } from "./ticket";
import styles from "./Sheet.module.css";

/**
 * Mobile (<768px): "{n} subjects · ₹total · View ticket" bar fixed at the
 * bottom; opens the full ticket in a bottom sheet. The count bounces on change
 * (instead of the desktop fly animation).
 */
export function MobileTicketBar() {
  const { lines } = useBuilder();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useScrollLock(open);
  useFocusTrap(panel, open, close);

  const n = lines.length;
  const total = computeTotal(lines);

  return (
    <>
      <div className={styles.bar}>
        <p className={styles.barText} aria-live="polite">
          {n === 0 ? (
            "Pick your subjects"
          ) : (
            <>
              <span key={n} className={styles.barCount}>
                {n} {n === 1 ? "subject" : "subjects"}
              </span>
              {" · "}
              <span className={styles.barTotal}>{totalText(total)}</span>
            </>
          )}
        </p>
        <button type="button" className={styles.barBtn} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          View ticket
        </button>
      </div>

      {open &&
        createPortal(
          <div className={styles.root}>
            <div className={styles.scrim} onClick={close} aria-hidden="true" />
            <div ref={panel} role="dialog" aria-modal="true" aria-label="Your admission ticket" className={`${styles.panel} ${styles.ticketPanel}`}>
              <div className={styles.grab} aria-hidden="true" />
              <button type="button" className={`${styles.close} ${styles.closeFloat}`} onClick={close}>
                <span className="visually-hidden">Close ticket</span>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
              <AdmissionTicket variant="sheet" />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
