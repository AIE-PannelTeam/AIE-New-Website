"use client";

import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { FILTERS, bento, duration, matches, momentsFrom, type CampusMedia, type Filter } from "./campus";
import { VideoPreview } from "./VideoPreview";
import styles from "./Campus.module.css";

const PAGE = 24;

/** "Moments": filter chips + photo grid. Filtering shuffles the tiles to their new places in 400 ms. */
export function Moments({ media, show }: { media: CampusMedia[]; show: (items: CampusMedia[], id: string) => void }) {
  const items = momentsFrom(media);
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(PAGE);
  const list = useRef<HTMLUListElement>(null);
  const before = useRef<{ state: Flip.FlipState; height: number } | null>(null);
  const shuffle = useRef<gsap.core.Timeline | null>(null);

  const found = items.filter((m) => matches(m, filter));
  const shown = found.slice(0, limit);
  const place = new Map(shown.map((m, i) => [m.id, i]));
  const open = shown.flatMap((m) => (m.media ? [m.media] : []));

  const pick = (f: Filter) => {
    if (f === filter) return;
    if (motionAllowed() && list.current) {
      gsap.registerPlugin(Flip);
      shuffle.current?.progress(1); // a quick second tap starts from finished positions
      before.current = { state: Flip.getState(list.current.querySelectorAll("[data-tile]")), height: list.current.offsetHeight };
    }
    setFilter(f);
    setLimit(PAGE);
  };

  useLayoutEffect(() => {
    const from = before.current;
    const grid = list.current;
    before.current = null;
    if (!from || !grid) return;
    // moving tiles leave the layout: hold the height so the footer doesn't jump up behind them
    grid.style.minHeight = `${Math.max(from.height, grid.offsetHeight)}px`;
    shuffle.current = Flip.from(from.state, {
      duration: 0.4,
      ease: "power2.inOut",
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3, delay: 0.1 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.2 }),
      onComplete: () => {
        grid.style.minHeight = "";
      },
    });
  }, [filter]);

  return (
    <section id="moments" className={styles.moments} aria-labelledby="moments-title" tabIndex={-1}>
      <div className="container">
        <div className={styles.momentsHead}>
          <h2 id="moments-title" className={styles.h2}>
            Moments
          </h2>
          <div className={styles.chips} role="group" aria-label="Filter photos">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" className={styles.chip} aria-pressed={f.key === filter} onClick={() => pick(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <p className="visually-hidden" aria-live="polite">
          Showing {shown.length} of {found.length}
        </p>

        <ul ref={list} role="list" className={styles.grid}>
          {items.map((m) => {
            const i = place.get(m.id);
            const b = bento(i ?? 0, shown.length);
            return (
              <li
                key={m.id}
                data-tile
                data-flip-id={m.id}
                data-gone={i === undefined ? "" : undefined}
                data-wide={i !== undefined && i % 5 === 0 ? "" : undefined}
                className={styles.tile}
                style={{ "--col": b.col, "--row": b.row, "--span": b.span } as CSSProperties}
              >
                {m.media ? (
                  <button type="button" className={styles.tileBtn} data-media={m.media.id} onClick={() => show(open, m.id)}>
                    {m.video ? (
                      <>
                        <VideoPreview media={m.media} />
                        <span className={styles.badge}>
                          <span aria-hidden="true">▶ </span>
                          <span className="visually-hidden">Play video, </span>
                          {duration(m.media.seconds ?? 0)}
                        </span>
                      </>
                    ) : (
                      <span className={styles.media}>
                        <Image {...STORAGE_IMAGE} src={m.media.url} alt={m.media.alt} fill sizes="(min-width: 1200px) 420px, 50vw" className={styles.img} />
                      </span>
                    )}
                  </button>
                ) : (
                  <div className={`${styles.tileBtn} ${styles.empty}`}>
                    <span className={styles.tag}>
                      {m.label}
                      {m.video && <span aria-hidden="true"> ▶</span>}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {found.length === 0 && <p className={styles.none}>Nothing here yet. Try another filter.</p>}
        {found.length > limit && (
          <button type="button" className={`${styles.chip} ${styles.more}`} onClick={() => setLimit((n) => n + PAGE)}>
            Load more
          </button>
        )}
        {media.length === 0 && <p className={styles.note}>Photos and videos from the institute are being added.</p>}
      </div>
    </section>
  );
}
