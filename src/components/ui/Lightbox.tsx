"use client";

import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";
import styles from "./Lightbox.module.css";

export interface LightboxItem {
  key: string;
  url: string;
  alt: string;
  /** present = a video; the still picture shown before it plays ("" = none) */
  poster?: string;
  caption?: string | null;
  date?: string | null;
  /** small picture that is already loaded; shown until the large one arrives */
  thumb?: string;
}

/**
 * Full-screen viewer for photos and videos. ← / → or swipe to move, Esc to
 * close. The photos either side are already rendered (hidden) so moving feels
 * instant. The open picture has view-transition-name "aie-photo", so a page
 * can grow a tile into it.
 */
export function Lightbox({
  label,
  items,
  index,
  onIndex,
  onClose,
  fade = true,
}: {
  label: string;
  items: LightboxItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** false when a View Transition already animates the opening */
  fade?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const total = items.length;
  const [dir, setDir] = useState<1 | -1 | 0>(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  // stable for the focus trap: a new function each render would move focus on every step
  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });
  const close = useCallback(() => latestClose.current(), []);
  useScrollLock(true);
  useFocusTrap(panel, true, close);

  const go = (step: 1 | -1) => {
    if (total < 2) return;
    setDir(step);
    onIndex((index + step + total) % total);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLVideoElement) return; // arrows seek inside the video
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const near = new Set([index, (index + 1) % total, (index - 1 + total) % total]);
  const now = items[index]!;

  return (
    <div ref={panel} role="dialog" aria-modal="true" aria-label={label} className={styles.lightbox} data-fade={fade || undefined}>
      <div className={styles.top}>
        <p className={styles.count} aria-live="polite">
          {index + 1} / {total}
        </p>
        <button type="button" className={styles.close} onClick={onClose}>
          <span className="visually-hidden">Close photos</span>
          <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div
        className={styles.stage}
        onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
        onPointerCancel={() => (start.current = null)}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
        }}
      >
        {items.map((p, i) =>
          near.has(i) ? (
            <figure
              key={p.key}
              className={styles.slide}
              data-on={i === index || undefined}
              data-dir={dir || undefined}
              aria-hidden={i !== index}
              style={p.thumb ? { backgroundImage: `url("${p.thumb}")` } : undefined}
            >
              {p.poster !== undefined ? (
                i === index && <video src={p.url} poster={p.poster || undefined} controls autoPlay playsInline aria-label={p.alt} className={styles.video} />
              ) : (
                <Image {...STORAGE_IMAGE} src={p.url} alt={p.alt} fill sizes="100vw" priority={i === index} draggable={false} className={styles.img} />
              )}
            </figure>
          ) : null,
        )}
      </div>

      {(now.caption || now.date) && (
        <p className={styles.caption}>
          {now.caption}
          {now.date && <span className={styles.date}>{now.date}</span>}
        </p>
      )}

      {total > 1 && (
        <div className={styles.nav}>
          <button type="button" className={styles.btn} onClick={() => go(-1)}>
            <span aria-hidden="true">←</span>
            <span className="visually-hidden">Previous photo</span>
          </button>
          <button type="button" className={styles.btn} onClick={() => go(1)}>
            <span aria-hidden="true">→</span>
            <span className="visually-hidden">Next photo</span>
          </button>
        </div>
      )}
    </div>
  );
}
