import Link from "next/link";
import type { SiteSettings } from "@/lib/data/types";
import { formatPhone, telHref } from "@/lib/format";
import { SITE } from "@/lib/site";
import styles from "./Footer.module.css";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  x: "X",
};

export function Footer({ settings, studentLoginHref }: { settings: SiteSettings; studentLoginHref: string }) {
  const year = new Date().getFullYear();
  const social = Object.entries(settings.social).filter(([, url]) => Boolean(url));
  const columns = [
    {
      title: "Learn",
      links: [
        { href: "/programs", label: "Programs" },
        { href: "/entrance", label: "Entrance Exams" },
        { href: "/skills", label: "Skill Courses" },
      ],
    },
    {
      title: "Explore",
      links: [
        { href: "/careers", label: "Career Guidance" },
        { href: "/results", label: "Results" },
        { href: "/campus", label: "Campus Life" },
      ],
    },
    {
      title: "Portal",
      links: [
        { href: studentLoginHref, label: "Student Login" },
        { href: studentLoginHref, label: "DPP Practice" },
        { href: SITE.erpUrl, label: "Staff ERP" },
      ],
    },
  ];

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <p className={styles.name}>{SITE.name}</p>
          <address className={styles.contact}>
            {settings.address && <span>{settings.address}</span>}
            <span className={styles.row}>
              {settings.phones.map((p, i) => (
                <span key={p}>
                  {i > 0 && <span aria-hidden="true"> · </span>}
                  <a href={telHref(p)}>{formatPhone(p)}</a>
                </span>
              ))}
              {settings.email && (
                <span>
                  {settings.phones.length > 0 && <span aria-hidden="true"> · </span>}
                  <a href={`mailto:${settings.email}`}>{settings.email}</a>
                </span>
              )}
            </span>
          </address>
          <p className={styles.tagline}>
            {settings.sinceYear ? `Coaching since ${settings.sinceYear} · ` : ""}Join Us &amp; Move Towards Excellence
          </p>
        </div>

        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className={styles.col}>
            <p className={styles.colTitle}>{col.title}</p>
            <ul role="list">
              {col.links.map((l) =>
                /^https?:/.test(l.href) ? (
                  <li key={l.label}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer">
                      {l.label}
                    </a>
                  </li>
                ) : (
                  <li key={l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ),
              )}
            </ul>
          </nav>
        ))}
      </div>

      <div className={`container ${styles.legal}`}>
        <p>© {year} {SITE.name}</p>
        <ul role="list" className={styles.legalLinks}>
          {social.map(([key, url]) => (
            <li key={key}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {SOCIAL_LABELS[key] ?? key}
              </a>
            </li>
          ))}
          <li><Link href="/privacy">Privacy Policy</Link></li>
          <li><Link href="/terms">Terms</Link></li>
          <li><Link href="/refund-policy">Refund Policy</Link></li>
        </ul>
      </div>
    </footer>
  );
}
