import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { quoteRequest } = await getDictionary();

  return {
    title: quoteRequest.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function QuoteRequestPage() {
  const [locale, { quoteRequest }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <section className="space-y-4 py-12 text-center">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {quoteRequest.title}
      </h1>
      <p className="mx-auto max-w-md text-muted-foreground">
        {quoteRequest.comingSoon}
      </p>
      <div className="pt-2">
        <Button
          className="min-h-10 sm:min-h-9"
          nativeButton={false}
          render={<Link href={`/${locale}`} />}
        >
          {quoteRequest.backHome}
        </Button>
      </div>
    </section>
  );
}
