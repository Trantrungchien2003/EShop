import { Suspense } from "react";
import type { Metadata } from "next";

import { OrderCompleteView } from "@/features/orders/components/order-complete-view";
import { FreshContent } from "@/components/fresh-content";
import { OrderCompleteSkeleton } from "@/features/orders/components/order-skeleton";
import type { OrderCompleteLabels } from "@/features/orders/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { orderComplete } = await getDictionary();

  return {
    title: orderComplete.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function OrderCompletePageContent() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const labels: OrderCompleteLabels = {
    ...dictionary.orderComplete,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
    originalPrice: dictionary.product.originalPrice,
    tracking: dictionary.orderTracking,
    account: {
      orderSaved: dictionary.account.orderSaved,
      viewInAccount: dictionary.account.viewInAccount,
    },
  };

  return (
    <FreshContent>
      <OrderCompleteView locale={locale} labels={labels} />
    </FreshContent>
  );
}

export default function OrderCompletePage() {
  return (
    <Suspense fallback={<OrderCompleteSkeleton />}>
      <OrderCompletePageContent />
    </Suspense>
  );
}
