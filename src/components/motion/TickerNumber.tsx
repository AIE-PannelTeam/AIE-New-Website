"use client";

import styles from "./TickerNumber.module.css";

/**
 * Text whose digits roll from the old value to the new one (400ms) when it
 * changes. Columns are keyed from the right so "9,000" -> "12,000" rolls
 * each place instead of re-mounting. Commas and symbols stay still.
 */
export function TickerNumber({ text, className }: { text: string; className?: string }) {
  const chars = text.split("");
  return (
    <span className={[styles.ticker, className].filter(Boolean).join(" ")}>
      <span className="visually-hidden">{text}</span>
      <span className={styles.row} aria-hidden="true">
        {chars.map((ch, i) => {
          const key = chars.length - i;
          const d = ch >= "0" && ch <= "9" ? Number(ch) : null;
          if (d === null) {
            return (
              <span key={`c${key}`} className={styles.static}>
                {ch}
              </span>
            );
          }
          return (
            <span key={`d${key}`} className={styles.window}>
              <span className={styles.col} style={{ transform: `translateY(-${d * 10}%)` }}>
                {"0123456789".split("").map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
