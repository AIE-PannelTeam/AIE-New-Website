"use client";

import { LineMap } from "@/components/line-map/LineMap";
import { VerticalRoute } from "@/components/line-map/VerticalRoute";
import { whatsappMessage } from "@/components/line-map/data";
import { Button } from "@/components/ui/Button";
import { track } from "@/lib/analytics/track";
import { telHref } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/useInView";
import { usePageVisibility } from "@/hooks/usePageVisibility";
import { useStage } from "./StageContext";
import styles from "./Hero.module.css";

const TOUR_DWELL_MS = 5000;

export function MapCard({ whatsapp, phone }: { whatsapp: string | null; phone: string | null }) {
  const { stage, route, auto, setAuto, autoNext } = useStage();
  const wa = waLink(whatsapp, whatsappMessage(route));

  // Auto tour: each route stays TOUR_DWELL_MS, then the next one draws.
  // Runs only where the drawn map is visible (tablet/desktop; the mobile
  // vertical route would change height under the reader), only on screen,
  // and holds while the pointer or keyboard focus is on the map.
  const desktopRef = useRef<HTMLDivElement>(null);
  const mapOnScreen = useInView(desktopRef);
  const pageVisible = usePageVisibility();
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (!auto || hold || !mapOnScreen || !pageVisible) return;
    const t = window.setTimeout(autoNext, TOUR_DWELL_MS);
    return () => window.clearTimeout(t);
  }, [auto, hold, mapOnScreen, pageVisible, autoNext, route.key]);

  return (
    <section className={styles.mapCard} aria-labelledby="line-map-label">
      <div className={styles.mapHead}>
        <p id="line-map-label" className="label">
          The AIE Line Map
        </p>
        {mapOnScreen && (
          <button
            type="button"
            className={styles.tourBtn}
            onClick={() => (auto ? setAuto(false) : (setAuto(true), autoNext()))}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              {auto ? <path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" /> : <path d="M3 1.5v9l7-4.5z" fill="currentColor" />}
            </svg>
            {auto ? "Pause tour" : "Play tour"}
          </button>
        )}
      </div>

      <div
        ref={desktopRef}
        className={styles.mapDesktop}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
        onPointerLeave={() => setHold(false)}
        onFocus={() => setHold(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false);
        }}
      >
        <LineMap route={route} />
      </div>
      <div className={styles.mapMobile}>
        <VerticalRoute route={route} />
      </div>

      <div className={styles.routeCard}>
        <p key={`k-${route.key}`} className={`label ${styles.routeKicker} ${styles.routeText}`}>
          Your route · {route.stops} {route.stops === 1 ? "stop" : "stops"}
        </p>

        <p key={route.key} className={`${styles.routeTitle} ${styles.routeText}`} aria-live={auto ? "off" : "polite"} data-route-title>
          {route.title}
        </p>

        <div className={styles.routeActions}>
          {wa ? (
            <Button
              href={wa}
              variant="whatsapp"
              size="sm"
              className={styles.routeMain}
              onClick={() => track("whatsapp_click", { source: "route_card", stage })}
            >
              Talk on WhatsApp
            </Button>
          ) : (
            phone && (
              <Button
                href={telHref(phone)}
                variant="brand"
                size="sm"
                className={styles.routeMain}
                onClick={() => track("call_click", { source: "route_card", stage })}
              >
                Call us
              </Button>
            )
          )}
          <Button href={route.batchHref} variant="outline" size="sm">
            See batch
          </Button>
        </div>
      </div>
    </section>
  );
}
