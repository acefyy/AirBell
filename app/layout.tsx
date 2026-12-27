import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "AirBell · School air quality planner",
  description:
    "Plan outdoor school activities around hourly air quality forecasts.",
  other: { "page-type": "saas", "site-kind": "software" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="saas">
      <body>{children}</body>
    </html>
  );
}
