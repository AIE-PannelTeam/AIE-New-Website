import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { MotionScript } from "@/components/motion/MotionScript";
import { fontVariables } from "@/lib/fonts";
import { SITE } from "@/lib/site";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Ahmed's Institute of Excellence | Coaching in Hyderabad",
    template: "%s | AIE Hyderabad",
  },
  description:
    "SSC, Intermediate, Diploma, Engineering and entrance exam coaching in Hyderabad since 2015.",
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#111827", // brand ink (meta tag needs a literal value)
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Decides full vs reduced motion before first paint */}
        <MotionScript />
      </head>
      {/* browser extensions such as Grammarly add attributes to the body before React starts */}
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
