import { RollingNumber } from "@/components/motion/RollingNumber";
import type { HomeStats } from "@/lib/data/types";
import styles from "./NumberStrip.module.css";

/** S3: accent number strip. Values come from the DB; an empty value hides its cell. */
export function NumberStrip({ stats }: { stats: HomeStats }) {
  const items = [
    { value: stats.sinceYear, label: "coaching since" },
    { value: stats.engineeringBranches, label: "engineering branches" },
    { value: stats.skillCourses, label: "job-skill courses" },
    { value: stats.entranceExams, label: "entrance exams" },
  ].filter((i): i is { value: number; label: string } => typeof i.value === "number" && i.value > 0);

  if (items.length === 0) return null;

  return (
    <section className={styles.strip} aria-label="AIE in numbers">
      <div className="container">
      <ul role="list" className={styles.list}>
        {items.map((i) => (
          <li key={i.label} className={styles.item}>
            <RollingNumber value={i.value} className={styles.num} />
            <span className={styles.label}>{i.label}</span>
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}
