import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export default async function NotFound() {
  const locale = await getLocale();
  const { notFound } = await getDictionary();

  return (
    <section className="space-y-4 py-16 text-center">
      <h1 className="text-2xl font-bold">{notFound.title}</h1>
      <p className="text-muted-foreground">{notFound.description}</p>
      <Link href={`/${locale}`} className={cn(buttonVariants())}>
        {notFound.backHome}
      </Link>
    </section>
  );
}
