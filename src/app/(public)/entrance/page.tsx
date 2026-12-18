import { notFound } from "next/navigation";
import { ENABLED } from "@/lib/site";
import { EntrancePage, entranceMetadata } from "@/features/entrance/EntrancePage";

/** /entrance: the hub, opens on TG EAPCET. ?exam=ecet is redirected to /entrance/ecet (next.config). */
export const revalidate = 300;

export const metadata = entranceMetadata(null);

export default function Page() {
  if (!ENABLED.entrance) notFound(); // switched off: see ENABLED in site.ts
  return <EntrancePage slug={null} />;
}
