"use client";
import { FlightLink } from "@/components/PageFlight";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  RotateCcw,
  Flag,
  Volleyball,
  School,
  Menu,
  X,
  Wind,
  ArrowDown,
  CloudSun,
  Footprints,
  Mail,
  ArrowLeft,
  Copy,
  MapPin,
} from "lucide-react";
import type { LandingExample } from "@/lib/landing-example";
import { Glide, PromptArrow } from "./Paper";
import { tone } from "@/lib/aqi-tone";

function useOnView() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add("inView");
          observer.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return ref;
}
export function ReturnFlight() {
  const ref = useOnView();
  return (
    <div ref={ref} className="returnFlight">
      <Glide />
    </div>
  );
}
const links = [
  ["#preview", "Timetable"],
  ["#how", "How it works"],
  ["#faq", "FAQ"],
];
export function MenuLinks() {
  const [open, setOpen] = useState(false);
  const control = useRef<HTMLButtonElement>(null);
  return (
    <nav
      className="siteLinks"
      aria-label="Main"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          control.current?.focus();
        }
      }}
    >
      <button
        ref={control}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-controls="site-nav"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <div className={open ? "expanded" : ""} id="site-nav">
        {links.map(([href, title]) => (
          <a href={href} key={href} onClick={() => setOpen(false)}>
            {title}
          </a>
        ))}
        <FlightLink className="joinSchool" href="/planner?signup">
          Get started <ArrowRight />
        </FlightLink>
      </div>
    </nav>
  );
}

