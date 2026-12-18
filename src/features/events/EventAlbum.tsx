"use client";

import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Lightbox } from "@/components/ui/Lightbox";
import { TYPE_LABEL, countText, eventDate, photoAlt, typeColour, type AieEvent } from "./events";
import { EventArt } from "./EventArt";
import styles from "./Events.module.css";

/**
 * One event's album: details + photo grid. A photo opens the viewer;
 * ?photo=3 in the address opens that photo (shareable), without new history.
 */
export function EventAlbum({ event }: { event: AieEvent }) {
  const [open, setOpen] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const total = event.photos.length;

  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("photo"));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Number.isInteger(n) && n >= 1 && n <= total) setOpen(n - 1);
  }, [total]);

  const setUrl = (i: number | null) => {
    const url = new URL(window.location.href);
    if (i === null) url.searchParams.delete("photo");
    else url.searchParams.set("photo", String(i + 1));
    window.history.replaceState(window.history.state, "", url);
  };

  const show = (i: number, btn?: HTMLButtonElement) => {
    if (btn) opener.current = btn;
    setOpen(i);
    setUrl(i);
  };
  const close = () => {
    const i = open;
    setOpen(null);
    setUrl(null);
    // back to the photo the viewer was on
    requestAnimationFrame(() => {
      const btn = i === null ? null : document.querySelector<HTMLButtonElement>(`[data-photo="${i}"]`);
      (btn ?? opener.current)?.focus();
    });
  };

  return (
    <div className={styles.page} style={{ "--type": typeColour(event.type) } as CSSProperties}>
      <section className={styles.albumHero} aria-labelledby="album-title">
        <div className="container">
          <span className={styles.albumPoster} data-poster aria-hidden="true">
            <EventArt type={event.type} />
          </span>
          <div className={styles.albumText}>
            <Link href="/events" className={styles.back}>
              <span aria-hidden="true">←</span> All events
            </Link>
            <p className={`label ${styles.albumType}`}>{TYPE_LABEL[event.type]}</p>
            <h1 id="album-title" className={styles.albumTitle}>
              {event.title}
            </h1>
            <p className={styles.albumMeta}>
              <time dateTime={event.heldOn}>{eventDate(event)}</time>
              {event.branch && <> · {event.branch}</>} · {countText(event.photos)}
            </p>
            {event.summary && <p className={styles.albumSummary}>{event.summary}</p>}
          </div>
        </div>
      </section>

      <section className={styles.photosSection} aria-label="Photos and videos">
        <div className="container">
          {total === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Photos coming soon.</p>
              <p>We&apos;re adding the photos from this event.</p>
            </div>
          ) : (
            <ul role="list" className={styles.grid}>
              {event.photos.map((p, i) => {
                const still = p.kind === "video" ? p.poster : p.url;
                return (
                  <li key={p.name} className={styles.tile} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                    <button
                      type="button"
                      className={`${styles.tileBtn} ${p.kind === "video" ? styles.tileVideo : ""}`}
                      data-photo={i}
                      aria-label={p.kind === "video" ? `Play ${photoAlt(event, i, total, "video")}` : undefined}
                      onClick={(e) => show(i, e.currentTarget)}
                    >
                      {still && (
                        <Image {...STORAGE_IMAGE}
                          src={still}
                          alt={p.kind === "video" ? "" : photoAlt(event, i, total)}
                          fill
                          sizes="(min-width: 1024px) 25vw, 50vw"
                          priority={i < 4}
                          className={styles.img}
                        />
                      )}
                      {p.kind === "video" && (
                        <span className={styles.play} aria-hidden="true">
                          <svg width="22" height="22" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" fill="currentColor" />
                          </svg>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {open !== null && total > 0 && (
        <Lightbox
          label={`${event.title} photos`}
          items={event.photos.map((p, i) => ({
            key: p.name,
            url: p.url,
            alt: photoAlt(event, i, total, p.kind),
            // a video plays in the viewer, its still picture shown first
            ...(p.kind === "video" ? { poster: p.poster ?? "" } : {}),
          }))}
          index={open}
          onIndex={(i) => {
            setOpen(i);
            setUrl(i);
          }}
          onClose={close}
        />
      )}
    </div>
  );
}
