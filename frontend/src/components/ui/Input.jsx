import FieldError from "./FieldError";
import { fieldClassName, useField } from "./form-control";

export default function Input({
  className = "",
  error,
  leadingIcon,
  trailingIcon,
  type = "text",
  ...props
}) {
  const { fieldProps, errorId } = useField({
    ...props,
    error: type === "hidden" ? undefined : error,
  });

  if (type === "hidden") {
    return <input {...fieldProps} type="hidden" className={className} />;
  }

  return (
    <div className="grid min-w-0 gap-4px">
      <div className="relative min-w-0">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-12px flex items-center text-primary"
          >
            {leadingIcon}
          </span>
        )}
        <input
          {...fieldProps}
          type={type}
          className={`min-h-48px ${fieldClassName} ${leadingIcon ? "ps-48px" : ""} ${trailingIcon ? "pe-48px" : ""} ${className}`}
        />
        {trailingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 end-12px flex items-center text-primary"
          >
            {trailingIcon}
          </span>
        )}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
