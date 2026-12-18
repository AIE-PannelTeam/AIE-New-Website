"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { STORAGE_IMAGE } from "@/lib/images";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { DAY, activeStop, skyLevels, trainWindows, type CampusData, type CampusMedia } from "./campus";
import { CampusTitle } from "./CampusTitle";
import styles from "./Campus.module.css";

/** Same condition as the "stage sticks" block in Campus.module.css. */
const PINNED = "(min-width: 1200px) and (min-height: 560px) and (hover: hover) and (pointer: fine)";
const GUTTER = 64;
/** window sizes by slot: 1 small, 2 medium, 3 large */
const SIZE = [1, 2, 3, 2, 3, 1, 2, 1];

/** How far the strip has to move until its last window is fully on screen. */
const travelOf = (view: HTMLElement, strip: HTMLElement) =>
  Math.max(0, strip.offsetLeft + strip.offsetWidth - (view.clientWidth - GUTTER));

/**
 * Title, train windows and day line. Desktop with full motion: the stage
 * sticks while the page scrolls and the train rolls past (position: sticky, so
 * the page can never get stuck). Everywhere else the windows are a normal
 * swipe row and the day line follows the swipe.
 */
export function DayStage({ data, show }: { data: CampusData; show: (items: CampusMedia[], id: string) => void }) {
  const windows = trainWindows(data.windows);
  const photos = windows.flatMap((w) => (w.photo ? [w.photo] : []));
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [stop, setStop] = useState(-1);

  useEffect(() => {
    const rootEl = root.current;
    const trackEl = track.current;
    const viewEl = view.current;
    const stripEl = strip.current;
    if (!rootEl || !trackEl || !viewEl || !stripEl) return;
    const skies = [...rootEl.querySelectorAll<HTMLElement>("[data-sky]")];

    /** p = how much of the day has passed, 0 to 1. */
    const apply = (p: number) => {
      rootEl.style.setProperty("--p", Math.max(0.015, p).toFixed(4));
      skyLevels(p).forEach((v, i) => {
        if (skies[i]) skies[i].style.opacity = v.toFixed(3);
      });
      setStop(activeStop(p));
    };

    const pin = () => {
      gsap.registerPlugin(ScrollTrigger);
      const travel = () => travelOf(viewEl, stripEl);
      const length = () => Math.min(2.5 * window.innerHeight, Math.max(1.5 * window.innerHeight, travel() * 1.25));
      const setLength = () => trackEl.style.setProperty("--pin", `${Math.round(length())}px`);
      setLength();
      ScrollTrigger.addEventListener("refreshInit", setLength);
      const stage = trackEl.firstElementChild as HTMLElement;
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          defaults: { ease: "none", duration: 1 },
          scrollTrigger: {
            trigger: trackEl,
            start: () => `top ${parseFloat(getComputedStyle(stage).top)}px`,
            end: () => `+=${Math.round(length())}`,
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
          onUpdate: () => apply(tl.progress()),
        });
        tl.fromTo(stripEl, { x: 0 }, { x: () => -travel() }, 0);
        // the picture inside drifts the other way (its layer is 8% wider on each side)
        tl.fromTo(stripEl.querySelectorAll("[data-layer]"), { xPercent: -6.8 }, { xPercent: 6.8 }, 0);
        trigger.current = tl.scrollTrigger ?? null;
        apply(tl.progress());
      });
      return () => {
        trigger.current = null;
        ctx.revert();
        ScrollTrigger.removeEventListener("refreshInit", setLength);
        trackEl.style.removeProperty("--pin");
      };
    };

    const swipe = () => {
      const update = () => {
        const max = viewEl.scrollWidth - viewEl.clientWidth;
        if (max > 4) {
          apply(Math.min(1, viewEl.scrollLeft / max));
          return;
        }
        rootEl.style.removeProperty("--p"); // everything fits: the whole day is lit
        setStop(-1);
      };
      update();
      viewEl.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      return () => {
        viewEl.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
      };
    };

    const mq = window.matchMedia(PINNED);
    let undo = () => {};
    const setup = () => {
      undo();
      undo = mq.matches && motionAllowed() ? pin() : swipe();
    };
    setup();
    mq.addEventListener("change", setup);
    return () => {
      mq.removeEventListener("change", setup);
      undo();
    };
  }, [windows.length]);

  /** Keyboard: Tab to a window scrolls the page to the moment that window is in the middle. */
  const onFocus = (e: FocusEvent<HTMLUListElement>) => {
    const st = trigger.current;
    const li = e.target.closest("li");
    if (!st || !li || !strip.current || !view.current || !e.target.matches(":focus-visible")) return;
    const travel = travelOf(view.current, strip.current);
    if (travel === 0) return;
    const centre = strip.current.offsetLeft + li.offsetLeft + li.offsetWidth / 2 - view.current.clientWidth / 2;
    const p = Math.min(1, Math.max(0, centre / travel));
    window.scrollTo({ top: st.start + p * (st.end - st.start), behavior: "instant" });
  };

  return (
    <div ref={root} className={styles.day}>
      <div className={styles.skyWrap} aria-hidden="true">
        <div className={styles.skyBox}>
          {DAY.map((d) => (
            <span key={d.time} className={styles.sky} data-sky={d.time.toLowerCase()} />
          ))}
        </div>
      </div>

      <section className={styles.hero} aria-labelledby="campus-title">
        <CampusTitle media={data.title} />
        <p className={styles.sub}>Scroll and the day moves: morning classes to night tuition.</p>
      </section>

      <div ref={track} className={styles.track}>
        <section className={styles.stage} aria-label="A day in train windows">
          <a href="#moments" className={styles.skip}>
            Skip the train windows
          </a>
          <div ref={view} className={styles.view}>
            <ul ref={strip} role="list" className={styles.strip} onFocus={onFocus}>
              {windows.map(({ slot, label, photo }) => (
                <li key={slot} className={styles.window} data-size={SIZE[slot - 1]}>
                  {photo ? (
                    <button type="button" className={styles.glass} data-media={photo.id} onClick={() => show(photos, photo.id)}>
                      <span className={styles.layer} data-layer>
                        <Image {...STORAGE_IMAGE}
                          src={photo.url}
                          alt={photo.alt}
                          fill
                          sizes="(min-width: 1200px) 460px, 85vw"
                          priority={slot <= 2}
                          className={styles.img}
                        />
                      </span>
                    </button>
                  ) : (
                    <div className={styles.glass}>
                      <span className={`${styles.layer} ${styles.empty}`} data-layer />
                      <span className={styles.tag}>{label}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className={`container ${styles.dayLineWrap}`}>
            <div className={styles.dayLine}>
              <span className={styles.rail} aria-hidden="true">
                <span className={styles.fill} />
              </span>
              <ol role="list" className={styles.stops}>
                {DAY.map((d, i) => (
                  <li key={d.time} className={styles.stop} data-on={i === stop || undefined}>
                    <span className={styles.ring} aria-hidden="true" />
                    <span className={styles.time}>{d.time}</span>
                    <span className={styles.what}>{d.what}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
