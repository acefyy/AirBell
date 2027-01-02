"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useDeparture, usePageReady } from "@/components/PageFlight";
import { PlannerFrame, type Page } from "@/components/PlannerFrame";
import { applied, outdatedNotice } from "@/lib/engine";
import {
  RiCheckboxCircleLine,
  RiMegaphoneLine,
  RiBarChartBoxLine,
  RiFileCopyLine,
  RiGroupLine,
  RiRefreshLine,
  RiPrinterLine,
} from "@remixicon/react";
import { Results } from "@/components/Results";
import { DailyBrief } from "@/components/DailyBrief";
import { DayPlan } from "@/components/DayPlan";
import { Copilot } from "@/components/Copilot";
import type { Proposal } from "@/lib/copilot";
import { WeekPlan } from "@/components/WeekPlan";
import { followUps } from "@/lib/prevention";
import { Prevention } from "@/components/Prevention";
import { Overview } from "@/components/Overview";
import { Month } from "@/components/Month";
import type { CalendarView } from "@/lib/calendar";
import { Brand, Button } from "@/components/ui";
import { Account } from "@/components/Account";
import { Settings, Editor, Importer } from "@/components/Forms";
import {
  Agenda,
  Week,
  Review,
  Impact,
  pending,
  ScheduleFilterControl,
  type ScheduleFilter,
} from "@/components/Schedule";
import { Credit } from "@/components/Forecast";
import { Notices } from "@/components/Notices";
import {
  today,
  day,
  empty,
  minutes,
  clock,
  demoScenario,
  type DemoScenario,
  type Activity,
  type Workspace,
  type Forecast,
} from "@/lib/model";
type Data = {
  w?: Workspace;
  f: Forecast;
  role: string;
  version: number;
  email: string;
  account: string;
  morningDigest?: boolean;
  digestAvailable?: boolean;
  teachers: { name: string; id: string }[];
};
async function request(payload: Record<string, unknown>, signal?: AbortSignal) {
  const r = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (r.status === 401) return null;
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result as Data;
}
export default function PlannerPage() {
  const query = useSearchParams();
  if (query.has("reset")) return <Account key="reset" mode="reset" />;
  if (query.has("forgot")) return <Account key="forgot" mode="forgot" />;
  if (query.has("verified") && query.has("error"))
    return <Account key="verify" mode="verify" />;
  const entry = query.has("signup")
    ? "signup"
    : query.has("signin") || query.has("updated") || query.has("verified")
      ? "signin"
      : "planner";
  const scenario = query.has("demo")
    ? demoScenario.safeParse(query.get("demo") || "standard")
    : null;
  return (
    <Planner
      key={entry}
      entry={entry}
      demo={scenario?.success ? scenario.data : undefined}
    />
  );
}

