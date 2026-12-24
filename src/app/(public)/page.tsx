import type { Metadata } from "next";
import { Hero } from "@/features/home/Hero";
import { LineCards } from "@/features/home/LineCards";
import { LookAround } from "@/features/home/LookAround";
import { NumberStrip } from "@/features/home/NumberStrip";
import { RouteTicket } from "@/features/home/RouteTicket";
import { StageProvider } from "@/features/home/StageContext";
import { TodayBoard } from "@/features/home/TodayBoard";
import { getHomeLines } from "@/lib/data/home-lines";
import { getHomeStats } from "@/lib/data/home-stats";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

/** Static page, refreshed from the database at most once a minute. */
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: "Ahmed's Institute of Excellence | Coaching in Hyderabad" },
  description: "SSC, Intermediate, Diploma, Engineering and entrance exam coaching in Hyderabad since 2015.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Ahmed's Institute of Excellence | Coaching in Hyderabad",
    description: "SSC, Intermediate, Diploma, Engineering and entrance exam coaching in Hyderabad since 2015.",
    url: "/",
  },
};

export default async function HomePage() {
  const [settings, stats, lines] = await Promise.all([getSettings(), getHomeStats(), getHomeLines()]);
  const phone = settings.phones[0] ?? null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: SITE.name,
    url: SITE.url,
    ...(settings.sinceYear ? { foundingDate: String(settings.sinceYear) } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(settings.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: settings.address,
            addressLocality: "Hyderabad",
            addressRegion: "Telangana",
            addressCountry: "IN",
          },
        }
      : {}),
  };

  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <StageProvider defaultStage={settings.defaultStage}>
        {/* updates first, so they are seen the moment the page opens (user request 2026-12-24) */}
        <TodayBoard phone={phone} />
        <Hero whatsapp={settings.whatsapp} phone={phone} sinceYear={settings.sinceYear} />
        <NumberStrip stats={stats} />
        <LineCards lines={lines} />
        <RouteTicket />
        <LookAround />
      </StageProvider>
    </main>
  );
}
