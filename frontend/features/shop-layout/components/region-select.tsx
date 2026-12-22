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
        className="sr-only text-xs whitespace-nowrap text-white lg:not-sr-only"
      >
        {labels.deliverTo}
      </label>
      <NativeSelect
        id={id}
        value={selectedRegion}
        onChange={handleChange}
        disabled={isPending}
        aria-busy={isPending}
        className="w-auto max-w-36 sm:max-w-none [&_select]:[field-sizing:content] [&_select]:h-10 [&_select]:truncate [&_select]:border-white/40 [&_select]:bg-transparent [&_select]:pr-6 [&_select]:pl-2 [&_select]:text-xs [&_select]:font-medium [&_select]:text-white [&_select]:hover:border-white [&_select]:focus-visible:border-white [&_select]:focus-visible:ring-white/50 sm:[&_select]:pr-8 sm:[&_select]:pl-2.5 sm:[&_select]:text-sm [&_svg]:right-1.5 [&_svg]:text-white/85 sm:[&_svg]:right-2.5"
      >
        <NativeSelectOption value="vn">{labels.vn}</NativeSelectOption>
        <NativeSelectOption value="international">
          {labels.international}
        </NativeSelectOption>
      </NativeSelect>
    </div>
  );
}
