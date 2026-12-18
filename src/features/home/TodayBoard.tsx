import type { ReactNode } from "react";
import { getActiveNotices } from "@/lib/data/notices";
import { DepartureBoard } from "./DepartureBoard";
import { StationClock } from "./StationClock";
import styles from "./DepartureBoard.module.css";

/** Part of the cached page (no Suspense: without JavaScript a streamed board would stay a skeleton). Read failure hides it. */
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

function BoardShell({ children }: { children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby="today-title">
      <div className="container">
        <div className={styles.head}>
          <div>
            <h2 id="today-title" className={styles.heading}>
              Today at AIE
            </h2>
            <p className={styles.lead}>Updates the moment the office posts them.</p>
          </div>
          <StationClock />
        </div>
        {children}
      </div>
    </section>
  );
}
