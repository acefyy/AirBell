import { PublicNotice } from "@/components/FamilyNotice";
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
    <PublicNotice
      sample
      n={sampleNotice()}
      language={noticeLanguage((await searchParams).lang)}
    />
  );
}
