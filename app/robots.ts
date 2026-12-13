import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Share previews need /api/card, so only the rest of the API is closed.
    rules: { userAgent: "*", allow: ["/", "/api/card/"], disallow: ["/api/", "/keeper"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
