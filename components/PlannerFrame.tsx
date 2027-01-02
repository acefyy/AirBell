"use client";
import { cx } from "@/utils/cx";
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
  RiNotification3Line,
  RiLogoutBoxRLine,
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
import { Modal, ModalBody, ModalHeader } from "@/components/base/modal/modal";
import {
  NotificationCenter,
  type NotificationCenterItem,
} from "@/components/application/notification-center/notification-center";
const nav = [
  ["Overview", RiLayoutGridLine],
  ["Timetable", RiCalendar2Line],
  ["Review", RiListCheck3],
  ["Daily brief", RiFileList3Line],
  ["Notices", RiMegaphoneLine],
  ["Prevention", RiShieldCheckLine],
  ["Impact", RiBarChartBoxLine],
] as const;
export type Page = (typeof nav)[number][0];
const calendarViews = {
  day: "Day",
  week: "Week",
  month: "Month",
} satisfies Record<CalendarView, string>;

type FrameProps = {
  w: Workspace;
  account: string;
  role: string;
  date: string;
  page: Page;
  count: number;
  notifications: (NotificationCenterItem & { open: () => void })[];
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
  copilot: () => void;
  edit: (a: Activity) => void;
  filter: ReactNode;
  children: ReactNode;
};
export function PlannerFrame({
  w,
  account,
  role,
  date,
  page,
  count,
  notifications,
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
  copilot,
  edit,
  filter,
  children,
}: FrameProps) {
  const [menu, toggle] = useState(false);
  const [inbox, setInbox] = useState(false);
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
          <Chip color="neutral" variant="subtle">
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
    account: account || w.school.name,
    demo: w.demo,
    ask: () => {
      toggle(false);
      copilot();
    },
    busy,
    exit,
    activateSearch: () => {
      toggle(false);
      openSearch(true);
    },
  };
  const events = on(w.items, date);
  const overview = page === "Overview";
  const datePicker = (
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
        <Button variant="secondary" onClick={() => go(now)}>
          {w.demo ? "Reset date" : "Today"}
        </Button>
      )}
    </div>
  );
  return (
    <div className="bg-background-full min-h-dvh print:min-h-0">
      {w.demo && (
        <div
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-separator-border bg-accent-50 px-3 py-1.5 sm:px-6 print:hidden"
          aria-label="Demo workspace"
          role="region"
        >
          <p className="min-w-0 flex-1 text-body-2-regular text-text-secondary">
            <strong className="text-body-2-medium text-text-primary">
              Demo mode
            </strong>
            {" · "}Sample <span className="hidden sm:inline">school and </span>
            forecast
          </p>
          <Button
            variant="ghost"
            size="small"
            trailingIcon={RiLogoutBoxRLine}
            disabled={busy}
            onClick={exit}
          >
            Exit demo
          </Button>
        </div>
      )}
      <div className="flex gap-4 p-3 sm:p-4 xl:gap-6">
        <Modal size="md" isOpen={inbox} onOpenChange={setInbox} isDismissable>
          <ModalHeader title="Notifications" />
          <ModalBody>
            <NotificationCenter
              compact
              title="Workspace alerts"
              className="max-w-none border-0 shadow-none"
              notifications={notifications}
              emptyMessage="Nothing needs attention."
              onAction={(id) => {
                setInbox(false);
                notifications.find((item) => item.id === id)?.open();
              }}
            />
          </ModalBody>
        </Modal>
        <div
          className={cx(
            "sticky top-4 hidden shrink-0 lg:block print:hidden",
            w.demo ? "h-[calc(100dvh-5rem)]" : "h-[calc(100dvh-2rem)]",
          )}
        >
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
        <main
          className={cx(
            "workspace mx-auto min-w-0 flex-1 flex flex-col gap-4 sm:gap-5 pb-6",
            calendar ? "max-w-screen-xl" : "max-w-5xl sm:px-3 xl:px-6",
          )}
        >
          <header className="flex flex-wrap items-center justify-between gap-2 py-1 print:hidden">
            <div className="flex items-center gap-2 min-w-0">
              <div className="lg:hidden">
                <IconButton
                  aria-label="Menu"
                  icon={RiMenuLine}
                  variant="secondary"
                  onClick={() => toggle(true)}
                />
              </div>
              {overview ? (
                <span className="text-title-3-semibold sm:hidden">
                  Overview
                </span>
              ) : (
                <h1 className="text-title-2-medium sm:text-title-1-medium">
                  {page}
                </h1>
              )}
            </div>
            {overview && (
              <div className="order-last w-full sm:order-none sm:me-auto sm:w-auto">
                {datePicker}
              </div>
            )}
            <div className="flex gap-2 items-center min-w-0">
              <span className="hidden sm:flex items-center min-w-0 gap-1 text-body-medium text-text-secondary">
                <RiMapPinLine className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{w.school.city}</span>
              </span>
              <div className="relative">
                <IconButton
                  icon={RiNotification3Line}
                  variant="ghost"
                  aria-label="Notifications"
                  title="Notifications"
                  aria-haspopup="dialog"
                  onClick={() => setInbox(true)}
                />
                {notifications.length > 0 && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute end-1 top-1 size-2 rounded-full border border-background-full bg-accent-600"
                  />
                )}
              </div>
              <IconButton
                icon={RiRefreshLine}
                variant="ghost"
                aria-label="Refresh forecast and schedule"
                title="Refresh forecast and schedule"
                disabled={busy}
                onClick={refresh}
              />
            </div>
          </header>
          {!overview && (
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
              {datePicker}
              {calendar && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    leadingIcon={RiUpload2Line}
                    onClick={upload}
                  >
                    Import CSV
                  </Button>
                  <Button leadingIcon={RiAddLine} onClick={add}>
                    Add activity
                  </Button>
                </div>
              )}
            </div>
          )}
          {calendar && (
            <div className="row spread wrap">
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
              {filter}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
