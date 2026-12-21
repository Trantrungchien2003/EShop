import { useId, type ComponentProps } from "react";
import { cn } from "cn";

import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

type SelectFieldProps = ComponentProps<typeof NativeSelect> & {
  label: string;
  hint?: string;
  error?: string | null;
};

export function SelectField({
  label,
  hint,
  error,
  id,
  className,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  children,
  ...selectProps
}: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy =
    [ariaDescribedBy, hint ? hintId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="space-y-2">
      <Label htmlFor={fieldId}>{label}</Label>
      <NativeSelect
        id={fieldId}
        className={cn("w-full", className)}
        aria-describedby={describedBy}
        aria-invalid={error ? true : ariaInvalid}
        {...selectProps}
      >
        {children}
      </NativeSelect>
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
