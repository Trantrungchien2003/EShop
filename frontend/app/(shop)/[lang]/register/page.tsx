import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { AuthCard } from "@/features/account/components/auth-card";
import { AuthCardSkeleton } from "@/features/account/components/auth-card-skeleton";
import { RegisterForm } from "@/features/account/components/register-form";
import type { AccountLabels } from "@/features/account/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getDictionary();

  return {
    title: account.registerTitle,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function RegisterPageContent() {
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
        tab="register"
        title={labels.registerTitle}
        description={labels.registerDescription}
        labels={labels}
      >
        <RegisterForm locale={locale} labels={labels} />
      </AuthCard>
    </FreshContent>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton tabs rows={6} />}>
      <RegisterPageContent />
    </Suspense>
  );
}
