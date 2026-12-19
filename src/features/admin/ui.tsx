import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { GROUPS, type Group } from "./resources";
import styles from "./Admin.module.css";

/** The AIE badge with the four line colours, and the panel's name. */
export function Brand({ sub = "Website admin" }: { sub?: string }) {
  return (
    <>
      <span className={styles.mark} aria-hidden="true">
        AIE
      </span>
      <span className={styles.brandText}>
        <strong>AIE admin</strong>
        <span>{sub}</span>
      </span>
    </>
  );
}

/** Colour of a group of sections, for style={...}. */
export const groupStyle = (g: Group | null) => ({ "--g": g ? GROUPS[g].color : "var(--c-sea)" }) as CSSProperties;

/** Title row of an admin page: coloured icon, title, intro, and a button on the right. */
export function PageHead({
  group,
  icon,
  title,
  intro,
  crumbs,
  action,
}: {
  group: Group | null;
  icon?: IconName;
  title: string;
  intro?: string;
  crumbs?: Array<[href: string | null, text: string]>;
  action?: ReactNode;
}) {
  return (
    <header style={groupStyle(group)}>
      <nav aria-label="You are here" className={styles.crumbs}>
        <Link href="/admin">Dashboard</Link>
        {(crumbs ?? []).map(([href, text]) => (
          <Fragment key={text}>
            <span aria-hidden="true">›</span>
            {href ? <Link href={href}>{text}</Link> : <span>{text}</span>}
          </Fragment>
        ))}
      </nav>
      <div className={styles.pageHead}>
        <span className={`${styles.pageIcon} ${styles.tint}`}>
          <Icon name={icon ?? (group ? GROUPS[group].icon : "grid")} size={26} />
        </span>
        <div className={styles.pageTitles}>
          <h1 className={styles.h1}>{title}</h1>
          {intro && <p className={styles.intro}>{intro}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}

type Tone = "green" | "grey" | "blue" | "amber" | "violet" | "red";
const TONE_CLASS: Record<Tone, string> = {
  green: styles.pillGreen!,
  grey: styles.pillGrey!,
  blue: styles.pillBlue!,
  amber: styles.pillAmber!,
  violet: styles.pillViolet!,
  red: styles.pillRed!,
};

export function Pill({ tone, children, plain }: { tone: Tone; children: ReactNode; plain?: boolean }) {
  return <span className={[styles.pill, TONE_CLASS[tone], plain ? styles.pillPlain : ""].join(" ")}>{children}</span>;
}

/** Colours for status-like values (enquiries, exams, notices). Anything else is a neutral pill. */
export const STATUS_TONE: Record<string, Tone> = {
  new: "blue",
  called: "amber",
  demo: "violet",
  joined: "green",
  lost: "grey",
  out: "green",
  awaited: "amber",
  open: "blue",
  live: "green",
  soon: "amber",
  closed: "grey",
};

/** Fields that decide whether a row is on the website: shown as Live / Hidden. */
export const VISIBILITY_FIELDS = new Set(["active", "published", "content_published"]);
