import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { CheckoutPageSkeleton } from "@/features/checkout/components/checkout-skeleton";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { InternationalCheckoutNotice } from "@/features/checkout/components/international-checkout-notice";
import type { CheckoutLabels } from "@/features/checkout/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getPublicStore } from "@/lib/store/get-public-store";

export async function generateMetadata(): Promise<Metadata> {
  const { checkout } = await getDictionary();

  return {
    title: checkout.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function CheckoutPageContent() {
  const [locale, dictionary, region] = await Promise.all([
    getLocale(),
    getDictionary(),
    getRegion(),
  ]);

  const labels: CheckoutLabels = {
    ...dictionary.checkout,
    home: dictionary.catalog.home,
    cart: dictionary.cart.breadcrumb,
    breadcrumbNav: dictionary.catalog.breadcrumb,
    originalPrice: dictionary.product.originalPrice,
    tierNote: dictionary.product.tierNote,
    resellerNote: dictionary.product.resellerNote,
    deliverTo: dictionary.site.deliverTo,
    regionVn: dictionary.site.regionVn,
    account: {
      checkoutSignedIn: dictionary.account.checkoutSignedIn,
      signInTab: dictionary.account.signInTab,
      createAccount: dictionary.account.createAccount,
      emailConfirmation: {
        ...dictionary.account.emailConfirmation,
        tooManyRequests: dictionary.account.tooManyRequests,
        sessionExpired: dictionary.account.sessionExpired,
        signIn: dictionary.account.signInTab,
        failed: dictionary.account.failed,
      },
    },
  };

  if (region === "international") {
    return <InternationalCheckoutNotice locale={locale} labels={labels} />;
  }

  const store = await getPublicStore();
  const acceptsBankTransfer = store?.acceptsBankTransfer ?? false;

  return (
    <FreshContent>
      <CheckoutView
        locale={locale}
        acceptsBankTransfer={acceptsBankTransfer}
        labels={labels}
      />
    </FreshContent>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutPageSkeleton />}>
      <CheckoutPageContent />
    </Suspense>
  );
}
