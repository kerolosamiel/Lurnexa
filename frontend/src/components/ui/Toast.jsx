"use client";

import { Toast as ToastPrimitive } from "radix-ui";
import Button from "./Button";

const variants = {
  success: "border-s-accent",
  error: "border-s-destructive",
  warning: "border-s-muted-foreground",
  info: "border-s-primary",
};

export default function Toast({
  action,
  className = "",
  defaultOpen = true,
  description,
  duration,
  onOpenChange,
  open,
  title,
  variant = "info",
}) {
  const timeout =
    Number.isFinite(duration) && duration > 0 ? duration : Infinity;

  return (
    <ToastPrimitive.Provider duration={timeout}>
      <ToastPrimitive.Root
        defaultOpen={defaultOpen}
        open={open}
        onOpenChange={onOpenChange}
        type={variant === "error" ? "foreground" : "background"}
        className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-12px rounded-md border border-s-4 border-border bg-background p-16px text-foreground shadow-md ${variants[variant]} ${className}`}
      >
        <div className="grid gap-4px wrap-anywhere">
          <ToastPrimitive.Title className="text-16px font-semibold text-primary">
            {title}
          </ToastPrimitive.Title>
          {description != null && (
            <ToastPrimitive.Description className="text-14px">
              {description}
            </ToastPrimitive.Description>
          )}
        </div>
        <ToastPrimitive.Close asChild>
          <Button variant="ghost" size="sm" aria-label="Dismiss notification">
            <span aria-hidden="true">×</span>
          </Button>
        </ToastPrimitive.Close>
        {action && (
          <div className="col-span-full">
            <ToastPrimitive.Action
              altText={action.altText ?? action.label}
              asChild
            >
              <Button variant="outline" size="sm" onClick={action.onClick}>
                {action.label}
              </Button>
            </ToastPrimitive.Action>
          </div>
        )}
      </ToastPrimitive.Root>
      <ToastPrimitive.Viewport className="grid max-w-[48rem] list-none gap-8px rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
    </ToastPrimitive.Provider>
  );
}
