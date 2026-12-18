import Link from "next/link";
import { RevealOnScroll } from "@/components/motion/RevealOnScroll";
import { ENABLED } from "@/lib/site";
import styles from "./LookAround.module.css";

const STOPS = [
  ...(ENABLED.results ? [{ href: "/results", title: "Results", text: "Our own exam results, and what students say about us." }] : []),
  { href: "/events", title: "Events", text: "Workshops, seminars and celebrations." },
  { href: "/campus", title: "Campus", text: "What a day at the institute looks like." },
  { href: "/instructors", title: "Teachers", text: "Who teaches here, stream by stream." },
];

/** Last section: the rest of the site as four more stops on the chosen line. */
export function LookAround() {
  return (
    <section className={styles.section} aria-labelledby="look-title">
      <div className="container">
        <h2 id="look-title" className={styles.title}>
          Get off and look around.
        </h2>
        <ul role="list" className={styles.stops} style={{ ["--n" as string]: STOPS.length }}>
          {STOPS.map((s, i) => (
            <RevealOnScroll as="li" key={s.href} delay={i * 90} className={styles.stop}>
              <Link href={s.href} className={styles.link}>
                <span className={styles.name}>
                  {s.title} <span aria-hidden="true">→</span>
                </span>
                <span className={styles.text}>{s.text}</span>
              </Link>
            </RevealOnScroll>
          ))}
        </ul>
      </div>
    </section>
  );
}
