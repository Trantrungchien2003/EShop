import { useId } from "react";

import { Label } from "@/components/ui/label";

type VisibleFieldProps = {
  defaultChecked: boolean;
  hint: string;
  label?: string;
};

export function VisibleField({
  defaultChecked,
  hint,
  label = "Hiển thị trên website",
}: VisibleFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          name="isActive"
          defaultChecked={defaultChecked}
          aria-describedby={hintId}
          className="size-4 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        />
        <Label htmlFor={id}>{label}</Label>
      </div>
      <p id={hintId} className="text-sm text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}
