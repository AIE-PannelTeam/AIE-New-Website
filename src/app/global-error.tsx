"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/layout/StatusPage";
import { Button } from "@/components/ui/Button";
import { DEFAULT_SETTINGS } from "@/lib/data/defaults";
import { fontVariables } from "@/lib/fonts";
import { formatPhone, telHref } from "@/lib/format";
import "@/styles/globals.css";

const PHONE = DEFAULT_SETTINGS.phones[0]!;

/** Last-resort 500 page: replaces the root layout, so it brings its own html/body, fonts and styles. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en-IN" className={fontVariables}>
      <body>
        <title>Something went wrong | AIE Hyderabad</title>
        <StatusPage
          bare
          kicker="Ahmed's Institute of Excellence"
          title="Something went wrong."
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
      </body>
    </html>
  );
}
