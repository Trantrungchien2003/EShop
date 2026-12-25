import { Suspense } from "react";
import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";

import { AchoenLogo } from "@/components/achoen-logo";
import { LogoLink } from "@/components/logo-link";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getPublicStore } from "@/lib/store/get-public-store";

import { getFooterStoreDetails } from "../contact-links";

const FOOTER_HEADING_CLASS =
  "text-xs font-bold tracking-[0.1em] text-white/95 uppercase";

const FOOTER_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm text-white/75 underline-offset-4 decoration-white/60 transition-colors duration-150 hover:text-white hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8";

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
    <div className="space-y-3.5">
      <h2 className={FOOTER_HEADING_CLASS}>{heading}</h2>
      <nav aria-label={heading}>
        <ul className="space-y-0.5">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/${locale}/categories/${category[locale].slug}`}
                className={FOOTER_LINK_CLASS}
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
    <div className="space-y-3.5 overflow-hidden" aria-busy="true">
      <h2 className={FOOTER_HEADING_CLASS}>{heading}</h2>
      <div className="space-y-2.5 pt-1" aria-hidden="true">
        <div className="h-4 w-32 max-w-full animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-36 max-w-full animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-28 max-w-full animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-40 max-w-full animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export async function ShopFooter() {
  const [locale, { footer, guides, site }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <footer className="bg-footer text-white">
      <div
        aria-hidden="true"
        className="h-0.5 w-full bg-[linear-gradient(90deg,#d70018_0%,#e04819_65%,#ea580c_100%)]"
      />
      <div className="page-width pt-12 pb-32 sm:pb-24 lg:pb-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-12 lg:gap-x-6 xl:gap-x-8">
          <div className="col-span-2 min-w-0 space-y-3 lg:col-span-4">
            <LogoLink
              href={`/${locale}`}
              className="achoen-logo-trigger inline-flex min-h-11 items-center rounded-xl focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-footer focus-visible:outline-none sm:min-h-10"
            >
              <AchoenLogo autoPlay={false} className="h-11 w-auto sm:h-12" />
              <span className="sr-only">{site.name}</span>
            </LogoLink>
            <p className="max-w-sm text-sm leading-relaxed text-white/80">
              {site.description}
            </p>
            <Suspense fallback={null}>
              <FooterStoreInfo locale={locale} taxCodeLabel={footer.taxCode} />
            </Suspense>
          </div>

          <div className="min-w-0 lg:col-span-2">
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

          <div className="min-w-0 space-y-3.5 lg:col-span-2">
            <h2 className={FOOTER_HEADING_CLASS}>{footer.policiesHeading}</h2>
            <nav aria-label={footer.policiesHeading}>
              <ul className="space-y-0.5">
                <li>
                  <Link
                    href={`/${locale}/policies/warranty`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.warranty}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/policies/returns`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.returns}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/policies/shipping-payment`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.shippingPayment}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/policies/privacy`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.privacy}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="col-span-2 min-w-0 space-y-3.5 lg:col-span-4">
            <h2 className={FOOTER_HEADING_CLASS}>{footer.linksHeading}</h2>
            <nav aria-label={footer.linksHeading}>
              {/* Two-column layout keeps the links balanced with room for additional entries. */}
              <ul className="grid grid-cols-2 gap-x-6 gap-y-0.5 lg:gap-x-4">
                <li className="min-w-0">
                  <Link href={`/${locale}`} className={FOOTER_LINK_CLASS}>
                    {footer.home}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link href={`/${locale}/about`} className={FOOTER_LINK_CLASS}>
                    {footer.about}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/articles`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.articles}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/contact`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.contact}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/on-sale`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {site.onSale}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/search`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.search}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/bundle-builder`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.bundleBuilder}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/quote-request`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.quoteRequest}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/order-tracking`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.orderTracking}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/warranty-check`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.warrantyCheck}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/guides`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {guides.title}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/repair-request`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.repairRequest}
                  </Link>
                </li>
                <li className="min-w-0">
                  <Link
                    href={`/${locale}/repair-tracking`}
                    className={FOOTER_LINK_CLASS}
                  >
                    {footer.repairTracking}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 border-t border-white/12 pt-6">
          <p className="text-sm text-white/75">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
