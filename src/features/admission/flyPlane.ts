export const PLANE_PATH = "M2 11.2 22 2l-6.4 20-4.3-8.2z M22 2 11.3 13.8";
const NS = "http://www.w3.org/2000/svg";
const FLIGHT_MS = 800;

/**
 * A paper plane flies from the Send button to the message bubble in a curve,
 * drawing its trail. Resolves when it lands. Decoration only: the request is
 * already on its way, and the caller checks motionAllowed() first.
 */
export async function flyPlane(from: Element, to: Element): Promise<void> {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const x1 = b.left + Math.min(60, b.width / 2);
  // a bubble scrolled out of view: fly to the edge it left by, under the header
  const y1 = Math.min(window.innerHeight - 60, Math.max(140, b.top + b.height / 2));
  // bend upwards: a throw, not a straight line
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) - Math.max(90, Math.abs(x1 - x0) * 0.18);

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  Object.assign(svg.style, { position: "fixed", inset: "0", width: "100%", height: "100%", maxWidth: "none", pointerEvents: "none", zIndex: "var(--z-toast)", overflow: "visible" });
  const trail = document.createElementNS(NS, "path");
  trail.setAttribute("d", `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`);
  trail.setAttribute("pathLength", "1");
  trail.setAttribute("stroke-dasharray", "1");
  Object.assign(trail.style, { fill: "none", stroke: "var(--c-white)", strokeWidth: "3", strokeLinecap: "round" });
  const plane = document.createElementNS(NS, "g");
  const shape = document.createElementNS(NS, "path");
  shape.setAttribute("d", PLANE_PATH);
  shape.setAttribute("transform", "scale(1.7) translate(-12 -12) rotate(45 12 12)"); // nose along +x
  Object.assign(shape.style, { fill: "var(--c-white)", stroke: "var(--c-adm-ink)", strokeWidth: "1.4", strokeLinejoin: "round" });
  plane.append(shape);
  svg.append(trail, plane);
  document.body.append(svg);

  const steps = 24;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    const angle = (Math.atan2((1 - t) * (cy - y0) + t * (y1 - cy), (1 - t) * (cx - x0) + t * (x1 - cx)) * 180) / Math.PI;
    return { transform: `translate(${x}px, ${y}px) rotate(${angle}deg)` };
  });
  const timing: KeyframeAnimationOptions = { duration: FLIGHT_MS, easing: "cubic-bezier(0.45, 0.05, 0.35, 1)", fill: "both" };
  try {
    trail.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], timing);
    await plane.animate(frames, timing).finished;
    plane.remove();
    void trail.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "both" }).finished.finally(() => svg.remove());
  } catch {
    svg.remove();
  }
}
