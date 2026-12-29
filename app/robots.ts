import type { MetadataRoute } from "next";
import { preview, siteOrigin } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: preview ? "/" : "/api/" },
    sitemap:
      !preview && siteOrigin
        ? new URL("/sitemap.xml", siteOrigin).href
        : undefined,
  };
}
