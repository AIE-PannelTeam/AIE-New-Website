"use client";

import Link from "next/link";
import { useRef } from "react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";
import { track } from "@/lib/analytics/track";
import { formatPhone, telHref } from "@/lib/format";
import { NAV_LINKS } from "@/lib/site";
import styles from "./MobileMenu.module.css";

interface Props {
  open: boolean;
  onClose: () => void;
  activeHref: string | null;
  studentLoginHref: string;
  phone: string | null;
}

/** Full-screen dark sheet: stagger 40ms, focus trap, Esc closes, background scroll locked. */
export function MobileMenu({ open, onClose, activeHref, studentLoginHref, phone }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, open, onClose);
  useScrollLock(open);

  return (
    <div
      ref={ref}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className={styles.sheet}
      data-open={open || undefined}
      hidden={!open}
    >
      <div className={styles.top}>
        <span className={`label ${styles.kicker}`}>Menu</span>
        <button type="button" className={styles.close} onClick={onClose}>
          <span className="visually-hidden">Close menu</span>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M5 5l12 12M17 5L5 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <nav aria-label="Main">
        <ul role="list" className={styles.links}>
          {NAV_LINKS.map((l, i) => (
            <li key={l.href} style={{ ["--i" as string]: i }}>
              {l.external ? (
                <a href={l.href} className={styles.link} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                  {l.label}
                </a>
              ) : (
                <Link
                  href={l.href}
                  className={styles.link}
                  aria-current={activeHref === l.href ? "page" : undefined}
                  onClick={onClose}
                >
                  {l.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.bottom} style={{ ["--i" as string]: NAV_LINKS.length }}>
        <a href={studentLoginHref} className={styles.secondary} onClick={onClose}>
          Student Login · DPP
        </a>
        <Link href="/admission" className={styles.primary} onClick={onClose}>
          Admission
        </Link>
        {phone && (
          <a href={telHref(phone)} className={styles.phone} onClick={() => track("call_click", { source: "menu" })}>
            Call {formatPhone(phone)}
          </a>
        )}
      </div>
    </div>
  );
}
