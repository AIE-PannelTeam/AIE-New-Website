import type { Metadata } from "next";
import { getSettings } from "@/lib/data/settings";
import { getSkillsData } from "@/lib/data/skills";
import { SITE } from "@/lib/site";
import { courseMeta, courseTitle, skillPath, SKILLS_TITLE, type SkillCourse } from "./skills";
import { SkillsView } from "./SkillsView";

const DESCRIPTION = "Offline job-skill courses in Hyderabad for CSE, Civil and Mechanical students: HTML & CSS, Python & Java, AutoCAD, E-TABS, ANSYS, HVAC and more.";

const courseDescription = (c: SkillCourse) =>
  `${c.name}: offline ${c.department.toLowerCase()} job-skill course at Ahmed's Institute of Excellence, Hyderabad. ${courseMeta(c)}.`;

export function skillsMetadata(course: SkillCourse | null): Metadata {
  const title = course ? courseTitle(course.name) : SKILLS_TITLE;
  const description = course ? courseDescription(course) : DESCRIPTION;
  const url = course ? skillPath(course.slug) : "/skills";
  return { title: { absolute: title }, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

function courseLd(c: SkillCourse, base: string) {
  return {
    "@type": "Course",
    name: c.name,
    description: courseDescription(c),
    url: `${base}${skillPath(c.slug)}`,
    provider: { "@type": "EducationalOrganization", name: SITE.name, url: `${base}/` },
    ...(c.days ? { timeRequired: `P${c.days}D` } : {}),
    ...(c.fee !== null ? { offers: { "@type": "Offer", category: "Full course", price: c.fee, priceCurrency: "INR" } } : {}),
    ...(c.weeks.length ? { syllabusSections: c.weeks.map((w) => ({ "@type": "Syllabus", name: w.title })) } : {}),
  };
}

/** Static; refreshes every 5 minutes or when the admin saves (tag "skills"). */
export async function SkillsPage({ slug }: { slug: string | null }) {
  const [settings, data] = await Promise.all([getSettings(), getSkillsData()]);
  const base = SITE.url.replace(/\/$/, "");
  const course = slug ? (data.courses.find((c) => c.slug === slug) ?? null) : null;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      ...(course ? [course] : data.courses).map((c) => courseLd(c, base)),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Skill Courses", item: `${base}/skills` },
          ...(course ? [{ "@type": "ListItem", position: 3, name: course.name, item: `${base}${skillPath(course.slug)}` }] : []),
        ],
      },
    ],
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\u003c") }} />
      <SkillsView data={data} initial={course?.slug ?? null} whatsapp={settings.whatsapp} phone={settings.phones[0] ?? null} />
    </main>
  );
}
