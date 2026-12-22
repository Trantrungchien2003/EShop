"use client";

import { useId, useOptimistic, useTransition, type ChangeEvent } from "react";
import { ChevronDownIcon, MapPinIcon } from "lucide-react";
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
    <div className="min-w-0 shrink-0">
      {/*
        Phones show only the currency (VND / USD) so the header row stays clean at 360px.
        From 640px, "Giao đến / Deliver to" stacks neatly above the selected country inside one pill.
      */}
      <div className="group/region relative rounded-[10px] has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-white/80">
        <span
          aria-hidden="true"
          className="pointer-events-none flex h-11 items-center gap-1 rounded-[10px] border border-white/25 bg-white/12 pr-1.5 pl-2 text-xs font-bold text-white transition-colors group-hover/region:bg-white/20 motion-reduce:transition-none sm:hidden"
        >
          {selectedRegion === "international" ? "USD" : "VND"}
          <ChevronDownIcon className="size-3.5 text-white/85" />
        </span>

        <label
          htmlFor={id}
          className="sr-only sm:pointer-events-none sm:not-sr-only sm:absolute sm:top-1 sm:left-2.5 sm:z-10 sm:flex sm:items-center sm:gap-1 sm:text-[10px] sm:leading-none sm:font-medium sm:text-white/80"
        >
          <MapPinIcon className="size-2.5 shrink-0" aria-hidden="true" />
          <span>{labels.deliverTo}</span>
        </label>

        <NativeSelect
          id={id}
          value={selectedRegion}
          onChange={handleChange}
          disabled={isPending}
          aria-busy={isPending}
          className="max-sm:absolute max-sm:inset-0 max-sm:w-full max-sm:opacity-0 [&_select]:h-11 [&_select]:cursor-pointer [&_select]:truncate [&_select]:rounded-[10px] [&_select]:border-white/25 [&_select]:bg-white/12 [&_select]:pr-7 [&_select]:pl-2.5 [&_select]:text-xs [&_select]:font-bold [&_select]:text-white [&_select]:hover:bg-white/20 [&_select]:focus-visible:border-white [&_select]:focus-visible:ring-0 max-sm:[&_select]:w-full max-sm:[&_select]:text-base sm:[&_select]:[field-sizing:content] sm:[&_select]:h-10 sm:[&_select]:pt-3.5 sm:[&_select]:pb-0.5 [&_svg]:right-2 [&_svg]:text-white/85 sm:[&_svg]:top-[60%]"
        >
          <NativeSelectOption value="vn" className="text-foreground">
            {labels.vn}
          </NativeSelectOption>
          <NativeSelectOption value="international" className="text-foreground">
            {labels.international}
          </NativeSelectOption>
        </NativeSelect>
      </div>
    </div>
  );
}
