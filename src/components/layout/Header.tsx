"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useScrollDirection } from "@/hooks/useScrollDirection";
import { NAV_LINKS } from "@/lib/site";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import styles from "./Header.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Header({ studentLoginHref, phone }: { studentLoginHref: string; phone: string | null }) {
  const pathname = usePathname();
  // Header always stays on screen; it only gets compact after 80px of scroll.
  const { scrolled } = useScrollDirection(80);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);

  const activeHref = NAV_LINKS.find((l) => !l.external && (pathname === l.href || pathname.startsWith(`${l.href}/`)))?.href ?? null;

  // Gold underline: measure the active link, slide with transform only.
  useIsoLayoutEffect(() => {
    const measure = () => {
      const ul = navRef.current;
      const a = activeHref ? ul?.querySelector<HTMLElement>(`a[href="${activeHref}"]`) : null;
      if (!ul || !a) return setBar(null);
      const ulBox = ul.getBoundingClientRect();
      const box = a.getBoundingClientRect();
      setBar({ x: box.left - ulBox.left, w: box.width });
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => window.removeEventListener("resize", measure);
  }, [activeHref]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <header
        className={styles.wrap}
        data-compact={scrolled || undefined}
      >
        <div className={styles.pill}>
          <Logo tone="light" />

          <nav aria-label="Main" className={styles.nav}>
            <ul ref={navRef} role="list" className={styles.links}>
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  {l.external ? (
                    <a href={l.href} className={styles.link} target="_blank" rel="noopener noreferrer">
                      {l.label}
                    </a>
                  ) : (
                    <Link
                      href={l.href}
                      className={styles.link}
                      aria-current={activeHref === l.href ? "page" : undefined}
                    >
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
              {bar && (
                <li
                  aria-hidden="true"
                  className={styles.bar}
                  style={{ transform: `translateX(${bar.x}px) scaleX(${bar.w})` }}
                />
              )}
            </ul>
          </nav>

          <div className={styles.actions}>
            <Button href={studentLoginHref} variant="outline" size="sm" className={styles.login} aria-label="Student Login · DPP">
              {/* one span, so the button's gap does not land between the words */}
              <span>
                <span className={styles.loginWord}>Student </span>Login · DPP
              </span>
            </Button>
            <Button href="/admission" variant="accent" size="sm" className={styles.admission}>
              Admission
            </Button>
            <button
              type="button"
              className={styles.menuBtn}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <span className="visually-hidden">Open menu</span>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={closeMenu}
        activeHref={activeHref}
        studentLoginHref={studentLoginHref}
        phone={phone}
      />
    </>
  );
}
