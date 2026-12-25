"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { cn } from "cn";
import { HeartIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { getSignInHref } from "@/lib/account/account-paths";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { useWishlist } from "@/lib/wishlist/use-wishlist";
import type { WishlistErrorKind } from "@/lib/wishlist/wishlist-store";

const ERROR_DURATION_MS = 5000;

export type WishlistButtonLabels = {
  wishlist: string;
  wishlistSave: string;
  wishlistRemove: string;
  wishlistProduct: string;
  wishlistFull: string;
  wishlistNotFound: string;
  wishlistError: string;
  wishlistUnauthorized: string;
};

type WishlistButtonProps = {
  productId: number;
  productName: string;
  locale: Locale;
  labels: WishlistButtonLabels;
  variant?: "card" | "detail";
  /** Fallback returnUrl for guest links before client click handling. */
  returnUrl?: string;
  className?: string;
};

function getErrorMessage(
  kind: WishlistErrorKind,
  labels: WishlistButtonLabels,
): string {
  switch (kind) {
    case "wishlistFull":
      return labels.wishlistFull;
    case "notFound":
      return labels.wishlistNotFound;
    case "unauthorized":
      return labels.wishlistUnauthorized;
    case "failed":
      return labels.wishlistError;
  }
}

/**
 * Heart toggle for the customer's wishlist. Uses Brand Red (`text-primary-text`) when
 * saved; links guests to sign in with returnUrl back to the current page.
 */
export function WishlistButton({
  productId,
  productName,
  locale,
  labels,
  variant = "card",
  returnUrl,
  className,
}: WishlistButtonProps) {
  const router = useRouter();
  const { session, status, isSaved, isPending, toggle } = useWishlist();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const saved = session.status === "signedIn" && isSaved(productId);
  const pending = isPending(productId);
  const isDetail = variant === "detail";

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function showError(message: string) {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setErrorMessage(message);
    timerRef.current = window.setTimeout(() => {
      setErrorMessage(null);
      timerRef.current = null;
    }, ERROR_DURATION_MS);
  }

  function clearError() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setErrorMessage(null);
  }

  function handleGuestClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    router.push(
      getSignInHref(
        locale,
        "sign-in",
        window.location.pathname + window.location.search,
      ),
    );
  }

  async function handleToggle() {
    clearError();
    const result = await toggle(productId);
    if (!result.ok) {
      showError(getErrorMessage(result.error, labels));
    }
  }

  const ariaLabel = formatTemplate(labels.wishlistProduct, {
    name: productName,
  });

  const controlClass = isDetail
    ? cn(
        "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:min-h-10",
        saved
          ? "border-primary bg-muted text-primary-text"
          : "border-border bg-card text-foreground hover:border-border-strong hover:text-primary-text",
      )
    : cn(
        "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:size-10",
        saved
          ? "bg-muted text-primary-text hover:bg-muted/80"
          : "text-muted-foreground hover:bg-muted/70 hover:text-primary-text",
      );

  const heartIcon = (
    <HeartIcon
      className={cn(
        "size-4 shrink-0",
        saved && "fill-current text-primary-text",
      )}
      aria-hidden="true"
    />
  );

  if (session.status === "guest") {
    return (
      <div className={cn("relative", !isDetail && "shrink-0", className)}>
        <Link
          href={getSignInHref(locale, "sign-in", returnUrl)}
          aria-label={ariaLabel}
          title={labels.wishlistSave}
          onClick={handleGuestClick}
          className={controlClass}
        >
          {heartIcon}
          {isDetail && <span>{labels.wishlist}</span>}
        </Link>
      </div>
    );
  }

  return (
    <div className={cn("relative", !isDetail && "shrink-0", className)}>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={ariaLabel}
        title={saved ? labels.wishlistRemove : labels.wishlistSave}
        disabled={
          session.status === "loading" || status === "loading" || pending
        }
        onClick={() => void handleToggle()}
        className={controlClass}
      >
        {heartIcon}
        {isDetail && <span>{labels.wishlist}</span>}
      </button>

      {errorMessage &&
        (isDetail ? (
          <p
            role="alert"
            className="mt-1.5 text-xs leading-snug font-medium text-destructive"
          >
            {errorMessage}
          </p>
        ) : (
          <p
            role="alert"
            className="pointer-events-none absolute right-0 bottom-[calc(100%+6px)] z-30 w-36 rounded-lg border border-destructive/40 bg-card px-2.5 py-1.5 text-left text-xs leading-snug font-medium text-destructive shadow-md sm:w-44"
          >
            {errorMessage}
          </p>
        ))}
    </div>
  );
}
