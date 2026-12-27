import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Sun,
  Volleyball,
  Wind,
  Check,
  Flag,
} from "lucide-react";
import { Brand } from "@/components/ui";
import Campus from "@/components/Campus";
export default function Home() {
  return (
    <main className="home">
      <a className="skip" href="#intro">
        Skip to planner introduction
      </a>
      <Campus />
      <header className="row spread">
        <Brand />
        <nav className="row">
          <a href="/planner">Sign in</a>
          <a className="btn outlineBtn" href="/planner?signup">
            Get started <ArrowUpRight />
          </a>
        </nav>
      </header>
      <section id="intro" data-enter="">
        <div className="eyebrow">
          <Wind /> Air quality for schools
        </div>
        <h1>
          Plan outdoor time
          <br />
          around <em>cleaner air.</em>
        </h1>
        <p>
          AirBell checks your school timetable against hourly air quality
          forecasts and suggests changes for staff to approve.
        </p>
        <div className="row actions">
          <a href="/planner?signup" className="btn primary">
            Get started <ArrowRight />
          </a>
          <a href="/planner?demo" className="btn outlineBtn">
            Try demo
          </a>
        </div>
        <div className="sample">
          <div className="row spread">
            <strong>Monday’s timetable</strong>
            <small>Example · US AQI</small>
          </div>
          {(
            [
              [
                Flag,
                "Morning assembly",
                "7:30 AM",
                "182",
                Building2,
                "Move indoors",
              ],
              [Volleyball, "Grade 6 PE", "8:15 AM", "164", Sun, "Move to noon"],
              [
                Sun,
                "Football practice",
                "1:00 PM",
                "73",
                Check,
                "Keep schedule",
              ],
            ] as const
          ).map(([Icon, name, time, q, Action, action]) => (
            <div className="exampleRow" key={String(name)}>
              <span className="tile">
                <Icon />
              </span>
              <div>
                <b>{String(name)}</b>
                <small>{String(time)}</small>
              </div>
              <span className={q === "73" ? "moderate tag" : "bad tag"}>
                {String(q)} AQI
              </span>
              <ArrowRight />
              <b className="row">
                <Action />
                {String(action)}
              </b>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
