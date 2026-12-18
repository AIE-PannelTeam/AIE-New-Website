import type { MetadataRoute } from "next";
import { getEventsData } from "@/lib/data/events";
import { getSkillsData } from "@/lib/data/skills";
import { ENABLED, SITE } from "@/lib/site";

/**
 * Only pages that are built and indexable. Add each new public page here
 * when it ships.
 * Admin, portal and the "coming soon" legal pages stay out.
 */
type Entry = { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" };

const PAGES: Entry[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/programs", priority: 0.9, changeFrequency: "weekly" },
  { path: "/admission", priority: 0.9, changeFrequency: "monthly" },
  { path: "/skills", priority: 0.8, changeFrequency: "weekly" },
  { path: "/careers", priority: 0.8, changeFrequency: "monthly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/instructors", priority: 0.7, changeFrequency: "monthly" },
  ...(ENABLED.results ? [{ path: "/results", priority: 0.8, changeFrequency: "daily" } as const] : []),
  { path: "/events", priority: 0.7, changeFrequency: "weekly" },
  { path: "/campus", priority: 0.6, changeFrequency: "weekly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, "");
  // one URL per skill course, from the database, so new courses appear on their own
  const courses: Entry[] = (await getSkillsData()).courses.map((c) => ({
    path: `/skills/${c.slug}`,
    priority: 0.7,
    changeFrequency: "weekly",
  }));
  const albums: Entry[] = (await getEventsData()).events.map((e) => ({ path: `/events/${e.slug}`, priority: 0.5, changeFrequency: "monthly" }));
  return [...PAGES, ...courses, ...albums].map((p) => ({
    url: p.path === "/" ? base : `${base}${p.path}`,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
