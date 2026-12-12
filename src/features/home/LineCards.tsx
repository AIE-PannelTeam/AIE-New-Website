"use client";

import Link from "next/link";
import { RevealOnScroll } from "@/components/motion/RevealOnScroll";
import type { Stage } from "@/lib/data/types";
import { useStage } from "./StageContext";
import styles from "./LineCards.module.css";

interface LineCard {
  id: "school" | "intermediate" | "diploma" | "skills";
  colour: "school" | "inter" | "diploma" | "skill";
  title: string;
  text: string;
  href: string;
  photoAlt: string;
  /** stages whose chip raises this card */
  stages: Stage[];
}

const CARDS: LineCard[] = [
  { id: "school", colour: "school", title: "School", text: "SSC, ICSE, CBSE · all subjects", href: "/programs?level=school", photoAlt: "School students in class", stages: ["class10"] },
  { id: "intermediate", colour: "inter", title: "Intermediate", text: "MPC, MEC, CEC · board + EAPCET", href: "/programs?level=intermediate", photoAlt: "Junior college students", stages: ["intermediate"] },
  { id: "diploma", colour: "diploma", title: "Diploma & Engineering", text: "Civil, CSE, Mech, EEE, ECE, AI", href: "/programs?level=diploma", photoAlt: "Students working on semester subjects", stages: ["diploma", "be"] },
  { id: "skills", colour: "skill", title: "Job Skills", text: "Python, AutoCAD, ANSYS, E-TABS", href: "/skills", photoAlt: "Students in a practical course", stages: ["skill"] },
];

/**
 * S4. Photos are not supplied yet: each card shows a deep-blue gradient frame
 * (never a broken image). Add <Image> inside .photo when real photos arrive.
 */
export function LineCards() {
  const { stage } = useStage();
  return (
    <section className={styles.section} aria-labelledby="lines-title">
      <div className="container">
        <h2 id="lines-title" className={styles.title}>
          Four lines. One destination.
        </h2>
        <ul role="list" className={styles.grid}>
          {CARDS.map((c, i) => (
            <RevealOnScroll as="li" key={c.id} delay={i * 80} className={styles.item}>
              <Link
                href={c.href}
                className={`${styles.card} ${styles[c.colour]}`}
                data-active={c.stages.includes(stage) || undefined}
              >
                <span className={styles.bar} aria-hidden="true" />
                <span className={styles.photo} role="img" aria-label={`${c.photoAlt} (photo coming soon)`}>
                  <span className={styles.photoInner} />
                </span>
                <span className={styles.cardTitle}>{c.title}</span>
                <span className={styles.text}>{c.text}</span>
                <span className={styles.more}>
                  Open this line <span aria-hidden="true">→</span>
                </span>
              </Link>
            </RevealOnScroll>
          ))}
        </ul>
      </div>
    </section>
  );
}
