"use client";
import { useState } from "react";
import { lessons, lessonScore } from "@/lib/lessons";
import { InfoPage } from "@/components/InfoPage";
import { Button, Field } from "@/components/ui";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { noticeLanguages } from "@/lib/notice-language";
import { FlightLink } from "@/components/PageFlight";

function Course({
  role,
  finish,
}: {
  role: string;
  finish: (before: number, after: number) => void;
}) {
  const [answers, set] = useState<boolean[]>([]);
  const [reading, show] = useState(false);
  const items = lessons.filter((l) => l.role === role);
  const n = items.length;
  const after = answers.length >= n;
  const item = items[answers.length % n];
  const beforeScore = lessonScore(role, answers, false);
  const postScore = lessonScore(role, answers.slice(n), true);
  const done = answers.length === 2 * n;
  function choose(value: boolean) {
    const next = [...answers, value];
    set(next);
    if (next.length === n) show(true);
    if (next.length === 2 * n)
      finish(beforeScore, lessonScore(role, next.slice(n), true));
  }
  return (
    <div
      className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 text-text-primary"
      aria-live="polite"
    >
      {reading || done ? (
        <>
          <h2 className="text-title-2-medium">
            {done
              ? "Before " +
                beforeScore +
                " / " +
                n +
                " · After " +
                postScore +
                " / " +
                n
              : "Check the evidence"}
          </h2>
          {items.map((l, i) => (
            <div
              key={l.topic}
              className="border-t border-separator-border pt-3"
            >
              <strong>
                {l.topic} ·{" "}
                {answers[i + (done ? n : 0)] === (done ? l.correct : l.answer)
                  ? "Correct"
                  : "Review"}
              </strong>
              <p>
                {done ? l.check : l.claim}{" "}
                <b>
                  {done
                    ? l.correct
                      ? "Yes"
                      : "No"
                    : l.answer
                      ? "True"
                      : "False"}
                </b>
              </p>
              <p>{l.reason}</p>
              <a href={l.url} target="_blank" rel="noreferrer">
                Source · {new URL(l.url).hostname}
              </a>
            </div>
          ))}
          <Button
            variant="primary"
            onClick={() => {
              show(false);
              if (done) set([]);
            }}
          >
            {done ? "Start another round" : "Try three new questions"}
          </Button>
        </>
      ) : (
        <>
          <small>
            {after ? "After the lesson" : "Before the lesson"} ·{" "}
            {(answers.length % n) + 1} of {n}
          </small>
          <h2 className="text-title-2-medium">
            {after ? item.check : item.claim}
          </h2>
          <div className="flex gap-3">
            {[true, false].map((v) => (
              <Button
                key={String(v)}
                className="flex-1"
                onClick={() => choose(v)}
              >
                {after ? (v ? "Yes" : "No") : v ? "True" : "False"}
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Learn() {
  const [role, select] = useState("Students");
  const [query, search] = useState("");
  const [totals, save] = useState<Record<string, number[]>>({});
  const [count, before, after] = totals[role] ?? [0, 0, 0];
  const matches = lessons.filter((l) =>
    [l.topic, l.claim, l.reason]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <DirectionProvider locale="en-US">
      <InfoPage
        title="AirBell Learn"
        intro="Can you spot a misleading air quality claim? Start with three questions, check the evidence and try a new scenario."
      >
        <div className="my-5 flex flex-wrap gap-2">
          {["Students", "Families", "Staff"].map((r) => (
            <Button
              key={r}
              variant={role === r ? "primary" : "secondary"}
              aria-pressed={role === r}
              onClick={() => select(r)}
            >
              {r}
            </Button>
          ))}
        </div>
        <Course
          key={role}
          role={role}
          finish={(a, b) =>
            save({ ...totals, [role]: [count + 1, before + a, after + b] })
          }
        />
        <section>
          <h2>{role} · group practice</h2>
          {count > 0 && (
            <>
              <p>
                {count} completed rounds · Before {before}/{count * 3} · After{" "}
                {after}/{count * 3}
              </p>
              <Button onClick={() => save({ ...totals, [role]: [0, 0, 0] })}>
                Clear group results
              </Button>
            </>
          )}
          <p>
            Pass this device to the next learner after each round. Scores count
            first answers in completed rounds, including repeats. Results stay
            on this page until you reload or leave. Switching groups restarts
            the current lesson.
          </p>
        </section>
        <section>
          <h2>Check a claim</h2>
          <Field
            label="Search topics or claims"
            placeholder="Try playground or particles"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <small>
            {matches.length} of {lessons.length} claims · Sources checked 30 Dec
            2026
          </small>
          {matches.map((l) => (
            <details
              className="rounded-xl bg-background-secondary-default p-3 text-text-primary"
              key={l.topic}
            >
              <summary className="cursor-pointer text-body-medium">
                {l.claim}
              </summary>
              <p>
                <strong>{l.answer ? "True" : "False"}. </strong>
                {l.reason}
              </p>
              <a href={l.url}>Check the source · {new URL(l.url).hostname}</a>
            </details>
          ))}
          {!matches.length && (
            <p>
              No matching claim. Try a shorter search or check your local air
              quality authority.
            </p>
          )}
        </section>
        <section>
          <h2>Family practice in five languages</h2>
          <p>
            Open the sample notice and expand the explanation to try its three
            questions.
          </p>
          <div className="flex flex-wrap gap-4">
            {Object.entries(noticeLanguages).map(([lang, l]) => (
              <FlightLink key={lang} href={"/notice/sample?lang=" + lang}>
                {l.native}
              </FlightLink>
            ))}
          </div>
        </section>
      </InfoPage>
    </DirectionProvider>
  );
}
