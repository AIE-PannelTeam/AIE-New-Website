import type { ReactNode } from "react";
import styles from "./StatusPage.module.css";

/** Simple dark page for 404, errors and "coming soon" legal pages. */
export function StatusPage({
  kicker,
  title,
  children,
  actions,
  extra,
  bare = false,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  extra?: ReactNode;
  /** no floating header above (global error page) */
  bare?: boolean;
}) {
  return (
    <main id="main" className={`${styles.band} ${bare ? styles.bare : ""}`}>
      <div className="container">
        <p className={`label ${styles.kicker}`}>{kicker}</p>
        <h1 className={styles.h1}>{title}</h1>
        {children && <div className={styles.body}>{children}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
        {extra}
      </div>
    </main>
  );
}
