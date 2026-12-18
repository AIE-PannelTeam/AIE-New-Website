"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { useInView } from "@/hooks/useInView";
import { MAP_H, MAP_W, STATION_ORDER, STATIONS, TRACKS, routeStations, type RouteDef, type StationId } from "./data";
import styles from "./LineMap.module.css";

type Gsap = typeof import("gsap").gsap;
let gsapPromise: Promise<Gsap> | null = null;
const loadGsap = () => (gsapPromise ??= import("gsap").then((m) => m.gsap));

const LOAD_DRAW_S = 1.4;
const CHANGE_DRAW_S = 0.9;
const STATION_PAUSE_S = 0.12;

/**
 * The AIE Line Map (signature). Server HTML already shows the finished route,
 * so it works without JS and with reduced motion. With full motion, the accent
 * route draws itself and a white train runs along it, pausing at stations.
 */
export function LineMap({ route }: { route: RouteDef }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const trainRef = useRef<SVGCircleElement>(null);
  const firstRun = useRef(true);
  const [ghost, setGhost] = useState<RouteDef | null>(null);
  const prevRoute = useRef(route);
  const [open, setOpen] = useState<StationId | null>(null);
  const inView = useInView(wrapRef);
  const popId = useId();

  const lit = routeStations(route);
  const here = STATIONS[route.here];

  // Keep the previous route on screen for a 200ms fade when the route changes.
  useEffect(() => {
    if (prevRoute.current.key === route.key) return;
    setGhost(prevRoute.current);
    prevRoute.current = route;
    setOpen(null);
    const t = window.setTimeout(() => setGhost(null), 260);
    return () => window.clearTimeout(t);
  }, [route]);

  // Draw + train animation.
  useEffect(() => {
    const svg = svgRef.current;
    const train = trainRef.current;
    if (!svg || !train) return;
    svg.dataset.js = "on"; // disables the CSS no-JS fallback reveal

    const placeTrain = (x: number, y: number) => train.setAttribute("transform", `translate(${x} ${y})`);
    placeTrain(here.x, here.y);

    const isFirst = firstRun.current;

    const drawPaths = Array.from(svg.querySelectorAll<SVGPathElement>("[data-draw]"));
    const dots = Array.from(svg.querySelectorAll<SVGGElement>("[data-station]"));
    const reset = () => {
      drawPaths.forEach((p) => (p.style.strokeDashoffset = "0"));
      dots.forEach((g) => delete g.dataset.wait);
      svg.dataset.drawn = "true";
      firstRun.current = false;
    };

    const hiddenOnThisScreen = svg.getBoundingClientRect().width === 0; // mobile shows VerticalRoute
    if (!motionAllowed() || hiddenOnThisScreen || route.chains[0]!.stations.length < 2) {
      reset();
      return;
    }

    // Hide the route and un-light stations ahead of the train.
    drawPaths.forEach((p) => (p.style.strokeDashoffset = "1"));
    dots.forEach((g) => {
      if (g.dataset.on && g.dataset.station !== route.here) g.dataset.wait = "true";
    });
    svg.dataset.drawn = "true";

    let killed = false;
    let tl: ReturnType<Gsap["timeline"]> | null = null;

    loadGsap().then((gsap) => {
      if (killed) return;
      const total = isFirst ? LOAD_DRAW_S : CHANGE_DRAW_S;
      tl = gsap.timeline({ delay: isFirst ? 0.35 : 0.12, onComplete: reset });

      route.chains.forEach((chain, ci) => {
        const paths = drawPaths.filter((p) => p.dataset.draw === String(ci));
        const mainPath = paths[0];
        if (!mainPath) return;
        const proxy = { d: 0 };
        const update = () => {
          const f = 1 - proxy.d / chain.length;
          paths.forEach((p) => (p.style.strokeDashoffset = String(f)));
          if (ci === 0) {
            const pt = mainPath.getPointAtLength(proxy.d);
            placeTrain(pt.x, pt.y);
          }
        };
        const sub = gsap.timeline();
        for (let i = 1; i < chain.stations.length; i++) {
          const segLen = chain.stationLengths[i]! - chain.stationLengths[i - 1]!;
          const id = chain.stations[i]!;
          sub.to(proxy, { d: chain.stationLengths[i]!, duration: (segLen / chain.length) * total, ease: "sine.inOut", onUpdate: update });
          sub.call(() => {
            const g = svg.querySelector<SVGGElement>(`[data-station="${id}"]`);
            if (!g) return;
            delete g.dataset.wait;
            const dot = g.querySelector("[data-dot]");
            if (dot) gsap.fromTo(dot, { scale: 1 }, { scale: 1.25, duration: 0.12, yoyo: true, repeat: 1, ease: "back.out(1.6)", transformOrigin: "50% 50%" });
          });
          if (i < chain.stations.length - 1) sub.to({}, { duration: STATION_PAUSE_S });
        }
        tl!.add(sub, 0);
      });
    });

    return () => {
      killed = true;
      tl?.kill();
    };
    // here.x/y derive from route
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // Close the popover on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Move focus into the popover so keyboard users reach "See programs".
  const popRef = useRef<HTMLAnchorElement>(null);
  const popCloseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) (popRef.current ?? popCloseRef.current)?.focus({ preventScroll: true });
  }, [open]);

  const closePopover = useCallback(() => {
    const id = open;
    setOpen(null);
    if (id) svgRef.current?.querySelector<SVGGElement>(`[data-station="${id}"]`)?.focus();
  }, [open]);

  const onStationKey = (e: KeyboardEvent<SVGGElement>, id: StationId) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((cur) => (cur === id ? null : id));
    } else if (e.key === "Escape") {
      setOpen(null);
    }
  };

  const openStation = open ? STATIONS[open] : null;

  return (
    <div ref={wrapRef} className={styles.wrap} data-paused={!inView || undefined}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        className={styles.svg}
        role="group"
        aria-label={`AIE Line Map. Your route: ${route.title}`}
      >
        <g className={styles.tracks} aria-hidden="true">
          {TRACKS.map((t) => (
            <path key={t.id} d={t.d} className={styles[`track_${t.id}`]} />
          ))}
        </g>

        {route.alt && <path d={route.alt.d} className={styles.alt} aria-hidden="true" />}

        {ghost && (
          <g className={styles.ghost} aria-hidden="true">
            {ghost.chains.map((c, i) => (
              <path key={i} d={c.d} className={styles.route} />
            ))}
          </g>
        )}

        <g key={route.key} aria-hidden="true">
          {route.chains.map((c, i) =>
            c.stations.length > 1 ? (
              <g key={i}>
                <path d={c.d} pathLength={1} data-draw={i} className={styles.glow} />
                <path d={c.d} pathLength={1} data-draw={i} className={styles.route} />
              </g>
            ) : null,
          )}
        </g>

        {/* "you are here" rings */}
        <g aria-hidden="true" transform={`translate(${here.x} ${here.y})`}>
          <circle r={30} className={styles.ring} />
          <circle r={44} className={`${styles.ring} ${styles.ring2}`} />
        </g>

        {STATION_ORDER.map((id) => {
          const s = STATIONS[id];
          const on = lit.has(id);
          const isHere = id === route.here;
          const sub = isHere ? "you are here" : (route.subtitles[id] ?? s.subtitle);
          const above = s.label === "above";
          return (
            <g
              key={id}
              data-station={id}
              data-on={on || undefined}
              data-here={isHere || undefined}
              className={styles.station}
              tabIndex={0}
              role="button"
              aria-label={`${s.title}${sub ? `, ${sub}` : ""}${on && !isHere ? ", on your route" : ""}. Show details`}
              aria-expanded={open === id}
              aria-controls={open === id ? popId : undefined}
              onClick={() => setOpen((cur) => (cur === id ? null : id))}
              onKeyDown={(e) => onStationKey(e, id)}
            >
              <circle cx={s.x} cy={s.y} r={30} className={styles.hit} />
              <circle cx={s.x} cy={s.y} r={15} data-dot className={styles.dot} />
              <text x={s.x + (s.dx ?? 0)} y={above ? s.y - 44 : s.y + 46} className={styles.title}>
                {s.title}
              </text>
              {sub && (
                <text x={s.x + (s.dx ?? 0)} y={above ? s.y - 25 : s.y + 66} className={styles.sub}>
                  {sub}
                </text>
              )}
            </g>
          );
        })}

        <circle ref={trainRef} r={9} className={styles.train} aria-hidden="true" transform={`translate(${here.x} ${here.y})`} />
      </svg>

      {openStation && (
        <div
          id={popId}
          role="dialog"
          aria-label={openStation.title}
          className={styles.popover}
          data-flip={openStation.x > MAP_W * 0.7 || undefined}
          data-below={openStation.label === "above" || undefined}
          style={{ left: `${(openStation.x / MAP_W) * 100}%`, top: `${(openStation.y / MAP_H) * 100}%` }}
          onKeyDown={(e) => e.key === "Escape" && closePopover()}
        >
          <p className={styles.popTitle}>{openStation.title}</p>
          <p className={styles.popText}>{openStation.info}</p>
          <div className={styles.popActions}>
            {openStation.href && (
              <Link ref={popRef} href={openStation.href} className={styles.popLink}>
                See programs →
              </Link>
            )}
            <button ref={popCloseRef} type="button" className={styles.popClose} onClick={closePopover}>
              <span className="visually-hidden">Close</span>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
