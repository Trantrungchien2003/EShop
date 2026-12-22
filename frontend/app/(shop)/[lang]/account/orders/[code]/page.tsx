import { Suspense } from "react";
import type { Metadata } from "next";

import { AccountOrderView } from "@/features/orders/components/account-order-view";
import { AccountOrderSkeleton } from "@/features/orders/components/order-skeleton";
import { formatTemplate } from "@/lib/format-template";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

type AccountOrderPageProps = {
  params: Promise<{ lang: string; code: string }>;
};

function decodeOrderCode(code: string): string {
  try {
    return decodeURIComponent(code);
  } catch {
    return code;
  }
}

export async function generateMetadata({
  params,
}: AccountOrderPageProps): Promise<Metadata> {
  const [{ account }, { code }] = await Promise.all([getDictionary(), params]);

  return {
    title: formatTemplate(account.orderTitle, {
      code: decodeOrderCode(code),
    }),
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function AccountOrderPageContent({ params }: AccountOrderPageProps) {
  const [locale, dictionary, { code }] = await Promise.all([
    getLocale(),
    getDictionary(),
    params,
  ]);
  const { account, catalog, orderTracking, product } = dictionary;

  return (
    <AccountOrderView
      locale={locale}
      code={decodeOrderCode(code)}
      labels={{
        ...orderTracking,
        home: catalog.home,
        breadcrumbNav: catalog.breadcrumb,
        originalPrice: product.originalPrice,
        title: account.orderTitle,
        notFound: account.orderNotFound,
        backToAccount: account.backToAccount,
        accountTitle: account.accountTitle,
        failed: account.failed,
      }}
    />
  );
}

export default function AccountOrderPage(props: AccountOrderPageProps) {
  return (
    <Suspense fallback={<AccountOrderSkeleton />}>
      <AccountOrderPageContent {...props} />
    </Suspense>
  );
}
