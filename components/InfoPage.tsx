import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Brand } from "./Brand";
import { FlightLink } from "./PageFlight";
import "./info-page.css";

export function InfoPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="infoPage">
      <header>
        <Brand />
        <FlightLink href="/" className="infoBack">
          <ArrowLeft aria-hidden /> Home
        </FlightLink>
      </header>
      <main>
        <h1>{title}</h1>
        <p className="infoIntro">{intro}</p>
        {children}
      </main>
      <footer aria-label="Policies and support">
        <FlightLink href="/privacy">Privacy</FlightLink>
        <FlightLink href="/terms">Terms</FlightLink>
        <FlightLink href="/support">Support</FlightLink>
      </footer>
    </div>
  );
}
