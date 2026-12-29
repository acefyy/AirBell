"use client";
import { useState, type ReactNode } from "react";
import {
  RiLayoutGridLine,
  RiCalendar2Line,
  RiListCheck3,
  RiShieldCheckLine,
  RiFileList3Line,
  RiMegaphoneLine,
  RiBarChartBoxLine,
  RiSettings3Line,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiRefreshLine,
  RiAddLine,
  RiUpload2Line,
  RiMenuLine,
  RiMapPinLine,
  RiTimeLine,
} from "@remixicon/react";
import { parseDate } from "@internationalized/date";
import {
  DashboardSidebar,
  type SchoolLink,
} from "@/components/application/dashboard/dashboard-sidebar";
import { Drawer } from "@/components/base/drawer/drawer";
import { Button } from "@/components/base/buttons/button";
import { IconButton } from "@/components/base/buttons/icon-button";
import { Chip } from "@/components/base/badges/chip";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import {
  CommandPalette,
  CommandPaletteSection,
  CommandPaletteItem,
} from "@/components/base/command-palette/command-palette";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { day, on, today, type Workspace, type Activity } from "@/lib/model";
import { stepCalendarDate, type CalendarView } from "@/lib/calendar";
const nav = [
  ["Overview", RiLayoutGridLine],
  ["Timetable", RiCalendar2Line],
  ["Review", RiListCheck3],
  ["Prevention", RiShieldCheckLine],
  ["Daily brief", RiFileList3Line],
  ["Notices", RiMegaphoneLine],
  ["Impact", RiBarChartBoxLine],
] as const;
export type Page = (typeof nav)[number][0];
const calendarViews = {
  month: "Month",
  week: "Week",
  day: "Day",
} satisfies Record<CalendarView, string>;

