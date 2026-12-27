import { example } from "./forecast";
import { on, seed, today } from "./model";
import { plan, measure } from "./engine";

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
export type LandingExample = ReturnType<typeof landingExample>;
