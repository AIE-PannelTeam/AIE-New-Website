"use client";

import { useLayoutEffect } from "react";
import { MOTION_SCRIPT } from "@/lib/motion/motion-script";

/**
 * Decides full vs reduced motion before first paint (see MOTION_SCRIPT).
 *
 * Normal load: the script in the server HTML runs while the page is parsed.
 * Pages that call notFound() or throw: Next sends an empty shell and the
 * browser builds the document, where script tags never run (React warns about
 * them). So in the browser the tag is inert text, and the effect runs the
 * script once if the server copy did not.
 * Pattern: next docs, guides/preventing-flash-before-hydration.
 */
export function MotionScript() {
  useLayoutEffect(() => {
    if (document.documentElement.dataset.motion) return;
    const s = document.createElement("script");
    s.textContent = MOTION_SCRIPT;
    document.head.appendChild(s).remove();
  }, []);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }}
    />
  );
}
