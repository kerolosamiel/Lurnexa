import FieldError from "./FieldError";
import { fieldClassName, useField } from "./form-control";

export default function Select({
  children,
  className = "",
  defaultValue,
  error,
  multiple = false,
  options = [],
  placeholder,
  required = false,
  value,
  ...props
}) {
  const { fieldProps, errorId } = useField({ ...props, error });
  const hasPlaceholder = Boolean(placeholder) && !multiple;

  return (
    <div className="grid min-w-0 gap-4px">
      <select
        {...fieldProps}
        multiple={multiple}
        required={required}
        value={value}
        defaultValue={
          value === undefined
            ? (defaultValue ?? (hasPlaceholder ? "" : undefined))
            : undefined
        }
        className={`min-h-48px ${fieldClassName} ${className}`}
      >
        {hasPlaceholder && (
          <option value="" disabled={required}>
            {placeholder}
          </option>
        )}
        {options.map(({ value, label, disabled }) => (
          <option key={value} value={value} disabled={disabled}>
            {label}
          </option>
        ))}
        {children}
      </select>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
