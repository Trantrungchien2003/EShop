import { Suspense } from "react";
import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";

import { AchoenLogo } from "@/components/achoen-logo";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getPublicStore } from "@/lib/store/get-public-store";

import { getFooterStoreDetails } from "../contact-links";

async function FooterStoreInfo({
  locale,
  taxCodeLabel,
}: {
  locale: Locale;
  taxCodeLabel: string;
}) {
  const store = await getPublicStore();
  const details = getFooterStoreDetails(store, locale);
  if (!details) return null;

  return (
    <div className="space-y-2 pt-2 text-sm text-white/80">
      {details.storeName && (
        <p className="font-semibold text-white">{details.storeName}</p>
      )}

      {details.address && (
        <p className="flex items-start gap-2 leading-relaxed">
          <MapPinIcon
            className="mt-1 size-4 shrink-0 text-white/70"
            aria-hidden="true"
          />
          <span className="min-w-0 break-words">{details.address}</span>
        </p>
      )}

      {details.phone && details.phoneHref && (
        <p className="flex items-center gap-2">
          <PhoneIcon
            className="size-4 shrink-0 text-white/70"
            aria-hidden="true"
          />
          <a
            href={details.phoneHref}
            className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-7"
          >
            {details.phone}
          </a>
        </p>
      )}

      {details.email && details.emailHref && (
        <p className="flex items-center gap-2">
          <MailIcon
            className="size-4 shrink-0 text-white/70"
            aria-hidden="true"
          />
          <a
            href={details.emailHref}
            className="inline-flex min-h-10 items-center break-all text-white/85 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-7"
          >
            {details.email}
          </a>
        </p>
      )}

      {details.taxCode && (
        <p className="text-white/75">
          {taxCodeLabel}:{" "}
          <span className="font-mono text-white/90">{details.taxCode}</span>
        </p>
      )}
    </div>
  );
}

async function FooterCategories({
  locale,
  heading,
}: {
  locale: Locale;
  heading: string;
}) {
  const categories = await getMenuCategories();
  if (categories.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-white">{heading}</h2>
      <nav aria-label={heading}>
        <ul className="space-y-1">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/${locale}/categories/${category[locale].slug}`}
                className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
              >
                {category[locale].name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function FooterCategoriesSkeleton({ heading }: { heading: string }) {
  return (
    <div className="space-y-3" aria-busy="true">
      <h2 className="text-sm font-semibold text-white">{heading}</h2>
      <div className="space-y-2.5 pt-1" aria-hidden="true">
        <div className="h-4 w-32 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-36 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-28 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-40 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export async function ShopFooter() {
  const [locale, { footer, site }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <footer className="border-t-2 border-primary bg-[#1f1f1f] text-white">
      <div className="page-width pt-12 pb-32 sm:pb-24 lg:pb-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-12">
          <div className="col-span-2 space-y-3 lg:col-span-4">
            <Link
              href={`/${locale}`}
              className="achoen-logo-trigger inline-flex min-h-11 items-center rounded-xl focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1f1f1f] focus-visible:outline-none sm:min-h-10"
            >
              <AchoenLogo autoPlay={false} className="h-11 w-auto sm:h-12" />
              <span className="sr-only">{site.name}</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-white/80">
              {site.description}
            </p>
            <Suspense fallback={null}>
              <FooterStoreInfo locale={locale} taxCodeLabel={footer.taxCode} />
            </Suspense>
          </div>

          <div className="lg:col-span-3">
            <Suspense
              fallback={
                <FooterCategoriesSkeleton heading={footer.categoriesHeading} />
              }
            >
              <FooterCategories
                locale={locale}
                heading={footer.categoriesHeading}
              />
            </Suspense>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-sm font-semibold text-white">
              {footer.policiesHeading}
            </h2>
            <nav aria-label={footer.policiesHeading}>
              <ul className="space-y-1">
                <li>
                  <Link
                    href={`/${locale}/policies/warranty`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.warranty}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/policies/returns`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.returns}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/policies/shipping-payment`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.shippingPayment}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/policies/privacy`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.privacy}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-sm font-semibold text-white">
              {footer.linksHeading}
            </h2>
            <nav aria-label={footer.linksHeading}>
              <ul className="space-y-1">
                <li>
                  <Link
                    href={`/${locale}`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.home}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/about`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.about}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/articles`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.articles}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/contact`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.contact}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/on-sale`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {site.onSale}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/search`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.search}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/bundle-builder`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.bundleBuilder}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/quote-request`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.quoteRequest}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/order-tracking`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.orderTracking}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/warranty-check`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.warrantyCheck}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/repair-request`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.repairRequest}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/repair-tracking`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.repairTracking}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6">
          <p className="text-sm text-white/75">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
