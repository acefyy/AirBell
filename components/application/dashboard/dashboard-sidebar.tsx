"use client";
// BoardUI's flat sidebar, customized for a single AirBell school.
import { useInstallApp } from "@/components/AppInstall";
import {
  useState,
  useId,
  useRef,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  RiSearchLine,
  RiSideBarFill,
  RiLogoutBoxRLine,
  RiCloseLine,
  RiDownloadLine,
} from "@remixicon/react";
import { useTemplateCopy } from "@/components/foundations/template-copy/template-copy";
import {
  useScrollFade,
  ScrollFade,
} from "@/components/foundations/scroll-fade/scroll-fade";
import { Button } from "@/components/base/buttons/button";
import { RiSparkling2Line } from "@remixicon/react";
import { Kbd } from "@/components/base/kbd/kbd";
import { Avatar } from "@/components/base/avatar/avatar";
import { IconButton } from "@/components/base/buttons/icon-button";
import { Brand } from "@/components/Brand";
import { cx } from "@/utils/cx";
type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

/**
 * Collapsible text/badge slot: blurs + fades + shrinks away when the rail
 * closes, and blurs back in on expand. The icons/rows themselves stay pinned in
 * place, only these label/badge slots animate, so nothing jumps to center.
 */
function Collapsible({
  collapsed,
  children,
  className,
}: {
  collapsed: boolean;
  children: ReactNode;
  className?: string;
}) {
  const localize = useTemplateCopy();
  return localize(
    <span
      className={cx(
        "flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,filter] duration-300 ease-in-out",
        // Expanded, the cap is the row itself: a fixed cap (it was 160px)
        // clipped any label wider than it, "Components and Blocks" included.
        collapsed
          ? "max-w-0 opacity-0 blur-[3px]"
          : "max-w-full opacity-100 blur-0",
        className,
      )}
    >
      {children}
    </span>,
  );
}

