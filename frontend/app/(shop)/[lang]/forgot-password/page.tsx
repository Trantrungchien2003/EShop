import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { AuthCard } from "@/features/account/components/auth-card";
import { AuthCardSkeleton } from "@/features/account/components/auth-card-skeleton";
import { ForgotPasswordForm } from "@/features/account/components/forgot-password-form";
import type { AccountLabels } from "@/features/account/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getDictionary();

  return {
    title: account.forgotTitle,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function ForgotPasswordPageContent() {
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
        title={labels.forgotTitle}
        description={labels.forgotDescription}
        labels={labels}
      >
        <ForgotPasswordForm locale={locale} labels={labels} />
      </AuthCard>
    </FreshContent>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton rows={2} />}>
      <ForgotPasswordPageContent />
    </Suspense>
  );
}
