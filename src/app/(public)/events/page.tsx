import type { Metadata } from "next";
import { EVENTS_TITLE } from "@/features/events/events";
import { EventsView } from "@/features/events/EventsView";
import { getEventsData } from "@/lib/data/events";
import { SITE } from "@/lib/site";

/** Static; refreshes every 5 minutes or when the admin saves (tag "events"). ?type= / ?year= are read in the browser. */
export const revalidate = 300;

const DESCRIPTION = "Photos from workshops, seminars, guest lectures and celebrations held at Ahmed's Institute of Excellence, Hyderabad.";

export const metadata: Metadata = {
  title: { absolute: EVENTS_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/events" },
  openGraph: { title: EVENTS_TITLE, description: DESCRIPTION, url: "/events" },
};

export default async function EventsPage() {
  const { events } = await getEventsData();
  const base = SITE.url.replace(/\/$/, "");
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      ...(events.length
        ? [
            {
              "@type": "ItemList",
              name: "Events at AIE",
              itemListElement: events.map((e, i) => ({ "@type": "ListItem", position: i + 1, name: e.title, url: `${base}/events/${e.slug}` })),
            },
          ]
        : []),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Events", item: `${base}/events` },
        ],
      },
    ],
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\u003c") }} />
      <EventsView events={events} />
    </main>
  );
}
