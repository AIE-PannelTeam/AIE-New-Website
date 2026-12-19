import type { Metadata } from "next";
import { requireAdmin } from "@/features/admin/auth";
import { PasswordForm } from "@/features/admin/SmallForms";
import { PageHead } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <>
      <PageHead group={null} icon="key" title="Your account" intro={`Signed in as ${admin.email}.`} crumbs={[[null, "Account"]]} />
      <section className={styles.panel} aria-labelledby="pw-title">
        <h2 id="pw-title" className={styles.h2}>
          Change password
        </h2>
        <p className={styles.help}>Use at least 10 characters. Keep it private; anyone with it can change the website.</p>
        <PasswordForm />
      </section>
    </>
  );
}
