import type { Metadata } from "next";

export const siteOrigin = process.env.BETTER_AUTH_URL
  ? new URL(process.env.BETTER_AUTH_URL).origin
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined;

export const preview = process.env.VERCEL_ENV === "preview";
export const publicPaths = [
  "/",
  "/learn",
  "/replay",
  "/privacy",
  "/terms",
  "/support",
  "/notice/sample",
];

export function publicMetadata(
  path: string,
  title: string,
  description: string,
): Metadata {
  const url = siteOrigin ? new URL(path, siteOrigin).href : undefined;
  return {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      siteName: "AirBell",
      type: "website",
      title,
      description,
      url,
      images: siteOrigin
        ? [
            {
              url: new URL("/schoolyard.png", siteOrigin).href,
              alt: "AirBell’s illustrated schoolyard",
            },
          ]
        : undefined,
    },
    twitter: {
      card: siteOrigin ? "summary_large_image" : "summary",
      title,
      description,
      images: siteOrigin
        ? [new URL("/schoolyard.png", siteOrigin).href]
        : undefined,
    },
  };
}
