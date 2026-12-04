import Link from "next/link";
import { focusClassName } from "./form-control";

export default function Breadcrumbs({
  className = "",
  items = [],
  label = "Breadcrumb",
}) {
  if (!items.length) return null;
  const hasCurrent = items.some((item) => item.current);

  return (
    <nav aria-label={label} className={className}>
      <ol className="flex min-w-0 flex-wrap items-center gap-8px text-14px">
        {items.map((item, index) => {
          const current =
            item.current ?? (!hasCurrent && index === items.length - 1);

          return (
            <li
              key={item.id ?? index}
              className="flex min-w-0 max-w-full items-baseline gap-8px wrap-anywhere"
            >
              {index > 0 && <span aria-hidden="true">/</span>}
              {item.href && !current ? (
                <Link
                  href={item.href}
                  className={`rounded-sm text-primary underline underline-offset-2 ${focusClassName}`}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={current ? "page" : undefined}
                  className={current ? "font-semibold" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
