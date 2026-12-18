"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionAllowed } from "@/hooks/useMotionAllowed";
import type { Review } from "./results";
import styles from "./Results.module.css";

const SPEED = 40; // px per second
const RESUME_MS = 2500; // after a swipe

function Card({ r }: { r: Review }) {
  return (
    <figure className={styles.review}>
      <p className={styles.stars} aria-label={`Rated ${r.rating} out of 5`}>
        <span aria-hidden="true">{"★".repeat(r.rating)}</span>
        <span aria-hidden="true" className={styles.starsOff}>
          {"★".repeat(5 - r.rating)}
        </span>
      </p>
      <blockquote className={styles.quote}>{r.text}</blockquote>
      <figcaption className={styles.author}>{r.author}</figcaption>
    </figure>
  );
}

const Cards = ({ reviews }: { reviews: Review[] }) =>
  reviews.map((r) => (
    <li key={r.id}>
      <Card r={r} />
    </li>
  ));

/**
 * "What students say on Google": exact review text only. The row slides on its
 * own (40 px/s) and loops without a seam, on every screen size and with any
 * number of reviews. It waits while the mouse is over it, while it has keyboard
 * focus and after a swipe, and has a visible pause button. Reduced motion: a plain row.
 */
export function Reviews({ reviews }: { reviews: Review[] }) {
  const moving = useMotionAllowed() && reviews.length > 1;
  const [paused, setPaused] = useState(false);
  return (
    <section className={styles.reviews} aria-labelledby="reviews-title">
      <div className="container">
        <div className={styles.reviewsHead}>
          <h2 id="reviews-title" className={styles.h2Small}>
            What students say on Google
          </h2>
          {moving && (
            <button type="button" className={styles.pause} aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
              {paused ? "Play" : "Pause"}
              <span className="visually-hidden"> moving reviews</span>
            </button>
          )}
        </div>
      </div>
      {moving ? (
        <MovingRow reviews={reviews} paused={paused} />
      ) : (
        <div className="container">
          <ul role="list" className={styles.reviewRow}>
            <Cards reviews={reviews} />
          </ul>
        </div>
      )}
    </section>
  );
}

/** A normal scroll row (swipe, trackpad and arrow keys work) that is also moved a little every frame. */
function MovingRow({ reviews, paused }: { reviews: Review[]; paused: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);

  // enough copies to fill the screen plus one, so the loop never shows an empty end
  useEffect(() => {
    const el = row.current;
    const first = el?.firstElementChild as HTMLElement | null | undefined;
    if (!el || !first) return;
    const fit = () => setCopies(1 + Math.max(1, Math.ceil(el.clientWidth / Math.max(1, first.offsetWidth))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [reviews.length]);

  useEffect(() => {
    const el = row.current;
    const first = el?.firstElementChild as HTMLElement | null | undefined;
    if (!el || !first || paused) return;
    let frame = 0;
    let last = 0;
    let at = el.scrollLeft; // own counter: some browsers round scrollLeft to whole pixels
    let over = false;
    let touching = false;
    let resumeAt = 0;

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(50, now - last);
      last = now;
      if (over || touching || now < resumeAt || el.matches(":focus-visible")) return;
      if (Math.abs(el.scrollLeft - at) > 2) at = el.scrollLeft; // moved by hand: go on from there
      at += (SPEED * dt) / 1000;
      if (at >= first.offsetLeft + first.offsetWidth) at -= first.offsetWidth;
      el.scrollLeft = at;
    };

    // only runs while on screen
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (!e?.isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    });
    io.observe(el);

    const enter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") over = true;
    };
    const leave = () => {
      over = false;
    };
    const down = () => {
      touching = true;
    };
    const up = () => {
      touching = false;
      resumeAt = performance.now() + RESUME_MS;
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
    };
  }, [paused]);

  return (
    <div ref={row} className={styles.moving} tabIndex={0} role="group" aria-label="Student reviews">
      {Array.from({ length: copies }, (_, i) => (
        // the first set is the real one; the rest only make the loop seamless
        <ul key={i} role="list" className={styles.movingSet} aria-hidden={i > 0 || undefined} inert={i > 0}>
          <Cards reviews={reviews} />
        </ul>
      ))}
    </div>
  );
}
