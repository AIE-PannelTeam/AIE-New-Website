"use client";

import { useRef, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { useLocalIds } from "@/hooks/useLocalIds";
import { motionAllowed } from "@/hooks/useMotionAllowed";
import { DOCS_KEY, type CounsellingDocument } from "./careers";
import styles from "./Careers.module.css";

/** A small paper icon drops from the ticked box into the counter (350ms, bounce). */
function dropInto(from: Element, to: Element) {
  if (!motionAllowed()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const doc = document.createElement("i");
  doc.setAttribute("aria-hidden", "true");
  doc.className = styles.flyDoc!;
  Object.assign(doc.style, { left: `${a.left + 10}px`, top: `${a.top + a.height / 2 - 9}px` });
  document.body.appendChild(doc);
  const dx = b.left + b.width / 2 - (a.left + 10);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  void doc
    .animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.6}px, ${dy - 40}px) scale(0.9)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0 },
      ],
      { duration: 350, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
    )
    .finished.finally(() => doc.remove());
  to.animate([{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 300, delay: 300 });
}

/** A school bag that fills up with each document ticked, and zips shut when all are in. */
function BagDrawing({ fill, ready }: { fill: number; ready: boolean }) {
  return (
    <svg viewBox="0 0 80 80" className={styles.bagArt} data-ready={ready || undefined} style={{ "--bag": fill } as CSSProperties} aria-hidden="true">
      <defs>
        <clipPath id="bag-body">
          <path d="M14 28a10 10 0 0 1 10-10h32a10 10 0 0 1 10 10v38a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" />
        </clipPath>
      </defs>
      <path d="M28 18v-4a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v4" className={styles.bagLine} />
      <path d="M14 28a10 10 0 0 1 10-10h32a10 10 0 0 1 10 10v38a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" className={styles.bagBody} />
      <g clipPath="url(#bag-body)">
        <rect x="14" y="18" width="52" height="54" className={styles.bagFill} />
        {/* papers peeking out as the bag fills */}
        <path d="M24 74V40h14v34M42 74V34h14v40" className={styles.bagPapers} />
      </g>
      <path d="M14 28a10 10 0 0 1 10-10h32a10 10 0 0 1 10 10v38a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" className={styles.bagLine} />
      <path d="M22 30h36" pathLength={1} className={`${styles.bagLine} ${styles.bagZip}`} />
      <circle cx="58" cy="30" r="3" className={styles.bagPull} />
    </svg>
  );
}

/**
 * Documents checklist. Ticks are kept ONLY in this browser (localStorage):
 * nothing is uploaded or sent. Share sends the list as text through WhatsApp
 * to whoever the visitor picks; Print prints just this card.
 */
export function DocumentsBag({ documents }: { documents: CounsellingDocument[] }) {
  const [packed, setPacked] = useLocalIds(DOCS_KEY);
  const counter = useRef<HTMLSpanElement>(null);
  const valid = new Set(documents.map((d) => d.id));
  const packedSet = new Set(packed.filter((id) => valid.has(id)));
  const total = documents.length;
  const n = packedSet.size;
  const ready = total > 0 && n === total;

  const toggle = (id: number, el: HTMLElement) => {
    if (packedSet.has(id)) {
      setPacked(packed.filter((x) => x !== id));
    } else {
      setPacked([...packed.filter((x) => valid.has(x)), id]);
      if (counter.current) dropInto(el, counter.current);
    }
  };

  const shareText = [
    "EAPCET counselling documents (AIE checklist):",
    ...documents.map((d) => `${packedSet.has(d.id) ? "✅" : "⬜"} ${d.name}`),
  ].join("\n");
  const shareHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <section className={styles.bagSection} aria-labelledby="bag-title">
      <div className="container">
        <div className={styles.bag} data-print-area>
          <div className={styles.bagHead}>
            <BagDrawing fill={total ? n / total : 0} ready={ready} />
            <h2 id="bag-title" className={styles.bagTitle}>
              Documents bag
            </h2>
            <p className={`label ${styles.bagCount}`} aria-live="polite">
              <span ref={counter} className={styles.bagNum}>
                {n}
              </span>{" "}
              of {total} packed
              {ready && <span className={styles.ready}>Bag ready</span>}
            </p>
          </div>

          {total === 0 ? (
            <p className={styles.noMatch}>The document list is coming soon.</p>
          ) : (
            <ul role="list" className={styles.docs}>
              {documents.map((d) => (
                <li key={d.id}>
                  <label className={styles.doc} data-packed={packedSet.has(d.id) || undefined}>
                    <input
                      type="checkbox"
                      checked={packedSet.has(d.id)}
                      onChange={(e) => toggle(d.id, e.currentTarget.parentElement!)}
                    />
                    <span>{d.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          <p className={styles.bagNote}>Ticks stay on this phone only. Nothing is uploaded.</p>

          <div className={styles.bagActions} data-no-print>
            <Button variant="outline" size="md" onClick={() => setPacked([])} disabled={n === 0}>
              Reset
            </Button>
            <Button href={shareHref} variant="whatsapp" size="md">
              Share list on WhatsApp
            </Button>
            <Button variant="ghost" size="md" onClick={() => window.print()}>
              Print
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
