import { example } from "./forecast";
import { on, seed, today } from "./model";
import { previewDay } from "./day-plan";
import { plan, measure, reviewThreshold } from "./engine";

export function landingExample() {
  const schoolDay = seed();
  const { school } = schoolDay;
  const forecast = example(school);
  const activities = on(schoolDay.items, today(school, true));
  const rows = (["Assembly", "Physical education", "Sports"] as const).map(
    (type) => {
      const event = activities.find((a) => a.type === type)!;
      const { after, peak, action, risk } = plan(event, schoolDay, forecast);
      const revised = after ?? event;
      return {
        type,
        name: event.name,
        start: event.start,
        peak,
        action,
        avoided: risk - measure(revised, school, forecast).risk,
        nextStart: revised.start,
        nextEnd: revised.end,
        room: revised.room,
        nextPeak: revised.outdoor
          ? measure(revised, school, forecast).peak
          : null,
      };
    },
  );
  const hours = forecast.hours
    .slice(7, 15)
    .map((hour, index) => ({ hour: 7 + index, aqi: hour.aqi! }));
  return { rows, hours, school: school.name, limit: school.limit };
}
export function demoScenarios() {
  return (["standard", "respiratory", "no-indoor"] as const).map((scenario) => {
    const w = seed(scenario);
    const f = example(w.school);
    const date = today(w.school, true);
    const { before, after, preserved } = previewDay(w, f, date);
    const clubs = on(w.items, date)
      .filter((a) => a.extraPrecautions || a.name === "Outdoor games club")
      .map((a) => ({
        name: a.name,
        peak: measure(a, w.school, f).peak,
        threshold: reviewThreshold(a, w.school),
      }));
    return { scenario, before, after, preserved, clubs };
  });
}
export type LandingExample = ReturnType<typeof landingExample>;
