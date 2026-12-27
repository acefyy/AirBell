"use client";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  ListChecks,
  Megaphone,
  ChartNoAxesColumn,
  Settings2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  LogOut,
  Plus,
  Upload,
  ArrowRight,
  Menu,
  X,
} from "lucide-react";
import { Brand, Button } from "@/components/ui";
import { Account } from "@/components/Account";
import { Settings, Editor, Importer } from "@/components/Forms";
import { Agenda, Week, Review, Impact, pending } from "@/components/Schedule";
import { ForecastChart, Credit } from "@/components/Forecast";
import { Notices } from "@/components/Notices";
import {
  day,
  shift,
  today,
  empty,
  type Activity,
  type Workspace,
  type Forecast,
} from "@/lib/model";
const nav = [
  ["Overview", LayoutDashboard],
  ["Timetable", CalendarDays],
  ["Review", ListChecks],
  ["Notices", Megaphone],
  ["Impact", ChartNoAxesColumn],
  ["Settings", Settings2],
] as const;
type Page = (typeof nav)[number][0];
type Data = {
  w?: Workspace;
  f: Forecast;
  role: string;
  version: number;
  email: string;
  account: string;
  teachers: { name: string; id: string }[];
};
async function request(payload: Record<string, unknown>) {
  const r = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (r.status === 401) return null;
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result as Data;
}
export default function Planner() {
  const [data, set] = useState<Data | null>(),
    [error, fail] = useState(""),
    [date, go] = useState(""),
    [page, show] = useState<Page>("Overview"),
    [item, edit] = useState<Activity>(),
    [upload, importing] = useState(false),
    [busy, wait] = useState(false),
    [menu, toggle] = useState(false),
    [weekly, week] = useState(true);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const demo = new URLSearchParams(location.search).has("demo");
    const signup = new URLSearchParams(location.search).has("signup");
    const open = async () => {
      if (signup) await request({ op: "exit" });
      return request({ op: demo ? "demo" : "read" });
    };
    open()
      .then((d) => {
        if (d?.w) go(today(d.w.school, d.w.demo));
        if (demo) history.replaceState(null, "", "/planner");
        set(d);
      })
      .catch((e) => fail(e.message));
  }, []);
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
    location.replace(new URL("/", location.origin));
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
          "Opening planner…"
        )}
      </div>
    );
  if (!data) return <Account signup={location.search.includes("signup")} />;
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
  const s = w.school,
    now = today(s, w.demo);
  function navigate(p: Page) {
    show(p);
    toggle(false);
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
  };
  const count = pending(w, f, date).length;
  const next = Array.from({ length: 6 }, (_, i) => shift(date, i + 1)).filter(
    (d) => pending(w, f, d).length,
  );
  const calendar = page === "Timetable";
  const step = () =>
    calendar && weekly && matchMedia("(min-width: 901px)").matches ? 7 : 1;
  return (
    <div className="shell">
      {alert}
      {busy && (
        <div role="status" className="saving">
          Saving…
        </div>
      )}
      <aside className={menu ? "opened" : ""}>
        <Brand />
        <div className="identity">
          <b>{s.name}</b>
          <small>
            {s.city} · {role}
          </small>
        </div>
        <nav>
          {nav.map(([name, Icon]) =>
            role === "teacher" &&
            (name === "Settings" || name === "Notices") ? null : (
              <button
                key={name}
                className={name === page ? "active" : ""}
                onClick={() => navigate(name)}
              >
                <Icon />
                {name}
                {name === "Review" && !!count && <b>{count}</b>}
              </button>
            ),
          )}
        </nav>
        <div className="mt-auto">
          <small>{data.email}</small>
          <Button variant="ghost" onClick={exit}>
            <LogOut />
            {w.demo ? "Exit demo" : "Sign out"}
          </Button>
        </div>
      </aside>
      <main className="workspace">
        <header className="row spread">
          <div className="row">
            <Button
              className="hamburger"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </Button>
            <h1>{page}</h1>
          </div>
          <div className="row">
            {w.demo && <span className="demo">Fictional demo</span>}
            <Button
              aria-label="Refresh forecast and schedule"
              onClick={() => run({ op: "read" })}
            >
              <RefreshCw />
            </Button>
          </div>
        </header>
        <div className="content">
          {!["Settings", "Notices"].includes(page) && (
            <div className="row spread wrap">
              <div className="row wrap">
                <Button
                  aria-label="Previous"
                  onClick={() => go(shift(date, -step()))}
                >
                  <ChevronLeft />
                </Button>
                <input
                  aria-label="Selected date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    if (e.target.value) go(e.target.value);
                  }}
                />
                <Button
                  aria-label="Next"
                  onClick={() => go(shift(date, step()))}
                >
                  <ChevronRight />
                </Button>
                <Button onClick={() => go(now)}>
                  {w.demo ? "Demo day" : "Today"}
                </Button>
              </div>
              <div className="row wrap">
                {calendar && (
                  <>
                    <Button className="switch" onClick={() => week(!weekly)}>
                      {weekly ? "Day view" : "Week view"}
                    </Button>
                    <Button onClick={() => importing(true)}>
                      <Upload />
                      Import CSV
                    </Button>
                  </>
                )}
                {(calendar || page === "Overview") && (
                  <Button variant="primary" onClick={() => edit(empty(date))}>
                    <Plus />
                    Add activity
                  </Button>
                )}
              </div>
            </div>
          )}
          {!f.hours.length && (
            <p className="error">
              Forecast unavailable. Outdoor conditions are unknown.
            </p>
          )}
          {s.restriction && (
            <p className="error">Local restriction · {s.restriction}</p>
          )}
          {page === "Overview" && (
            <>
              <div className="callout row spread wrap">
                <div>
                  <h2>{day(date).toFormat("cccc, d LLLL")}</h2>
                  <p>
                    {count === 1
                      ? "One outdoor activity needs staff review."
                      : count
                        ? count + " outdoor activities need staff review."
                        : "No pending outdoor reviews."}
                  </p>
                </div>
                <Button onClick={() => review(date)}>
                  Review schedule <ArrowRight />
                </Button>
              </div>
              <ForecastChart {...{ f, s, date }} />
              <div className="split">
                <Agenda {...props} outside />
                <section className="panel">
                  <h2>Upcoming reviews</h2>
                  {next.length ? (
                    next.map((d) => (
                      <button
                        key={d}
                        className="line row spread"
                        onClick={() => review(d)}
                      >
                        {day(d).toFormat("ccc, d LLL")}
                        <b>{pending(w, f, d).length} activities</b>
                        <ArrowRight />
                      </button>
                    ))
                  ) : (
                    <p>None in the next six days.</p>
                  )}
                </section>
              </div>
            </>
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
          {page === "Impact" && <Impact {...props} />}
          {page === "Settings" && (
            <Settings w={w} teachers={teachers} run={run} />
          )}
          {page === "Notices" && <Notices w={w} run={run} />}
          <Credit f={f} s={s} />
        </div>
      </main>
      {item && <Editor {...{ w, item, close, run }} />}
      {upload && <Importer {...{ w, date, close, run }} />}
    </div>
  );
}
