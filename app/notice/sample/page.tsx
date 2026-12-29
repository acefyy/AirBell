import { PublicNotice } from "@/components/FamilyNotice";
import { FlightLink } from "@/components/PageFlight";
import { approveDay, previewDay } from "@/lib/day-plan";
import { applied } from "@/lib/engine";
import { familyDraft, noticeForecast } from "@/lib/family-notice";
import { example } from "@/lib/forecast";
import { seed, today, type Notice } from "@/lib/model";
import { noticeLanguage, translationLanguages } from "@/lib/notice-language";
import "../[id]/notice.css";

import { publicMetadata } from "@/lib/site";

export const metadata = publicMetadata(
  "/notice/sample",
  "Sample family notice · AirBell",
  "See how a fictional school shares air quality schedule changes with families.",
);

function sampleNotice(): Notice {
  const workspace = seed("respiratory");
  const date = today(workspace.school, true);
  const forecast = example(workspace.school);
  const { choices } = previewDay(workspace, forecast, date);
  approveDay(workspace, forecast, date, choices);
  const changes = applied(workspace)
    .sort((a, b) => a.before.start.localeCompare(b.before.start))
    .map((change) => ({ ...change, at: forecast.at + 6 * 3600000 }));

  return {
    ...familyDraft(changes, date, true),
    id: "sample",
    date,
    school: workspace.school.name,
    published: true,
    demo: true,
    forecast: noticeForecast(changes),
    translations: Object.fromEntries(
      translationLanguages.map((lang) => [
        lang,
        familyDraft(changes, date, true, lang),
      ]),
    ),
  };
}

export default async function SampleNoticePage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  return (
    <>
      <nav
        aria-label="Sample notice"
        className="mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 px-4 pt-6 print:hidden"
      >
        <FlightLink className="link" href="/">
          Back to AirBell
        </FlightLink>
        <FlightLink className="link" href="/planner?demo=respiratory">
          Try the respiratory demo
        </FlightLink>
      </nav>
      <PublicNotice
        n={sampleNotice()}
        language={noticeLanguage((await searchParams).lang)}
      />
    </>
  );
}
