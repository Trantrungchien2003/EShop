import { PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

import type { LeadProductSummary } from "../types";

type QuoteProductCardProps = {
  product: LeadProductSummary;
  locale: Locale;
  heading: string;
  skuLabel: string;
};

export function QuoteProductCard({
  product,
  locale,
  heading,
  skuLabel,
}: QuoteProductCardProps) {
  return (
    <section
      aria-label={heading}
      className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs"
    >
      <div className="stay-light relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-image-well sm:size-24">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes="96px"
            className="object-contain p-2"
          />
        ) : (
          <div
            className="flex size-full items-center justify-center bg-muted/60 text-muted-foreground"
            aria-hidden="true"
          >
            <PackageIcon className="size-8 opacity-40" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {heading}
        </p>
        <h2 className="text-base font-semibold break-words text-card-foreground sm:text-lg">
          <Link
            href={`/${locale}/products/${product.slug}`}
            className="inline-flex min-h-10 items-center text-foreground underline-offset-4 hover:text-primary-text hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
          >
            {product.name}
          </Link>
        </h2>
        <p className="text-sm break-all text-muted-foreground sm:break-words">
          {skuLabel}:{" "}
          <span className="font-mono font-medium text-foreground">
            {product.sku}
          </span>
        </p>
      </div>
    </section>
  );
}
