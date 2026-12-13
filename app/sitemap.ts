import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/write", "/privacy"].map((p) => ({ url: SITE_URL + p, priority: p === "/" ? 1 : 0.6 }));
}
