import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { FreshContent } from "@/components/fresh-content";
import { LeadForm } from "@/features/leads/components/lead-form";
import { QuoteProductCard } from "@/features/leads/components/quote-product-card";
import { QuoteRequestSkeleton } from "@/features/leads/components/quote-request-skeleton";
import { getInternationalCountries } from "@/features/leads/countries";
import { getQuoteProduct } from "@/features/leads/get-quote-product";
import {
  hasQuoteProductParam,
  isFromChatParam,
  parseQuoteProductId,
} from "@/features/leads/lead-request";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";
import { buildSharedAlternates } from "@/lib/site-url";

type QuoteRequestPageProps = PageProps<"/[lang]/quote-request">;

export async function generateMetadata({
  searchParams,
}: QuoteRequestPageProps): Promise<Metadata> {
  const [locale, resolvedSearchParams, { quoteRequest }] = await Promise.all([
    getLocale(),
    searchParams,
    getDictionary(),
  ]);

  if (
    hasQuoteProductParam(resolvedSearchParams) ||
    isFromChatParam(resolvedSearchParams)
  ) {
    return {
      title: quoteRequest.title,
      description: quoteRequest.description,
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  return {
    title: quoteRequest.title,
    description: quoteRequest.description,
    alternates: buildSharedAlternates(locale, "/quote-request"),
  };
}

async function QuoteRequestPageContent({
  searchParams,
}: QuoteRequestPageProps) {
  const [locale, resolvedSearchParams, dictionary, region] = await Promise.all([
    getLocale(),
    searchParams,
    getDictionary(),
    getRegion(),
  ]);

  const productId = parseQuoteProductId(resolvedSearchParams);
  const fromChat = isFromChatParam(resolvedSearchParams);
  const product =
    productId !== null
      ? await getQuoteProduct(productId, locale, getCurrency(region))
      : null;
  const countries =
    region === "international" ? getInternationalCountries(locale) : [];

  const { catalog, leads, quoteRequest } = dictionary;

  return (
    <div className="space-y-6">
      <nav aria-label={catalog.breadcrumb}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {catalog.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {quoteRequest.breadcrumb}
          </li>
        </ol>
      </nav>

      <div className="max-w-2xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {quoteRequest.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {quoteRequest.intro}
          </p>
        </div>

        {product && (
          <QuoteProductCard
            product={product}
            locale={locale}
            heading={quoteRequest.productHeading}
            skuLabel={quoteRequest.sku}
          />
        )}

        <FreshContent>
          <LeadForm
            key={`${region}:${product?.id ?? "general"}:${fromChat ? "chat" : "quote"}`}
            locale={locale}
            region={region}
            source="quoteForm"
            countries={countries}
            productId={product?.id ?? null}
            fromChat={fromChat}
            labels={leads}
          />
        </FreshContent>
      </div>
    </div>
  );
}

export default function QuoteRequestPage(props: QuoteRequestPageProps) {
  return (
    <Suspense fallback={<QuoteRequestSkeleton />}>
      <QuoteRequestPageContent {...props} />
    </Suspense>
  );
}
