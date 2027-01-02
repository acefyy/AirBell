import "@fontsource-variable/inter";
import "./globals.css";
import "./flight.css";
import { Analytics } from "@vercel/analytics/next";
import { AppInstall } from "@/components/AppInstall";
import { PageFlight } from "@/components/PageFlight";
import type { Metadata } from "next";
import { preview } from "@/lib/site";
export const metadata: Metadata = {
  robots: preview ? { index: false, follow: false } : undefined,
  title: "AirBell · School air quality planner",
  description:
    "Plan outdoor school activities around hourly air quality forecasts.",
  other: { "page-type": "saas", "site-kind": "software" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="saas">
      <body>
        <AppInstall>
          <PageFlight>{children}</PageFlight>
        </AppInstall>
        <Analytics />
      </body>
    </html>
  );
}
