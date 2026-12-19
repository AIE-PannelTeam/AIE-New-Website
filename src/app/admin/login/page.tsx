import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/features/admin/auth";
import { LoginForm } from "@/features/admin/SmallForms";
import { Brand } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

export const metadata: Metadata = { title: "Sign in" };

/** The office's way in. Left: the AIE line map; right: the sign-in box. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { next = "" } = await searchParams;
  return (
    <main id="main" className={styles.loginPage}>
      <div className={styles.loginArt}>
        <div className={styles.brand}>
          <Brand sub="Ahmed's Institute of Excellence" />
        </div>
        <div>
          <h2 className={styles.loginHeadline}>Run the whole website from here.</h2>
          <p className={styles.loginSub}>Events, toppers, results, photos, syllabus and fees. Everything you save shows on the website straight away.</p>
          <svg viewBox="0 0 520 170" className={styles.loginLines} aria-hidden="true">
            <path d="M20 30 H190 Q220 30 235 60 L250 85 H500" stroke="var(--c-line-school)" />
            <path d="M20 85 H250" stroke="var(--c-line-inter)" />
            <path d="M20 140 H180 Q210 140 225 112 L250 85" stroke="var(--c-line-diploma)" />
            <path d="M250 85 Q280 85 295 112 L310 140 H500" stroke="var(--c-line-skill)" />
            <circle cx="250" cy="85" r="12" />
            <circle cx="90" cy="30" r="7" />
            <circle cx="90" cy="85" r="7" />
            <circle cx="90" cy="140" r="7" />
            <circle cx="420" cy="85" r="7" />
            <circle cx="420" cy="140" r="7" />
            <text x="72" y="18">School</text>
            <text x="64" y="74">Inter</text>
            <text x="64" y="162">Diploma</text>
            <text x="392" y="74">B.E</text>
            <text x="388" y="162">Skills</text>
          </svg>
        </div>
        <p className={styles.loginSub}>Join Us &amp; Move Towards Excellence</p>
      </div>

      <div className={styles.loginSide}>
        <div className={styles.loginCard}>
          <div className={styles.brand}>
            <Brand sub="Website admin" />
          </div>
          <h1 className={styles.h1}>Welcome back</h1>
          <p className={styles.intro}>Sign in to change the website.</p>
          <LoginForm next={typeof next === "string" ? next : ""} />
          <p className={styles.loginNote}>
            Forgot the password? Ask the person who manages the website to reset it. <Link href="/">Back to the website</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
