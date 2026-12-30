import Image from "next/image";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { FlightLink } from "@/components/PageFlight";

const resources = [
  [
    "AirNow school guide",
    "https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf",
  ],
  ["Open-Meteo", "https://open-meteo.com/en/docs/air-quality-api"],
  ["Copernicus", "https://atmosphere.copernicus.eu/"],
] as const;

function Moon() {
  return (
    <svg
      className="footerMoon"
      viewBox="0 0 106 84"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M58 14a25 25 0 1 0 23 35A26 26 0 0 1 58 14" />
      <path d="M77 15q.5 8 7 9-6.5 1-7 9-1-8-7-9 6-1 7-9M22 10q1 5 5 6-4 1-5 6-1-5-5-6 4-1 5-6M31 61q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7" />
      <circle cx="95" cy="38" r="1.4" />
      <circle cx="51" cy="75" r="1.3" />
      <circle cx="13" cy="45" r="1.7" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="siteEnd">
      <div className="wrapWidth">
        <div className="footerGrid">
          <div className="footerIdentity">
            <a className="brand" href="#top" aria-label="AirBell home">
              <Image
                src="/mark-light.svg"
                width={156}
                height={44}
                alt="AirBell"
                unoptimized
              />
            </a>
            <p>
              Helping schools plan outdoor time around the air quality forecast.
            </p>
            <Moon />
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <a href="#preview">Timetable preview</a>
            <a href="#how">How it works</a>
            <FlightLink href="/notice/sample">Sample family notice</FlightLink>
            <FlightLink href="/learn">AirBell Learn</FlightLink>
            <a href="#faq">FAQ</a>
          </nav>
          <nav aria-label="For schools">
            <h2>For schools</h2>
            <FlightLink href="/planner?signup">Create account</FlightLink>
            <FlightLink href="/planner?signin">Sign in</FlightLink>
            <FlightLink href="/planner?demo">Explore demo</FlightLink>
          </nav>
          <nav aria-label="Resources">
            <h2>Resources</h2>
            {resources.map(([name, url]) => (
              <a href={url} key={url}>
                {name}
                <ArrowUpRight aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
        <div className="footerBase">
          <small>© {new Date().getFullYear()} AirBell</small>
          <nav className="footerPolicies" aria-label="Policies and support">
            <FlightLink href="/privacy">Privacy</FlightLink>
            <FlightLink href="/terms">Terms</FlightLink>
            <FlightLink href="/support">Support</FlightLink>
          </nav>
          <a href="#top">
            Back to top{" "}
            <span>
              <ArrowUp aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
