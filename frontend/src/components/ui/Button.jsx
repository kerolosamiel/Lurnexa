import { focusClassName } from "./form-control";

const variants = {
  primary:
    "border-transparent bg-primary text-primary-foreground shadow-sm enabled:hover:bg-primary-hover enabled:hover:text-accent-foreground enabled:active:bg-primary enabled:active:text-primary-foreground",
  secondary:
    "border-muted-foreground bg-secondary text-secondary-foreground enabled:hover:bg-card enabled:active:bg-background",
  outline:
    "border-primary bg-background text-primary enabled:hover:bg-card enabled:active:bg-secondary",
  ghost:
    "border-transparent bg-transparent text-primary enabled:hover:bg-card enabled:active:bg-secondary",
  destructive:
    "border-transparent bg-destructive text-primary-foreground enabled:hover:underline enabled:active:decoration-2",
};

const sizes = {
  sm: "min-h-32px px-12px py-4px text-14px",
  md: "min-h-48px px-16px py-8px text-16px",
  lg: "min-h-64px px-24px py-12px text-18px",
};

export default function Button({
  children,
  className = "",
  disabled = false,
  leadingIcon,
  loading = false,
  loadingLabel = "Loading…",
  size = "md",
  trailingIcon,
  type = "button",
  variant = "primary",
  ...props
}) {
  return (
    <>
      <button
        {...props}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || props["aria-busy"]}
        className={`inline-flex max-w-full items-center justify-center gap-8px rounded-md border text-center font-semibold enabled:active:shadow-none disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-foreground disabled:shadow-none ${focusClassName} ${variants[variant]} ${sizes[size]} ${className}`}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="size-16px shrink-0 rounded-full border-2 border-current border-e-transparent motion-safe:animate-spin"
          />
        ) : (
          leadingIcon && <span aria-hidden="true">{leadingIcon}</span>
        )}
        {children}
        {trailingIcon && <span aria-hidden="true">{trailingIcon}</span>}
      </button>
      <span role="status" className="sr-only">
        {loading ? loadingLabel : ""}
      </span>
    </>
  );
}
