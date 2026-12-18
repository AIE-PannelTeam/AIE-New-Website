import type { Metadata } from "next";
import { ADMISSION_TITLE, directionsUrl } from "@/features/admission/admission";
import { AdmissionView } from "@/features/admission/AdmissionView";
import styles from "@/features/admission/Admission.module.css";
import { getAdmissionData } from "@/lib/data/admission";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

/** Static; refreshes every 5 minutes or when the admin saves (tag "admission"). */
export const revalidate = 300;

const DESCRIPTION =
  "Take admission at Ahmed's Institute of Excellence, Hyderabad: send your request in under a minute, or call, or visit our Malakpet (Chaderghat) branch.";

export const metadata: Metadata = {
  title: { absolute: ADMISSION_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/admission" },
  openGraph: { title: ADMISSION_TITLE, description: DESCRIPTION, url: "/admission" },
};

export default async function AdmissionPage() {
  const [data, settings] = await Promise.all([getAdmissionData(), getSettings()]);
  const base = SITE.url.replace(/\/$/, "");
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      // only branches whose address is known
      ...data.branches
        .filter((b) => b.address)
        .map((b) => ({
          "@type": ["EducationalOrganization", "LocalBusiness"],
          "@id": `${base}/admission#${b.slug}`,
          name: `${SITE.name}, ${b.name}`,
          url: `${base}/admission`,
          ...((b.phone ?? settings.phones[0]) ? { telephone: b.phone ?? settings.phones[0] } : {}),
          ...(settings.email ? { email: settings.email } : {}),
          ...(directionsUrl(b) ? { hasMap: directionsUrl(b) } : {}),
          address: {
            "@type": "PostalAddress",
            streetAddress: b.address,
            addressLocality: "Hyderabad",
            addressRegion: "Telangana",
            addressCountry: "IN",
          },
        })),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Admission", item: `${base}/admission` },
        ],
      },
    ],
  };
  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
      <AdmissionView data={data} phones={settings.phones} whatsapp={settings.whatsapp} />
      {data.faqs.length > 0 && (
        <section className={styles.faq} aria-labelledby="faq-title">
          <div className="container">
            <h2 id="faq-title" className={styles.h2}>
              Questions
            </h2>
            <div className={styles.faqList}>
              {data.faqs.map((f) => (
                <details key={f.id} className={styles.faqItem}>
                  <summary>{f.question}</summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
