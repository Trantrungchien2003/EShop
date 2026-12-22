import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { AuthCard } from "@/features/account/components/auth-card";
import { AuthCardSkeleton } from "@/features/account/components/auth-card-skeleton";
import { SignInForm } from "@/features/account/components/sign-in-form";
import type { AccountLabels } from "@/features/account/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getDictionary();

  return {
    title: account.signInTitle,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function SignInPageContent() {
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
        tab="sign-in"
        title={labels.signInTitle}
        description={labels.signInDescription}
        labels={labels}
      >
        <SignInForm locale={locale} labels={labels} />
      </AuthCard>
    </FreshContent>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton tabs rows={4} />}>
      <SignInPageContent />
    </Suspense>
  );
}
