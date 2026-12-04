export default function Label({
  children,
  className = "",
  required = false,
  ...props
}) {
  return (
    <label
      {...props}
      className={`text-14px font-semibold text-foreground ${className}`}
    >
      {children}
      {required && (
        <span aria-hidden="true" className="ms-4px text-destructive">
          *
        </span>
      )}
    </label>
  );
}
