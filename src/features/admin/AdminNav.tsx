"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { GROUPS, RESOURCES, TOOLS, type Group } from "./resources";
import { groupStyle } from "./ui";
import styles from "./Admin.module.css";

const narrow = () => window.matchMedia("(max-width: 1023px)").matches;

/**
 * Side menu: every section, grouped (and coloured) by the website page it
 * changes. The group of the open page unfolds by itself. Phones: the whole
 * menu folds away and closes after picking a page.
 */
export function AdminNav() {
  const path = usePathname();
  const [open, setOpen] = useState(true);
  const here = (href: string) => (path === href || (href !== "/admin" && path.startsWith(`${href}/`)) ? "page" : undefined);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- phones start (and return) folded after each page change
    if (narrow()) setOpen(false);
  }, [path]);

  return (
    <details className={styles.menu} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <Icon name="grid" size={18} /> Menu
      </summary>
      <nav aria-label="Admin">
        <div className={styles.navTop}>
          <Link href="/admin" aria-current={here("/admin")}>
            <Icon name="home" size={18} /> Dashboard
          </Link>
        </div>
        {(Object.keys(GROUPS) as Group[]).map((g) => {
          const items = [...RESOURCES.filter((r) => r.group === g).map((r) => ({ href: `/admin/${r.key}`, title: r.title })), ...(TOOLS[g] ?? [])];
          if (!items.length) return null;
          const active = items.some((i) => here(i.href));
          return (
            <details key={`${g}-${active}`} className={styles.navGroup} open={active || undefined} style={groupStyle(g)}>
              <summary>
                <span className={styles.navIcon}>
                  <Icon name={GROUPS[g].icon} size={16} />
                </span>
                {GROUPS[g].title}
              </summary>
              <ul role="list" className={styles.navList}>
                {items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} aria-current={here(i.href)}>
                      {i.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </nav>
    </details>
  );
}
