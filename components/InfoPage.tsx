import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Brand } from "./Brand";
import { FlightLink } from "./PageFlight";
import "./info-page.css";

export function InfoPage({
  title,
  intro,
  urdu = false,
  children,
}: {
  title: string;
  intro: string;
  urdu?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="infoPage">
      <header>
        <Brand />
        <FlightLink href="/" className="infoBack">
          <ArrowLeft aria-hidden /> {urdu ? "صفحۂ اول" : "Home"}
        </FlightLink>
      </header>
      <main>
        <h1>{title}</h1>
        <p className="infoIntro">{intro}</p>
        {children}
      </main>
      <footer aria-label="Policies and support">
        <FlightLink href="/privacy">{urdu ? "رازداری" : "Privacy"}</FlightLink>
        <FlightLink href="/terms">{urdu ? "شرائط" : "Terms"}</FlightLink>
        <FlightLink href="/support">{urdu ? "مدد" : "Support"}</FlightLink>
      </footer>
    </div>
  );
}
