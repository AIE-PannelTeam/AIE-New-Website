import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/features/admin/auth";
import { countRows } from "@/features/admin/data";
import { Icon, type IconName } from "@/features/admin/icons";
import { GROUPS, RESOURCES, TOOLS, type Group } from "@/features/admin/resources";
import { groupStyle, Pill, STATUS_TONE } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

export const metadata: Metadata = { title: "Dashboard" };

const STATUS_LABEL: Record<string, string> = { new: "New", called: "Called", demo: "Demo", joined: "Joined", lost: "Not joining" };

/** "Good morning" by the time in Hyderabad. */
function greeting(now: Date) {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const ago = (iso: string, now: Date) => {
  const m = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));
};

const QUICK: Array<{ href: string; title: string; note: string; icon: IconName; group: Group }> = [
  { href: "/admin/events/new", title: "Add an event", note: "Album with photos and videos", icon: "camera", group: "events" },
  { href: "/admin/upload-results", title: "Upload results", note: "Students and marks from Excel", icon: "upload", group: "results" },
  { href: "/admin/toppers/new", title: "Add a topper", note: "Name, rank, photo", icon: "trophy", group: "results" },
  { href: "/admin/campus/new", title: "Add a campus photo", note: "Windows and Moments", icon: "image", group: "campus" },
  { href: "/admin/notices/new", title: "Post a notice", note: "\"Today at AIE\" board", icon: "bell", group: "home" },
  { href: "/admin/settings", title: "Phone numbers and texts", note: "Contact details, About texts", icon: "phone", group: "site" },
];

