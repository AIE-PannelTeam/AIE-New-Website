import type { ReactNode } from "react";
import { getActiveNotices } from "@/lib/data/notices";
import { DepartureBoard } from "./DepartureBoard";
import styles from "./DepartureBoard.module.css";

/** Streams in after the hero (Suspense). Read failure hides the board. */
export async function TodayBoard({ phone }: { phone: string | null }) {
  let notices;
  try {
    notices = await getActiveNotices();
  } catch (err) {
    console.error(err);
    return null;
  }
  return (
    <BoardShell>
      <DepartureBoard initial={notices} phone={phone} />
    </BoardShell>
  );
}

export function BoardShell({ children }: { children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby="today-title">
      <div className="container">
        <h2 id="today-title" className={styles.heading}>
          Today at AIE
        </h2>
        <p className={styles.lead}>Updates the moment the office posts them.</p>
        {children}
      </div>
    </section>
  );
}

export function BoardSkeleton() {
  return (
    <BoardShell>
      <ul role="list" className={styles.board} aria-busy="true" aria-label="Loading updates">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className={`${styles.rowWrap} ${styles.skeleton}`} />
        ))}
      </ul>
    </BoardShell>
  );
}
