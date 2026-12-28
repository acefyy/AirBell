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
} from "@remixicon/react";
import { DailyBrief } from "@/components/DailyBrief";
import { DayPlan } from "@/components/DayPlan";
import { Overview } from "@/components/Overview";
import { Brand, Button } from "@/components/ui";
import { Account } from "@/components/Account";
import { Settings, Editor, Importer } from "@/components/Forms";
import { Agenda, Week, Review, Impact, pending } from "@/components/Schedule";
import { Credit } from "@/components/Forecast";
import { Notices } from "@/components/Notices";
import {
  today,
  empty,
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
  return <Planner key={entry} entry={entry} demo={query.has("demo")} />;
}

function Planner({
  entry,
  demo,
}: {
  entry: "signin" | "signup" | "planner";
  demo: boolean;
}) {
  const router = useRouter();
  const depart = useDeparture();
  const [data, set] = useState<Data | null>(),
    [error, fail] = useState(""),
    [date, go] = useState(""),
    [page, show] = useState<Page>("Overview"),
    [item, edit] = useState<Activity>(),
    [planning, planDay] = useState(false),
    [upload, importing] = useState(false),
    [busy, wait] = useState(false),
    [weekly, week] = useState(true);
  const started = useRef<"read" | "demo" | null>(null);
  usePageReady((data !== undefined && !demo) || !!error);
  useEffect(() => {
    // Cleaning the demo query after opening a school must not open it twice.
    if (started.current && (!demo || started.current === "demo")) return;
    started.current = demo ? "demo" : "read";
    const open = async () => {
      const signal = AbortSignal.timeout(20000);
      if (entry !== "planner") await request({ op: "exit" }, signal);
      return request({ op: demo ? "demo" : "read" }, signal);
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
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Try again");
      return false;
    } finally {
      wait(false);
    }
  }
  async function exit() {
    if (data?.w?.demo) await request({ op: "exit" });
    else
      await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    depart(() => router.replace("/"), true);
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
      <main className="center">
        <Brand />
        {alert}
        <h2>Set up your school</h2>
        <p>
          Joining as a teacher? Give your administrator this account ID, then
          refresh.
        </p>
        <code>{data.account}</code>
        <Button onClick={() => run({ op: "read" })}>Refresh membership</Button>
        <Settings run={run} />
        <Button onClick={exit}>Sign out</Button>
      </main>
    );
  const s = w.school;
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
    edit: (a: Activity) => edit(w.items.find((b) => b.id === a.id)),
    review,
    openPlan: () => planDay(true),
  };
  const count = pending(w, f, date).length;
  const calendar = page === "Timetable";
  const current = applied(w);
  const approved = current.filter((h) => h.before.date === date);
  const outdated = w.notices.some(
    (n) => n.published && outdatedNotice(n, current),
  );
  const canNotify = role === "admin";

  return (
    <>
      {alert}
      {busy && (
        <div className="saving" role="status">
          Updating…
        </div>
      )}
      <PlannerFrame
        {...{
          w,
          role,
          date,
          page,
          count,
          weekly,
          busy,
          go,
          navigate,
          week,
          exit,
        }}
        account={data.email}
        refresh={() => run({ op: "read" })}
        add={() => edit(empty(date))}
        upload={() => importing(true)}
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
        {canNotify && outdated && page !== "Notices" && (
          <div role="alert" className="error row spread wrap">
            A public notice refers to a schedule that has changed.
            <Button onClick={() => navigate("Notices")}>Check notices</Button>
          </div>
        )}
        {(page === "Overview" || page === "Review" || page === "Impact") &&
          approved.length > 0 && (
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
                {page !== "Impact" && (
                  <Button
                    size="small"
                    variant="ghost"
                    leadingIcon={RiBarChartBoxLine}
                    onClick={() => navigate("Impact")}
                  >
                    View impact
                  </Button>
                )}
                {canNotify && (
                  <Button
                    size="small"
                    leadingIcon={RiMegaphoneLine}
                    onClick={() => navigate("Notices")}
                  >
                    Parent notices
                  </Button>
                )}
              </div>
            </div>
          )}
        {page === "Overview" && (
          <Overview
            {...props}
            add={(d, start, end) => edit({ ...empty(d), start, end })}
            timetable={() => navigate("Timetable")}
          />
        )}
        {calendar && (
          <>
            {weekly && <Week {...props} />}
            <div className={weekly ? "mobileAgenda" : ""}>
              <Agenda {...props} />
            </div>
          </>
        )}
        {page === "Review" && <Review {...props} run={run} />}
        {page === "Daily brief" && (
          <DailyBrief {...props} version={data.version} />
        )}
        {page === "Impact" && <Impact {...props} />}
        {page === "Settings" && (
          <Settings w={w} teachers={teachers} run={run} />
        )}
        {page === "Notices" && <Notices w={w} date={date} run={run} />}
        <Credit f={f} s={s} />
      </PlannerFrame>
      {planning && (
        <DayPlan {...{ w, f, date, run }} close={() => planDay(false)} />
      )}
      {item && <Editor {...{ w, item, close, run }} />}
      {upload && <Importer {...{ w, date, close, run }} />}
    </>
  );
}
