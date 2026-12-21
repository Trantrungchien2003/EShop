import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { OrderTrackingSkeleton } from "@/features/orders/components/order-skeleton";
import { OrderTrackingView } from "@/features/orders/components/order-tracking-view";
import type { OrderTrackingLabels } from "@/features/orders/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { orderTracking }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return {
    title: orderTracking.title,
    description: orderTracking.description,
    alternates: {
      canonical: `/${locale}/order-tracking`,
      languages: {
        vi: "/vi/order-tracking",
        en: "/en/order-tracking",
      },
    },
  };
}

async function OrderTrackingPageContent() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const labels: OrderTrackingLabels = {
    ...dictionary.orderTracking,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
    originalPrice: dictionary.product.originalPrice,
  };

  return (
    <FreshContent>
      <OrderTrackingView locale={locale} labels={labels} />
    </FreshContent>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackingPageContent />
    </Suspense>
  );
}
