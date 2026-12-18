import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eventDate, TYPE_LABEL } from "@/features/events/events";
import { EventAlbum } from "@/features/events/EventAlbum";
import { getEvent, getEventsData } from "@/lib/data/events";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

/** One page per published event. New events render on first visit, then are cached. */
export const revalidate = 300;

export async function generateStaticParams() {
  const { events } = await getEventsData();
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const e = await getEvent(slug);
  if (!e) return {};
  const title = `${e.title} | Events at AIE`;
  const description = e.summary ?? `${TYPE_LABEL[e.type]} at Ahmed's Institute of Excellence, ${eventDate(e)}.`;
  const image = e.cover && /^https:/.test(e.cover.url) ? [{ url: e.cover.url }] : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: { title, description, url: `/events/${e.slug}`, ...(image ? { images: image } : {}) },
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, settings] = await Promise.all([getEvent(slug), getSettings()]);
  if (!e) notFound();
  const base = SITE.url.replace(/\/$/, "");
  const photos = e.photos.filter((p) => p.kind === "photo" && /^https:/.test(p.url)).slice(0, 10).map((p) => p.url);

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Event",
        name: e.title,
        startDate: e.heldOn,
        ...(e.endedOn ? { endDate: e.endedOn } : {}),
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        ...(e.summary ? { description: e.summary } : {}),
        ...(photos.length ? { image: photos } : {}),
        location: {
          "@type": "Place",
          name: e.branch ? `${SITE.name}, ${e.branch}` : SITE.name,
          ...(settings.address
            ? { address: { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" } }
            : {}),
        },
        organizer: { "@type": "EducationalOrganization", name: SITE.name, url: `${base}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Events", item: `${base}/events` },
          { "@type": "ListItem", position: 3, name: e.title, item: `${base}/events/${e.slug}` },
        ],
      },
    ],
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\u003c") }} />
      <EventAlbum event={e} />
    </main>
  );
}