type FrameProps = {
  w: Workspace;
  account: string;
  role: string;
  date: string;
  page: Page;
  count: number;
  calendarView: CalendarView;
  busy: boolean;
  go: (d: string) => void;
  navigate: (p: Page) => void;
  openSettings: () => void;
  changeCalendarView: (view: CalendarView) => void;
  exit: () => void;
  refresh: () => void;
  add: () => void;
  upload: () => void;
  edit: (a: Activity) => void;
  children: ReactNode;
};
export function PlannerFrame({
  w,
  account,
  role,
  date,
  page,
  count,
  calendarView,
  busy,
  go,
  navigate,
  openSettings,
  changeCalendarView,
  exit,
  refresh,
  add,
  upload,
  edit,
  children,
}: FrameProps) {
  const [menu, toggle] = useState(false);
  const [search, openSearch] = useState(false);
  const calendar = page === "Timetable";
  const dateStep = calendar ? calendarView : "day";
  const move = (direction: -1 | 1) =>
    go(stepCalendarDate(date, dateStep, direction));
  const now = today(w.school, w.demo);
  const items: SchoolLink[] = nav
    .filter(([name]) => role === "admin" || name !== "Notices")
    .map(([label, icon]) => ({
      label,
      icon,
      onClick: () => {
        toggle(false);
        navigate(label);
      },
      badge:
        label === "Review" && count > 0 ? (
          <Chip
            color={page === "Review" ? "neutral" : "orange"}
            variant="subtle"
          >
            {count}
          </Chip>
        ) : null,
    }));
  if (role === "admin") {
    items.push({
      label: "Settings",
      icon: RiSettings3Line,
      badge: null,
      onClick: () => {
        toggle(false);
        openSettings();
      },
    });
  }
  const sidebar = {
    items,
    selected: page,
    school: w.school.name,
    role,
    account: account || "Demo administrator",
    demo: w.demo,
    exit,
    activateSearch: () => {
      toggle(false);
      openSearch(true);
    },
  };
  const events = on(w.items, date);
  return (
    <div className="bg-background-full min-h-dvh flex p-3 gap-6 sm:p-4 xl:gap-8">
      <div className="sticky top-4 hidden h-[calc(100dvh-2rem)] shrink-0 lg:block print:hidden">
        <DashboardSidebar {...sidebar} />
      </div>
      <Drawer
        placement="start"
        size="sm"
        isOpen={menu}
        onOpenChange={toggle}
        aria-label="Menu"
      >
        <DashboardSidebar mobile onClose={() => toggle(false)} {...sidebar} />
      </Drawer>
      <CommandPalette
        isOpen={search}
        onOpenChange={openSearch}
        placeholder="Search pages and activities"
        onAction={(key) => {
          const link = items.find((item) => item.label === key);
          if (link) link.onClick();
          else {
            const event = events.find((a) => a.id === key);
            if (event) edit(event);
          }
        }}
      >
        <CommandPaletteSection title="Workspace">
          {items.map(({ label, icon }) => (
            <CommandPaletteItem
              key={label}
              id={label}
              textValue={label}
              icon={icon}
            >
              {label}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
        {events.length > 0 && (
          <CommandPaletteSection title={day(date).toFormat("cccc, d LLL")}>
            {events.map((a) => (
              <CommandPaletteItem
                key={a.id}
                id={a.id}
                textValue={a.name}
                description={a.start + " · " + a.type}
                icon={RiTimeLine}
              >
                {a.name}
              </CommandPaletteItem>
            ))}
          </CommandPaletteSection>
        )}
      </CommandPalette>
      <main className="workspace mx-auto min-w-0 flex-1 max-w-screen-2xl flex flex-col gap-4 sm:gap-5 lg:pe-2 xl:pe-4 pb-6">
        <header className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 min-w-0">
            <div className="lg:hidden">
              <IconButton
                aria-label="Menu"
                icon={RiMenuLine}
                variant="secondary"
                onClick={() => toggle(true)}
              />
            </div>
            <h1 className="text-title-2-medium sm:text-title-1-medium">
              {page}
            </h1>
          </div>
          <div className="flex gap-2 items-center min-w-0">
            <span className="hidden sm:flex items-center min-w-0 gap-1 text-body-medium text-text-secondary">
              <RiMapPinLine className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{w.school.city}</span>
            </span>
            {w.demo && (
              <Chip variant="subtle" color="blue">
                <span className="hidden min-[360px]:inline">
                  Fictional demo
                </span>
                <span className="min-[360px]:hidden">Demo</span>
              </Chip>
            )}
            <IconButton
              icon={RiRefreshLine}
              variant="secondary"
              aria-label="Refresh forecast and schedule"
              title="Refresh forecast and schedule"
              disabled={busy}
              onClick={refresh}
            />
          </div>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 items-center">
            <IconButton
              aria-label="Previous"
              icon={RiArrowLeftSLine}
              variant="secondary"
              title={`Previous ${dateStep}`}
              onClick={() => move(-1)}
            />
            <DatePicker
              aria-label="Selected date"
              value={parseDate(date)}
              onChange={(d) => {
                if (d) go(d.toString());
              }}
            />
            <IconButton
              aria-label="Next"
              icon={RiArrowRightSLine}
              variant="secondary"
              title={`Next ${dateStep}`}
              onClick={() => move(1)}
            />
            {date !== now && (
              <Button variant="ghost" onClick={() => go(now)}>
                {w.demo ? "Demo day" : "Today"}
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {calendar && (
              <>
                <SegmentedControl
                  aria-label="Timetable view"
                  selectedKeys={[calendarView]}
                  onSelectionChange={(keys) => {
                    const key = [...keys][0];
                    if (key && Object.hasOwn(calendarViews, key))
                      changeCalendarView(key as CalendarView);
                  }}
                >
                  {Object.entries(calendarViews).map(([id, label]) => (
                    <SegmentedControlItem key={id} id={id}>
                      {label}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
                <Button
                  variant="secondary"
                  leadingIcon={RiUpload2Line}
                  onClick={upload}
                >
                  Import CSV
                </Button>
              </>
            )}
            {(calendar || page === "Overview") && (
              <Button leadingIcon={RiAddLine} onClick={add}>
                Add activity
              </Button>
            )}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
