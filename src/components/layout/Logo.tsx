import Link from "next/link";
import styles from "./Logo.module.css";

/**
 * PLACEHOLDER mark until the office sends the official logo files
 * (light + dark, transparent). Swap the <span className={styles.mark}> for
 * <Image src="/brand/aie-logo-light.svg" ...> when they arrive.
 */
export function Logo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <Link href="/" className={[styles.logo, styles[tone], className].filter(Boolean).join(" ")} aria-label="Ahmed's Institute of Excellence, home">
      <span className={styles.mark} aria-hidden="true">
        AIE
      </span>
      <span className={styles.words} aria-hidden="true">
        <span className={styles.name}>Ahmed&apos;s</span>
        <span className={styles.sub}>Institute of Excellence</span>
      </span>
    </Link>
  );
}
