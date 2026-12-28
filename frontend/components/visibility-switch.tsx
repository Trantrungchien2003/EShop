"use client";

import { startTransition, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { saveFlag } from "@/lib/api/save-flag";
import { getSaveErrorMessage } from "@/lib/api/save-to-api";

type VisibilitySwitchProps = {
  /** The item's address in the API, which answers GET and PUT with the same fields. */
  path: string;
  /** What the switch turns on, for screen readers: "Hiển thị danh mục Máy in nhiệt". */
  label: string;
  isActive: boolean;
  /** Leave out when a status badge beside the switch already says it. */
  showText?: boolean;
};

/** Shows or hides an item from a list in the admin area, without opening its form. */
export function VisibilitySwitch({
  path,
  label,
  isActive,
  showText = true,
}: VisibilitySwitchProps) {
  const router = useRouter();
  const [isSaving, startSaving] = useTransition();
  // Follows the click at once and goes back by itself when the change is refused.
  const [isOn, setIsOn] = useOptimistic(isActive);
  const [error, setError] = useState<string | null>(null);

  function change(value: boolean) {
    if (isSaving) return;
    startSaving(async () => {
      setIsOn(value);
      const result = await saveFlag(path, "isActive", value);
      startTransition(() => {
        setError(getSaveErrorMessage(result));
        router.refresh();
      });
    });
  }

  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 sm:min-h-8">
        <input
          type="checkbox"
          role="switch"
          aria-label={label}
          aria-busy={isSaving}
          checked={isOn}
          onChange={(event) => change(event.target.checked)}
          className="ui-switch"
        />
        {showText && (
          <span aria-hidden="true" className="min-w-14 text-sm">
            {isOn ? "Hiển thị" : "Đã ẩn"}
          </span>
        )}
      </label>
      {error && (
        <p
          role="alert"
          className="max-w-52 text-sm whitespace-normal text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
