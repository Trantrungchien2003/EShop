"use client";

import { PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  getDisplayPrice,
  getProductStatusKind,
} from "@/lib/catalog/display-price";
import type { CatalogProduct } from "@/lib/catalog/types";
import { formatPrice, type Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

type ChatProductStripProps = {
  products: readonly CatalogProduct[];
  locale: Locale;
  currency: Currency;
  labels: {
    productsHeading: string;
    quoteOnly: string;
    originalPrice: string;
    outOfStock: string;
  };
  onSelectProduct: () => void;
};

/** Compact horizontally scrollable product row shown beneath an assistant reply. */
export function ChatProductStrip({
  products,
  locale,
  currency,
  labels,
  onSelectProduct,
}: ChatProductStripProps) {
  if (products.length === 0) return null;

  return (
    <div aria-label={labels.productsHeading} className="overflow-x-auto pb-1">
      <ul className="flex w-max gap-2.5">
        {products.map((product) => {
          const price = getDisplayPrice(product, currency);
          const status = getProductStatusKind(product, currency);

          return (
            <li key={product.id} className="w-40 shrink-0">
              <Link
                href={`/${locale}/products/${product.slug}`}
                onClick={onSelectProduct}
                className="flex h-full flex-col overflow-hidden rounded-[10px] border border-border bg-white transition-colors hover:border-[#9cc7f0] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-linear-to-b from-white to-[#edf5fe]">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt=""
                      fill
                      sizes="160px"
                      className="object-contain p-2"
                    />
                  ) : (
                    <div
                      className="flex size-full items-center justify-center text-muted-foreground"
                      aria-hidden="true"
                    >
                      <PackageIcon className="size-7 opacity-40" />
                    </div>
                  )}

                  {price.kind === "sale" && (
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-(--sale) px-1.5 py-0.5 text-[11px] font-bold price text-white">
                      -{price.percent}%
                    </span>
                  )}

                  {status === "outOfStock" && (
                    <span className="absolute top-1.5 right-1.5 max-w-[65%] truncate rounded-full bg-[#0b2545]/85 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {labels.outOfStock}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-1.5 border-t border-border p-2.5">
                  <p className="line-clamp-2 min-h-[2.5em] text-xs leading-snug font-semibold text-card-foreground">
                    {product.name}
                  </p>

                  <div className="mt-auto">
                    {price.kind === "quote" ? (
                      <p className="inline-flex rounded-full border border-dashed border-primary/60 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {labels.quoteOnly}
                      </p>
                    ) : price.kind === "sale" ? (
                      <div className="flex flex-col">
                        <span className="text-sm font-bold price text-(--sale)">
                          {formatPrice(price.price, currency)}
                        </span>
                        <span className="text-[11px] price text-muted-foreground line-through">
                          <span className="sr-only">
                            {labels.originalPrice}{" "}
                          </span>
                          {formatPrice(price.original, currency)}
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm font-bold price text-foreground">
                        {formatPrice(price.price, currency)}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
