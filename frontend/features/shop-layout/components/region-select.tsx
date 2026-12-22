"use client";

import { useId, useOptimistic, useTransition, type ChangeEvent } from "react";
import { ChevronDownIcon } from "lucide-react";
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
      {/*
        Phones show only the currency, which leaves room for the account link. The select lies invisibly on top,
        so the list it opens still names the country.
      */}
      <div className="group/region relative rounded-lg max-sm:has-[select:focus-visible]:ring-2 max-sm:has-[select:focus-visible]:ring-white/70">
        <span
          aria-hidden="true"
          className="pointer-events-none flex h-10 items-center gap-1 rounded-lg border border-white/40 pr-1.5 pl-2 text-xs font-semibold text-white group-hover/region:border-white sm:hidden"
        >
          {selectedRegion === "international" ? "USD" : "VND"}
          <ChevronDownIcon className="size-4 text-white/85" />
        </span>
        <NativeSelect
          id={id}
          value={selectedRegion}
          onChange={handleChange}
          disabled={isPending}
          aria-busy={isPending}
          className="max-sm:absolute max-sm:inset-0 max-sm:w-full max-sm:opacity-0 [&_select]:h-10 [&_select]:truncate [&_select]:border-white/40 [&_select]:bg-transparent [&_select]:pr-8 [&_select]:pl-2.5 [&_select]:text-sm [&_select]:font-medium [&_select]:text-white [&_select]:hover:border-white [&_select]:focus-visible:border-white [&_select]:focus-visible:ring-white/50 max-sm:[&_select]:w-full max-sm:[&_select]:text-base sm:[&_select]:[field-sizing:content] [&_svg]:right-2.5 [&_svg]:text-white/85"
        >
          <NativeSelectOption value="vn">{labels.vn}</NativeSelectOption>
          <NativeSelectOption value="international">
            {labels.international}
          </NativeSelectOption>
        </NativeSelect>
      </div>
    </div>
  );
}
