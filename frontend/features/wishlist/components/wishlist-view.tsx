"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "cn";
import { AlertTriangleIcon, ArrowLeftIcon, HeartIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ProductCard } from "@/components/product-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  getAccountHref,
  getSignInHref,
  getWishlistHref,
} from "@/lib/account/account-paths";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { useWishlist } from "@/lib/wishlist/use-wishlist";
import {
  getWishlistProducts,
  type WishlistProductsResult,
} from "@/lib/wishlist/wishlist-api";
import {
  syncWishlistIds,
  type WishlistErrorKind,
} from "@/lib/wishlist/wishlist-store";

import type { WishlistLabels } from "../types";
import { WishlistSkeleton } from "./wishlist-skeleton";

type WishlistViewProps = {
  locale: Locale;
  currency: Currency;
  labels: WishlistLabels;
  emptyCategories: ReactNode;
};

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; seq: number }
  | { kind: "ready"; products: CatalogProduct[] };

function getMutationErrorMessage(
  kind: WishlistErrorKind,
  labels: WishlistLabels["product"],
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

export function WishlistView({
  locale,
  currency,
  labels,
  emptyCategories,
}: WishlistViewProps) {
  const router = useRouter();
  const { session, ids, lastError } = useWishlist();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [retryCount, setRetryCount] = useState(0);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (session.status === "guest") {
      router.replace(getSignInHref(locale, "sign-in", getWishlistHref(locale)));
    }
  }, [session.status, locale, router]);

  useEffect(() => {
    if (session.status !== "signedIn") return;

    const controller = new AbortController();

    async function loadWishlist() {
      let result: WishlistProductsResult;
      try {
        result = await getWishlistProducts(locale, controller.signal);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        result = { status: "failed" };
      }

      if (controller.signal.aborted) return;

      if (result.status === "unauthorized") {
        router.replace(
          getSignInHref(locale, "sign-in", getWishlistHref(locale)),
        );
        return;
      }

      if (result.status === "ok") {
        syncWishlistIds(result.data.map((product) => product.id));
        setState({ kind: "ready", products: result.data });
        return;
      }

      seqRef.current += 1;
      setState({ kind: "error", seq: seqRef.current });
    }

    void loadWishlist();

    return () => {
      controller.abort();
    };
  }, [session.status, locale, retryCount, router]);

  useEffect(() => {
    if (state.kind === "error") {
      errorAlertRef.current?.focus();
    }
  }, [state]);

  const savedIdSet = useMemo(() => new Set(ids), [ids]);
  const visibleProducts = useMemo(() => {
    if (state.kind !== "ready") return [];
    return state.products.filter((product) => savedIdSet.has(product.id));
  }, [state, savedIdSet]);

  function handleRetry() {
    setState({ kind: "loading" });
    setRetryCount((count) => count + 1);
  }

  if (session.status !== "signedIn" || state.kind === "loading") {
    return <WishlistSkeleton />;
  }

  const countText = formatTemplate(
    visibleProducts.length === 1
      ? labels.itemCountSingular
      : labels.itemCountPlural,
    { count: visibleProducts.length },
  );
  const removedCount =
    state.kind === "ready" ? state.products.length - visibleProducts.length : 0;
  const relevantError =
    lastError &&
    state.kind === "ready" &&
    state.products.some((product) => product.id === lastError.productId)
      ? lastError
      : null;

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={getAccountHref(locale)}
              className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.accountTitle}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {labels.breadcrumb}
          </li>
        </ol>
      </nav>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {labels.title}
          </h1>
          {state.kind === "ready" && visibleProducts.length > 0 && (
            <p className="text-sm text-muted-foreground">{countText}</p>
          )}
        </div>

        <Link
          href={getAccountHref(locale)}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "min-h-11 w-full bg-card px-4 sm:min-h-10 sm:w-auto",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>{labels.backToAccount}</span>
        </Link>
      </div>

      <p
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {removedCount > 0 ? `${labels.removedAnnouncement} ${countText}` : ""}
      </p>

      {relevantError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{getMutationErrorMessage(relevantError.kind, labels.product)}</p>
        </div>
      )}

      {state.kind === "error" && (
        <div
          ref={errorAlertRef}
          tabIndex={-1}
          role="alert"
          className="space-y-4 tile-3d border-destructive/30 p-6 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-start gap-3 font-medium text-destructive">
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <p>{labels.loadError}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleRetry}
            className="min-h-11 w-full cursor-pointer bg-card px-5 sm:min-h-10 sm:w-auto"
          >
            {labels.retry}
          </Button>
        </div>
      )}

      {state.kind === "ready" && visibleProducts.length === 0 && (
        <section className="space-y-4 tile-3d px-6 py-12 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-primary-text">
            <HeartIcon className="size-7" aria-hidden="true" />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h2 className="text-lg font-bold text-foreground">
              {labels.emptyHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {labels.emptyDescription}
            </p>
          </div>
          {emptyCategories}
        </section>
      )}

      {state.kind === "ready" && visibleProducts.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <li key={product.id} className="grid min-w-0">
              <ProductCard
                product={product}
                locale={locale}
                currency={currency}
                labels={labels.product}
                headingLevel="h2"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
