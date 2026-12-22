import { Suspense } from "react";
import type { Metadata } from "next";

import { PaymentResultSkeleton } from "@/features/orders/components/order-skeleton";
import { PaymentResultView } from "@/features/orders/components/payment-result-view";
import type { PaymentResultLabels } from "@/features/orders/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { paymentResult } = await getDictionary();

  return {
    title: paymentResult.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function PaymentResultPage() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const labels: PaymentResultLabels = {
    ...dictionary.paymentResult,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
  };

  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResultView locale={locale} labels={labels} />
    </Suspense>
  );
}
