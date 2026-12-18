"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { StreamArt } from "@/features/programs/StreamArt";
import { branchArt, cameraFor, categoryColour, makeStars, MAP_H, MAP_W, type CareerBranch } from "./careers";
import styles from "./Careers.module.css";

const STARS = makeStars(70);
const PULL_RADIUS = 120;
const PULL_MAX = 8;

/**
 * Desktop star map (840 x 620 drawing, scales with the frame). Every branch is
 * a real <button>. Stars drift ±4px (CSS); the mouse pulls nearby stars up to
 * 8px; drifting pauses off-screen. Selecting zooms 1.15 towards the star
 * (clamped), draws its links in and dims everything else.
 */
export function Constellation({
  branches,
  edges,
  selected,
  visible,
  panelId,
  onSelect,
}: {
  branches: CareerBranch[];
  edges: Array<[string, string]>;
  selected: string;
  /** slugs that match the search / filter */
  visible: Set<string>;
  panelId: string;
  onSelect: (slug: string) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const current = branches.find((b) => b.slug === selected) ?? branches[0];
  const cam = current ? cameraFor(current, branches) : { tx: 0, ty: 0, scale: 1 };
  const pos = new Map(branches.map((b) => [b.slug, b]));
  const linked = new Set(edges.flatMap(([a, b]) => (a === selected ? [b] : b === selected ? [a] : [])));

  // pause drifting while off-screen
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-paused", !e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // pointer pull (mouse only, full motion only)
  useEffect(() => {
    const el = frame.current;
    if (!el || !motionAllowed() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const pulls = () => Array.from(el.querySelectorAll<HTMLElement>("[data-pull]"));
    const update = () => {
      raf = 0;
      for (const p of pulls()) {
        const r = p.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy);
        if (d > PULL_RADIUS || d === 0) {
          p.style.transform = "";
          continue;
        }
        const k = (1 - d / PULL_RADIUS) * PULL_MAX;
        p.style.transform = `translate(${((dx / d) * k).toFixed(2)}px, ${((dy / d) * k).toFixed(2)}px)`;
      }
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onLeave = () => {
      for (const p of pulls()) p.style.transform = "";
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={frame} className={styles.frame}>
      <div
        className={styles.camera}
        style={{
          transform: `translate(${((cam.tx / MAP_W) * 100).toFixed(3)}%, ${((cam.ty / MAP_H) * 100).toFixed(3)}%) scale(${cam.scale})`,
        }}
      >
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className={styles.sky} aria-hidden="true">
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} className={styles.star} />
          ))}
          {edges.map(([a, b]) => {
            const A = pos.get(a)!;
            const B = pos.get(b)!;
            const on = a === selected || b === selected;
            return <line key={`${a}-${b}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} className={styles.edge} data-on={on || undefined} />;
          })}
          {/* selected links, drawn in (keyed by selection so the draw replays) */}
          <g key={selected}>
            {edges
              .filter(([a, b]) => a === selected || b === selected)
              .map(([a, b]) => {
                const from = pos.get(selected)!;
                const to = pos.get(a === selected ? b : a)!;
                return (
                  <path key={`${a}-${b}`} d={`M${from.x} ${from.y} L${to.x} ${to.y}`} pathLength={1} className={styles.edgeLit} />
                );
              })}
          </g>
        </svg>

        {branches.map((b, i) => {
          const isSel = b.slug === selected;
          const dim = !isSel && !linked.has(b.slug);
          const match = visible.has(b.slug);
          return (
            <div
              key={b.slug}
              className={styles.nodeWrap}
              data-dim={dim || undefined}
              data-filtered={!match || undefined}
              style={
                {
                  left: `${(b.x / MAP_W) * 100}%`,
                  top: `${(b.y / MAP_H) * 100}%`,
                  width: `${((b.r * 2) / MAP_W) * 100}%`,
                  "--cat": categoryColour(b.category),
                  "--float-d": `${6 + (i % 4)}s`,
                  "--float-delay": `${-((i * 1.7) % 6)}s`,
                } as CSSProperties
              }
            >
              <div className={styles.float}>
                <div data-pull className={styles.pull}>
                  <button
                    type="button"
                    className={styles.node}
                    aria-pressed={isSel}
                    aria-controls={panelId}
                    data-selected={isSel || undefined}
                    onClick={() => onSelect(b.slug)}
                  >
                    {isSel && <span key={selected} className={styles.halo} aria-hidden="true" />}
                    {/* the selected star shows the branch drawing; its name stays under it */}
                    {isSel && (
                      <span key={`art-${selected}`} className={styles.nodeArt} data-art-play aria-hidden="true">
                        <StreamArt slug={branchArt(b.slug)} />
                      </span>
                    )}
                    <span className={styles.nodeName}>{b.name}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
