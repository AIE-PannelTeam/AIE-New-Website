import "server-only";
import { cache } from "react";
import { isEventType, photosFrom, pickCover, type AieEvent, type EventsData } from "@/features/events/events";
import { createPublicClient } from "@/lib/supabase/public";
import { isTestCatalog, testEvents } from "./test-catalog";

/** Cache tag the admin panel revalidates when an event or its photos change. */
export const EVENTS_TAG = "events";
export const EVENTS_BUCKET = "event-photos";

interface EventRow {
  slug: string;
  title: string;
  type: string;
  held_on: string;
  ended_on: string | null;
  summary: string | null;
  cover: string | null;
  branches: { name: string } | null;
}

/**
 * Published events, newest first. Photos are whatever the office dropped into
 * the Storage folder named like the slug (file-name order).
 */
export const getEventsData = cache(async (): Promise<EventsData> => {
  if (isTestCatalog()) return testEvents();
  const db = createPublicClient(300, [EVENTS_TAG]);
  if (!db) return { events: [] };

  const { data, error } = await db
    .from("events")
    .select("slug, title, type, held_on, ended_on, summary, cover, branches(name)")
    .eq("published", true)
    .order("held_on", { ascending: false })
    .returns<EventRow[]>();
  if (error) throw new Error(`[events] read failed: ${error.message}`);

  const bucket = db.storage.from(EVENTS_BUCKET);
  const events: AieEvent[] = await Promise.all(
    (data ?? []).map(async (r) => {
      const { data: files, error: listError } = await bucket.list(r.slug, { limit: 500, sortBy: { column: "name", order: "asc" } });
      if (listError) console.error(`[events] photo list failed for ${r.slug}:`, listError.message);
      const photos = photosFrom(
        (files ?? []).map((f) => f.name),
        (name) => bucket.getPublicUrl(`${r.slug}/${name}`).data.publicUrl,
      );
      return {
        slug: r.slug,
        title: r.title,
        type: isEventType(r.type) ? r.type : "other",
        heldOn: r.held_on,
        endedOn: r.ended_on,
        branch: r.branches?.name ?? null,
        summary: r.summary?.trim() || null,
        photos,
        cover: pickCover(photos, r.cover),
      };
    }),
  );
  return { events };
});

export async function getEvent(slug: string): Promise<AieEvent | null> {
  return (await getEventsData()).events.find((e) => e.slug === slug) ?? null;
}
