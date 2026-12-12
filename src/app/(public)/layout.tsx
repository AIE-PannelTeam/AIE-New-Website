import type { ReactNode } from "react";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings();
  const studentLoginHref = SITE.dppPortalUrl || "/learn";
  const phone = settings.phones[0] ?? null;

  return (
    <>
      <Header studentLoginHref={studentLoginHref} phone={phone} />
      {children}
      <Footer settings={settings} studentLoginHref={studentLoginHref} />
      <FloatingActions whatsapp={settings.whatsapp} phone={phone} />
    </>
  );
}
