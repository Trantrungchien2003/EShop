"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps, type MouseEvent } from "react";

type LogoLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  /**
   * Plays the logo's animation again this often, in milliseconds: one run of
   * under 5 seconds, then rest. Never in a background tab, under the pointer or
   * keyboard focus (which play it themselves), or under reduced motion, where
   * the logo has no animation at all.
   */
  replayEveryMs?: number;
};

/**
 * The logo's link: on another page it opens `href` (Next.js starts the new page at the top); on that page already it
 * scrolls back to the top instead of loading the page again, smoothly unless the visitor asked for reduced motion.
 */
export function LogoLink({
  href,
  onClick,
  replayEveryMs,
  ...props
}: LogoLinkProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const link = linkRef.current;
    if (!replayEveryMs || !link) return;

    const timer = window.setInterval(() => {
      if (document.hidden || link.matches(":hover, :focus-visible")) return;
      // The entrance animations keep their last frame, so they stay listed
      // once finished, and play() starts a finished one from the beginning.
      for (const animation of link.getAnimations({ subtree: true })) {
        if (animation.playState === "finished") animation.play();
      }
    }, replayEveryMs);
    return () => window.clearInterval(timer);
  }, [replayEveryMs]);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    const isPlainClick =
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey;
    if (
      event.defaultPrevented ||
      !isPlainClick ||
      window.location.pathname !== href
    ) {
      return;
    }
    event.preventDefault();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return <Link ref={linkRef} href={href} onClick={handleClick} {...props} />;
}
