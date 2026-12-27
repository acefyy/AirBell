"use client";
import Image from "next/image";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
// Adapted from shadcn/ui New York Button, see shadcn-LICENSE.md
const variants = cva("btn", {
  variants: {
    variant: {
      primary: "primary",
      outline: "outlineBtn",
      ghost: "ghost",
      danger: "danger",
    },
  },
  defaultVariants: { variant: "outline" },
});
export function Button({
  variant = "outline",
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      type={asChild ? undefined : "button"}
      className={variants({ variant, className })}
      {...props}
    />
  );
}
export function Brand() {
  return (
    <Link href="/" className="brand">
      <Image
        src="/mark.svg"
        alt="AirBell"
        width={144}
        height={40}
        unoptimized
        loading="eager"
      />
    </Link>
  );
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
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content className="modal" aria-describedby={undefined}>
          <div className="row spread">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}
