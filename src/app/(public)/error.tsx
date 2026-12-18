"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/layout/StatusPage";
import { Button } from "@/components/ui/Button";
import { DEFAULT_SETTINGS } from "@/lib/data/defaults";
import { formatPhone, telHref } from "@/lib/format";

const PHONE = DEFAULT_SETTINGS.phones[0]!;

/** 500 inside the public site: header and footer stay, page body shows retry + phone. */
export default function PublicError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      kicker="Something went wrong"
      title="This page could not load."
      actions={
        <>
          <Button variant="accent" onClick={() => retry()}>
            Try again
          </Button>
          <Button href={telHref(PHONE)} variant="outline-dark">
            Call {formatPhone(PHONE)}
          </Button>
        </>
      }
    >
      <p>Please try again in a moment. If it keeps happening, call us and we will help you directly.</p>
    </StatusPage>
  );
}
