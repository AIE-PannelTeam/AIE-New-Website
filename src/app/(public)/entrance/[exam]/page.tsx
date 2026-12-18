import { notFound } from "next/navigation";
import { EntrancePage, entranceMetadata } from "@/features/entrance/EntrancePage";
import { EXAM_SLUGS, isExamSlug } from "@/features/entrance/exams";
import { ENABLED } from "@/lib/site";

/** /entrance/eapcet, /entrance/ecet, /entrance/polycet: one indexable page per exam. */
export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  // switched off (see ENABLED in site.ts): no pages, every /entrance/* is a 404
  return ENABLED.entrance ? EXAM_SLUGS.map((exam) => ({ exam })) : [];
}

export async function generateMetadata({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  return isExamSlug(exam) ? entranceMetadata(exam) : {};
}

export default async function Page({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  if (!ENABLED.entrance || !isExamSlug(exam)) notFound();
  return <EntrancePage slug={exam} />;
}
