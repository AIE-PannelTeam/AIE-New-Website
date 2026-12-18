"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { TYPE_PLURAL, typeColour, type EventType } from "./events";
import { EventArt } from "./EventArt";
import styles from "./Events.module.css";

const PLAY_MS = 5000;

/**
 * One illustrated poster per kind of event, dealt out like a hand of cards.
 * A poster with albums is a filter button; the others are plain pictures. The
 * drawings move for 5 seconds each time the deck comes into view, and after
 * that only under the pointer, so nothing on the page moves for ever.
 */
export function PosterDeck({
  types,
  counts,
  selected,
  onPick,
}: {
  types: EventType[];
  counts: Partial<Record<EventType, number>>;
  selected: EventType | "all";
  onPick: (t: EventType | "all") => void;
}) {
  const deck = useRef<HTMLUListElement>(null);
  const any = types.some((t) => counts[t]);

  useEffect(() => {
    const el = deck.current;
    if (!el || !motionAllowed()) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(timer);
        delete el.dataset.play;
        if (!e?.isIntersecting) return;
        el.dataset.play = "";
        timer = window.setTimeout(() => delete el.dataset.play, PLAY_MS);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  // the hand of posters leans a little towards the mouse
  const lean = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || !motionAllowed()) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
  };

  return (
    <ul
      ref={deck}
      role="list"
      className={styles.deck}
      aria-label="Kinds of events"
      onPointerMove={lean}
      onPointerLeave={(e) => e.currentTarget.style.setProperty("--mx", "0")}
    >
      {types.map((t, i) => {
        const n = counts[t] ?? 0;
        const inner = (
          <>
            <span className={styles.posterArt}>
              <EventArt type={t} />
            </span>
            <span className={styles.posterText}>
              <span className={styles.posterName}>{TYPE_PLURAL[t]}</span>
              {any && <span className={styles.posterCount}>{n === 0 ? "No album yet" : `${n} ${n === 1 ? "album" : "albums"}`}</span>}
            </span>
          </>
        );
        return (
          <li key={t} className={styles.slotPoster} style={{ "--i": i, "--off": i - (types.length - 1) / 2, "--type": typeColour(t) } as CSSProperties}>
            {n > 0 ? (
              <button
                type="button"
                data-poster
                className={styles.poster}
                aria-pressed={selected === t}
                onClick={() => onPick(selected === t ? "all" : t)}
              >
                {inner}
              </button>
            ) : (
              <div data-poster className={styles.poster} data-none={any || undefined}>
                {inner}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
