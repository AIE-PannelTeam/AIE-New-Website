import type { ReactNode } from "react";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getBranches } from "@/lib/data/admission";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

/** Header + page + footer + floating WhatsApp. Used by the public layout and the 404 page. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const [settings, branches] = await Promise.all([getSettings(), getBranches()]);
  const studentLoginHref = SITE.dppPortalUrl || "/learn";
  const phone = settings.phones[0] ?? null;

  return (
    <>
      <Header studentLoginHref={studentLoginHref} phone={phone} />
      {children}
      <Footer settings={settings} studentLoginHref={studentLoginHref} branches={branches} />
      <FloatingActions whatsapp={settings.whatsapp} phone={phone} />
    </>
  );
}
