"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * Next.js hides the pages people leave instead of removing them, so a link to a form would show what was typed
 * last time. This starts the page again on every link, and still restores it for the browser's back button.
 */
export function FreshContent({ children }: { children: ReactNode }) {
  return <Fragment key={useRouter().bfcacheId}>{children}</Fragment>;
}
