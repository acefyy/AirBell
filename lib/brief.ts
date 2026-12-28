import { DateTime } from "luxon";
import { on, type Workspace, type Forecast } from "./model";
import { applied, measure, needsReview, source, summary } from "./engine";

export function briefRows(w: Workspace, f: Forecast, date: string) {
  const changes = applied(w).filter((h) => h.before.date === date);
  return on(w.items, date).map((a) => {
    const change = changes.find((h) => h.after?.id === a.id);
    const peak = a.outdoor ? measure(a, w.school, f).peak : null;
    return {
      a,
      change,
      pending: needsReview(a, w, f),
      air: a.outdoor
        ? peak === null
          ? "Forecast unknown"
          : "Peak " + peak + " US AQI"
        : "Indoor",
    };
  });
}

const escapeText = (text: string) =>
  text
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[;,]/g, "\\$&");
// Fold by UTF-8 octets without cutting a multibyte character in two.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0,
    out = "";
  for (const char of line) {
    const n = encoder.encode(char).length;
    if (bytes + n > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    bytes += n;
    out += char;
  }
  return out;
}
const stamp = (d: DateTime) => d.toUTC().toFormat("yyyyMMdd'T'HHmmss'Z'");

export function calendarFile(
  w: Workspace,
  f: Forecast,
  date: string,
  version: number,
) {
  const at = (time: string) =>
    stamp(DateTime.fromISO(date + "T" + time, { zone: w.school.zone }));
  const now = stamp(DateTime.utc());
  const entries = briefRows(w, f, date).flatMap(
    ({ a, change, pending, air }) => {
      const description = [
        w.school.name,
        summary(a),
        source(f.demo) + " · " + air,
        change && "Approved: " + change.action,
        pending && "Staff review needed",
        w.school.restriction && "Local restriction: " + w.school.restriction,
        "Snapshot only. Check AirBell for updates.",
      ]
        .filter(Boolean)
        .join("\n");
      return [
        "BEGIN:VEVENT",
        "UID:" + (change?.original.id ?? a.id) + "-" + date + "@airbell",
        "DTSTAMP:" + now,
        "SEQUENCE:" + version,
        "DTSTART:" + at(a.start),
        "DTEND:" + at(a.end),
        "SUMMARY:" +
          escapeText(
            (w.demo ? "[Demo] " : "") + (pending ? "[Review] " : "") + a.name,
          ),
        "DESCRIPTION:" + escapeText(description),
        "LOCATION:" +
          escapeText(a.room || (a.outdoor ? "Outdoors" : "Indoors")),
        "CLASS:PRIVATE",
        "STATUS:" + (pending ? "TENTATIVE" : "CONFIRMED"),
        "END:VEVENT",
      ];
    },
  );
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AirBell//Daily brief//EN",
    ...entries,
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
