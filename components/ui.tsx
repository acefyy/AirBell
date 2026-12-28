"use client";
import {
  Button as BoardButton,
  type ButtonProps,
} from "@/components/base/buttons/button";
import {
  Modal as BoardModal,
  ModalHeader,
  ModalBody,
} from "@/components/base/modal/modal";
import { InputBase, type InputBaseProps } from "@/components/base/input/input";
export { Brand } from "./Brand";

export function Button({ variant = "secondary", ...props }: ButtonProps) {
  return <BoardButton variant={variant} {...props} />;
}

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <BoardModal
      size="lg"
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
      isDismissable
    >
      <ModalHeader title={title} />
      <ModalBody>
        <div className="flex min-w-0 flex-col gap-4">{children}</div>
      </ModalBody>
    </BoardModal>
  );
}

export function Field({ label, ...props }: { label: string } & InputBaseProps) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-body-medium text-text-primary">
      {label}
      <InputBase aria-label={label} {...props} />
    </label>
  );
}
