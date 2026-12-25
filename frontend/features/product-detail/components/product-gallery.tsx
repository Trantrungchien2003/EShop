"use client";

import { useState, type KeyboardEvent } from "react";
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon, PackageIcon } from "lucide-react";
import Image from "next/image";

import { formatTemplate } from "../product-detail-helpers";

export type ProductGalleryLabels = {
  galleryLabel: string;
  imageCounter: string;
  previousImage: string;
  nextImage: string;
};

type ProductGalleryProps = {
  images: readonly string[];
  productName: string;
  labels: ProductGalleryLabels;
};

const MAIN_IMAGE_SIZES =
  "(min-width: 1280px) 640px, (min-width: 1024px) 50vw, 100vw";

export function ProductGallery({
  images,
  productName,
  labels,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const hasImages = images.length > 0;
  const hasMultiple = images.length > 1;
  const safeIndex = hasImages ? Math.min(activeIndex, images.length - 1) : 0;

  function showPrevious() {
    if (!hasMultiple) return;
    setActiveIndex((current) => (current - 1 + images.length) % images.length);
  }

  function showNext() {
    if (!hasMultiple) return;
    setActiveIndex((current) => (current + 1) % images.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!hasMultiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.galleryLabel}
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleKeyDown}
      className="min-w-0 space-y-3 rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <div className="stay-light relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-image-well">
        {hasImages ? (
          <Image
            src={images[safeIndex]}
            alt={productName}
            fill
            preload={safeIndex === 0}
            sizes={MAIN_IMAGE_SIZES}
            className="object-contain p-4"
          />
        ) : (
          <div
            className="flex size-full items-center justify-center bg-muted/60 text-muted-foreground"
            aria-hidden="true"
          >
            <PackageIcon className="size-16 opacity-40" />
          </div>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label={labels.previousImage}
              className="absolute top-1/2 left-2 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-white/90 text-foreground shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
            >
              <ChevronLeftIcon className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label={labels.nextImage}
              className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-white/90 text-foreground shadow-xs transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
            >
              <ChevronRightIcon className="size-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="flex flex-wrap gap-2 sm:gap-2.5">
          {images.map((url, index) => {
            const isSelected = index === safeIndex;
            const ariaLabel = formatTemplate(labels.imageCounter, {
              index: index + 1,
              total: images.length,
            });

            return (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={ariaLabel}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "stay-light relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-image-well transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none sm:size-16",
                  isSelected
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-foreground/40",
                )}
              >
                <Image
                  src={url}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-contain p-1"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
