import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { AccountSkeleton } from "@/features/account/components/account-skeleton";
import { AccountView } from "@/features/account/components/account-view";
import type { AccountLabels } from "@/features/account/types";
import { AccountOrderList } from "@/features/orders/components/account-order-list";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getDictionary();

  return {
    title: account.accountTitle,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function AccountPageContent() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const { account, catalog, orderTracking } = dictionary;
  const labels: AccountLabels = {
    ...account,
    home: catalog.home,
    breadcrumbNav: catalog.breadcrumb,
  };

  return (
    <FreshContent>
      <AccountView
        locale={locale}
        labels={labels}
        orders={
          <AccountOrderList
            locale={locale}
            labels={{
              heading: account.ordersHeading,
              empty: account.ordersEmpty,
              guestHint: account.ordersGuestHint,
              trackingLink: account.ordersTrackingLink,
              loadError: account.ordersLoadError,
              retry: account.retry,
              placedAt: account.orderPlacedAt,
              moreProducts: account.orderMoreProducts,
              quantity: account.orderQuantity,
              viewOrder: account.viewOrder,
              statuses: orderTracking.statuses,
              paymentStatuses: orderTracking.paymentStatuses,
            }}
          />
        }
      />
    </FreshContent>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountPageContent />
    </Suspense>
  );
}
