import FieldError from "./FieldError";
import { ChoiceField, useField } from "./form-control";

export default function Radio(props) {
  return <ChoiceField {...props} type="radio" />;
}

export function RadioGroup({
  className = "",
  defaultValue,
  disabled = false,
  error,
  legend,
  name,
  onChange,
  options = [],
  required = false,
  value,
  ...props
}) {
  const { fieldProps, errorId } = useField({ ...props, error });
  const controlled = value !== undefined;

  return (
    <fieldset
      {...fieldProps}
      disabled={disabled}
      className={`grid min-w-0 gap-8px ${className}`}
    >
      <legend className="mb-4px text-14px font-semibold text-foreground">
        {legend}
        {required && (
          <span aria-hidden="true" className="ms-4px text-destructive">
            *
          </span>
        )}
      </legend>
      {options.map((option) => (
        <Radio
          key={option.value}
          name={name ?? fieldProps.id}
          value={option.value}
          label={option.label}
          disabled={disabled || option.disabled}
          required={required}
          checked={
            controlled ? String(value) === String(option.value) : undefined
          }
          defaultChecked={
            !controlled && defaultValue !== undefined
              ? String(defaultValue) === String(option.value)
              : undefined
          }
          aria-invalid={fieldProps["aria-invalid"]}
          onChange={onChange}
        />
      ))}
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}
