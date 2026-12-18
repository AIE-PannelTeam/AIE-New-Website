import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Admin, student portal and API are never indexed (Prompt 00, section 9). */
export default function robots(): MetadataRoute.Robots {
  const base = SITE.url.replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/learn", "/api/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
