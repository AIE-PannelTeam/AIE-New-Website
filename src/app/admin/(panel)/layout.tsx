import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/features/admin/actions";
import { AdminNav } from "@/features/admin/AdminNav";
import { requireAdmin } from "@/features/admin/auth";
import { Icon } from "@/features/admin/icons";
import { Brand } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

/** Every admin page: signed-in admins only (checked again in each action and by the database). */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const initial = (admin.email[0] ?? "A").toUpperCase();
  return (
    <div className={styles.shell}>
      <aside className={styles.side}>
        <Link href="/admin" className={styles.brand}>
          <Brand sub="Changes go live at once" />
        </Link>
        <AdminNav />
        <div className={styles.sideFoot}>
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">
              {initial}
            </span>
            <span title={admin.email}>{admin.email}</span>
          </div>
          <div className={styles.sideLinks}>
            <a href="/" target="_blank" rel="noopener">
              <Icon name="external" size={15} /> Website
            </a>
            <Link href="/admin/account">
              <Icon name="key" size={15} /> Password
            </Link>
            <form action={signOut}>
              <button type="submit">
                <Icon name="logout" size={15} /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main id="main" className={styles.main}>
        <div className={styles.inner}>{children}</div>
      </main>
    </div>
  );
}
