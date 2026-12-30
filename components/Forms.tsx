"use client";
import { ButtonLink } from "@/components/base/buttons/button";

import { Select, SelectItem } from "@/components/base/select/select";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { useId, useState } from "react";
import {
  RiCalendarScheduleLine,
  RiGroupLine,
  RiMapPinLine,
  RiWindyLine,
} from "@remixicon/react";
import {
  SettingsModal,
  type SettingsSection,
} from "@/components/application/settings/settings-modal";
import { cx } from "@/utils/cx";
import { Button, Field, Modal } from "./ui";
import {
  types,
  empty,
  school,
  profile,
  day,
  type Activity,
  type School,
  type Workspace,
} from "@/lib/model";
import { preview, template } from "@/lib/csv";
import { summary } from "@/lib/engine";
export type Run = (data: Record<string, unknown>) => Promise<boolean>;
type Props = { run: Run; close: () => void; w: Workspace };
export function Editor({ run, close, w, item }: { item: Activity } & Props) {
  const original = w.items.find((b) => b.id === item.id);
  const [a, set] = useState(original ?? item);
  const [single, setSingle] = useState(false);
  const existing = w.items.some((b) => b.id === a.id);
  const field = (
    k: keyof Activity,
    label: string,
    type = "text",
    required = false,
  ) => (
    <Field
      label={label}
      type={type}
      required={required}
      value={String(a[k] ?? "")}
      onChange={(e) => set({ ...a, [k]: e.target.value })}
    />
  );
  const select = (
    k: keyof Activity,
    label: string,
    options: readonly string[],
  ) => (
    <Select
      label={label}
      selectedKey={String(a[k])}
      onSelectionChange={(value) => {
        if (value !== null) set({ ...a, [k]: String(value) });
      }}
    >
      {options.map((x) => (
        <SelectItem id={x} key={x}>
          {x}
        </SelectItem>
      ))}
    </Select>
  );
  return (
    <Modal title={existing ? "Edit activity" : "Add activity"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run({
            op: "save",
            items: [a],
            occurrence: single ? item.date : undefined,
          });
        }}
      >
        {existing && original?.weekly && (
          <Checkbox
            isSelected={single}
            onChange={(checked) => {
              setSingle(checked);
              set({
                ...a,
                date: checked ? item.date : original.date,
                weekly: !checked,
              });
            }}
          >
            Only {day(item.date).toFormat("cccc, d LLL yyyy")}
          </Checkbox>
        )}
        {field("name", "Activity name", "text", true)}
        <Checkbox
          isSelected={!!a.extraPrecautions}
          onChange={(checked) =>
            set({ ...a, extraPrecautions: checked || undefined })
          }
        >
          Extra respiratory precautions
        </Checkbox>
        <div className="pair">
          {select("type", "Type", types)}
          {!single && field("date", "First date", "date", true)}
          {field("start", "Starts", "time", true)}
          {field("end", "Ends", "time", true)}
          {select("intensity", "Intensity", ["Light", "Moderate", "Vigorous"])}
          {select("priority", "Priority", ["Normal", "High"])}
          {field("room", "Assigned space")}
          {field("staff", "Staff member")}
          {field("cohort", "Class or group (optional)")}
          <small>
            Use one consistent class and staff name per activity. Separate
            classes with different staff can share a time if their spaces do not
            conflict. Leave blank for school-wide events.
          </small>
        </div>
        <div className="row wrap">
          {(["outdoor", "flexible", "weekly"] as const)
            .filter((k) => !single || k !== "weekly")
            .map((k) => (
              <Checkbox
                key={k}
                isSelected={a[k]}
                onChange={(v) => set({ ...a, [k]: v })}
              >
                {k[0].toUpperCase() + k.slice(1)}
              </Checkbox>
            ))}
        </div>
        {a.outdoor && (
          <Select
            label="Indoor alternative"
            selectedKey={a.alternative || ""}
            onSelectionChange={(value) =>
              set({ ...a, alternative: String(value ?? "") })
            }
          >
            <SelectItem id="">None</SelectItem>
            {[
              ...new Set(
                w.school.rooms
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean),
              ),
            ].map((x) => (
              <SelectItem id={x} key={x}>
                {x}
              </SelectItem>
            ))}
          </Select>
        )}
        <Field
          label="Group size including staff (optional)"
          type="number"
          min={1}
          max={100000}
          step={1}
          value={a.groupSize ?? ""}
          onChange={(e) =>
            set({
              ...a,
              groupSize: e.target.value ? e.target.valueAsNumber : undefined,
            })
          }
        />
        {field("notes", "Private notes")}
        {existing && item.weekly && !single && (
          <small>
            Edits and deletion apply to the whole weekly series. Approved
            exceptions stay separate.
          </small>
        )}
        <div className="row wrap">
          {existing && (
            <>
              <Button
                variant="danger"
                onClick={() => {
                  if (
                    confirm(
                      "Delete " +
                        a.name +
                        (single
                          ? " on " + item.date
                          : item.weekly
                            ? " for the whole series"
                            : "") +
                        "?",
                    )
                  )
                    void run({
                      op: "remove",
                      id: a.id,
                      occurrence: single ? item.date : undefined,
                    });
                }}
              >
                Delete
              </Button>
              <Button
                onClick={() => {
                  setSingle(false);
                  set({
                    ...a,
                    id: empty(a.date).id,
                    skip: [],
                    name: a.name.slice(0, 95) + " copy",
                  });
                }}
              >
                Duplicate
              </Button>
            </>
          )}
          <Button variant="primary" type="submit">
            Save activity
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function Importer({ w, close, run, date }: Props & { date: string }) {
  const [p, set] = useState<ReturnType<typeof preview>>();
  return (
    <Modal close={close} title="Import timetable">
      <p>
        Use yes or no for outdoor, flexible and weekly. Use extraPrecautions to
        flag activities for extra precautions. Times use the school timezone.
      </p>
      <ButtonLink
        variant="secondary"
        className="self-start"
        download="airbell.csv"
        href={
          "data:text/csv;charset=utf-8," + encodeURIComponent(template(date))
        }
      >
        Download CSV template
      </ButtonLink>
      <FileUpload
        onReset={() => set(undefined)}
        allowedExtensions={["csv"]}
        maxBytes={200000}
        onUploadComplete={async (file) => {
          set(preview(await file.text(), w));
        }}
      />
      {p && (
        <>
          <h3>{p.items.length} valid activities</h3>
          {p.errors.map((x, i) => (
            <p className="error" key={i}>
              {x}
            </p>
          ))}
          {p.items.map((a) => (
            <p key={a.id}>
              {a.date} · {a.name} · {summary(a)}
            </p>
          ))}
          <Button
            variant="primary"
            disabled={!!p.errors.length || !p.items.length}
            onClick={() => run({ op: "save", items: p.items })}
          >
            Import activities
          </Button>
        </>
      )}
    </Modal>
  );
}
type Place = {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone: string;
};
type SchoolSection = "school" | "schedule" | "air-quality" | "teachers";
const settingsSections: SettingsSection<SchoolSection>[] = [
  { id: "school", label: "School profile", icon: RiMapPinLine },
  { id: "schedule", label: "Schedule", icon: RiCalendarScheduleLine },
  { id: "air-quality", label: "Air quality", icon: RiWindyLine },
  { id: "teachers", label: "Teachers", icon: RiGroupLine },
];

