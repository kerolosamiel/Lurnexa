import FieldError from "./FieldError";
import { fieldClassName, useField } from "./form-control";

export default function Textarea({
  className = "",
  error,
  rows = 4,
  ...props
}) {
  const { fieldProps, errorId } = useField({ ...props, error });

  return (
    <div className="grid min-w-0 gap-4px">
      <textarea
        {...fieldProps}
        rows={rows}
        className={`resize-y ${fieldClassName} ${className}`}
      />
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
