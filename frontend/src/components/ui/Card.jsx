import Link from "next/link";

const variants = {
  default: "bg-card shadow-sm",
  outline: "bg-background",
  elevated: "bg-card shadow-md",
};

export default function Card({
  children,
  className = "",
  description,
  footer,
  headingAs: Heading = "h2",
  href,
  linkLabel = "View details",
  title,
  variant = "default",
  ...props
}) {
  const link = href && (
    <Link
      href={href}
      className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      {title ?? linkLabel}
    </Link>
  );

  return (
    <article
      {...props}
      className={`grid min-w-0 gap-16px rounded-lg border border-border p-16px text-foreground sm:p-24px ${variants[variant]} ${className}`}
    >
      {(title != null || description != null || link) && (
        <header className="grid gap-4px">
          {(title != null || link) && (
            <Heading className="text-24px font-semibold text-primary">
              {link || title}
            </Heading>
          )}
          {description != null && <p className="text-14px">{description}</p>}
        </header>
      )}
      {children}
      {footer != null && (
        <footer className="border-t border-border pt-12px">{footer}</footer>
      )}
    </article>
  );
}
