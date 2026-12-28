"use client";

import type { ComponentType, ReactNode } from "react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { cx } from "@/utils/cx";

export type SettingsSection<Id extends string> = {
  id: Id;
  label: string;
  icon: ComponentType<{
    className?: string;
    "aria-hidden"?: boolean | "true" | "false";
  }>;
};

export function SettingsModal<Id extends string>({
  isOpen,
  onClose,
  sections,
  selected,
  onSelect,
  children,
  footer,
}: {
  isOpen: boolean;
  onClose: () => void;
  sections: SettingsSection<Id>[];
  selected: Id;
  onSelect: (id: Id) => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Modal
      size="xl"
      aria-label="Settings"
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className="h-[614px] max-h-[calc(var(--visual-viewport-height)-2rem)] flex-row gap-0 py-0 sm:max-h-[calc(var(--visual-viewport-height)-3rem)]"
    >
      <nav
        aria-label="Settings sections"
        className="flex w-13 shrink-0 flex-col gap-1 overflow-y-auto border-e border-separator-border bg-background-secondary-default p-2 sm:w-48 sm:p-2.5 lg:w-60"
      >
        <span className="hidden px-2 py-2 text-body-medium text-text-secondary sm:block">
          Settings
        </span>
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={id === selected ? "page" : undefined}
            title={label}
            onClick={() => onSelect(id)}
            className={cx(
              "flex min-h-10 w-full items-center justify-center gap-2 rounded-2lg px-2 text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:justify-start",
              id === selected
                ? "bg-accent-50 text-accent-700"
                : "text-text-secondary hover:bg-background-secondary-hover",
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            <span className="hidden truncate text-body-medium sm:block">
              {label}
            </span>
          </button>
        ))}
      </nav>
      <div className={cx("flex min-w-0 flex-1 flex-col", !footer && "pb-4")}>
        <ModalHeader
          title={sections.find(({ id }) => id === selected)?.label}
          closeLabel="Close settings"
          className="border-b border-separator-border py-4 sm:px-8"
        />
        <ModalBody key={selected} className="min-w-0 sm:px-8">
          <div className="min-w-0 py-3">{children}</div>
        </ModalBody>
        {footer && (
          <ModalFooter className="mt-0 border-t border-separator-border py-3 sm:px-8">
            {footer}
          </ModalFooter>
        )}
      </div>
    </Modal>
  );
}
