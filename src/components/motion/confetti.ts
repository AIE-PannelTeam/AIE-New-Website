/**
 * One short burst of paper confetti from an element (1s, transform/opacity
 * only). Does nothing with reduced motion. No library.
 */
const COLORS = ["var(--c-accent)", "var(--c-white)", "var(--c-sea)", "var(--c-line-school)", "var(--c-line-diploma)"];

export function confettiFrom(el: Element, pieces = 28): void {
  if (typeof document === "undefined" || document.documentElement.dataset.motion !== "full") return;
  const r = el.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: "var(--z-toast)" });
  document.body.appendChild(layer);

  const done: Array<Promise<unknown>> = [];
  for (let i = 0; i < pieces; i++) {
    const p = document.createElement("i");
    Object.assign(p.style, {
      position: "absolute",
      left: `${r.left + r.width / 2}px`,
      top: `${r.top + r.height / 2}px`,
      width: "8px",
      height: "12px",
      borderRadius: "2px",
      background: COLORS[i % COLORS.length]!,
    });
    layer.appendChild(p);
    const angle = (Math.PI * 2 * i) / pieces + Math.random() * 0.4;
    const dist = 60 + Math.random() * 90;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 40;
    const spin = (Math.random() - 0.5) * 720;
    done.push(
      p.animate(
        [
          { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
          { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 120}px)) rotate(${spin}deg)`, opacity: 0 },
        ],
        { duration: 1000, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      ).finished,
    );
  }
  void Promise.allSettled(done).then(() => layer.remove());
}
