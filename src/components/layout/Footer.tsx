import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { directionsUrl, type Branch } from "@/features/admission/admission";
import type { SiteSettings } from "@/lib/data/types";
import { formatPhone, telHref } from "@/lib/format";
import { ENABLED, SITE } from "@/lib/site";
import { waLink } from "@/lib/whatsapp";
import { Logo } from "./Logo";
import styles from "./Footer.module.css";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  x: "X",
};

/** Simple line icons, drawn in currentColor. */
const SOCIAL_ICONS: Record<string, ReactNode> = {
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
    </>
  ),
  youtube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 9.2v5.6l4.8-2.8L10 9.2Z" fill="currentColor" />
    </>
  ),
  facebook: <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1Z" fill="currentColor" />,
  linkedin: (
    <>
      <rect x="4" y="9.5" width="3.2" height="10" fill="currentColor" />
      <circle cx="5.6" cy="5.8" r="1.9" fill="currentColor" />
      <path d="M10 9.5h3v1.4c.5-.9 1.7-1.7 3.4-1.7 3 0 3.6 2 3.6 4.5v5.8h-3.2v-5.1c0-1.2 0-2.7-1.7-2.7s-1.9 1.3-1.9 2.6v5.2H10V9.5Z" fill="currentColor" />
    </>
  ),
  x: <path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
};

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className={styles.arrow}>
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type FooterLink = { href: string; label: string; plain?: boolean };

function FooterLinkItem({ l }: { l: FooterLink }) {
  if (/^https?:/.test(l.href)) {
    return (
      <a href={l.href} target="_blank" rel="noopener noreferrer">
        {l.label}
      </a>
    );
  }
  // plain link: no prefetch of the admin area on every public page
  if (l.plain) {
    return (
      <a href={l.href} rel="nofollow">
        {l.label}
      </a>
    );
  }
  return <Link href={l.href}>{l.label}</Link>;
}

export function Footer({ settings, studentLoginHref, branches }: { settings: SiteSettings; studentLoginHref: string; branches: Branch[] }) {
  const year = new Date().getFullYear();
  const social = Object.entries(settings.social).filter(([, url]) => Boolean(url));
  const phone = settings.phones[0] ?? null;
  const whatsapp = waLink(settings.whatsapp, "Hello AIE, I want to know about your courses.");

  const columns: Array<{ title: string; line: string; links: FooterLink[] }> = [
    {
      title: "Learn",
      line: "var(--c-line-diploma)",
      links: [
        { href: "/programs", label: "Programs" },
        { href: "/skills", label: "Skill Courses" },
        { href: SITE.guessPapersUrl, label: "Guess Papers" },
      ],
    },
    {
      title: "Explore",
      line: "var(--c-line-inter)",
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
      line: "var(--c-line-school)",
      links: [
        { href: studentLoginHref, label: "Student Login" },
        { href: studentLoginHref, label: "DPP Practice" },
        { href: SITE.erpUrl, label: "Staff ERP" },
        // the office's sign-in to change the website (user request 2026-12-19)
        { href: "/admin/login", label: "Admin Login", plain: true },
      ],
    },
  ];

  return (
    <footer className={styles.footer}>
      {/* the four lines of the route map, as a band across the top */}
      <div className={styles.stripe} aria-hidden="true">
        <span style={{ background: "var(--c-line-school)" }} />
        <span style={{ background: "var(--c-line-inter)" }} />
        <span style={{ background: "var(--c-line-diploma)" }} />
        <span style={{ background: "var(--c-line-skill)" }} />
        <span style={{ background: "var(--c-line-commerce)" }} />
      </div>

      <div className="container">
        <section className={styles.cta} aria-labelledby="footer-cta-title">
          <div className={styles.ctaText}>
            <p className={`label ${styles.kicker}`}>
              <span className={styles.liveDot} aria-hidden="true" />
              Admissions open
            </p>
            <h2 id="footer-cta-title" className={styles.ctaTitle}>
              Your next station starts here.
            </h2>
            <p className={styles.ctaLead}>Talk to our counsellors about the right course, batch and branch for you.</p>
          </div>
          <div className={styles.ctaActions}>
            <Button href="/admission" variant="accent" size="md">
              Take admission
            </Button>
            {whatsapp && (
              <Button href={whatsapp} variant="whatsapp" size="md">
                WhatsApp us
              </Button>
            )}
            {phone && (
              <Button href={telHref(phone)} variant="outline-dark" size="md">
                Call {formatPhone(phone)}
              </Button>
            )}
          </div>
        </section>

        <div className={styles.grid}>
          <div className={styles.brand}>
            <Logo tone="dark" />
            <p className={styles.tagline}>Join Us &amp; Move Towards Excellence</p>
            <p className={styles.about}>
              SSC, Intermediate, Diploma, Engineering and skill coaching in Hyderabad
              {settings.sinceYear ? ` since ${settings.sinceYear}` : ""}.
            </p>
            <address className={styles.contact}>
              {settings.phones.map((p) => (
                <a key={p} href={telHref(p)} className={styles.contactRow}>
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" fill="currentColor" />
                  </svg>
                  {formatPhone(p)}
                </a>
              ))}
              {settings.email && (
                <a href={`mailto:${settings.email}`} className={styles.contactRow}>
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                    <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                  {settings.email}
                </a>
              )}
            </address>
            {social.length > 0 && (
              <ul role="list" className={styles.social} aria-label="AIE on social media">
                {social.map(([key, url]) => (
                  <li key={key}>
                    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_LABELS[key] ?? key} className={styles.socialBtn}>
                      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                        {SOCIAL_ICONS[key] ?? <circle cx="12" cy="12" r="8" fill="currentColor" />}
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className={styles.col} style={{ ["--line" as string]: col.line }}>
              {/* the station slides down the line to the hovered link (CSS only) */}
              <span className={styles.station} aria-hidden="true" />
              <p className={styles.colTitle}>{col.title}</p>
              <ul role="list" className={styles.links}>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <FooterLinkItem l={l} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {branches.length > 0 ? (
          <section className={styles.branches} aria-labelledby="footer-branches-title">
            <h2 id="footer-branches-title" className={styles.branchesTitle}>
              Our branches
            </h2>
            <ul role="list" className={styles.branchList}>
              {branches.map((b) => {
                const map = directionsUrl(b);
                return (
                  <li key={b.slug} className={styles.branch}>
                    <p className={styles.branchName}>{b.name}</p>
                    {b.address && <p className={styles.branchAddr}>{b.address}</p>}
                    <div className={styles.branchLinks}>
                      {b.phone && <a href={telHref(b.phone)}>{formatPhone(b.phone)}</a>}
                      {map && (
                        <a href={map} target="_blank" rel="noopener noreferrer" aria-label={`Directions to the ${b.name} branch`}>
                          Directions <Arrow />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          settings.address && (
            <section className={styles.branches} aria-label="Address">
              <p className={styles.branchAddr}>{settings.address}</p>
            </section>
          )
        )}

        <div className={styles.legal}>
          <p>
            © {year} {SITE.name}
            {settings.sinceYear ? <span className={styles.since}> · Coaching since {settings.sinceYear}</span> : null}
          </p>
          <ul role="list" className={styles.legalLinks}>
            <li><Link href="/privacy">Privacy Policy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
