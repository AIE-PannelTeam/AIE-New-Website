import { notFound } from "next/navigation";
import { SkillsPage, skillsMetadata } from "@/features/skills/SkillsPage";
import { getSkillsData } from "@/lib/data/skills";

/** /skills/{slug}: the skills page with that course's syllabus sheet open. New courses render on first visit. */
export const revalidate = 300;

export async function generateStaticParams() {
  const { courses } = await getSkillsData();
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = (await getSkillsData()).courses.find((c) => c.slug === slug);
  return course ? skillsMetadata(course) : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { courses } = await getSkillsData();
  if (!courses.some((c) => c.slug === slug)) notFound();
  return <SkillsPage slug={slug} />;
}
