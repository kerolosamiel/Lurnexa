const variants = {
  default: "border-border bg-muted text-foreground",
  primary: "border-transparent bg-primary text-primary-foreground",
  success: "border-transparent bg-accent text-accent-foreground",
  warning: "border-primary bg-card text-primary",
  destructive: "border-transparent bg-destructive text-primary-foreground",
};

const sizes = {
  sm: "px-8px py-2px text-12px",
  md: "px-12px py-4px text-14px",
  lg: "px-16px py-4px text-16px",
};

export default function Badge({
  children,
  className = "",
  size = "md",
  variant = "default",
  ...props
}) {
  return (
    <span
      {...props}
      className={`inline-flex max-w-full items-center rounded-full border font-semibold wrap-anywhere ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
}
