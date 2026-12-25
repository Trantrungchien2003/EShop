"use client";

import { PlayIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

import type { Guide } from "../types";
import { GuideIllustration } from "./guide-illustration";

type GuideVideoProps = {
  video: NonNullable<Guide["video"]>;
  poster: string;
  labels: Pick<Dictionary["guides"], "playVideo" | "videoBy" | "videoHeading">;
};

export function GuideVideo({ video, poster, labels }: GuideVideoProps) {
  const [playing, setPlaying] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) iframeRef.current?.focus();
  }, [playing]);

  // Reset the player when Next.js hides this page in an Activity.
  useEffect(() => {
    return () => setPlaying(false);
  }, []);

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold tracking-tight">
        {labels.videoHeading}
      </h2>
      <div className="aspect-video max-w-4xl">
        {playing ? (
          <iframe
            ref={iframeRef}
            tabIndex={-1}
            src={`https://www.youtube-nocookie.com/embed/${video.youTubeId}?autoplay=1&rel=0`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="size-full rounded-xl border-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`${labels.playVideo} – ${video.title}`}
            className="group relative grid size-full cursor-pointer place-items-center rounded-xl border border-border bg-image-well focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <GuideIllustration
              src={poster}
              alt=""
              className="absolute inset-0 size-full rounded-xl"
            />
            <span className="relative inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground group-hover:bg-(--primary-hover)">
              <PlayIcon aria-hidden="true" className="size-4 fill-current" />
              {labels.playVideo}
            </span>
          </button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        {formatTemplate(labels.videoBy, { channel: video.channel })}
      </p>
    </section>
  );
}
