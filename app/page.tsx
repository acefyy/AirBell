import { RiBookOpenLine, RiWindyLine } from "@remixicon/react";
import { FlightLink } from "@/components/PageFlight";
import Image from "next/image";
import { ArrowRight, Play, Plus, ShieldCheck, Languages } from "lucide-react";
import { Glide, Underline, Conversations } from "@/components/Paper";
import { SiteFooter } from "@/components/SiteFooter";
import { Brand } from "@/components/Brand";
import {
  MenuLinks,
  SampleDay,
  Walkthrough,
  ReturnFlight,
} from "@/components/Landing";
import { landingExample } from "@/lib/landing-example";
import "@fontsource-variable/manrope";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/caveat";
import "./landing.css";
import "./paper.css";
import "./footer.css";
import { publicMetadata } from "@/lib/site";
export const metadata = publicMetadata(
  "/",
  "AirBell · Air quality planning for schools",
  "Plan school activities around hourly air quality forecasts. Review schedule changes, manage respiratory precautions and share updates with families.",
);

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
    "How does AirBell support respiratory prevention?",
    "Staff can set a more conservative AQI review threshold for activities that need extra precautions. The Prevention workspace tracks preparation and follow-up when staff receive a report of breathing symptoms.",
  ],
  [
    "Do families need an account?",
    "No. Families can open a published notice in a browser, print it or save a PDF. Anyone with the link can read it, so check the text for personal details before sharing.",
  ],
] as const;
export default function Home() {
  const example = landingExample();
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
        <div className="workflowBand">
          <Walkthrough example={example} />
        </div>
        <section
          className="publicWorkflow wrapWidth"
          aria-labelledby="public-workflow-title"
        >
          <h2 id="public-workflow-title">
            From staff decisions <em>to family updates.</em>
          </h2>
          <div className="publicWorkflowGrid">
            <article>
              <RiWindyLine aria-hidden />
              <h3>Replay a smog season</h3>
              <p>
                Would changing the time be enough? Compare four plans for 65
                weekdays in Lahore, from a fixed timetable to indoor PE.
              </p>
              <FlightLink href="/replay">
                Explore the Lahore replay <ArrowRight aria-hidden />
              </FlightLink>
            </article>
            <article>
              <ShieldCheck aria-hidden />
              <h3>Prepare for outdoor activities</h3>
              <p>
                Review activities against the school’s AQI policy, brief
                supervising staff and record follow-up when breathing symptoms
                are reported.
              </p>
              <FlightLink href="/planner?demo=respiratory">
                Try respiratory prevention <ArrowRight aria-hidden />
              </FlightLink>
            </article>
            <article>
              <Languages aria-hidden />
              <h3>Share a clear change of plan</h3>
              <p>
                Families can see updated times, check the forecast behind the
                decision and read the notice in English, Spanish, French, Arabic
                or Urdu when those versions are published.
              </p>
              <FlightLink href="/notice/sample">
                Read a sample family notice <ArrowRight aria-hidden />
              </FlightLink>
            </article>
            <article>
              <RiBookOpenLine aria-hidden />
              <h3>Check an air quality claim</h3>
              <p>
                Can a clear sky hide pollution? Try a lesson for students,
                families or staff and check the evidence behind each answer.
              </p>
              <FlightLink href="/learn">
                Try AirBell Learn <ArrowRight aria-hidden />
              </FlightLink>
            </article>
          </div>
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
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
