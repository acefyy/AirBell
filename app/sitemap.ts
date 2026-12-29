import type { MetadataRoute } from "next";
import { preview, publicPaths, siteOrigin } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin || preview) return [];
  return publicPaths.map((path) => ({ url: new URL(path, siteOrigin).href }));
}