export default async function Dashboard() {
  const { db } = await requireAdmin();
  const now = new Date();
  const lists = RESOURCES.filter((r) => !r.single);
  const [counts, newEnquiries, teachers, recent] = await Promise.all([
    Promise.all(lists.map((r) => countRows(db, r.table))),
    db.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("faculty").select("id", { count: "exact", head: true }).eq("staff", "teaching").eq("active", true),
    db
      .from("enquiries")
      .select("id, name, level, stream, status, created_at")
      .order("created_at", { ascending: false })
      .limit(6)
      .returns<Array<{ id: string; name: string; level: string | null; stream: string | null; status: string; created_at: string }>>(),
  ]);
  const countOf = new Map(lists.map((r, i) => [r.key, counts[i]]));
  const n = (key: string) => countOf.get(key) ?? 0;

  const STATS: Array<{ href: string; label: string; value: number; icon: IconName; group: Group }> = [
    { href: "/admin/enquiries?f_status=new", label: "New enquiries", value: newEnquiries.count ?? 0, icon: "inbox", group: "admission" },
    { href: "/admin/events", label: "Event albums", value: n("events"), icon: "camera", group: "events" },
    { href: "/admin/faculty?f_staff=teaching", label: "Teachers", value: teachers.count ?? 0, icon: "users", group: "people" },
    { href: "/admin/subjects", label: "Subjects", value: n("subjects"), icon: "book", group: "programs" },
    { href: "/admin/toppers", label: "Toppers", value: n("toppers"), icon: "trophy", group: "results" },
    { href: "/admin/campus", label: "Campus photos", value: n("campus"), icon: "building", group: "campus" },
  ];

  return (
    <>
      <section className={styles.hero} aria-labelledby="hello">
        <div>
          <p className={styles.heroKicker}>
            {new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(now)}
          </p>
          <h1 id="hello" className={styles.heroTitle}>
            {greeting(now)}! What shall we update today?
          </h1>
          <p className={styles.heroText}>Pick a section below. Everything you save shows on the website straight away.</p>
          <div className={styles.heroBtns}>
            <Link href="/admin/enquiries?f_status=new" className={styles.primary}>
              <Icon name="inbox" size={18} /> New enquiries{newEnquiries.count ? ` (${newEnquiries.count})` : ""}
            </Link>
            <a href="/" target="_blank" rel="noopener" className={styles.secondary}>
              <Icon name="external" size={18} /> Open the website
            </a>
          </div>
        </div>
        {/* the AIE line map: four routes meeting at one station (draws itself once) */}
        <svg viewBox="0 0 340 200" className={styles.heroArt} aria-hidden="true">
          <path d="M10 40 H120 Q150 40 160 70 L170 100 H330" stroke="var(--c-line-school)" />
          <path d="M10 160 H110 Q140 160 150 130 L170 100" stroke="var(--c-line-diploma)" />
          <path d="M170 100 Q200 100 215 135 L230 170 H330" stroke="var(--c-line-skill)" />
          <path d="M60 100 H170" stroke="var(--c-line-inter)" />
          <circle cx="170" cy="100" r="11" />
          <circle cx="60" cy="40" r="7" />
          <circle cx="60" cy="160" r="7" />
          <circle cx="60" cy="100" r="7" />
          <circle cx="280" cy="100" r="7" />
          <circle cx="280" cy="170" r="7" />
        </svg>
      </section>

      <div className={styles.stats}>
        {STATS.map((s) => (
          <Link key={s.label} href={s.href} className={styles.stat} style={groupStyle(s.group)}>
            <span className={`${styles.statIcon} ${styles.tint}`}>
              <Icon name={s.icon} size={22} />
            </span>
            <span>
              <span className={styles.statNum}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className={styles.sectionTitle}>
        <h2>Quick actions</h2>
      </div>
      <div className={styles.actions}>
        {QUICK.map((q) => (
          <Link key={q.href} href={q.href} className={styles.action} style={groupStyle(q.group)}>
            <span className={`${styles.statIcon} ${styles.tint}`}>
              <Icon name={q.icon} size={22} />
            </span>
            <span>
              <strong>{q.title}</strong>
              <small>{q.note}</small>
            </span>
          </Link>
        ))}
      </div>

      <div className={styles.dashCols}>
        <div>
          <div className={styles.sectionTitle}>
            <h2>Everything you can change</h2>
          </div>
          <div className={styles.groups}>
            {(Object.keys(GROUPS) as Group[]).map((g) => {
              const items = RESOURCES.filter((r) => r.group === g);
              if (!items.length) return null;
              return (
                <section key={g} className={styles.group} style={groupStyle(g)} aria-labelledby={`g-${g}`}>
                  <div className={styles.groupHead}>
                    <span className={`${styles.groupIcon} ${styles.tint}`}>
                      <Icon name={GROUPS[g].icon} size={18} />
                    </span>
                    <h3 id={`g-${g}`}>{GROUPS[g].title}</h3>
                  </div>
                  <div className={styles.groupList}>
                    {items.map((r) => (
                      <Link key={r.key} href={`/admin/${r.key}`}>
                        {r.title}
                        {!r.single && <span className={styles.count}>{countOf.get(r.key) ?? "–"}</span>}
                      </Link>
                    ))}
                    {(TOOLS[g] ?? []).map((t) => (
                      <Link key={t.href} href={t.href}>
                        {t.title}
                        <Icon name="upload" size={16} />
                      </Link>
                    ))}
                  </div>
                  {GROUPS[g].page && (
                    <a href={GROUPS[g].page!} target="_blank" rel="noopener" className={styles.groupFoot}>
                      <Icon name="external" size={14} /> See the page
                    </a>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        <aside>
          <div className={styles.sectionTitle}>
            <h2>Latest enquiries</h2>
            <Link href="/admin/enquiries" className={styles.linkBtn}>
              All
            </Link>
          </div>
          <div className={`${styles.panel} ${styles.recentPanel}`}>
            {(recent.data ?? []).length === 0 ? (
              <p className={`${styles.help} ${styles.recentEmpty}`}>
                No enquiries yet. They appear here when someone sends a form on the website.
              </p>
            ) : (
              <div className={styles.recent}>
                {(recent.data ?? []).map((e) => (
                  <Link key={e.id} href={`/admin/enquiries/${e.id}`}>
                    <span className={`${styles.avatar} ${styles.avatarLight}`} aria-hidden="true">
                      {(e.name[0] ?? "?").toUpperCase()}
                    </span>
                    <span className={styles.recentWho}>
                      <strong>{e.name}</strong>
                      <span>
                        {[e.level, e.stream].filter(Boolean).join(" · ") || "General enquiry"} · {ago(e.created_at, now)}
                      </span>
                    </span>
                    <Pill tone={STATUS_TONE[e.status] ?? "grey"}>{STATUS_LABEL[e.status] ?? e.status}</Pill>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
