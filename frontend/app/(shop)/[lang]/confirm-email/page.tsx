import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { AuthCard } from "@/features/account/components/auth-card";
import { AuthCardSkeleton } from "@/features/account/components/auth-card-skeleton";
import { ConfirmEmailView } from "@/features/account/components/confirm-email-view";
import type { AccountLabels } from "@/features/account/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getDictionary();

  return {
    title: account.confirmEmailTitle,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function ConfirmEmailPageContent() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const labels: AccountLabels = {
    ...dictionary.account,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
  };

  return (
    <FreshContent>
      <AuthCard
        locale={locale}
        title={labels.confirmEmailTitle}
        description=""
        labels={labels}
      >
        <ConfirmEmailView locale={locale} labels={labels} />
      </AuthCard>
    </FreshContent>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton rows={2} />}>
      <ConfirmEmailPageContent />
    </Suspense>
  );
}
