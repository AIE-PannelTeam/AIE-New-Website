"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics/track";
import { telHref } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import styles from "./FloatingActions.module.css";

const PAGE_MESSAGES: Array<[prefix: string, text: string]> = [
  ["/programs", "Hello AIE, I want to know about your coaching programs."],
  ["/entrance", "Hello AIE, I want to know about entrance exam coaching."],
  ["/skills", "Hello AIE, I want to know about your job-skill courses."],
  ["/careers", "Hello AIE, I need career guidance."],
  ["/admission", "Hello AIE, I want to take admission."],
];
const DEFAULT_MESSAGE = "Hello AIE, I want to know about your courses.";
const HINT_KEY = "aie.wa-hint-shown";

function messageFor(pathname: string) {
  return PAGE_MESSAGES.find(([p]) => pathname.startsWith(p))?.[1] ?? DEFAULT_MESSAGE;
}

function WaIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.2.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3Z"
      />
    </svg>
  );
}

/**
 * Desktop/tablet: 56px WhatsApp circle bottom-right with a one-time hint.
 * Mobile (<768px): bottom bar instead. The two are never visible together (CSS).
 */
export function FloatingActions({ whatsapp, phone }: { whatsapp: string | null; phone: string | null }) {
  const pathname = usePathname();
  const href = waLink(whatsapp, messageFor(pathname));
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!href) return;
    try {
      if (localStorage.getItem(HINT_KEY)) return;
      localStorage.setItem(HINT_KEY, "1");
    } catch {
      return;
    }
    let hideTimer: number | undefined;
    const showTimer = window.setTimeout(() => {
      setHint(true);
      hideTimer = window.setTimeout(() => setHint(false), 5000);
    }, 4000);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [href]);

  // /programs has its own ticket (desktop) and summary bar (mobile) with these actions.
  if (pathname.startsWith("/admin") || pathname.startsWith("/learn") || pathname.startsWith("/programs")) return null;

  return (
    <>
      {href && (
        <div className={styles.float}>
          <span className={styles.hint} data-show={hint || undefined} aria-hidden="true">
            Chat with us
          </span>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.fab}
            onClick={() => track("whatsapp_click", { source: "floating" })}
          >
            <WaIcon />
            <span className="visually-hidden">Chat with us on WhatsApp</span>
          </a>
        </div>
      )}

      <nav aria-label="Quick actions" className={styles.bar}>
        {phone && (
          <a href={telHref(phone)} className={styles.barItem} onClick={() => track("call_click", { source: "bottom_bar" })}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
            </svg>
            Call
          </a>
        )}
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.barItem} ${styles.barWa}`}
            onClick={() => track("whatsapp_click", { source: "bottom_bar" })}
          >
            <WaIcon />
            WhatsApp
          </a>
        )}
        <Link href="/admission" className={`${styles.barItem} ${styles.barGold}`}>
          Admission
        </Link>
      </nav>
    </>
  );
}
