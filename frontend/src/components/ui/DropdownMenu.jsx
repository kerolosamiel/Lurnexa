"use client";

import { DropdownMenu as Menu } from "radix-ui";

export default function DropdownMenu({
  align = "start",
  className = "",
  disabled = false,
  items = [],
  label = "Actions",
  triggerLabel,
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        type="button"
        disabled={disabled}
        aria-label={triggerLabel}
        className="inline-flex min-h-32px max-w-full items-center gap-8px rounded-md border border-primary bg-background px-12px py-4px text-14px font-semibold text-primary enabled:hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-muted"
      >
        {label}
        <span aria-hidden="true">▾</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align={align}
          collisionPadding={8}
          sideOffset={4}
          loop
          className={`z-50 grid max-h-(--radix-dropdown-menu-content-available-height) min-w-0 max-w-[min(24rem,var(--radix-dropdown-menu-content-available-width))] gap-2px overflow-y-auto rounded-md border border-border bg-popover p-4px text-popover-foreground shadow-md ${className}`}
        >
          {items.map(
            ({ id, label: itemLabel, disabled: itemDisabled, onSelect }) => (
              <Menu.Item
                key={id}
                disabled={itemDisabled}
                onSelect={onSelect}
                className="flex min-h-32px cursor-pointer items-center rounded-sm px-12px py-4px text-14px wrap-anywhere outline-none data-disabled:cursor-not-allowed data-disabled:text-foreground/75 data-highlighted:bg-primary data-highlighted:text-primary-foreground"
              >
                {itemLabel}
              </Menu.Item>
            ),
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
