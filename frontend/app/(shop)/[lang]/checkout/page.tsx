import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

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

export default async function CheckoutPage() {
  const [locale, { checkout }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <section className="space-y-4 py-12 text-center">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {checkout.title}
      </h1>
      <p className="mx-auto max-w-md text-muted-foreground">
        {checkout.comingSoon}
      </p>
      <div className="pt-2">
        <Button
          className="min-h-10 sm:min-h-9"
          nativeButton={false}
          render={<Link href={`/${locale}/cart`} />}
        >
          {checkout.backToCart}
        </Button>
      </div>
    </section>
  );
}
