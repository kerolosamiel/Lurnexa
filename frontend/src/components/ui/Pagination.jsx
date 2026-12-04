"use client";

import Button from "./Button";

export default function Pagination({
  className = "",
  currentPage = 1,
  disabled = false,
  label = "Pagination",
  onPageChange,
  totalPages = 0,
}) {
  const pages = Number.isSafeInteger(totalPages) ? Math.max(0, totalPages) : 0;
  const requestedPage = Number.isSafeInteger(currentPage) ? currentPage : 1;
  const page = pages ? Math.min(pages, Math.max(1, requestedPage)) : 0;
  const inactive = disabled || !onPageChange;

  return (
    <nav
      aria-label={label}
      className={`flex flex-wrap items-center gap-12px ${className}`}
    >
      <Button
        variant="outline"
        size="sm"
        aria-label="Previous page"
        disabled={inactive || page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span role="status" className="text-14px font-semibold">
        {pages ? `Page ${page} of ${pages}` : "No pages"}
      </span>
      <Button
        variant="outline"
        size="sm"
        aria-label="Next page"
        disabled={inactive || page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
