export function hasFieldError(message) {
  return typeof message === "string" ? message.trim().length > 0 : !!message;
}

export default function FieldError({ children, className = "", ...props }) {
  if (!hasFieldError(children)) return null;

  return (
    <p
      role="alert"
      {...props}
      className={`text-14px font-semibold text-destructive ${className}`}
    >
      {children}
    </p>
  );
}
