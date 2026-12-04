"use client";

import { Heart, Search, ShoppingCart, UserRound, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import DropdownMenu from "../ui/DropdownMenu";
import MobileNavigation, { CategoryNavigation } from "./MobileNavigation";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const iconButton = `inline-grid size-32px shrink-0 place-items-center rounded-md text-primary enabled:hover:bg-card disabled:cursor-not-allowed disabled:text-foreground/75 ${focus}`;

const accountItems = {
  visitor: [
    ["signIn", "Sign in"],
    ["register", "Register"],
  ],
  customer: [
    ["account", "My Account"],
    ["orders", "My Orders"],
    ["wishlist", "Wishlist"],
    ["signOut", "Sign Out"],
  ],
  staff: [
    ["dashboard", "Dashboard"],
    ["profile", "Profile"],
    ["adminPanel", "Admin Panel"],
    ["signOut", "Sign Out"],
  ],
};

function AccountMenu({ accountType, links, onSignOut, signOutPending }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [failedAccountType, setFailedAccountType] = useState(null);
  const accountGeneration = useRef(0);
  useLayoutEffect(() => {
    accountGeneration.current += 1;
    // Clear the previous account's error without remounting the menu trigger.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFailedAccountType(null);
  }, [accountType]);
  const busy = signingOut || signOutPending;

  const signOut = useCallback(async () => {
    if (busy) return;
    const generation = accountGeneration.current;
    setSigningOut(true);
    setFailedAccountType(null);
    try {
      await onSignOut();
    } catch {
      if (generation === accountGeneration.current) {
        setFailedAccountType(accountType);
      }
    } finally {
      setSigningOut(false);
    }
  }, [accountType, busy, onSignOut]);

  const variant = Object.hasOwn(accountItems, accountType)
    ? accountType
    : "visitor";
  const navigationItems = [];
  for (const [id, label] of accountItems[variant]) {
    if (id === "signOut") continue;
    const href = links[id];
    if (
      id === "adminPanel" &&
      (!Object.hasOwn(links, id) ||
        typeof href !== "string" ||
        !href.startsWith("/") ||
        href.startsWith("//") ||
        /[\\\s]/.test(href))
    ) {
      continue;
    }
    navigationItems.push({
      id,
      label,
      disabled: !href,
      onSelect: href ? () => router.push(href) : undefined,
    });
  }
  const items =
    variant === "visitor"
      ? navigationItems
      : [
          ...navigationItems,
          {
            id: "signOut",
            label: busy ? "Signing out…" : "Sign Out",
            disabled: !onSignOut || busy,
            onSelect: onSignOut && !busy ? signOut : undefined,
          },
        ];

  return (
    <div className="relative">
      <DropdownMenu
        align="end"
        items={items}
        label={<UserRound aria-hidden="true" className="size-16px" />}
        triggerLabel="Account menu"
      />
      <span role="status" className="sr-only">
        {busy ? "Signing out…" : ""}
      </span>
      {failedAccountType === accountType && (
        <p
          role="alert"
          className="absolute end-0 top-full z-10 mt-4px w-max max-w-[20rem] rounded-md border border-border bg-background p-8px text-14px text-destructive shadow-sm"
        >
          Couldn’t sign you out. Please try again.
        </p>
      )}
    </div>
  );
}

function HeaderAction({ Icon, count, href, label, onClick }) {
  const accessibleLabel =
    count == null
      ? label
      : `${label}, ${count} ${count === 1 ? "item" : "items"}`;
  const children = (
    <>
      <Icon aria-hidden="true" className="size-20px" />
      {count != null && (
        <span
          aria-hidden="true"
          className="absolute -inset-be-2px -inset-e-4px min-w-16px rounded-full bg-accent px-4px text-center text-10px leading-tight font-semibold text-accent-foreground"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </>
  );
  const className = `relative ${iconButton} hover:bg-card`;

  return href ? (
    <Link
      href={href}
      onClick={onClick}
      aria-label={accessibleLabel}
      className={className}
    >
      {children}
    </Link>
  ) : (
    <button
      type="button"
      aria-label={accessibleLabel}
      className={className}
      disabled={!onClick}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function HeaderSearch({ defaultValue, onSearch, onSearchChange, value }) {
  const [query, setQuery] = useState(defaultValue);
  const input = useRef(null);
  const currentQuery = value ?? query;

  function change(next) {
    if (value === undefined) setQuery(next);
    onSearchChange?.(next);
  }

  return (
    <form
      role="search"
      aria-label="Product search"
      className="flex min-w-0 items-center gap-4px rounded-md border border-muted-foreground bg-background p-4px"
      onSubmit={(event) => {
        event.preventDefault();
        const term = currentQuery.trim();
        if (term) onSearch?.(term);
      }}
    >
      <input
        ref={input}
        type="search"
        name="q"
        aria-label="Search products"
        placeholder="Search products"
        value={currentQuery}
        onChange={(event) => change(event.target.value)}
        className={`h-32px min-w-0 flex-1 rounded-sm px-8px text-16px text-foreground placeholder:text-foreground/75 [&::-webkit-search-cancel-button]:hidden ${focus}`}
      />
      {currentQuery && (
        <button
          type="button"
          aria-label="Clear search"
          className={iconButton}
          onClick={() => {
            change("");
            input.current?.focus();
          }}
        >
          <X aria-hidden="true" className="size-16px" />
        </button>
      )}
      <button
        type="submit"
        aria-label="Submit search"
        className={iconButton}
        disabled={!onSearch || !currentQuery.trim()}
      >
        <Search aria-hidden="true" className="size-20px" />
      </button>
    </form>
  );
}

/**
 * The provider-connected caller maps its confirmed session/roles to the
 * presentation-only accountType, supplies allowed accountLinks, and passes
 * the live cartCount and wishlistCount from their existing state sources.
 * Only supply accountLinks.adminPanel after authorization is confirmed.
 * onSignOut delegates to EB-003 logout: reject on failure and publish the
 * cleared session on success. signOutPending reflects provider-side loading.
 */
export default function Header({
  accountLinks = {},
  accountType = "visitor",
  activeCategoryHref,
  cartCount = 0,
  cartHref,
  cartLabel = "Shopping cart",
  categories,
  defaultSearchValue = "",
  homeHref = "/",
  logo,
  onCartClick,
  onSearch,
  onSearchChange,
  onSignOut,
  onWishlistClick,
  searchValue,
  signOutPending = false,
  storeName = "Lurnexa",
  wishlistCount,
  wishlistHref,
}) {
  if (categories?.length !== 4) {
    throw new Error("Header requires exactly four product categories.");
  }

  return (
    <header className="border-b border-border bg-background text-foreground shadow-sm">
      <div className="mx-auto grid max-w-[128rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-12px gap-y-16px px-16px py-16px sm:px-24px">
        <Link
          href={homeHref}
          aria-label={`${storeName} home`}
          className={`min-w-0 justify-self-start rounded-sm font-heading text-24px leading-tight font-bold wrap-anywhere text-primary sm:text-30px ${focus}`}
        >
          {logo ? (
            <Image
              src={logo.src}
              width={logo.width}
              height={logo.height}
              alt={storeName}
              className="h-auto max-h-48px max-w-full object-contain"
            />
          ) : (
            storeName
          )}
        </Link>
        <div className="flex items-center gap-8px sm:gap-12px">
          <MobileNavigation
            activeCategoryHref={activeCategoryHref}
            categories={categories}
          />
          <HeaderAction
            Icon={Heart}
            label="Wishlist"
            count={wishlistCount}
            href={wishlistHref}
            onClick={onWishlistClick}
          />
          <HeaderAction
            Icon={ShoppingCart}
            label={cartLabel}
            count={cartCount}
            href={cartHref}
            onClick={onCartClick}
          />
          <AccountMenu
            accountType={accountType}
            links={{ wishlist: wishlistHref, ...accountLinks }}
            onSignOut={onSignOut}
            signOutPending={signOutPending}
          />
        </div>
        <div className="col-span-full grid min-w-0 items-center gap-12px lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-24px">
          <HeaderSearch
            defaultValue={defaultSearchValue}
            onSearch={onSearch}
            onSearchChange={onSearchChange}
            value={searchValue}
          />
          <CategoryNavigation
            activeCategoryHref={activeCategoryHref}
            categories={categories}
          />
        </div>
      </div>
    </header>
  );
}
