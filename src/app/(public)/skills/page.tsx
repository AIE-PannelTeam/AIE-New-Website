import { SkillsPage, skillsMetadata } from "@/features/skills/SkillsPage";

/** /skills. ?course=slug is redirected to /skills/slug (next.config). */
export const revalidate = 300;

export const metadata = skillsMetadata(null);

export default function Page() {
  return <SkillsPage slug={null} />;
}
