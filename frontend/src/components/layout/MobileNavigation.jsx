"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import styles from "./MobileNavigation.module.css";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const iconButton = `inline-grid size-32px shrink-0 place-items-center rounded-md text-primary hover:bg-card ${focus}`;

export function CategoryNavigation({
  activeCategoryHref,
  categories,
  inDrawer = false,
  onNavigate,
}) {
  return (
    <nav
      aria-label="Product categories"
      className={inDrawer ? "min-w-0" : "hidden min-w-0 lg:block"}
    >
      <ul
        className={
          inDrawer ? "grid gap-8px" : "grid grid-cols-2 gap-4px sm:grid-cols-4"
        }
      >
        {categories.map(({ href, label }) => (
          <li key={href} className="min-w-0">
            <Link
              href={href}
              onNavigate={onNavigate}
              aria-current={href === activeCategoryHref ? "page" : undefined}
              className={`grid h-full rounded-md text-14px font-semibold wrap-anywhere text-primary hover:bg-card aria-[current=page]:bg-card aria-[current=page]:underline ${inDrawer ? "min-h-48px content-center px-12px py-8px" : "min-h-32px place-items-center px-8px py-4px text-center"} ${focus}`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function MobileNavigation({ activeCategoryHref, categories }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };

    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        type="button"
        aria-label="Open product navigation"
        className={`${iconButton} lg:hidden`}
      >
        <Menu aria-hidden="true" className="size-20px" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-primary/50 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          aria-modal="true"
          className={`${styles.drawer} fixed inset-y-0 start-0 z-50 flex w-5/6 max-w-[32rem] flex-col gap-16px overflow-y-auto overscroll-contain bg-background p-16px text-foreground shadow-lg sm:p-24px lg:hidden`}
        >
          <div className="flex items-center justify-between gap-12px border-b border-border pb-12px">
            <Dialog.Title className="text-24px font-semibold text-primary">
              Shop by category
            </Dialog.Title>
            <Dialog.Close
              type="button"
              aria-label="Close product navigation"
              className={iconButton}
            >
              <X aria-hidden="true" className="size-20px" />
            </Dialog.Close>
          </div>
          <CategoryNavigation
            activeCategoryHref={activeCategoryHref}
            categories={categories}
            inDrawer
            onNavigate={() => setOpen(false)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
