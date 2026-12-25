"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

type LogoLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

/**
 * The logo's link: on another page it opens `href` (Next.js starts the new page at the top); on that page already it
 * scrolls back to the top instead of loading the page again, smoothly unless the visitor asked for reduced motion.
 */
export function LogoLink({ href, onClick, ...props }: LogoLinkProps) {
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

  return <Link href={href} onClick={handleClick} {...props} />;
}
