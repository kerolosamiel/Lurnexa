"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";

export default function RouteAwareHeader({ categories, ...headerProps }) {
  const pathname = usePathname();
  const activeCategoryHref = categories.find(
    ({ href }) => href === pathname,
  )?.href;

  return (
    <Header
      {...headerProps}
      activeCategoryHref={activeCategoryHref}
      categories={categories}
    />
  );
}
