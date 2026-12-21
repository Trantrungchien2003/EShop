"use client";

import { useId, useOptimistic, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";

import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  parseRegion,
  REGION_COOKIE,
  REGION_COOKIE_MAX_AGE,
  type Region,
} from "@/lib/region/region";

export type RegionSelectLabels = {
  deliverTo: string;
  vn: string;
  international: string;
};

type RegionSelectProps = {
  region: Region;
  labels: RegionSelectLabels;
};

export function RegionSelect({ region, labels }: RegionSelectProps) {
  const id = useId();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedRegion, setSelectedRegion] = useOptimistic(region);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextRegion = parseRegion(event.target.value);
    document.cookie = `${REGION_COOKIE}=${nextRegion}; Max-Age=${REGION_COOKIE_MAX_AGE}; Path=/; SameSite=Lax`;
    startTransition(() => {
      setSelectedRegion(nextRegion);
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <label
        htmlFor={id}
        className="sr-only text-xs whitespace-nowrap text-muted-foreground sm:not-sr-only"
      >
        {labels.deliverTo}
      </label>
      <NativeSelect
        id={id}
        value={selectedRegion}
        onChange={handleChange}
        disabled={isPending}
        aria-busy={isPending}
        className="w-auto [&_select]:h-10 [&_select]:text-xs sm:[&_select]:h-8 sm:[&_select]:text-sm"
      >
        <NativeSelectOption value="vn">{labels.vn}</NativeSelectOption>
        <NativeSelectOption value="international">
          {labels.international}
        </NativeSelectOption>
      </NativeSelect>
    </div>
  );
}
