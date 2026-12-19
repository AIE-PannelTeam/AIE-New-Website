import Link from "next/link";
import { directionsUrl, type Branch } from "@/features/admission/admission";
import type { SiteSettings } from "@/lib/data/types";
import { formatPhone, telHref } from "@/lib/format";
import { ENABLED, SITE } from "@/lib/site";
import styles from "./Footer.module.css";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  x: "X",
};

export function Footer({ settings, studentLoginHref, branches }: { settings: SiteSettings; studentLoginHref: string; branches: Branch[] }) {
  const year = new Date().getFullYear();
  const social = Object.entries(settings.social).filter(([, url]) => Boolean(url));
  const columns = [
    {
      title: "Learn",
      links: [
        { href: "/programs", label: "Programs" },
        { href: "/skills", label: "Skill Courses" },
      ],
    },
    {
      title: "Explore",
      links: [
        { href: "/about", label: "About AIE" },
        { href: "/instructors", label: "Instructors" },
        { href: "/careers", label: "Career Guidance" },
        ...(ENABLED.results ? [{ href: "/results", label: "AIE Results" }] : []),
        { href: "/events", label: "Events" },
        { href: "/campus", label: "Campus Life" },
      ],
    },
    {
      title: "Portal",
      links: [
        { href: studentLoginHref, label: "Student Login" },
        { href: studentLoginHref, label: "DPP Practice" },
        { href: SITE.erpUrl, label: "Staff ERP" },
        // the office's sign-in to change the website (user request 2026-12-19)
        { href: "/admin/login", label: "Admin Login", plain: true },
      ],
    },
  ] as Array<{ title: string; links: Array<{ href: string; label: string; plain?: boolean }> }>;

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <p className={styles.name}>{SITE.name}</p>
          <address className={styles.contact}>
            {branches.length > 0 ? (
              branches.map((b) => {
                const map = directionsUrl(b);
                return (
                  <span key={b.slug} className={styles.branch}>
                    <strong>{b.name}</strong>
                    {b.address && <> · {b.address}</>}
                    {map && (
                      <>
                        {" · "}
                        <a href={map} target="_blank" rel="noopener noreferrer" aria-label={`Directions to the ${b.name} branch`}>
                          Directions
                        </a>
                      </>
                    )}
                  </span>
                );
              })
            ) : (
              settings.address && <span>{settings.address}</span>
            )}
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
                ) : l.plain ? (
                  // plain link: no prefetch of the admin area on every public page
                  <li key={l.label}>
                    <a href={l.href} rel="nofollow">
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
        </ul>
      </div>
    </footer>
  );
}
