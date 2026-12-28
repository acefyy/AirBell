import { DateTime } from "luxon";
import { measure, reviewThreshold, source } from "./engine";
import {
  day,
  type Activity,
  type Decision,
  type NoticeTranslation,
  type NoticeForecast,
} from "./model";

const demoRoomsUrdu: Record<string, string> = {
  "Main hall": "مرکزی ہال",
  Gym: "اندرونی کھیل گاہ",
  "Early years room": "ابتدائی جماعت کا کمرہ",
};
const intensityUrdu: Record<Activity["intensity"], string> = {
  Light: "ہلکی سرگرمی",
  Moderate: "درمیانی شدت کی سرگرمی",
  Vigorous: "زیادہ شدت کی سرگرمی",
};
const timeRange = (a: Activity) => a.start + "–" + a.end;
const isolated = (text: string) => "\u2066" + text + "\u2069";

export function familyDraft(changes: Decision[], date: string, demo: boolean) {
  const when = day(date);
  const english: string[] = [];
  const urdu: string[] = [];
  for (const { before, after } of changes) {
    if (!after) continue;
    const venue = after.outdoor
      ? after.intensity + " activity outdoors"
      : "Indoors" + (after.room ? " in " + after.room : "");
    const room = demo ? demoRoomsUrdu[after.room] || after.room : after.room;
    const urduVenue = after.outdoor
      ? "باہر " + intensityUrdu[after.intensity]
      : "اندر" + (room ? "، " + room : "");
    english.push(
      before.name +
        " · " +
        timeRange(before) +
        " → " +
        timeRange(after) +
        " · " +
        venue,
    );
    urdu.push(
      (before.nameUrdu || isolated(before.name)) +
        "\nپرانا وقت " +
        isolated(timeRange(before)) +
        "، نیا وقت " +
        isolated(timeRange(after)) +
        "، " +
        urduVenue,
    );
  }
  const translation: NoticeTranslation = {
    title:
      when.setLocale("ur-PK").toFormat("d LLLL yyyy") +
      " کے لیے اسکول کی سرگرمیوں میں تبدیلی",
    body:
      "ہوا کے معیار کی پیش گوئی کے مطابق اسکول نے یہ تبدیلیاں منظور کی ہیں۔\n\n" +
      urdu.join("\n\n") +
      "\n\nبراہ کرم نئے شیڈول پر عمل کریں۔",
  };
  return {
    title: "Outdoor activity update for " + when.toFormat("d LLL yyyy"),
    body:
      "The school approved these changes after reviewing the air quality forecast (" +
      source(demo) +
      ", US AQI).\n\n" +
      english.join("\n") +
      "\n\nPlease follow the revised timetable.",
    urdu: translation,
  };
}

export function noticeForecast(changes: Decision[]): NoticeForecast[] {
  return changes.map(({ before, snapshot, policy, at }) => ({
    name: before.name,
    ...(before.nameUrdu ? { nameUrdu: before.nameUrdu } : {}),
    peak: measure(before, policy, snapshot, at).peak,
    threshold: reviewThreshold(before, policy),
    checked:
      DateTime.fromMillis(snapshot.demo ? at : snapshot.at, {
        zone: policy.zone,
      }).toFormat("dd LLL yyyy, HH:mm") +
      " · " +
      policy.zone,
  }));
}
