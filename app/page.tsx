import { FlightLink } from "@/components/PageFlight";
import Image from "next/image";
import { ArrowRight, Play, Plus } from "lucide-react";
import { Glide, Underline, Conversations } from "@/components/Paper";
import { SiteFooter } from "@/components/SiteFooter";
import { Brand } from "@/components/Brand";
import {
  MenuLinks,
  SampleDay,
  Walkthrough,
  ReturnFlight,
} from "@/components/Landing";
import { demoScenarios, landingExample } from "@/lib/landing-example";
import "@fontsource-variable/manrope";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/caveat";
import "./landing.css";
import "./paper.css";
import "./footer.css";

const questions = [
  [
    "Where does the air quality forecast come from?",
    <>
      AirBell uses hourly US AQI forecasts from{" "}
      <a href="https://open-meteo.com/en/docs/air-quality-api">Open-Meteo</a>{" "}
      and the{" "}
      <a href="https://atmosphere.copernicus.eu/">
        Copernicus Atmosphere Monitoring Service
      </a>
      . These are area estimates. Conditions on school grounds can vary.
    </>,
  ],
  [
    "What happens if a forecast is missing?",
    "AirBell marks the activity for staff review when any part of the forecast is missing or stale. Your timetable stays available.",
  ],
  [
    "Can we use our existing timetable?",
    "Yes. Import a CSV file, preview the rows and correct any conflicts before saving. You can also add one-off activities or a weekly schedule by hand.",
  ],
  [
    "Who decides whether an activity changes?",
    <>
      School staff make the final call. Set a review threshold and enter local
      restrictions in Settings. Official orders take precedence. Check indoor
      conditions before moving an activity inside. See the{" "}
      <a href="https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf">
        AirNow school guide
      </a>{" "}
      for more context.
    </>,
  ],
  [
    "Do families need an account?",
    "No. Families can open a published notice in a browser, print it or save a PDF. Anyone with the link can read it, so check the text for personal details before sharing.",
  ],
] as const;
export default function Home() {
  const example = landingExample();
  const scenarios = demoScenarios();
  const scenarioCopy = {
    standard: {
      title: "A school day",
      description:
        "Review assemblies, recess and PE together. Keep the timetable working as conditions change.",
      action: "Standard demo",
    },
    respiratory: {
      title: "Respiratory prevention",
      description:
        "Compare two outdoor activities under the same forecast, apply extra respiratory precautions and share a family notice.",
      action: "Respiratory prevention",
    },
    "no-indoor": {
      title: "No indoor rooms",
      description:
        "Explore a school with limited space. Review possible time changes and activities that still need a decision.",
      action: "No indoor rooms",
    },
  };
  return (
    <div className="landing" id="top">
      <main>
        <a className="skip" href="#intro">
          Skip to introduction
        </a>
        <section className="morning" aria-labelledby="headline">
          <div className="landscape">
            <Image alt="" src="/schoolyard.png" fill sizes="100vw" preload />
          </div>
          <Glide />
          <header className="topbar">
            <Brand />
            <MenuLinks />
            <div className="accountLinks">
              <FlightLink href="/planner?signin">Sign in</FlightLink>
              <FlightLink className="pill dark" href="/planner?signup">
                Get started <ArrowRight />
              </FlightLink>
            </div>
          </header>
          <div className="lead" id="intro" data-enter="">
            <h1 id="headline">
              <span>Plan outdoor time</span>{" "}
              <span>
                around{" "}
                <em>
                  cleaner air.
                  <Underline />
                </em>
              </span>
            </h1>
            <p>
              AirBell uses hourly air quality forecasts to help schools decide
              when to play outside, reschedule or move indoors.
            </p>
            <div className="choices">
              <FlightLink className="pill blue" href="/planner?signup">
                Get started <ArrowRight />
              </FlightLink>
              <FlightLink className="pill light" href="/planner?demo">
                <Play /> Try demo
              </FlightLink>
            </div>
          </div>
          <SampleDay rows={example.rows} limit={example.limit} />
        </section>
        <Walkthrough example={example} />
        <section
          className="scenarioSection wrapWidth"
          id="scenarios"
          aria-labelledby="scenario-title"
        >
          <div className="scenarioIntro">
            <div>
              <span className="kicker">Explore the demo</span>
              <h2 id="scenario-title">
                Every school day
                <br />
                <em>is different.</em>
              </h2>
            </div>
            <p>
              Choose a fictional school scenario and see how AirBell helps staff
              protect playtime, review uncertainty and communicate changes to
              families.
            </p>
          </div>
          <div className="scenarioGrid">
            {scenarios.map(({ scenario, before, after, preserved, clubs }) => {
              const info = scenarioCopy[scenario];
              return (
                <article className="scenarioCard" key={scenario}>
                  <small>Fictional forecast</small>
                  <h3>{info.title}</h3>
                  <p>{info.description}</p>
                  <div className="scenarioMetric">
                    <span>Modeled minutes at or above review threshold</span>
                    <strong>
                      {before} <ArrowRight aria-hidden /> {after}
                      <small> min</small>
                    </strong>
                    <span>
                      {preserved} activity minutes retained in proposed moves
                    </span>
                  </div>
                  {clubs.length > 0 && (
                    <div className="scenarioPrecautions">
                      {clubs.map((club) => (
                        <div key={club.name}>
                          <b>{club.name}</b>
                          <span>
                            {club.peak} AQI · Review from {club.threshold}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <FlightLink
                    className="pill light"
                    href={
                      scenario === "standard"
                        ? "/planner?demo"
                        : "/planner?demo=" + scenario
                    }
                    aria-label={info.action}
                  >
                    Open scenario <ArrowRight />
                  </FlightLink>
                </article>
              );
            })}
          </div>
          <p className="scenarioFootnote">
            Proposed schedules use the same simulated forecast and example
            school policies. These totals describe scheduled activity time.
          </p>
        </section>
        <section
          className="answers wrapWidth"
          id="faq"
          aria-labelledby="faqTitle"
        >
          <div>
            <span className="kicker">FAQ</span>
            <h2 id="faqTitle">
              Questions from <br />
              <em>school staff.</em>
            </h2>
            <Conversations />
          </div>
          <div className="questions">
            {questions.map(([title, answer]) => (
              <details key={title} name="questions">
                <summary>
                  {title}
                  <Plus />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="closing" aria-labelledby="closing-title">
          <ReturnFlight />
          <Image src="/afternoon.png" alt="" fill sizes="100vw" />
          <div>
            <h2 id="closing-title">
              Ready for <em>tomorrow?</em>
            </h2>
            <p>Try a school day in Okara. No account needed.</p>
            <FlightLink className="pill dark" href="/planner?demo">
              Open the demo <ArrowRight />
            </FlightLink>
            <nav className="closingScenarios" aria-label="Demo scenarios">
              <a href="#scenarios">
                Explore all scenarios <ArrowRight aria-hidden />
              </a>
            </nav>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