function NavItem({
  icon: Icon,
  label,
  badge,
  isSelected = false,
  collapsed = false,

  onClick,
}: {
  icon: IconComponent;
  label: string;
  badge?: ReactNode;
  isSelected?: boolean;
  collapsed?: boolean;

  /** Action rows (e.g. Settings → modal) intercept the navigation. */
  onClick?: () => void;
}) {
  const localize = useTemplateCopy();
  return localize(
    <button
      type="button"
      onClick={
        onClick
          ? (event) => {
              event.preventDefault();
              onClick();
            }
          : undefined
      }
      aria-current={isSelected ? "page" : undefined}
      aria-label={label}
      aria-haspopup={label === "Settings" ? "dialog" : undefined}
      title={collapsed ? label : undefined}
      className={cx(
        "flex items-center justify-between overflow-hidden rounded-2lg p-2 min-h-10 focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        "transition-[width,background-color] duration-300 ease-in-out",
        collapsed ? "w-9" : "w-full",
        isSelected ? "bg-accent-100" : "hover:bg-background-secondary-hover",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon
          className={cx(
            "size-5 shrink-0",
            isSelected ? "text-accent-700" : "text-foreground-icon-secondary",
          )}
          aria-hidden
        />
        <Collapsible collapsed={collapsed}>
          <span
            className={cx(
              "text-body-medium whitespace-nowrap",
              isSelected ? "text-accent-700" : "text-text-secondary",
            )}
          >
            {label}
          </span>
        </Collapsible>
      </span>
      {badge && <Collapsible collapsed={collapsed}>{badge}</Collapsible>}
    </button>,
  );
}

function CollapseGlyph({ className }: { className?: string }) {
  // useId's punctuation is not safe inside url(#…).
  const filterId = `sidebar-emboss-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <>
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feOffset in="SourceAlpha" dy="1" result="lowered" />
          <feFlood
            style={{ floodColor: "var(--color-border-button-white)" }}
            result="light"
          />
          <feComposite
            in="light"
            in2="lowered"
            operator="in"
            result="highlight"
          />
          <feComposite
            in="SourceAlpha"
            in2="lowered"
            operator="out"
            result="rim"
          />
          <feFlood
            floodColor="var(--color-text-primary)"
            floodOpacity="0.08"
            result="dark"
          />
          <feComposite in="dark" in2="rim" operator="in" result="shade" />
          <feMerge>
            <feMergeNode in="highlight" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shade" />
          </feMerge>
        </filter>
      </svg>
      <RiSideBarFill
        className={className}
        style={{ filter: `url(#${filterId})` }}
        aria-hidden
      />
    </>
  );
}

export type SchoolLink = {
  label: string;
  icon: IconComponent;
  badge?: ReactNode;
  onClick: () => void;
};
type Props = {
  mobile?: boolean;
  onClose?: () => void;
  selected: string;
  items: SchoolLink[];
  ask: () => void;
  busy: boolean;
  activateSearch: () => void;
  school: string;
  role: string;
  account: string;
  demo: boolean;
  exit: () => void;
};
export function DashboardSidebar({
  mobile,
  onClose,
  selected,
  items,
  ask,
  busy,
  activateSearch,
  school,
  role,
  account,
  demo,
  exit,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const install = useInstallApp();
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const fade = useScrollFade();
  const flat = mobile;
  const fluid = mobile;
  const nav = (item: SchoolLink) => (
    <NavItem
      key={item.label}
      {...item}
      collapsed={collapsed}
      isSelected={selected === item.label}
    />
  );
  return (
    <aside
      className={cx(
        "flex h-full shrink-0 flex-col justify-between overflow-hidden",
        // 6px from the panel's outer edge to the tab row: the 1px border and
        // 5px of padding, or 6px of padding where there is no border.
        flat
          ? "bg-background-full p-1.5"
          : "rounded-3xl bg-background-secondary-default p-2",
        "transition-[width] duration-300 ease-in-out",
        // Collapsed rail keeps the 60px spec: those 6px and the content's own
        // 6px on each side leave an exactly 36px column, so the w-9 (36px)
        // icon items center.
        collapsed ? "w-[60px]" : fluid ? "w-full lg:w-60" : "w-60",
        "gap-3",
      )}
    >
      <div className="flex items-center justify-between gap-1 px-1.5 pt-2">
        {!collapsed && <Brand />}
        {mobile ? (
          <IconButton
            icon={RiCloseLine}
            aria-label="Close navigation"
            variant="ghost"
            onClick={onClose}
          />
        ) : (
          <button
            type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-foreground-icon-secondary hover:bg-background-tertiary-hover"
            onClick={() => setCollapsed(!collapsed)}
          >
            <CollapseGlyph
              className={cx(
                "size-5 transition-transform duration-300",
                !collapsed && "-scale-x-100",
              )}
            />
          </button>
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        <div
          onScroll={fade.onScroll}
          className="flex h-full flex-col gap-4 overflow-y-auto px-1.5 py-1 [scrollbar-width:none]"
        >
          <button
            ref={searchTriggerRef}
            type="button"
            aria-label="Quick Search"
            title={collapsed ? "Quick Search" : undefined}
            onClick={activateSearch}
            className={cx(
              "flex cursor-pointer items-center gap-2 p-2 hover:bg-background-tertiary-hover/55",
              "transition-[width,border-radius,background-color] duration-300 ease-in-out",
              collapsed
                ? "w-9 rounded-full bg-background-tertiary-default"
                : "w-full rounded-full bg-background-tertiary-default",
            )}
          >
            <span
              className={cx(
                "flex min-w-0 items-center gap-2",
                !collapsed && "flex-1",
              )}
            >
              <RiSearchLine
                className="size-5 shrink-0 text-foreground-icon-secondary"
                aria-hidden
              />
              <Collapsible collapsed={collapsed}>
                <span className="text-body-medium whitespace-nowrap text-text-secondary">
                  Quick Search
                </span>
              </Collapsible>
            </span>
            <Collapsible collapsed={collapsed}>
              <Kbd>Ctrl K</Kbd>
            </Collapsible>
          </button>
          <nav aria-label="Planner" className="flex flex-col gap-1">
            {!collapsed && (
              <span className="text-caption-1-medium text-text-tertiary px-2 pb-1">
                Planning
              </span>
            )}
            {items
              .filter((i) =>
                ["Overview", "Timetable", "Review"].includes(i.label),
              )
              .map(nav)}
            {!collapsed && (
              <span className="text-caption-1-medium text-text-tertiary px-2 pt-5 pb-1">
                School tools
              </span>
            )}
            {items
              .filter(
                (i) =>
                  !["Overview", "Timetable", "Review", "Settings"].includes(
                    i.label,
                  ),
              )
              .map(nav)}
          </nav>
          <div className="mt-auto flex flex-col gap-1">
            {!collapsed && (
              <div className="flex items-center gap-2 p-2 mb-1">
                <Avatar
                  initials={school
                    .split(/\s+/)
                    .map((v) => v[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                  size="sm"
                  color="blue"
                />
                <div className="min-w-0">
                  <p
                    className="truncate text-body-medium text-text-primary"
                    title={school}
                  >
                    {school}
                  </p>
                </div>
              </div>
            )}
            <nav aria-label="School">
              {items.filter((i) => i.label === "Settings").map(nav)}
              {install &&
                nav({
                  label: "Install AirBell",
                  icon: RiDownloadLine,
                  onClick: () => {
                    void install();
                  },
                })}
            </nav>
          </div>
        </div>
        <ScrollFade
          progress={fade.progress}
          surfaceClassName="from-background-secondary-default"
        />
      </div>
      <div className="border-t border-separator-border px-1.5 pt-3 pb-1.5">
        <Button
          variant="secondary"
          leadingIcon={RiSparkling2Line}
          iconOnly={collapsed}
          aria-label="Ask AirBell"
          title="Ask AirBell"
          aria-haspopup="dialog"
          disabled={busy}
          className="w-full [&_svg]:text-accent-600"
          onClick={ask}
        >
          {collapsed ? null : "Ask AirBell"}
        </Button>
      </div>
      {!demo && (
        <div className="p-1.5 border-t border-separator-border flex items-center gap-2 pt-3">
          {!collapsed && (
            <>
              <Avatar size="sm" initials={account.slice(0, 2).toUpperCase()} />
              <div className="min-w-0 flex-1">
                <div
                  title={account}
                  className="text-body-medium text-text-primary truncate"
                >
                  <bdi>{account}</bdi>
                </div>
                <div className="text-caption-1-regular text-text-secondary">
                  {role === "admin" ? "Administrator" : "Teacher"}
                </div>
              </div>
            </>
          )}
          <IconButton
            variant="ghost"
            icon={RiLogoutBoxRLine}
            title="Sign out"
            aria-label="Sign out"
            onClick={exit}
          />
        </div>
      )}
    </aside>
  );
}
