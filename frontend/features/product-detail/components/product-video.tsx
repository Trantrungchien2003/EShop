"use client";

import { PlayIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { formatTemplate } from "../product-detail-helpers";

export type ProductVideoLabels = {
  heading: string;
  playVideo: string;
  videoNote: string;
  videoTitle: string;
};

type ProductVideoProps = {
  videoId: string;
  posterUrl: string | null;
  productName: string;
  labels: ProductVideoLabels;
};

const POSTER_IMAGE_SIZES = "(min-width: 1024px) 896px, 100vw";

export function ProductVideo({
  videoId,
  posterUrl,
  productName,
  labels,
}: ProductVideoProps) {
  const [playing, setPlaying] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) {
      iframeRef.current?.focus();
    }
  }, [playing]);

  // Next.js keeps visited pages hidden with <Activity>; return to the poster so playback stops when leaving.
  useEffect(() => {
    return () => setPlaying(false);
  }, []);

  return (
    <section className="space-y-4 border-t border-border pt-8">
      <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        {labels.heading}
      </h2>
      <div className="relative aspect-video w-full max-w-4xl overflow-hidden rounded-xl border border-border bg-neutral-900">
        {playing ? (
          <iframe
            ref={iframeRef}
            tabIndex={-1}
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={formatTemplate(labels.videoTitle, { name: productName })}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="size-full border-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
        ) : (
          <>
            {posterUrl && (
              <Image
                src={posterUrl}
                alt=""
                fill
                sizes={POSTER_IMAGE_SIZES}
                className="bg-image-well object-contain p-4"
              />
            )}
            <div className="absolute inset-0 bg-black/55" aria-hidden="true" />
            <div className="relative z-10 flex size-full flex-col items-center justify-center gap-3 p-4 text-center">
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="button-sheen inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none sm:text-base"
              >
                <PlayIcon className="size-4 fill-current" aria-hidden="true" />
                <span>{labels.playVideo}</span>
              </button>
              <p className="text-xs text-white/90 sm:text-sm">
                {labels.videoNote}
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
