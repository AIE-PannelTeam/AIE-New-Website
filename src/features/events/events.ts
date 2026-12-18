/** Events: photo albums of events held at AIE. Shared types + pure helpers (server + client). */

export const EVENTS_TITLE = "Events at AIE: Workshops, Seminars and Celebrations | Hyderabad";

export const EVENT_TYPES = ["workshop", "seminar", "guest_lecture", "celebration", "competition", "sports", "orientation", "other"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const TYPE_LABEL: Record<EventType, string> = {
  workshop: "Workshop",
  seminar: "Seminar",
  guest_lecture: "Guest lecture",
  celebration: "Celebration",
  competition: "Competition",
  sports: "Sports",
  orientation: "Orientation",
  other: "Event",
};

/** Poster and filter names. */
export const TYPE_PLURAL: Record<EventType, string> = {
  workshop: "Workshops",
  seminar: "Seminars",
  guest_lecture: "Guest lectures",
  celebration: "Celebrations",
  competition: "Competitions",
  sports: "Sports",
  orientation: "Orientation",
  other: "More events",
};

/** Each kind of event has its own line colour (a token from tokens.css). */
const COLOUR: Record<EventType, string> = {
  workshop: "--c-line-diploma",
  seminar: "--c-line-skill",
  guest_lecture: "--c-line-commerce",
  celebration: "--c-line-inter",
  competition: "--c-line-school",
  sports: "--c-board-status",
  orientation: "--c-accent",
  other: "--c-on-dark-3",
};
export const typeColour = (t: EventType) => `var(${COLOUR[t]})`;

/** A photo or a video in an event's folder. */
export interface EventPhoto {
  url: string;
  name: string;
  kind: "photo" | "video";
  /** video only: its still picture (an image with the same name, e.g. dance.jpg for dance.mp4) */
  poster?: string;
}

export interface AieEvent {
  slug: string;
  title: string;
  type: EventType;
  /** yyyy-mm-dd */
  heldOn: string;
  endedOn: string | null;
  branch: string | null;
  summary: string | null;
  /** photos and videos, in file-name order */
  photos: EventPhoto[];
  /** cover photo (chosen one, else the first photo, else a video's still); null when there is none */
  cover: EventPhoto | null;
}

export interface EventsData {
  /** newest first */
  events: AieEvent[];
}

export const isEventType = (v: string): v is EventType => (EVENT_TYPES as readonly string[]).includes(v);

const IMAGE = /\.(jpe?g|png|webp|avif)$/i;
const VIDEO = /\.(mp4|webm|mov)$/i;
const base = (n: string) => n.replace(/\.[^.]+$/, "").toLowerCase();

/**
 * Storage folder listing -> photos and videos, in file-name order (placeholder
 * files skipped). An image with the same name as a video (dance.jpg next to
 * dance.mp4) is that video's still picture, not a photo of its own.
 */
export function photosFrom(names: string[], urlOf: (name: string) => string): EventPhoto[] {
  const sorted = [...names].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const videoBases = new Set(sorted.filter((n) => VIDEO.test(n)).map(base));
  const stills = new Map(sorted.filter((n) => IMAGE.test(n) && videoBases.has(base(n))).map((n) => [base(n), n]));
  return sorted.flatMap((name): EventPhoto[] => {
    if (VIDEO.test(name)) {
      const still = stills.get(base(name));
      return [{ name, url: urlOf(name), kind: "video", ...(still ? { poster: urlOf(still) } : {}) }];
    }
    if (IMAGE.test(name) && !videoBases.has(base(name))) return [{ name, url: urlOf(name), kind: "photo" }];
    return [];
  });
}

export function pickCover(photos: EventPhoto[], cover: string | null): EventPhoto | null {
  const pics = photos.filter((p) => p.kind === "photo");
  const chosen = cover ? photos.find((p) => p.name === cover) : undefined;
  if (chosen?.kind === "photo") return chosen;
  if (chosen?.poster) return { ...chosen, kind: "photo", url: chosen.poster };
  if (pics[0]) return pics[0];
  const v = photos.find((p) => p.poster);
  return v ? { ...v, kind: "photo", url: v.poster! } : null;
}

/** Posters on the Events page: every kind of event; "More events" only when there are some. */
export const deckTypes = (events: AieEvent[]) => EVENT_TYPES.filter((t) => t !== "other" || events.some((e) => e.type === t));
export const yearsOf = (events: AieEvent[]) => [...new Set(events.map((e) => Number(e.heldOn.slice(0, 4))))].sort((a, b) => b - a);

export function filterEvents(events: AieEvent[], type: EventType | "all", year: number | "all"): AieEvent[] {
  return events.filter((e) => (type === "all" || e.type === type) && (year === "all" || e.heldOn.startsWith(String(year))));
}

const fmt = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** "14 Nov 2026" or "14–16 Nov 2026" or "30 Nov – 2 Dec 2026". */
export function eventDate(e: Pick<AieEvent, "heldOn" | "endedOn">): string {
  if (!e.endedOn || e.endedOn === e.heldOn) return fmt(e.heldOn, { day: "numeric", month: "short", year: "numeric" });
  const sameMonth = e.heldOn.slice(0, 7) === e.endedOn.slice(0, 7);
  const sameYear = e.heldOn.slice(0, 4) === e.endedOn.slice(0, 4);
  if (sameMonth) return `${Number(e.heldOn.slice(8))}–${fmt(e.endedOn, { day: "numeric", month: "short", year: "numeric" })}`;
  return `${fmt(e.heldOn, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" })} – ${fmt(e.endedOn, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** Date stub on the card: { day: "14", month: "NOV", year: "2026" }. */
export function dateStub(d: string) {
  return {
    day: String(Number(d.slice(8, 10))),
    month: fmt(d, { month: "short" }).toUpperCase(),
    year: d.slice(0, 4),
  };
}

export const photoAlt = (e: Pick<AieEvent, "title">, i: number, total: number, kind: EventPhoto["kind"] = "photo") =>
  `${e.title}: ${kind} ${i + 1} of ${total}`;

/** "12 photos · 2 videos", "1 video", or "Photos coming soon". */
export function countText(media: Array<Pick<EventPhoto, "kind">>): string {
  const p = media.filter((m) => m.kind === "photo").length;
  const v = media.length - p;
  if (p + v === 0) return "Photos coming soon";
  return [p && `${p} ${p === 1 ? "photo" : "photos"}`, v && `${v} ${v === 1 ? "video" : "videos"}`].filter(Boolean).join(" · ");
}
