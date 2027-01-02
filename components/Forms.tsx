"use client";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
import { ButtonLink } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { Select, SelectItem } from "@/components/base/select/select";
import { Tag, TagGroup } from "@/components/base/tag-group/tag-group";
import { useInstallApp } from "@/components/AppInstall";
import { RiDownloadLine } from "@remixicon/react";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { useId, useState } from "react";
import {
  RiCalendarScheduleLine,
  RiCrosshair2Line,
  RiGroupLine,
  RiMapPinLine,
  RiSearchLine,
  RiWindyLine,
} from "@remixicon/react";
import {
  SettingsModal,
  type SettingsSection,
} from "@/components/application/settings/settings-modal";
import {
  AlertDialog,
  Modal as BoardModal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/base/modal/modal";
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
export function ActivityFields({
  a,
  set,
  w,
  single = false,
}: {
  a: Activity;
  set: (item: Activity) => void;
  w: Workspace;
  single?: boolean;
}) {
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
    <>
      {" "}
      {field("name", "Activity name", "text", true)}
      <div className="pair">
        {select("type", "Type", types)}
        {!single && field("date", "First date", "date", true)}
        {field("start", "Starts", "time", true)}
        {field("end", "Ends", "time", true)}
      </div>{" "}
      <div className="row wrap">
        {(["outdoor", "flexible", "weekly"] as const)
          .filter((k) => !single || k !== "weekly")
          .map((k) => (
            <Checkbox
              key={k}
              isSelected={a[k]}
              onChange={(v) => set({ ...a, [k]: v })}
            >
              {k === "weekly"
                ? "Repeat weekly"
                : k === "flexible"
                  ? "Flexible time"
                  : "Outdoor"}
            </Checkbox>
          ))}
      </div>
      <div className="pair">
        {" "}
        {select("intensity", "Intensity", ["Light", "Moderate", "Vigorous"])}
        {select("priority", "Priority", ["Normal", "High"])}
        {field("room", "Assigned space")}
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
      </div>{" "}
      <Checkbox
        isSelected={!!a.extraPrecautions}
        onChange={(checked) =>
          set({ ...a, extraPrecautions: checked || undefined })
        }
      >
        Extra respiratory precautions
      </Checkbox>
      <details className="border-t border-separator-border pt-3">
        <summary className="cursor-pointer text-body-medium">
          Staff, group and notes
          {a.staff || a.cohort || a.groupSize || a.notes
            ? " (details added)"
            : ""}
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          <div className="pair">
            {" "}
            {field("staff", "Staff member")}
            {field("cohort", "Class or group (optional)")}
          </div>
          <small>
            Leave the group blank for school-wide activities. Use the same names
            across activities to help detect conflicts.
          </small>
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
        </div>
      </details>{" "}
    </>
  );
}
export function Editor({ run, close, w, item }: { item: Activity } & Props) {
  const formId = useId();
  const [deleting, setDeleting] = useState(false);
  const original = w.items.find((b) => b.id === item.id);
  const [a, set] = useState(original ?? item);
  const [single, setSingle] = useState(false);
  const existing = w.items.some((b) => b.id === a.id);
  return (
    <BoardModal
      size="lg"
      isOpen
      isDismissable
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <ModalHeader title={existing ? "Edit activity" : "Add activity"} />
      <ModalBody>
        <form
          id={formId}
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
          <ActivityFields {...{ a, set, w, single }} />
          {existing && item.weekly && !single && (
            <small>
              Edits and deletion apply to the whole weekly series. Approved
              exceptions stay separate.
            </small>
          )}
        </form>
      </ModalBody>
      <ModalFooter className="flex-row flex-wrap items-center justify-end">
        {existing && (
          <>
            <Button
              variant="ghost"
              className="me-auto text-text-error-primary"
              size="small"
              onClick={() => setDeleting(true)}
            >
              Delete
            </Button>
            <Button
              size="small"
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
        <Button variant="primary" type="submit" form={formId}>
          Save activity
        </Button>
      </ModalFooter>
      {deleting && (
        <AlertDialog
          isOpen
          onOpenChange={setDeleting}
          title={
            item.weekly && !single
              ? "Delete the weekly series?"
              : "Delete this activity?"
          }
          confirmLabel="Delete activity"
          pendingLabel="Deleting..."
          description={
            (original?.name ?? item.name) +
            (item.weekly && !single
              ? " will be removed from the weekly timetable. Approved exceptions will stay separate."
              : " will be removed from " +
                day(item.date).toFormat("cccc, d LLL yyyy") +
                ".")
          }
          onConfirm={() =>
            run({
              op: "remove",
              id: a.id,
              occurrence: single ? item.date : undefined,
            })
          }
        />
      )}
    </BoardModal>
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
          {!!p.items.length && (
            <Table size="sm" aria-label="Import preview">
              <TableHeader>
                <TableColumn isRowHeader>Activity</TableColumn>
                <TableColumn>Schedule</TableColumn>
              </TableHeader>
              <TableBody>
                {p.items.map((a) => (
                  <TableRow key={a.id} id={a.id} textValue={a.name}>
                    <TableCell>
                      <div className="wrap-anywhere">
                        {a.name}
                        <small className="block">{a.date}</small>
                      </div>
                    </TableCell>
                    <TableCell>{summary(a)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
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
type SchoolSection = "school" | "schedule" | "air-quality" | "teachers" | "app";
const settingsSections: SettingsSection<SchoolSection>[] = [
  { id: "school", label: "School profile", icon: RiMapPinLine },
  { id: "schedule", label: "Schedule", icon: RiCalendarScheduleLine },
  { id: "air-quality", label: "Air quality", icon: RiWindyLine },
  { id: "teachers", label: "Teachers", icon: RiGroupLine },
  { id: "app", label: "App installation", icon: RiDownloadLine },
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

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const setupSectionClass =
  "flex min-w-0 flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-4 sm:p-6";
const schoolExamples: Partial<Record<keyof School, string>> = {
  name: "e.g. Willow Grove School",
  city: "e.g. Lahore",
  lat: "e.g. 31.5204",
  lon: "e.g. 74.3587",
  zone: "e.g. Asia/Karachi",
  rooms: "e.g. Gym, Library",
  restriction: "e.g. Outdoor sports suspended",
};

export function Settings({
  w,
  run,
  teachers = [],
  appOnly = false,
  dialog,
  setup,
}: {
  w?: Workspace;
  run: Run;
  appOnly?: boolean;
  teachers?: { name: string; id: string }[];
  dialog?: { open: boolean; close: () => void; busy: boolean; error: string };
  setup?: { busy: boolean; error: string };
}) {
  const formId = useId();
  const install = useInstallApp();
  const [section, selectSection] = useState<SchoolSection>(
      appOnly ? "app" : "school",
    ),
    [saved, setSaved] = useState(""),
    [validation, setValidation] = useState(""),
    [s, setSchool] = useState(
      w?.school ?? { ...school, city: "", lat: NaN, lon: NaN, zone: "" },
    ),
    [places, results] = useState<Place[]>(),
    [selectedPlace, setSelectedPlace] = useState<string | null>(null),
    [locationSearch, setLocationSearch] = useState<
      "idle" | "searching" | "locating"
    >("idle"),
    [locationMessage, setLocationMessage] = useState(""),
    [teacher, change] = useState("");
  const show = (id: SchoolSection) => !dialog || section === id;
  const busy = dialog?.busy || setup?.busy;
  const locationBusy = locationSearch !== "idle";
  const set = (value: React.SetStateAction<School>) => {
    setSaved("");
    setValidation("");
    setSchool(value);
  };
  async function findLocation() {
    const city = s.city.trim();
    if (!city || locationBusy) return;
    setLocationSearch("searching");
    setLocationMessage("");
    setSelectedPlace(null);
    results(undefined);
    try {
      const response = await fetch(
        "/api/places?q=" + encodeURIComponent(city),
        {
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) throw Error("Location search failed");
      const matches: Place[] = await response.json();
      results(matches);
      if (!matches.length)
        setLocationMessage(
          "No matches found. Try another spelling or enter the coordinates below.",
        );
    } catch {
      setLocationMessage(
        "Location search is unavailable. Try again or enter the coordinates below.",
      );
    } finally {
      setLocationSearch("idle");
    }
  }
  function useDeviceLocation() {
    if (locationBusy) return;
    if (!navigator.geolocation) {
      setLocationMessage(
        "Device location is unavailable. Search for your town or enter the coordinates below.",
      );
      return;
    }
    setLocationSearch("locating");
    setLocationMessage("");
    setSelectedPlace(null);
    results(undefined);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        set((current) => ({
          ...current,
          lat: Number(coords.latitude.toFixed(5)),
          lon: Number(coords.longitude.toFixed(5)),
          zone:
            Intl.DateTimeFormat().resolvedOptions().timeZone || current.zone,
        }));
        setLocationMessage(
          "Coordinates and timezone filled from this device. Confirm the town or city and timezone for your school.",
        );
        setLocationSearch("idle");
      },
      () => {
        setLocationMessage(
          "Could not get your device location. Check your browser permissions, search for your town, or enter the coordinates below.",
        );
        setLocationSearch("idle");
      },
      { timeout: 8000 },
    );
  }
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
        (r) =>
          r.capacity ||
          r.unavailable ||
          r.extraDates?.length ||
          r.blockedWeekdays?.length,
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
      step={k === "limit" ? 1 : type === "number" ? "any" : undefined}
      min={
        k === "lat" ? -90 : k === "lon" ? -180 : k === "limit" ? 51 : undefined
      }
      max={
        k === "lat" ? 90 : k === "lon" ? 180 : k === "limit" ? 101 : undefined
      }
      placeholder={schoolExamples[k]}
      maxLength={
        k === "rooms" || k === "restriction"
          ? 300
          : type === "text"
            ? 100
            : undefined
      }
      required={required}
      value={typeof s[k] === "number" && !Number.isFinite(s[k]) ? "" : s[k]}
      disabled={
        busy || (locationBusy && ["city", "lat", "lon", "zone"].includes(k))
      }
      onKeyDown={
        k === "city"
          ? (e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void findLocation();
              }
            }
          : undefined
      }
      onChange={(e) => {
        if (k === "city") {
          results(undefined);
          setSelectedPlace(null);
          setLocationMessage("");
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
        <p className="error" role="alert">
          {dialog.error}
        </p>
      )}
      {dialog && validation && (
        <p className="error" role="alert">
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
      {section !== "teachers" && section !== "app" && (
        <form
          id={formId}
          className={setup ? "gap-4" : undefined}
          onSubmit={(e) => {
            e.preventDefault();
            if (busy || locationBusy) return;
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
              if (dialog) selectSection(target);
              setSaved("");
              setValidation(issue.message);
              return;
            }
            setValidation("");
            const args = { op: "profile", school: checked.data };
            if (dialog) void report(args, "Settings saved.");
            else void run(args);
          }}
        >
          {show("school") && (
            <section
              className={setup ? setupSectionClass : "flex flex-col gap-4"}
            >
              {setup && (
                <h2 className="text-title-3-semibold">School and location</h2>
              )}
              {field("name", "School name")}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                {field("city", "Town or city")}
                <div className="flex flex-wrap gap-2">
                  <Button
                    leadingIcon={RiSearchLine}
                    disabled={busy || !s.city.trim() || locationBusy}
                    onClick={() => void findLocation()}
                  >
                    {locationSearch === "searching"
                      ? "Searching…"
                      : "Find location"}
                  </Button>
                  <Button
                    leadingIcon={RiCrosshair2Line}
                    disabled={busy || locationBusy}
                    onClick={useDeviceLocation}
                  >
                    {locationSearch === "locating"
                      ? "Locating…"
                      : "Use my location"}
                  </Button>
                </div>
              </div>
              {places && places.length > 0 && (
                <Select
                  label="Matching locations"
                  placeholder="Choose your school’s town or city"
                  className="w-full"
                  selectedKey={selectedPlace}
                  isDisabled={busy}
                  onSelectionChange={(key) => {
                    if (key === null) return;
                    const p = places[Number(key)];
                    if (!p) return;
                    setSelectedPlace(String(key));
                    set({
                      ...s,
                      city: p.name,
                      zone: p.timezone,
                      lat: p.latitude,
                      lon: p.longitude,
                    });
                    setLocationMessage(
                      "Coordinates and timezone filled from the selected location.",
                    );
                  }}
                >
                  {places.map((p, i) => (
                    <SelectItem id={String(i)} key={i}>
                      {[p.name, p.admin1, p.country].filter(Boolean).join(", ")}
                    </SelectItem>
                  ))}
                </Select>
              )}
              <div className="flex flex-col gap-3 rounded-xl border border-separator-border bg-background-secondary-default p-3 sm:p-4">
                <p
                  className="text-body-2-regular text-text-secondary"
                  role="status"
                >
                  {locationMessage ||
                    "Search for your school’s town, use your location if you’re on site, or enter the forecast location manually."}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  {field("lat", "Latitude", "number")}
                  {field("lon", "Longitude", "number")}
                </div>
                {field("zone", "Timezone (IANA)")}
              </div>
            </section>
          )}
          {show("schedule") && (
            <section
              className={setup ? setupSectionClass : "flex flex-col gap-4"}
            >
              {setup && (
                <h2 className="text-title-3-semibold">Weekly schedule</h2>
              )}
              <TagGroup
                label="Teaching days"
                selectionMode="multiple"
                disallowEmptySelection
                disabledKeys={busy ? weekdays : undefined}
                selectedKeys={s.days.map((day) => weekdays[day - 1])}
                onSelectionChange={(keys) =>
                  set({
                    ...s,
                    days: weekdays.flatMap((label, i) =>
                      keys === "all" || keys.has(label) ? [i + 1] : [],
                    ),
                  })
                }
              >
                {weekdays.map((label) => (
                  <Tag id={label} key={label}>
                    {label}
                  </Tag>
                ))}
              </TagGroup>
              <div className="grid gap-3 min-[400px]:grid-cols-2">
                {field("open", "Opening time", "time")}
                {field("close", "Closing time", "time")}
              </div>
              {field(
                "rooms",
                setup
                  ? "Indoor spaces (optional)"
                  : "Suitable indoor spaces (comma separated)",
                "text",
                false,
              )}
              {setup && (
                <p className="text-body-2-regular text-text-secondary">
                  Separate room names with commas to use them as indoor
                  alternatives.
                </p>
              )}
              {setup && roomNames.length > 0 && (
                <TagGroup
                  label="Added indoor spaces"
                  onRemove={(keys) =>
                    set({
                      ...s,
                      rooms: roomNames
                        .filter((room) => !keys.has(room))
                        .join(", "),
                    })
                  }
                  disabledKeys={busy ? roomNames : undefined}
                >
                  {roomNames.map((room) => (
                    <Tag
                      id={room}
                      key={room}
                      className="max-w-full wrap-anywhere"
                    >
                      {room}
                    </Tag>
                  ))}
                </TagGroup>
              )}
              {roomNames.length > 0 && (
                <fieldset className="min-w-0">
                  <legend>Indoor alternatives</legend>
                  <p className="text-body-2-regular mb-3">
                    For suggested moves, a room with a capacity requires a group
                    size. Block specific dates or full weekdays when the room is
                    booked.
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
                            placeholder="e.g. 30"
                            disabled={busy}
                            value={rule?.capacity ?? ""}
                            onChange={(e) =>
                              updateRoom(room, {
                                capacity: e.target.value
                                  ? e.target.valueAsNumber
                                  : undefined,
                              })
                            }
                          />
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <span className="text-body-medium text-text-primary">
                              Unavailable dates
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <DatePicker
                                aria-label={room + " unavailable on"}
                                isDisabled={
                                  busy || rule?.extraDates?.length === 365
                                }
                                isModal
                                value={null}
                                onChange={(date) =>
                                  date &&
                                  date.toString() !== rule?.unavailable &&
                                  updateRoom(
                                    room,
                                    rule?.unavailable
                                      ? {
                                          extraDates: [
                                            ...new Set([
                                              ...(rule.extraDates ?? []),
                                              date.toString(),
                                            ]),
                                          ].sort(),
                                        }
                                      : { unavailable: date.toString() },
                                  )
                                }
                              />
                              {rule?.unavailable && (
                                <Button
                                  size="small"
                                  variant="ghost"
                                  disabled={busy}
                                  aria-label={
                                    "Clear unavailable date for " + room
                                  }
                                  onClick={() =>
                                    updateRoom(room, {
                                      unavailable: rule.extraDates?.[0],
                                      extraDates: rule.extraDates?.slice(1),
                                    })
                                  }
                                >
                                  {day(rule.unavailable).toFormat("d LLL yyyy")}{" "}
                                  ×
                                </Button>
                              )}
                              {rule?.extraDates?.map((date) => (
                                <Button
                                  key={date}
                                  size="small"
                                  variant="ghost"
                                  disabled={busy}
                                  aria-label={"Remove " + date + " for " + room}
                                  onClick={() =>
                                    updateRoom(room, {
                                      extraDates: rule.extraDates?.filter(
                                        (d) => d !== date,
                                      ),
                                    })
                                  }
                                >
                                  {day(date).toFormat("d LLL yyyy")} ×
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                        <TagGroup
                          label={"Weekly blocks for " + room}
                          selectionMode="multiple"
                          disabledKeys={busy ? weekdays : undefined}
                          selectedKeys={
                            rule?.blockedWeekdays?.map(
                              (d) => weekdays[d - 1],
                            ) ?? []
                          }
                          onSelectionChange={(keys) =>
                            updateRoom(room, {
                              blockedWeekdays: weekdays.flatMap((label, i) =>
                                keys === "all" || keys.has(label)
                                  ? [i + 1]
                                  : [],
                              ),
                            })
                          }
                        >
                          {weekdays.map((label) => (
                            <Tag id={label} key={label}>
                              {label}
                            </Tag>
                          ))}
                        </TagGroup>
                      </div>
                    );
                  })}
                </fieldset>
              )}
            </section>
          )}
          {show("air-quality") && (
            <section
              className={setup ? setupSectionClass : "flex flex-col gap-4"}
            >
              {setup && (
                <h2 className="text-title-3-semibold">Air quality policy</h2>
              )}
              <div className="grid gap-3 min-[540px]:grid-cols-2">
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
                  disabled={busy}
                  placeholder={s.limit > 75 ? "e.g. 75" : undefined}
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
              </div>
              <p className="text-body-2-regular text-text-secondary">
                Set a lower threshold for activities marked for extra
                respiratory precautions. Leave it blank to use the school
                threshold.
              </p>
              {field(
                "restriction",
                "Active local restriction (pauses outdoor suggestions)",
                "text",
                false,
              )}
            </section>
          )}
          {!dialog && (
            <div className="flex flex-col items-start gap-3">
              {(setup?.error || validation) && (
                <p
                  className="rounded-xl border border-border-error-default bg-background-primary-default px-3 py-2 text-body-regular text-text-error-primary"
                  role="alert"
                >
                  {setup?.error || validation}
                </p>
              )}
              <Button
                type="submit"
                variant="primary"
                className="w-full sm:w-auto"
                aria-busy={busy}
                disabled={busy || locationBusy}
              >
                {w ? "Save settings" : "Create school"}
              </Button>
            </div>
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
  if (!dialog) return content;
  return (
    <SettingsModal
      isOpen={dialog.open}
      onClose={dialog.close}
      sections={settingsSections.filter(({ id }) =>
        appOnly ? id === "app" : id !== "teachers" || !w?.demo,
      )}
      selected={section}
      onSelect={selectSection}
      footer={
        section !== "teachers" &&
        section !== "app" && (
          <Button
            form={formId}
            type="submit"
            variant="primary"
            disabled={busy || locationBusy}
          >
            {dialog.busy ? "Saving…" : "Save settings"}
          </Button>
        )
      }
    >
      {section === "app" ? (
        <div className="flex flex-col items-start gap-4">
          <p className="text-body-regular text-text-secondary">
            Open AirBell from your home screen or desktop.
          </p>
          {install ? (
            <Button
              variant="primary"
              leadingIcon={RiDownloadLine}
              onClick={() => void install()}
            >
              Install AirBell
            </Button>
          ) : (
            <p className="text-body-2-regular text-text-secondary">
              If available, choose Install or Add to Home Screen in your
              browser’s menu. On iPhone or iPad, open the Share menu in Safari.
            </p>
          )}
        </div>
      ) : (
        content
      )}
    </SettingsModal>
  );
}
