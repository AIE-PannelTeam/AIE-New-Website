"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { TYPE_PLURAL, deckTypes, filterEvents, isEventType, yearsOf, type AieEvent, type EventType } from "./events";
import { EventLine } from "./EventLine";
import { PosterDeck } from "./PosterDeck";
import styles from "./Events.module.css";

const PAGE = 12;

/**
 * Events held at AIE: a deck of posters (the type filter) over a metro line of
 * albums. ?type= and ?year= are kept in the address.
 */
export function EventsView({ events }: { events: AieEvent[] }) {
  const ids = useId();
  const years = yearsOf(events);
  const [type, setType] = useState<EventType | "all">("all");
  const [year, setYear] = useState<number | "all">("all");
  const [limit, setLimit] = useState(PAGE);
  const albums = useRef<HTMLElement>(null);
  const found = filterEvents(events, type, year);
  const counts: Partial<Record<EventType, number>> = {};
  for (const e of events) counts[e.type] = (counts[e.type] ?? 0) + 1;

  // deep link: /events?type=workshop&year=2026
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("type");
    const y = Number(q.get("year"));
    /* eslint-disable react-hooks/set-state-in-effect */
    if (t && isEventType(t) && events.some((e) => e.type === t)) setType(t);
    if (y && events.some((e) => e.heldOn.startsWith(String(y)))) setYear(y);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [events]);

  const apply = (t: EventType | "all", y: number | "all") => {
    setType(t);
    setYear(y);
    setLimit(PAGE);
    const url = new URL(window.location.href);
    if (t === "all") url.searchParams.delete("type");
    else url.searchParams.set("type", t);
    if (y === "all") url.searchParams.delete("year");
    else url.searchParams.set("year", String(y));
    window.history.replaceState(window.history.state, "", url);
  };

  const pick = (t: EventType | "all") => {
    apply(t, year);
    // the posters fill the first screen: bring the albums up so the change is seen
    const el = albums.current;
    if (t !== "all" && el && el.getBoundingClientRect().top > window.innerHeight * 0.5)
      el.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "auto", block: "start" });
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="events-title">
        <div className="container">
          <h1 id="events-title" className={styles.h1}>
            <span className={styles.rise}>
              <span>Moments </span>
            </span>
            <span className={styles.rise}>
              <span>from AIE.</span>
            </span>
          </h1>
          <p className={styles.sub}>Workshops, seminars and celebrations held at our institute.</p>
        </div>
        <div className={styles.deckWrap}>
          <span className={styles.rails} aria-hidden="true" />
          <PosterDeck types={deckTypes(events)} counts={counts} selected={type} onPick={pick} />
        </div>
      </section>

      <section ref={albums} className={styles.albums} aria-label="Event albums">
        <div className="container">
          {events.length === 0 ? (
            <div className={styles.first}>
              <span className={styles.firstStop} aria-hidden="true" />
              <h2 className={styles.firstTitle}>No event photos yet.</h2>
              <p>Photos from our workshops, seminars and celebrations will appear here.</p>
              <Button href="/campus" variant="brand">
                See campus life
              </Button>
            </div>
          ) : (
            <>
              <div className={styles.bar}>
                <h2 className={styles.h2}>{type === "all" ? "All events" : TYPE_PLURAL[type]}</h2>
                <div className={styles.tools}>
                  {(type !== "all" || year !== "all") && (
                    <button type="button" className={styles.reset} onClick={() => apply("all", "all")}>
                      Show all events
                    </button>
                  )}
                  {years.length > 1 && (
                    <div>
                      <label htmlFor={`${ids}-year`} className="visually-hidden">
                        Year
                      </label>
                      <select
                        id={`${ids}-year`}
                        className={styles.year}
                        value={String(year)}
                        onChange={(e) => apply(type, e.target.value === "all" ? "all" : Number(e.target.value))}
                      >
                        <option value="all">All years</option>
                        {years.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
              <p className="visually-hidden" aria-live="polite">
                Showing {found.length} {found.length === 1 ? "event" : "events"}
              </p>
              {found.length === 0 ? (
                <p className={styles.noneFound}>Nothing here for {year}. Try another year.</p>
              ) : (
                // a new key restarts the line for each filter
                <EventLine key={`${type}-${year}-${limit}`} events={found.slice(0, limit)} />
              )}
              {found.length > limit && (
                <button type="button" className={`${styles.reset} ${styles.more}`} onClick={() => setLimit((n) => n + PAGE)}>
                  Show more events
                </button>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
