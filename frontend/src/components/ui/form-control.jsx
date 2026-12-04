import { useId } from "react";
import FieldError, { hasFieldError } from "./FieldError";
import Label from "./Label";

export const focusClassName =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const fieldClassName = `w-full min-w-0 rounded-md border border-muted-foreground bg-background px-12px py-8px text-16px text-foreground placeholder:text-foreground/75 enabled:hover:border-primary enabled:[&[readonly]]:bg-card disabled:cursor-not-allowed disabled:bg-muted aria-invalid:border-destructive aria-invalid:hover:border-destructive ${focusClassName}`;

const choiceClassName = `size-24px shrink-0 accent-primary disabled:cursor-not-allowed aria-invalid:outline-1 aria-invalid:outline-destructive aria-invalid:focus-visible:outline-2 aria-invalid:focus-visible:outline-ring ${focusClassName}`;

export function useField({
  error,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const errorId = hasFieldError(error) ? `${fieldId}-error` : undefined;
  const descriptions = [describedBy, errorId].filter(Boolean).join(" ");

  return {
    errorId,
    fieldProps: {
      ...props,
      id: fieldId,
      "aria-describedby": descriptions || undefined,
      "aria-invalid": errorId ? true : invalid,
    },
  };
}

export function ChoiceField({ className = "", error, label, type, ...props }) {
  const { fieldProps, errorId } = useField({ ...props, error });

  return (
    <div className="grid min-w-0 gap-4px">
      <div className="flex items-center gap-8px">
        <input
          {...fieldProps}
          type={type}
          className={`${choiceClassName} ${className}`}
        />
        {label != null && (
          <Label
            className={fieldProps.disabled ? "" : "cursor-pointer"}
            htmlFor={fieldProps.id}
            required={fieldProps.required}
          >
            {label}
          </Label>
        )}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
