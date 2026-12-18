"use client";

import { useEffect, useState } from "react";
import { SplitFlap } from "@/components/motion/SplitFlap";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import styles from "./DepartureBoard.module.css";

const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" });

/**
 * The board's clock: the real time in Hyderabad, flipping once a minute.
 * The page itself is cached, so the clock appears only in the browser.
 */
export function StationClock() {
  const [now, setNow] = useState<{ date: Date; flips: number } | null>(null);

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow((n) => ({ date: new Date(), flips: n && motionAllowed() ? n.flips + 1 : 0 }));
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <p className={styles.clock} data-clock>
      {now && (
        <>
          <SplitFlap text={time.format(now.date)} play={now.flips} className={styles.clockTime} />
          <span className={styles.clockDay}>{day.format(now.date)}</span>
        </>
      )}
    </p>
  );
}
