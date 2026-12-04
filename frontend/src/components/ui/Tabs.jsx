"use client";

import { Tabs as TabsPrimitive } from "radix-ui";

export default function Tabs({
  activationMode = "automatic",
  className = "",
  defaultValue,
  dir,
  label,
  onValueChange,
  tabs = [],
  value,
}) {
  return (
    <TabsPrimitive.Root
      activationMode={activationMode}
      defaultValue={defaultValue ?? tabs.find((tab) => !tab.disabled)?.value}
      dir={dir}
      onValueChange={onValueChange}
      value={value}
      className={`grid min-w-0 gap-12px ${className}`}
    >
      <TabsPrimitive.List
        aria-label={label}
        className="flex flex-wrap gap-4px border-b border-border pb-4px"
      >
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            disabled={tab.disabled}
            value={tab.value}
            className="min-h-32px max-w-full rounded-md border border-transparent px-12px py-4px text-14px font-semibold wrap-anywhere text-primary enabled:hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:text-foreground/75 data-[state=active]:border-primary data-[state=active]:bg-card"
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content
          key={tab.value}
          value={tab.value}
          className="min-w-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {tab.panel}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
