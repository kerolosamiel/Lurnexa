const shapes = {
  text: "h-16px w-full rounded-sm",
  circular: "size-48px rounded-full",
  rectangular: "h-96px w-full rounded-md",
};

export default function Skeleton({
  className = "",
  height,
  label,
  variant = "text",
  width,
}) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      className="block min-w-0"
    >
      <span
        aria-hidden="true"
        className={`block max-w-full bg-muted motion-safe:animate-pulse ${shapes[variant]} ${className}`}
        style={{ width, height }}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