function Planner({
  entry,
  demo,
}: {
  entry: "signin" | "signup" | "planner";
  demo?: DemoScenario;
}) {
  const router = useRouter();
  const depart = useDeparture();
  const [data, set] = useState<Data | null>(),
    [error, fail] = useState(""),
    [date, go] = useState(""),
    [page, show] = useState<Page>("Overview"),
    [item, edit] = useState<Activity>(),
    [planning, planDay] = useState<boolean | Proposal>(false),
    [copilot, openCopilot] = useState(false),
    [weekly, planWeek] = useState(false),
    [upload, importing] = useState(false),
    [busy, wait] = useState(false),
    [copiedAccount, setCopiedAccount] = useState(false),
    [settings, setSettings] = useState({ open: false, session: 0 }),
    [calendarView, changeCalendarView] = useState<CalendarView>("day"),
    [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>("all");
  const printBriefRef = useRef(false);
  const started = useRef<"read" | "demo" | null>(null);
  usePageReady((data !== undefined && !demo) || !!error);
  useEffect(() => {
    // Cleaning the demo query after opening a school must not open it twice.
    if (started.current && (!demo || started.current === "demo")) return;
    started.current = demo ? "demo" : "read";
    const open = async () => {
      const signal = AbortSignal.timeout(20000);
      if (entry !== "planner") await request({ op: "exit" }, signal);
      return request(
        demo ? { op: "demo", scenario: demo } : { op: "read" },
        signal,
      );
    };
    open()
      .then((d) => {
        if (d?.w) go(today(d.w.school, d.w.demo));
        if (demo) history.replaceState(null, "", "/planner");
        set(d);
      })
      .catch((e) =>
        fail(
          e.name === "TimeoutError"
            ? "Opening the planner took too long. Please retry."
            : e.message,
        ),
      );
  }, [demo, entry]);
  useEffect(() => {
    if (!data?.w || data.w.demo) return;
    const timer = setTimeout(
      () => {
        set({ ...data, f: { ...data.f, hours: [] } });
      },
      Math.max(1, data.f.at + 3600000 - Date.now()),
    );
    if (!data.f.hours.length) clearTimeout(timer);
    return () => clearTimeout(timer);
  }, [data]);
  function close() {
    edit(undefined);
    importing(false);
  }
  async function run(args: Record<string, unknown>) {
    if (busy) return false;
    wait(true);
    fail("");
    try {
      const d = await request({ ...args, version: data?.version });
      if (args.op === "digest" && d && data) {
        set(
          (current) =>
            current && { ...current, morningDigest: d.morningDigest },
        );
        return true;
      }
      if (d?.w && !data?.w) go(today(d.w.school, d.w.demo));
      if (
        args.op === "save" &&
        item &&
        !data?.w?.items.some((a) => a.id === item.id)
      ) {
        const saved = (args.items as Activity[])[0];
        go(saved.date);
      }
      set(d);
      close();
      if (args.op === "approveDay" && !weekly) {
        if (typeof args.date === "string") go(args.date);
        navigate("Overview");
      }
      if (args.op === "decide" && args.accept) window.scrollTo(0, 0);
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Try again");
      return false;
    } finally {
      wait(false);
    }
  }
  async function exit() {
    if (busy) return;
    wait(true);
    try {
      if (data?.w?.demo) await request({ op: "exit" });
      else {
        const response = await fetch("/api/auth/sign-out", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (!response.ok) throw Error("Could not sign out. Please try again.");
      }
      depart(() => router.replace("/"), true);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not sign out.");
    } finally {
      wait(false);
    }
  }
  const alert = error && (
    <button className="alert" role="alert" onClick={() => fail("")}>
      {error} ×
    </button>
  );
  if (data === undefined)
    return (
      <div className="center">
        <Brand />
        {error ? (
          <>
            {error}
            <Button onClick={() => location.reload()}>Retry</Button>
          </>
        ) : (
          <p role="status">Opening your planner…</p>
        )}
      </div>
    );
  if (!data)
    return (
      <Account
        mode={entry === "signup" ? "signup" : "signin"}
        authenticated={() => {
          if (entry !== "planner") router.replace("/planner");
          else {
            set(undefined);
            void run({ op: "read" });
          }
        }}
      />
    );
  const { w, f, role, teachers } = data;
  if (!w)
    return (
      <main className="min-h-svh bg-background-full text-text-primary">
        <header className="border-b border-separator-border bg-background-primary-default">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
            <Brand />
            <Button variant="ghost" disabled={busy} onClick={exit}>
              Sign out
            </Button>
          </div>
        </header>
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <div className="flex min-w-0 flex-col gap-2 lg:col-span-2">
            <h1 className="text-title-1-medium">Set up your school</h1>
            <p className="text-body-regular text-text-secondary">
              Choose where AirBell should check air quality and set your school
              hours.
            </p>
          </div>
          <details className="group rounded-3xl border border-border-button-default bg-background-primary-default p-4 sm:p-5 lg:col-start-2 lg:row-start-2">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md text-body-medium focus-visible:ring-2 focus-visible:ring-border-focus-ring [&::-webkit-details-marker]:hidden">
              <RiGroupLine
                aria-hidden
                className="size-5 shrink-0 text-foreground-icon-secondary"
              />
              <span className="flex-1">Joining as a teacher?</span>
              <span aria-hidden className="group-open:hidden">
                +
              </span>
              <span aria-hidden className="hidden group-open:inline">
                −
              </span>
            </summary>
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-body-2-regular text-text-secondary">
                Share your account ID with your school administrator. Refresh
                membership after they grant access.
              </p>
              <code className="wrap-anywhere rounded-lg bg-background-secondary-default p-2 text-caption-1-regular">
                {data.account}
              </code>
              <Button
                size="small"
                leadingIcon={RiFileCopyLine}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(data.account);
                    setCopiedAccount(true);
                  } catch {
                    prompt("Copy your account ID", data.account);
                  }
                }}
              >
                {copiedAccount ? "Copied" : "Copy account ID"}
              </Button>
              <Button
                size="small"
                variant="ghost"
                leadingIcon={RiRefreshLine}
                disabled={busy}
                onClick={() => void run({ op: "read" })}
              >
                Refresh membership
              </Button>
            </div>
          </details>
          <div className="min-w-0 lg:col-start-1 lg:row-start-2">
            <Settings run={run} setup={{ busy, error }} />
          </div>
        </div>
      </main>
    );
  const s = w.school;
  const canNotify = role === "admin";
  const visiblePage = !canNotify && page === "Notices" ? "Overview" : page;
  const settingsOpen = canNotify && settings.open;
  function openSettings() {
    fail("");
    setSettings(({ session }) => ({ open: true, session: session + 1 }));
  }
  function closeSettings() {
    fail("");
    setSettings((current) => ({ ...current, open: false }));
  }
  function navigate(p: Page) {
    show(p);
    window.scrollTo(0, 0);
  }
  const review = (d: string) => {
    go(d);
    navigate("Review");
  };
  const props = {
    date,
    w,
    f,
    edit: (a: Activity) => edit(a),
    review,
    openPlan: () => planDay(true),
    openWeek: () => {
      fail("");
      planWeek(true);
    },
  };
  const count = pending(w, f, date).length;
  const addActivity = (d: string) => {
    const start = Math.min(
      Math.max(minutes(s.open), minutes("08:00")),
      Math.max(minutes(s.open), minutes(s.close) - 30),
    );
    edit({
      ...empty(d),
      start: clock(start),
      end: clock(Math.min(minutes(s.close), start + 30)),
    });
  };
  const calendar = visiblePage === "Timetable";
  const openDay = (d: string) => {
    go(d);
    changeCalendarView("day");
  };
  const current = applied(w);
  const approved = current.filter((h) => h.before.date === date);
  const outdated = w.notices.some(
    (n) => n.published && outdatedNotice(n, current),
  );

  const reminders = followUps(w.prevention ?? [], today(s, w.demo));
  const notifications = [
    ...(count > 0
      ? [
          {
            id: "review",
            title: "Outdoor activities to review",
            description: `${count} ${count === 1 ? "activity needs" : "activities need"} a decision.`,
            timestamp: day(date).toFormat("d LLL"),
            label: "Open review",
            open: () => review(date),
          },
        ]
      : []),
    ...(s.restriction
      ? [
          {
            id: "restriction",
            title: "Local restriction",
            description: s.restriction,
            timestamp: "",
            label: "Open review",
            open: () => review(date),
          },
        ]
      : []),
    ...(canNotify && outdated
      ? [
          {
            id: "notices",
            title: "Published notice needs updating",
            description:
              "A public notice refers to a schedule that has changed.",
            timestamp: "",
            label: "Check notices",
            open: () => navigate("Notices"),
          },
        ]
      : []),
    ...reminders.slice(0, 1).map((record) => ({
      id: "prevention",
      title: "Respiratory follow-up due",
      description:
        reminders.length +
        " open · Oldest first · " +
        record.owner +
        " · " +
        record.task,
      timestamp: day(record.date).toFormat("d LLL"),
      label: "Open prevention",
      open: () => {
        go(record.date);
        navigate("Prevention");
      },
    })),
  ].map(({ label, ...item }) => ({
    ...item,
    category: "activity" as const,
    group: "",
    status: "information" as const,
    actions: [{ id: "open", label }],
  }));

  return (
    <>
      {!settingsOpen && alert}
      {busy && !settingsOpen && (
        <div className="saving" role="status">
          Updating…
        </div>
      )}
      <PlannerFrame
        {...{
          w,
          role,
          date,
          page: visiblePage,
          count,
          notifications,
          calendarView,
          busy,
          go,
          navigate,
          openSettings,
          changeCalendarView,
          exit,
        }}
        filter={
          <ScheduleFilterControl
            filter={scheduleFilter}
            change={setScheduleFilter}
          />
        }
        account={data.email}
        refresh={() => run({ op: "read", refresh: true })}
        add={() => addActivity(date)}
        upload={() => importing(true)}
        copilot={() => {
          fail("");
          openCopilot(true);
        }}
        edit={props.edit}
      >
        {!f.hours.length && (
          <p className="error">
            Forecast unavailable. Outdoor conditions are unknown.
          </p>
        )}
        {s.restriction && (
          <p className="error">Local restriction · {s.restriction}</p>
        )}
        {visiblePage === "Review" && approved.length > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-3 bg-accent-50 rounded-2xl px-4 py-3"
          >
            <div className="flex items-center gap-2 text-body-medium text-text-primary me-auto">
              <RiCheckboxCircleLine
                aria-hidden
                className="size-5 text-accent-600 shrink-0"
              />
              {approved.length} {approved.length === 1 ? "change" : "changes"}{" "}
              approved for this day
            </div>
            <div className="row wrap">
              <span>
                {count ? count + " still to review" : "All reviews complete"}
              </span>
              <Button
                size="small"
                leadingIcon={RiPrinterLine}
                onClick={() => {
                  printBriefRef.current = true;
                  navigate("Daily brief");
                }}
              >
                Print daily brief
              </Button>
              <Button
                size="small"
                variant="ghost"
                leadingIcon={RiBarChartBoxLine}
                onClick={() => navigate("Impact")}
              >
                View impact
              </Button>
              {canNotify && (
                <Button
                  size="small"
                  leadingIcon={RiMegaphoneLine}
                  onClick={() => navigate("Notices")}
                >
                  Prepare family notice
                </Button>
              )}
            </div>
          </div>
        )}
        {visiblePage === "Overview" &&
          w.scenario &&
          (w.scenario === "respiratory" || w.scenario === "no-indoor") && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-background-secondary-default p-4">
              <h2>
                {w.scenario === "respiratory"
                  ? "Respiratory prevention"
                  : "No indoor rooms"}
              </h2>
              <p>
                {w.scenario === "respiratory"
                  ? "At noon, the forecast is 88 US AQI. Skills club needs review at 75, games club at 101."
                  : "Check which activities can move to another time."}
              </p>
              {w.scenario === "respiratory" && (
                <Button onClick={() => navigate("Prevention")}>
                  Open prevention workflow
                </Button>
              )}
            </div>
          )}
        {visiblePage === "Overview" && (
          <Overview
            key={data.version}
            {...props}
            addActivity={() => addActivity(date)}
            printBrief={() => {
              printBriefRef.current = true;
              navigate("Daily brief");
            }}
            notify={canNotify ? () => navigate("Notices") : undefined}
            impact={() => navigate("Impact")}
            add={(d, start, end) => edit({ ...empty(d), start, end })}
            timetable={() => navigate("Timetable")}
          />
        )}
        {calendar && (
          <>
            {calendarView === "month" && (
              <Month
                {...props}
                filter={scheduleFilter}
                add={addActivity}
                select={go}
                openDay={openDay}
              />
            )}
            {calendarView === "week" && (
              <Button className="self-start" onClick={props.openWeek}>
                Plan my week
              </Button>
            )}
            {calendarView === "week" && (
              <Week
                {...props}
                filter={scheduleFilter}
                add={addActivity}
                openDay={openDay}
              />
            )}
            {calendarView === "day" && (
              <Agenda {...props} filter={scheduleFilter} />
            )}
          </>
        )}
        {visiblePage === "Prevention" && (
          <Prevention
            key={date + data.version}
            {...props}
            go={go}
            run={run}
            busy={busy}
          />
        )}
        {visiblePage === "Review" && <Review key={date} {...props} run={run} />}
        {visiblePage === "Daily brief" && (
          <DailyBrief
            printBriefRef={printBriefRef}
            {...props}
            version={data.version}
            admin={canNotify}
            digest={
              data.digestAvailable || data.morningDigest
                ? {
                    enabled: !!data.morningDigest,
                    busy,
                    change: (enabled) => run({ op: "digest", enabled }),
                  }
                : undefined
            }
          />
        )}
        {visiblePage === "Impact" && (
          <>
            <Impact {...props} />
            {canNotify && approved.length > 0 && (
              <Button
                className="self-start"
                leadingIcon={RiMegaphoneLine}
                onClick={() => navigate("Notices")}
              >
                Parent notices
              </Button>
            )}
            <Results w={w} f={f} date={date} run={run} busy={busy} go={go} />
          </>
        )}
        {visiblePage === "Notices" && <Notices w={w} date={date} run={run} />}
        <Credit f={f} s={s} />
      </PlannerFrame>
      {canNotify && settings.session > 0 && (
        <Settings
          key={settings.session}
          w={w}
          teachers={teachers}
          run={run}
          dialog={{ open: settingsOpen, close: closeSettings, busy, error }}
        />
      )}
      {weekly && (
        <WeekPlan
          {...{ w, f, date, run, error, busy }}
          close={() => planWeek(false)}
          openDate={(selected) => {
            go(selected);
            planWeek(false);
            navigate("Overview");
          }}
        />
      )}
      <Copilot
        key={date + "-" + data.version + "-" + f.hours.length}
        open={copilot}
        {...{ w, f, date, error, busy }}
        close={() => {
          fail("");
          openCopilot(false);
        }}
        preview={(proposal) => {
          fail("");
          openCopilot(false);
          planDay(proposal);
        }}
        save={async (items) => {
          if (await run({ op: "save", items })) {
            openCopilot(false);
            openDay(items[0].date);
            setScheduleFilter("all");
            navigate("Timetable");
          }
        }}
      />
      {planning && (
        <DayPlan
          {...{ w, f, run, error }}
          date={typeof planning === "object" ? planning.date : date}
          initial={typeof planning === "object" ? planning : undefined}
          backToChat={
            typeof planning === "object"
              ? () => {
                  fail("");
                  planDay(false);
                  openCopilot(true);
                }
              : undefined
          }
          close={() => planDay(false)}
        />
      )}
      {item && <Editor {...{ w, item, close, run }} />}
      {upload && <Importer {...{ w, date, close, run }} />}
    </>
  );
}