const fieldSection = {
  name: "school",
  city: "school",
  lat: "school",
  lon: "school",
  zone: "school",
  days: "schedule",
  open: "schedule",
  close: "schedule",
  rooms: "schedule",
  roomLimits: "schedule",
  limit: "air-quality",
  precautionLimit: "air-quality",
  restriction: "air-quality",
} satisfies Record<keyof School, SchoolSection>;

export function Settings({
  w,
  run,
  teachers = [],
  dialog,
}: {
  w?: Workspace;
  run: Run;
  teachers?: { name: string; id: string }[];
  dialog?: { open: boolean; close: () => void; busy: boolean; error: string };
}) {
  const formId = useId();
  const [section, selectSection] = useState<SchoolSection>("school"),
    [saved, setSaved] = useState(""),
    [validation, setValidation] = useState(""),
    [s, setSchool] = useState(
      w?.school ?? { ...school, city: "", lat: NaN, lon: NaN, zone: "" },
    ),
    [places, results] = useState<Place[]>(),
    [locationSearch, setLocationSearch] = useState<
      "idle" | "searching" | "error"
    >("idle"),
    [teacher, change] = useState("");
  const show = (id: SchoolSection) => !dialog || section === id;
  const set = (value: School) => {
    setSaved("");
    setValidation("");
    setSchool(value);
  };
  const report = async (args: Record<string, unknown>, message: string) => {
    setSaved("");
    if (await run(args)) setSaved(message);
  };
  const roomNames = [
    ...new Set(
      s.rooms
        .split(",")
        .map((room) => room.trim())
        .filter(Boolean),
    ),
  ];
  function updateRoom(
    room: string,
    update: Partial<NonNullable<School["roomLimits"]>[number]>,
  ) {
    const rules = s.roomLimits ?? [];
    const rule = { room, ...rules.find((r) => r.room === room), ...update };
    set({
      ...s,
      roomLimits: [...rules.filter((r) => r.room !== room), rule].filter(
        (r) => r.capacity || r.unavailable,
      ),
    });
  }
  const field = (
    k: Exclude<keyof typeof s, "days" | "roomLimits">,
    label: string,
    type = "text",
    required = true,
  ) => (
    <Field
      label={label}
      type={type}
      step={type === "number" ? "any" : undefined}
      required={required}
      value={typeof s[k] === "number" && !Number.isFinite(s[k]) ? "" : s[k]}
      disabled={k === "city" && locationSearch === "searching"}
      onChange={(e) => {
        if (k === "city") {
          results(undefined);
          setLocationSearch("idle");
        }
        set({
          ...s,
          [k]: type === "number" ? e.target.valueAsNumber : e.target.value,
        });
      }}
    />
  );
  const content = (
    <>
      {dialog?.error && (
        <p className="error mb-3" role="alert">
          {dialog.error}
        </p>
      )}
      {validation && (
        <p className="error mb-3" role="alert">
          {validation}
        </p>
      )}
      {saved && dialog && (
        <p
          className="mb-3 rounded-xl bg-accent-50 px-3 py-2 text-body-medium text-accent-700"
          role="status"
        >
          {saved}
        </p>
      )}
      {section !== "teachers" && (
        <form
          id={formId}
          onSubmit={(e) => {
            e.preventDefault();
            if (!dialog) {
              void run({ op: "profile", school: s });
              return;
            }
            const checked = profile.safeParse({
              ...s,
              roomLimits: s.roomLimits?.filter((rule) =>
                roomNames.includes(rule.room),
              ),
            });
            if (!checked.success) {
              const issue = checked.error.issues[0];
              const key = issue.path[0];
              const target = Object.hasOwn(fieldSection, key ?? "")
                ? fieldSection[key as keyof School]
                : section;
              selectSection(target);
              setSaved("");
              setValidation(issue.message);
              return;
            }
            setValidation("");
            void report(
              { op: "profile", school: checked.data },
              "Settings saved.",
            );
          }}
        >
          {show("school") && (
            <>
              {field("name", "School name")}
              <div
                className={cx(
                  "row bottom",
                  dialog && "max-sm:flex-col max-sm:items-stretch",
                )}
              >
                {field("city", "Town or city")}
                <Button
                  disabled={!s.city.trim() || locationSearch === "searching"}
                  onClick={async () => {
                    setLocationSearch("searching");
                    results(undefined);
                    try {
                      const response = await fetch(
                        "/api/places?q=" + encodeURIComponent(s.city.trim()),
                        { signal: AbortSignal.timeout(8000) },
                      );
                      if (!response.ok) throw Error("Location search failed");
                      results(await response.json());
                      setLocationSearch("idle");
                    } catch {
                      setLocationSearch("error");
                    }
                  }}
                >
                  {locationSearch === "searching"
                    ? "Searching..."
                    : "Find location"}
                </Button>
              </div>
              {locationSearch === "error" && (
                <p className="error" role="status">
                  Location search is unavailable. Try again or enter the
                  coordinates and timezone manually.
                </p>
              )}
              {places &&
                (!places.length ? (
                  <small>
                    No matches available. Enter coordinates and timezone below.
                  </small>
                ) : (
                  places.map((p) => (
                    <Button
                      key={p.latitude + "," + p.longitude}
                      onClick={() => {
                        set({
                          ...s,
                          city: p.name,
                          zone: p.timezone,
                          lat: p.latitude,
                          lon: p.longitude,
                        });
                        results(undefined);
                      }}
                    >
                      {[p.name, p.admin1, p.country].filter(Boolean).join(", ")}
                    </Button>
                  ))
                ))}
              <div className={cx("pair", dialog && "max-[420px]:grid-cols-1")}>
                {field("lat", "Latitude", "number")}
                {field("lon", "Longitude", "number")}
              </div>
              {field("zone", "Timezone (IANA)")}
              <p className="text-body-2-regular">
                Confirm the coordinates and timezone before saving. Forecasts
                use the coordinates shown above.
              </p>
            </>
          )}
          {show("schedule") && (
            <>
              <fieldset>
                <legend>Teaching days</legend>
                <div className="row wrap">
                  {Array.from({ length: 7 }, (_, j) => j + 1).map((i) => (
                    <Button
                      key={i}
                      aria-pressed={s.days.includes(i)}
                      variant={s.days.includes(i) ? "primary" : "secondary"}
                      onClick={() =>
                        set({
                          ...s,
                          days: s.days.includes(i)
                            ? s.days.filter((x) => x !== i)
                            : [...s.days, i].sort(),
                        })
                      }
                    >
                      {day("2026-12-" + (20 + i)).toFormat("ccc")}
                    </Button>
                  ))}
                </div>
              </fieldset>
              <div className={cx("pair", dialog && "max-[420px]:grid-cols-1")}>
                {field("open", "Opening time", "time")}
                {field("close", "Closing time", "time")}
              </div>
              {field(
                "rooms",
                "Suitable indoor spaces (comma separated)",
                "text",
                false,
              )}
            </>
          )}
          {dialog && show("schedule") && roomNames.length > 0 && (
            <fieldset>
              <legend>Indoor alternatives</legend>
              <p className="text-body-2-regular mb-3">
                For suggested moves, a room with a capacity requires a group
                size. Mark a date when staff cannot use the room.
              </p>
              {roomNames.map((room) => {
                const rule = s.roomLimits?.find((r) => r.room === room);
                return (
                  <div
                    className="flex flex-col gap-2 border-t border-separator-border py-3"
                    key={room}
                  >
                    <strong className="wrap-anywhere">{room}</strong>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        label="Capacity"
                        aria-label={room + " capacity"}
                        type="number"
                        min={1}
                        max={100000}
                        step={1}
                        value={rule?.capacity ?? ""}
                        onChange={(e) =>
                          updateRoom(room, {
                            capacity: e.target.value
                              ? e.target.valueAsNumber
                              : undefined,
                          })
                        }
                      />
                      <Field
                        label="Unavailable on"
                        aria-label={room + " unavailable on"}
                        type="date"
                        value={rule?.unavailable ?? ""}
                        onChange={(e) =>
                          updateRoom(room, {
                            unavailable: e.target.value || undefined,
                          })
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </fieldset>
          )}
          {show("air-quality") && (
            <>
              {field(
                "limit",
                "Review outdoor activities from US AQI (51–101)",
                "number",
              )}
              <Field
                label="Precaution review threshold (optional)"
                type="number"
                min={51}
                max={s.limit - 1}
                step={1}
                value={s.precautionLimit ?? ""}
                onChange={(e) =>
                  set({
                    ...s,
                    precautionLimit: e.target.value
                      ? e.target.valueAsNumber
                      : undefined,
                  })
                }
              />
              <small>
                For activities requiring a more conservative respiratory review
                policy. Enter a US AQI threshold below the school threshold, or
                leave blank to use the school threshold.
              </small>
              {field(
                "restriction",
                "Active local restriction (pauses outdoor suggestions)",
                "text",
                false,
              )}
            </>
          )}
          {!dialog && (
            <Button type="submit" variant="primary">
              {w ? "Save settings" : "Create school"}
            </Button>
          )}
        </form>
      )}
      {w && !w.demo && show("teachers") && (
        <div className="flex flex-col gap-3">
          {!dialog && <h3>Teachers</h3>}
          <p>
            Confirm the account ID directly with the teacher before granting
            access to schedules and decisions.
          </p>
          <Field
            label="Teacher account ID"
            value={teacher}
            onChange={(e) => change(e.target.value)}
          />
          <Button
            className="self-start"
            disabled={!teacher.trim() || dialog?.busy}
            onClick={async () => {
              setSaved("");
              if (await run({ op: "invite", id: teacher.trim() })) {
                change("");
                setSaved("Teacher access granted.");
              }
            }}
          >
            Grant access
          </Button>
          {!teachers.length && (
            <p className="text-body-2-regular text-text-secondary">
              No teachers have access yet.
            </p>
          )}
          {teachers.map((t) => (
            <div
              key={t.id}
              className="row spread wrap rounded-xl border border-separator-border p-3"
            >
              <span className="min-w-0 wrap-anywhere">{t.name}</span>
              <Button
                disabled={dialog?.busy}
                onClick={() =>
                  report({ op: "revoke", id: t.id }, "Teacher access removed.")
                }
              >
                Remove access
              </Button>
            </div>
          ))}
        </div>
      )}
    </>
  );
  if (!dialog) return <div className="panel settings">{content}</div>;
  return (
    <SettingsModal
      isOpen={dialog.open}
      onClose={dialog.close}
      sections={settingsSections.filter(
        ({ id }) => id !== "teachers" || !w?.demo,
      )}
      selected={section}
      onSelect={selectSection}
      footer={
        section !== "teachers" && (
          <Button
            form={formId}
            type="submit"
            variant="primary"
            disabled={dialog.busy}
          >
            {dialog.busy ? "Saving…" : "Save settings"}
          </Button>
        )
      }
    >
      {content}
    </SettingsModal>
  );
}
