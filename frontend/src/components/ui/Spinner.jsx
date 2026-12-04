const sizes = {
  sm: "size-16px",
  md: "size-24px",
  lg: "size-32px",
};

export default function Spinner({
  className = "",
  label = "Loading…",
  size = "md",
}) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      className={`inline-flex shrink-0 text-primary ${className}`}
    >
      <span
        aria-hidden="true"
        className={`rounded-full border-2 border-current border-e-transparent motion-safe:animate-spin ${sizes[size]}`}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
