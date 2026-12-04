"use client";

import { Dialog } from "radix-ui";
import { useRef } from "react";

export default function Modal({
  children,
  className = "",
  description,
  onClose,
  open = false,
  returnFocusRef,
  title = "Dialog",
}) {
  const previousFocus = useRef(null);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => !nextOpen && onClose()}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-primary/50" />
        <Dialog.Content
          aria-modal="true"
          {...(description == null ? { "aria-describedby": undefined } : {})}
          onOpenAutoFocus={() => {
            previousFocus.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = returnFocusRef?.current ?? previousFocus.current;
            if (target instanceof HTMLElement && target.isConnected) {
              target.focus();
            }
          }}
          className={`fixed inset-x-16px top-1/2 z-50 mx-auto grid max-h-[calc(100dvh-3.2rem)] max-w-[56rem] -translate-y-1/2 gap-16px overflow-y-auto rounded-lg border border-border bg-background p-16px text-foreground shadow-lg sm:p-24px ${className}`}
        >
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-12px">
            <div className="grid gap-4px">
              <Dialog.Title className="text-24px font-semibold text-primary">
                {title}
              </Dialog.Title>
              {description != null && (
                <Dialog.Description className="text-14px">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              type="button"
              aria-label="Close dialog"
              className="grid size-32px place-items-center rounded-md text-24px leading-none text-primary hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span aria-hidden="true">×</span>
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
