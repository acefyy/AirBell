"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  classScores,
  courseItems,
  learningCards,
  lessonScore,
} from "@/lib/lessons";
import { InfoPage } from "@/components/InfoPage";
import { Button, Field } from "@/components/ui";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { noticeLanguages } from "@/lib/notice-language";
import { FlightLink } from "@/components/PageFlight";
import { ProgressTrack } from "@/components/base/progress/progress";
import { RiShareLine, RiFileCopyLine } from "@remixicon/react";

type Card = ReturnType<typeof learningCards>[number];
function Evidence({ card, urdu }: { card: Card; urdu: boolean }) {
  const [message, setMessage] = useState("");
  const url = "/learn?card=" + card.id + "&lang=" + (urdu ? "ur" : "en");
  const verdict = card.answer
    ? urdu
      ? "درست"
      : "True"
    : urdu
      ? "غلط"
      : "False";
  async function share(copy: boolean) {
    const link = new URL(url, window.location.origin).href;
    try {
      if (!copy && navigator.share) {
        await navigator.share({
          title: "AirBell Learn",
          text: card.topic + " · " + card.reason,
          url: link,
        });
        return;
      }
      await navigator.clipboard.writeText(link);
      setMessage(urdu ? "لنک کاپی ہو گیا" : "Link copied");
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setMessage(link);
    }
  }
  return (
    <div className="flex flex-col gap-3 py-2">
      <p>
        <strong>{verdict} · </strong>
        {card.reason}
      </p>
      <a href={card.url} target="_blank" rel="noreferrer">
        {urdu ? "ماخذ" : "Source"} · <bdi>{new URL(card.url).hostname}</bdi>
      </a>
      <div className="row wrap">
        <Button
          size="small"
          leadingIcon={RiShareLine}
          onClick={() => share(false)}
        >
          {urdu ? "کارڈ شیئر کریں" : "Share card"}
        </Button>
        <Button
          variant="secondary"
          size="small"
          leadingIcon={RiFileCopyLine}
          onClick={() => share(true)}
        >
          {urdu ? "لنک کاپی کریں" : "Copy card link"}
        </Button>
      </div>
      {message && (
        <span className="wrap-anywhere" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
const roles = ["Students", "Families", "Staff"];
function Course({
  role,
  urdu,
  group,
  finish,
}: {
  role: string;
  urdu: boolean;
  group: boolean;
  finish: (a: number, b: number) => void;
}) {
  const [answers, set] = useState<number[]>([]);
  const [reading, show] = useState(false);
  const [size, setSize] = useState("");
  const [entry, enter] = useState("");
  const [started, start] = useState(false);
  const pupils = Number(size);
  const items = courseItems(role, urdu);
  const n = items.length;
  const after = answers.length >= n;
  const done = answers.length === 2 * n;
  const item = items[answers.length % n];
  const votes = Number(entry);
  const valid =
    entry !== "" && Number.isInteger(votes) && votes >= 0 && votes <= pupils;
  const value = (yes: boolean, second: boolean) =>
    second
      ? yes
        ? urdu
          ? "ہاں"
          : "Yes"
        : urdu
          ? "نہیں"
          : "No"
      : yes
        ? urdu
          ? "درست"
          : "True"
        : urdu
          ? "غلط"
          : "False";
  const scores = done
    ? group
      ? classScores(role, pupils, answers)
      : {
          before: lessonScore(role, answers.slice(0, n).map(Boolean), false),
          after: lessonScore(role, answers.slice(n).map(Boolean), true),
          total: n,
        }
    : null;
  function choose(v: number) {
    const next = [...answers, v];
    set(next);
    enter("");
    if (next.length === n) show(true);
    if (!group && next.length === 2 * n)
      finish(
        lessonScore(role, next.slice(0, n).map(Boolean), false),
        lessonScore(role, next.slice(n).map(Boolean), true),
      );
  }
  function reset() {
    set([]);
    show(false);
    start(false);
    enter("");
    setSize("");
  }
  const beforeLabel = urdu ? "پہلے" : "Before",
    afterLabel = urdu ? "بعد میں" : "After";
  return (
    <div
      className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 text-text-primary"
      aria-live="polite"
    >
      {group && !started ? (
        <>
          <h2>{urdu ? "جماعت کے ساتھ سیکھیں" : "Start a classroom session"}</h2>
          <p>
            {urdu
              ? "ہر سوال پر ہر طالب علم ایک بار ہاتھ اٹھا کر ووٹ دے۔ صرف مجموعی تعداد درج کریں۔ دونوں مرحلوں میں وہی طلبہ شامل ہوں۔"
              : "Ask everyone to vote once per question by a show of hands. Use the same group for both rounds. Enter totals only. No names are collected."}
          </p>
          <Field
            type="number"
            min={1}
            max={1000}
            label={urdu ? "طلبہ کی تعداد" : "Class size"}
            value={size}
            onChange={(e) => setSize(e.target.value)}
          />
          <Button
            disabled={!Number.isInteger(pupils) || pupils < 1 || pupils > 1000}
            onClick={() => start(true)}
          >
            {urdu ? "سبق شروع کریں" : "Start session"}
          </Button>
        </>
      ) : reading || done ? (
        <>
          <h2 className="text-title-2-medium">
            {scores ? (
              <>
                {beforeLabel} {scores.before} / {scores.total} · {afterLabel}{" "}
                {scores.after} / {scores.total}
              </>
            ) : urdu ? (
              "شواہد دیکھیں"
            ) : (
              "Check the evidence"
            )}
          </h2>
          {scores && (
            <>
              {[scores.before, scores.after].map((score, i) => (
                <div className="grid gap-1" key={i}>
                  <div className="row spread">
                    <span>{i ? afterLabel : beforeLabel}</span>
                    <strong>{Math.round((100 * score) / scores.total)}%</strong>
                  </div>
                  <ProgressTrack
                    size="lg"
                    percentage={(100 * score) / scores.total}
                    className={
                      i ? "text-accent-600" : "text-foreground-icon-secondary"
                    }
                  />
                </div>
              ))}
              <p>
                {urdu
                  ? "درست جوابات کی شرح میں فرق"
                  : "Change in correct answers"}{" "}
                ·{" "}
                <bdi>
                  {scores.after > scores.before ? "+" : ""}
                  {Math.round(
                    ((scores.after - scores.before) * 1000) / scores.total,
                  ) / 10}
                </bdi>{" "}
                {urdu ? "فیصدی پوائنٹس" : "percentage points"}
              </p>
              <small>
                {urdu
                  ? "دونوں مرحلوں کے سوال الگ ہیں۔ ان نتائج سے دیرپا سیکھنے کا اندازہ نہیں ہوتا۔"
                  : "The two rounds use different questions. Scores reflect this practice session only."}
              </small>
            </>
          )}
          {items.map((l, i) => {
            const answer = done ? l.correct : l.answer;
            const recorded = answers[i + (done ? n : 0)];
            const correct = answer ? recorded : (group ? pupils : 1) - recorded;
            return (
              <div className="border-t border-separator-border pt-3" key={l.id}>
                <strong>
                  {l.topic} ·{" "}
                  {group
                    ? correct +
                      " / " +
                      pupils +
                      " " +
                      (urdu ? "درست" : "correct")
                    : correct
                      ? urdu
                        ? "درست"
                        : "Correct"
                      : urdu
                        ? "دوبارہ دیکھیں"
                        : "Review"}
                </strong>
                <p>
                  {done ? l.check : l.claim} <b>{value(answer, done)}</b>
                </p>
                <p>{l.reason}</p>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {urdu ? "ماخذ" : "Source"} ·{" "}
                  <bdi>{new URL(l.url).hostname}</bdi>
                </a>
              </div>
            );
          })}
          <Button onClick={() => (done ? reset() : show(false))}>
            {done
              ? urdu
                ? "دوبارہ شروع کریں"
                : "Start another round"
              : urdu
                ? "تین نئے سوال آزمائیں"
                : "Try three new questions"}
          </Button>
        </>
      ) : (
        <>
          <small>
            {after
              ? urdu
                ? "سبق کے بعد"
                : "After the lesson"
              : urdu
                ? "سبق سے پہلے"
                : "Before the lesson"}{" "}
            · {(answers.length % n) + 1} / {n}
          </small>
          <h2 className="text-title-2-medium">
            {after ? item.check : item.claim}
          </h2>
          {group ? (
            <>
              <Field
                type="number"
                min={0}
                max={pupils}
                label={
                  (urdu ? "ووٹ" : "Votes for") + " “" + value(true, after) + "”"
                }
                value={entry}
                onChange={(e) => enter(e.target.value)}
              />
              <p>
                {valid
                  ? value(false, after) + " · " + (pupils - votes)
                  : (urdu
                      ? "صفر سے اس تعداد تک درج کریں"
                      : "Enter a whole number from 0 to") +
                    " " +
                    pupils}
              </p>
              <Button disabled={!valid} onClick={() => choose(votes)}>
                {urdu ? "ووٹ درج کریں" : "Record votes"}
              </Button>
            </>
          ) : (
            <div className="flex gap-3">
              {[true, false].map((v) => (
                <Button
                  key={String(v)}
                  className="flex-1"
                  onClick={() => choose(Number(v))}
                >
                  {value(v, after)}
                </Button>
              ))}
            </div>
          )}
        </>
      )}
      {group && started && !done && (
        <Button variant="ghost" onClick={reset}>
          {urdu ? "سیشن ختم کریں" : "End session"}
        </Button>
      )}
    </div>
  );
}

function LearnContent() {
  const params = useSearchParams();
  const [urdu, translate] = useState(params.get("lang") === "ur");
  const [role, select] = useState("Students");
  const [group, toggle] = useState(false);
  const [query, search] = useState("");
  const [totals, save] = useState<Record<string, number[]>>({});
  const [count, before, after] = totals[role] ?? [0, 0, 0];
  const cards = learningCards(urdu);
  const shared = cards.find((c) => c.id === params.get("card"));
  const matches = cards.filter((l) =>
    [l.topic, l.claim, l.reason]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const roleLabel = (r: string) =>
    urdu ? ["طلبہ", "گھر والے", "عملہ"][roles.indexOf(r)] : r;
  return (
    <DirectionProvider locale={urdu ? "ur-PK" : "en-US"}>
      <InfoPage
        urdu={urdu}
        title={
          shared
            ? shared.topic
            : urdu
              ? "ایئربیل کے ساتھ سیکھیں"
              : "AirBell Learn"
        }
        intro={
          shared
            ? shared.claim
            : urdu
              ? "ہوا کے معیار سے متعلق تین سوالوں کے جواب دیں، شواہد دیکھیں اور پھر نئے سوال آزمائیں۔"
              : "Can you spot a misleading air quality claim? Answer three questions, check the evidence and try three new scenarios."
        }
      >
        <div className="my-5 flex flex-wrap gap-2">
          {["English", "اردو"].map((lang, i) => (
            <Button
              size="small"
              key={lang}
              aria-pressed={urdu === !!i}
              variant={urdu === !!i ? "primary" : "secondary"}
              onClick={() => {
                translate(!!i);
                search("");
              }}
            >
              <span lang={i ? "ur" : "en"}>{lang}</span>
            </Button>
          ))}
        </div>
        {shared ? (
          <>
            <div className="mb-5 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <Evidence card={shared} urdu={urdu} key={String(urdu)} />
            </div>
            <a href={urdu ? "/learn?lang=ur" : "/learn"}>
              {urdu ? "تمام اسباق" : "Explore all lessons"}
            </a>
          </>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {roles.map((r) => (
                <Button
                  key={r}
                  variant={role === r ? "primary" : "secondary"}
                  aria-pressed={role === r}
                  onClick={() => select(r)}
                >
                  {roleLabel(r)}
                </Button>
              ))}
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              {[false, true].map((v) => (
                <Button
                  key={String(v)}
                  size="small"
                  variant={group === v ? "primary" : "secondary"}
                  aria-pressed={group === v}
                  onClick={() => toggle(v)}
                >
                  {v
                    ? urdu
                      ? "جماعت"
                      : "Classroom"
                    : urdu
                      ? "انفرادی مشق"
                      : "Individual"}
                </Button>
              ))}
            </div>
            <Course
              key={role + group}
              role={role}
              urdu={urdu}
              group={group}
              finish={(a, b) =>
                save({ ...totals, [role]: [count + 1, before + a, after + b] })
              }
            />
            <small className="mt-3 block">
              {urdu
                ? "نتائج صرف اس صفحے پر رہتے ہیں۔ گروپ یا طریقہ بدلنے سے سبق دوبارہ شروع ہوگا۔"
                : "Results stay on this page only. Changing audience or mode restarts the lesson."}
            </small>
            {!group && count > 0 && (
              <section>
                <h2>
                  {roleLabel(role)} · {urdu ? "مکمل مشقیں" : "Completed rounds"}{" "}
                  · {count}
                </h2>
                <p>
                  {urdu ? "پہلے" : "Before"} {before}/{count * 3} ·{" "}
                  {urdu ? "بعد میں" : "After"} {after}/{count * 3}
                </p>
                <p>
                  {urdu
                    ? "دہرائی گئی مشقیں بھی شامل ہیں۔"
                    : "Totals include repeated rounds."}
                </p>
                <Button onClick={() => save({ ...totals, [role]: [0, 0, 0] })}>
                  {urdu ? "نتائج صاف کریں" : "Clear group results"}
                </Button>
              </section>
            )}
            <section>
              <h2>
                {urdu
                  ? "دعوے جانچیں اور کارڈ شیئر کریں"
                  : "Check a claim and share a family card"}
              </h2>
              <Field
                label={
                  urdu ? "موضوع یا دعویٰ تلاش کریں" : "Search topics or claims"
                }
                placeholder={
                  urdu ? "مثلاً ہوا یا دھول" : "Try playground or dust"
                }
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <small>
                {urdu
                  ? matches.length + " / " + cards.length + " دعوے"
                  : matches.length + " of " + cards.length + " claims"}
              </small>
              {matches.map((l) => (
                <details
                  key={l.id}
                  className="rounded-xl bg-background-secondary-default p-3 text-text-primary"
                >
                  <summary className="cursor-pointer text-body-medium">
                    {l.claim}
                  </summary>
                  <Evidence card={l} urdu={urdu} key={String(urdu)} />
                </details>
              ))}
              {!matches.length && (
                <p>
                  {urdu
                    ? "کوئی دعویٰ نہیں ملا۔ کم الفاظ استعمال کریں۔"
                    : "No matching claim. Try a shorter search."}
                </p>
              )}
            </section>
            <section>
              <h2>
                {urdu
                  ? "پانچ زبانوں میں گھر والوں کے لیے مشق"
                  : "Family practice in five languages"}
              </h2>
              <p>
                {urdu
                  ? "نمونہ نوٹس کھولیں اور وضاحت میں تین سوال آزمائیں۔"
                  : "Open the sample notice and expand the explanation to try its three questions."}
              </p>
              <div className="flex flex-wrap gap-4">
                {Object.entries(noticeLanguages).map(([lang, l]) => (
                  <FlightLink key={lang} href={"/notice/sample?lang=" + lang}>
                    {l.native}
                  </FlightLink>
                ))}
              </div>
            </section>
          </>
        )}
      </InfoPage>
    </DirectionProvider>
  );
}
export default function Learn() {
  return (
    <Suspense fallback={<p>AirBell Learn</p>}>
      <LearnContent />
    </Suspense>
  );
}
