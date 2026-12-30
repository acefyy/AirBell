import Papa from "papaparse";
import { activity, empty, types, type Activity, type Workspace } from "./model";
import { conflict } from "./engine";
export function preview(text: string, w: Workspace) {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transform: (v) => v.trim(),
  });
  const items: Activity[] = [],
    errors: string[] = [];
  if (!parsed.data.length || parsed.data.length > 200)
    errors.push("Use 1–200 rows");
  for (const e of parsed.errors)
    errors.push("Row " + ((e.row || 0) + 2) + " · " + e.message);
  parsed.data.slice(0, 200).forEach((r, i) => {
    const bool = (v: string) => (v === "yes" ? true : v === "no" ? false : v);
    const result = activity.safeParse({
      ...empty(r.date),
      ...r,
      id: crypto.randomUUID(),
      skip: [],
      outdoor: bool(r.outdoor),
      flexible: bool(r.flexible),
      weekly: bool(r.weekly),
      groupSize: r.groupSize ? Number(r.groupSize) : undefined,
      extraPrecautions: bool(r.extraPrecautions || "no") || undefined,
      nameUrdu: r.nameUrdu || undefined,
    });
    const issue = result.success
      ? conflict(result.data, [...w.items, ...items], w.school)
      : result.error.issues.map((e) => e.path + " " + e.message).join(", ");
    if (issue) errors.push("Row " + (i + 2) + " · " + issue);
    else if (result.success) items.push(result.data);
  });
  return { items, errors };
}
export const template = (date: string) =>
  Papa.unparse([
    {
      name: "Garden club",
      date,
      start: "12:00",
      end: "12:30",
      type: types[5],
      outdoor: "yes",
      weekly: "no",
      extraPrecautions: "no",
      groupSize: "",
      cohort: "",
      flexible: "yes",
      intensity: "Light",
      priority: "Normal",
      room: "",
      staff: "",
      alternative: "",
      notes: "",
    },
  ]);
