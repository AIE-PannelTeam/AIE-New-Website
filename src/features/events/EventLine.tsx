"use client";

import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import Link from "next/link";
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { TYPE_LABEL, countText, dateStub, eventDate, typeColour, type AieEvent } from "./events";
import { EventArt } from "./EventArt";
import styles from "./Events.module.css";

const SIZES = "(min-width: 1024px) 560px, 90vw";

/** Photo stack: the cover with up to 2 more photos that fan out on hover. No photos yet = the type's poster. */
function Stack({ e, first }: { e: AieEvent; first: boolean }) {
  const peeks = e.photos.filter((p) => p.kind === "photo" && p.url !== e.cover?.url).slice(0, 2);
  return (
    <span className={styles.stack}>
      {peeks.map((p, i) => (
        <span key={p.name} className={styles.peek} data-n={i} aria-hidden="true">
          <Image {...STORAGE_IMAGE} src={p.url} alt="" fill sizes={SIZES} className={styles.img} />
        </span>
      ))}
      <span className={styles.cover}>
        {e.cover ? <Image {...STORAGE_IMAGE} src={e.cover.url} alt="" fill sizes={SIZES} priority={first} className={styles.img} /> : <EventArt type={e.type} />}
      </span>
    </span>
  );
}

/**
 * Albums as stations on a metro line, newest first, photos left and right in
 * turn. The line fills as the page scrolls, each station lights up when the
 * line reaches it and its album slides in from its own side.
 */
export function EventLine({ events }: { events: AieEvent[] }) {
  const line = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = line.current;
    if (!el || !motionAllowed()) return;
    const stops = [...el.querySelectorAll<HTMLElement>("[data-album]")];
    // already on screen: no hide-and-show flash
    for (const s of stops) if (s.getBoundingClientRect().top > window.innerHeight) s.dataset.anim = "pending";
    let frame = 0;
    const update = () => {
      frame = 0;
      const reach = window.innerHeight * 0.72;
      const box = el.getBoundingClientRect();
      const ended = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      el.style.setProperty("--fill", (ended ? 1 : Math.min(1, Math.max(0, (reach - box.top) / box.height))).toFixed(4));
      for (const s of stops) {
        if (s.dataset.on !== undefined) continue;
        if (ended || s.getBoundingClientRect().top < reach) {
          s.dataset.on = "";
          if (s.dataset.anim) s.dataset.anim = "in";
        }
      }
    };
    const ask = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <ol ref={line} role="list" className={styles.line}>
      {events.map((e, i) => {
        const stub = dateStub(e.heldOn);
        const newYear = i === 0 || stub.year !== events[i - 1]!.heldOn.slice(0, 4);
        return (
          <Fragment key={e.slug}>
            {newYear && (
              <li className={styles.yearStop}>
                <span>{stub.year}</span>
              </li>
            )}
            <li data-album className={styles.stop} data-side={i % 2 ? "right" : "left"} style={{ "--type": typeColour(e.type) } as CSSProperties}>
              <span className={styles.ring} aria-hidden="true" />
              <Link href={`/events/${e.slug}`} className={styles.card} data-poster>
                <Stack e={e} first={i === 0} />
                <span className={styles.cardBody}>
                  <span className={styles.bigDate} aria-hidden="true">
                    <span className={styles.bigDay}>{stub.day}</span>
                    <span className={styles.bigMonth}>{stub.month}</span>
                  </span>
                  <span className={`label ${styles.cardType}`}>{TYPE_LABEL[e.type]}</span>
                  <span className={styles.cardTitle}>{e.title}</span>
                  <span className={styles.cardMeta}>
                    <time dateTime={e.heldOn}>{eventDate(e)}</time>
                    {e.branch && <> · {e.branch}</>} · {countText(e.photos)}
                  </span>
                  {e.summary && <span className={styles.cardSummary}>{e.summary}</span>}
                  <span className={styles.open}>
                    Open album{" "}
                    <span className={styles.openArrow} aria-hidden="true">
                      →
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
