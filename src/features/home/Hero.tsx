import { MapCard } from "./MapCard";
import { StageChips } from "./StageChips";
import { StreamToggle } from "./StreamToggle";
import styles from "./Hero.module.css";

export function Hero({ whatsapp, phone, sinceYear }: { whatsapp: string | null; phone: string | null; sinceYear: number | null }) {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className="container">
        <h1 id="home-title" className={styles.h1}>
          <span className={styles.line1}>Where are you now?</span>{" "}
          <span className={styles.line2}>We know your <span className={styles.next}>next station.</span></span>
        </h1>
        <p className={styles.sub}>
          SSC, Intermediate, Diploma, Engineering and entrance coaching in Hyderabad
          {sinceYear ? ` since ${sinceYear}` : ""}.
        </p>

        <StageChips />
        <StreamToggle />
        <MapCard whatsapp={whatsapp} phone={phone} />
      </div>
    </section>
  );
}
