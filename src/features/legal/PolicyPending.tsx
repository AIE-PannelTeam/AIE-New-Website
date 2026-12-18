import type { Metadata } from "next";
import { StatusPage } from "@/components/layout/StatusPage";
import { Button } from "@/components/ui/Button";
import { getSettings } from "@/lib/data/settings";
import { formatPhone, telHref } from "@/lib/format";

/**
 * Holding page for a policy whose text the office has not sent yet.
 * No policy wording is invented here. Replace with the approved text
 * (lawyer-checked, Prompt 00 section 8) and remove the noindex.
 */
export function policyMetadata(title: string): Metadata {
  return { title, robots: { index: false } };
}

export async function PolicyPending({ title }: { title: string }) {
  const settings = await getSettings();
  const phone = settings.phones[0] ?? null;

  return (
    <StatusPage
      kicker="Being finalised"
      title={title}
      actions={
        phone && (
          <Button href={telHref(phone)} variant="outline-dark">
            Call {formatPhone(phone)}
          </Button>
        )
      }
    >
      <p>
        We are finalising this policy and will publish it here soon.
        {settings.email && (
          <>
            {" "}
            For any question in the meantime, write to <a href={`mailto:${settings.email}`}>{settings.email}</a> or call us.
          </>
        )}
      </p>
    </StatusPage>
  );
}