function time(t: string) {
  const [hr, min] = t.split(":");
  return (
    (Number(hr) % 12 || 12) + ":" + min + (Number(hr) >= 12 ? " PM" : " AM")
  );
}
const symbols = {
  Assembly: Flag,
  "Physical education": Footprints,
  Sports: Volleyball,
};
function Level({ q }: { q: number | null }) {
  return q === null ? (
    <span className="level indoors">
      <School />
      Indoors
    </span>
  ) : (
    <span className={"level " + tone(q)}>
      <i />
      {q} AQI
    </span>
  );
}
export function SampleDay({
  rows,
  limit,
}: Pick<LandingExample, "rows" | "limit">) {
  const [selected, setSelected] = useState<string[]>([]);
  const changes = rows.filter((row) => row.action !== "Keep");
  const complete = selected.length === changes.length;
  const avoided = rows.reduce(
    (total, r) => total + (selected.includes(r.type) ? r.avoided : 0),
    0,
  );
  function toggle(type: string) {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((v) => v !== type) : [...prev, type],
    );
  }
  return (
    <section
      className="timetableExample"
      id="preview"
      aria-label="Example timetable with fictional US AQI values"
    >
      <button
        className="handNote"
        aria-label={complete ? "Reset example" : "Preview all changes"}
        onClick={() => setSelected(complete ? [] : changes.map((r) => r.type))}
      >
        <span key={String(complete)}>
          {complete ? "Try again" : "Try the switch"}
        </span>
        <PromptArrow />
      </button>
      <div className="previewHead">
        <h2>
          <CalendarDays />
          Monday’s timetable
        </h2>
        <div
          className={
            "segmented" + (selected.length && !complete ? " partial" : "")
          }
          role="group"
          aria-label="Compare plans"
        >
          {["Before", "After"].map((title, i) => (
            <button
              key={title}
              aria-pressed={i === 0 ? selected.length === 0 : complete}
              onClick={() =>
                setSelected(i === 0 ? [] : changes.map((r) => r.type))
              }
            >
              {title}
            </button>
          ))}
        </div>
      </div>
      <div>
        {rows.map((row) => {
          const Icon = symbols[row.type];
          const after = selected.includes(row.type);
          const changed = row.action !== "Keep";
          const label =
            row.action === "Move indoors"
              ? after
                ? row.room
                : "Move indoors"
              : row.action === "Reschedule"
                ? after
                  ? "Rescheduled"
                  : "Move to " + time(row.nextStart)
                : "Keep as planned";
          return (
            <div className="planRow" key={row.type}>
              <div className="activitySymbol">
                <Icon />
              </div>
              <b>{row.name}</b>
              <span key={"time" + after} className="at">
                {time(after ? row.nextStart : row.start)}
              </span>
              <Level
                key={"level" + after}
                q={after ? row.nextPeak : row.peak}
              />
              {changed ? (
                <button
                  className={"outcome " + (after ? "settled" : "")}
                  aria-label={
                    (after ? "Undo " : "Apply ") + row.name + " change"
                  }
                  onClick={() => toggle(row.type)}
                >
                  <span key={String(after)}>
                    {after ? <RotateCcw /> : <ArrowRight />}
                    {label}
                  </span>
                </button>
              ) : (
                <span className="outcome settled">
                  <Check />
                  {label}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="previewMeta">
        <span>
          <MapPin />
          {avoided ? "Sample day" : "Okara, Pakistan"}
        </span>
        <span aria-live="polite" className={avoided ? "savingLabel" : ""}>
          {avoided ? (
            <>
              <Check /> {avoided} fewer min at AQI {limit}+
            </>
          ) : (
            "Sample forecast · US AQI"
          )}
        </span>
      </div>
    </section>
  );
}

const steps = [
  {
    title: "Check the forecast",
    body: "Import your timetable or add activities by hand. AirBell checks the full duration of each outdoor activity against the hourly forecast.",
  },
  {
    title: "Choose a better time or place",
    body: "Find an open slot with lower forecast AQI or move indoors if a suitable room is free. Staff approve each change and can undo it later.",
  },
  {
    title: "Tell families what changed",
    body: "Turn approved changes into an editable notice. Check the wording, publish a link and share it with families when you’re ready.",
  },
];
function ForecastDemo({ example }: { example: LandingExample }) {
  const [hour, choose] = useState(12);
  const current = example.hours.find((h) => h.hour === hour)!;
  return (
    <>
      <h3>
        <Wind />
        Hourly air quality
      </h3>
      <p>Monday · Okara · US AQI</p>
      <div
        className="hourBars"
        role="group"
        aria-label="Explore forecast by hour"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.stopPropagation();
          e.preventDefault();
          const buttons = Array.from(
            e.currentTarget.querySelectorAll("button"),
          );
          const index = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          buttons[
            (index + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) %
              buttons.length
          ].focus();
        }}
      >
        {example.hours.map(({ aqi, hour: h }, index) => (
          <button
            key={h}
            aria-pressed={hour === h}
            aria-label={time(h + ":00") + ", " + aqi + " AQI"}
            className={tone(aqi)}
            onFocus={() => choose(h)}
            onClick={() => choose(h)}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") choose(h);
            }}
          >
            <strong>{aqi}</strong>
            <i
              style={{
                height: aqi / 2.4 + "%",
                animationDelay: index * 55 + "ms",
              }}
            />
            <small>
              {h % 12 || 12}
              {h < 12 ? "am" : "pm"}
            </small>
          </button>
        ))}
      </div>
      <div className="finding" aria-live="polite">
        <CloudSun />
        <span key={hour}>
          <b>
            {time(hour + ":00")} · {current.aqi} AQI
          </b>
          {current.aqi >= example.limit
            ? "Review outdoor activities."
            : "Below the school’s review threshold of " + example.limit + "."}
        </span>
      </div>
    </>
  );
}
function NoticeDemo({ example }: { example: LandingExample }) {
  const [state, update] = useState("Copy notice");
  const letter = useRef<HTMLDivElement>(null);
  const pe = example.rows[1];
  async function copy() {
    if (!letter.current) return;
    try {
      await navigator.clipboard.writeText(letter.current.innerText);
      update("Copied");
    } catch {
      const selection = window.getSelection();
      selection?.selectAllChildren(letter.current);
      update("Select and copy text");
    }
  }
  return (
    <>
      <h3>
        <Mail />
        Parent notice
      </h3>
      <p>{example.school} · Monday</p>
      <div className="letter" ref={letter}>
        <b>Change to Grade 6 PE</b>
        <p>
          Today’s outdoor PE class will run from {time(pe.nextStart)} to{" "}
          {time(pe.nextEnd)}. The forecast points to cleaner air at noon.
        </p>
        <p>Please send students with their usual PE kit.</p>
      </div>
      <button className="miniAction" onClick={copy} aria-live="polite">
        {state === "Copied" ? <Check /> : <Copy />}
        {state}
      </button>
    </>
  );
}
export function Walkthrough({ example }: { example: LandingExample }) {
  const [stage, select] = useState(0);
  const ref = useOnView();
  const [approved, approve] = useState(false);
  const pe = example.rows[1];
  const start = useRef<{ x: number; y: number } | null>(null);
  function stepBy(n: number) {
    select((prev) => (prev + n + steps.length) % steps.length);
  }
  return (
    <section className="workflow wrapWidth" id="how" aria-labelledby="howTitle">
      <header className="workflowIntro">
        <span className="kicker">How it works</span>
        <h2 id="howTitle">
          A clearer plan <em>for the school day.</em>
        </h2>
        <p>
          Review the hours that matter, make a change, and share the updated
          plan.
        </p>
      </header>
      <div className="workflowSteps">
        <div className="stepList">
          {steps.map(({ title, body }, i) => (
            <div key={title} className={stage === i ? "current" : ""}>
              <button
                aria-pressed={stage === i}
                aria-controls="stage"
                onClick={() => select(i)}
              >
                <span aria-hidden>{i + 1}</span>
                {title}
                <ArrowRight aria-hidden />
              </button>
              <div className="stepCopy" aria-hidden={stage !== i}>
                <div>
                  <p>{body}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        id="stage"
        ref={ref}
        className="stage"
        data-step={stage}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const forward = e.key === "ArrowRight";
            stepBy(forward ? 1 : -1);
            e.currentTarget
              .querySelector<HTMLButtonElement>(
                forward
                  ? ".stepNav button:last-child"
                  : ".stepNav button:first-child",
              )
              ?.focus({ preventScroll: true });
          }
        }}
        onTouchStart={(e) => {
          const point = e.touches[0];
          start.current = { x: point.clientX, y: point.clientY };
        }}
        onTouchEnd={(e) => {
          if (!start.current) return;
          const point = e.changedTouches[0];
          const dx = point.clientX - start.current.x;
          if (
            Math.abs(dx) > 55 &&
            Math.abs(dx) > Math.abs(point.clientY - start.current.y) * 2
          )
            stepBy(dx < 0 ? 1 : -1);
          start.current = null;
        }}
      >
        <div className="stageHeader">
          <span>Fictional school day</span>{" "}
          <span>
            {stage + 1} of {steps.length}
          </span>
        </div>
        <div className="stageView" key={stage}>
          {stage === 0 ? (
            <ForecastDemo example={example} />
          ) : stage === 1 ? (
            <>
              <h3>
                <CalendarDays />
                {pe.name}
              </h3>
              <p>Monday · 45 minutes · Outdoors</p>
              <div className={"timeChange" + (approved ? " previousTime" : "")}>
                <b>{time(pe.start)}</b>
                <Level q={pe.peak} />
              </div>
              <ArrowDown />
              <div
                className={
                  "timeChange proposed" + (approved ? " confirmed" : "")
                }
              >
                <b>{time(pe.nextStart)}</b>
                <Level q={pe.nextPeak} />
              </div>
              <p>
                The field is free at noon, so the class keeps all 45 minutes.
              </p>
              <button
                className="miniAction"
                onClick={() => approve(!approved)}
                aria-pressed={approved}
              >
                {approved ? <RotateCcw /> : <Check />}
                {approved ? "Undo approval" : "Approve example"}
              </button>
            </>
          ) : (
            <NoticeDemo example={example} />
          )}
        </div>
        <div className="stepNav">
          <button aria-label="Previous step" onClick={() => stepBy(-1)}>
            <ArrowLeft />
          </button>
          <span className="stepDots" aria-live="polite">
            <span className="sr-only">{steps[stage].title}</span>
            {steps.map((step, i) => (
              <i key={step.title} className={i === stage ? "active" : ""} />
            ))}
          </span>
          <button aria-label="Next step" onClick={() => stepBy(1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
}
