import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { home } from "@/lib/server/home";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { phase } = await home();
  const extra = { collecting: ["/write"], open: ["/letters"] }[phase];
  return ["", ...extra, "/my-letter", "/privacy"].map((p) => ({ url: SITE_URL + (p || "/"), changeFrequency: p ? "monthly" : "daily", priority: p ? 0.6 : 1 }));
}
