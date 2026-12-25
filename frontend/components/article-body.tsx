import Image from "next/image";
import Link from "next/link";
import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import { parseArticleBody, parseInline } from "@/lib/articles/article-body";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

function inline(text: string) {
  return parseInline(text).map(({ text, bold, href }, i) => {
    if (bold) return <strong key={i}>{text}</strong>;
    if (!href) return text;
    const className =
      "text-primary-text underline underline-offset-4 hover:text-primary-hover-text";
    return href.startsWith("/") ? (
      <Link key={i} href={href} className={className}>
        {text}
      </Link>
    ) : (
      <a
        key={i}
        className={className}
        href={href}
        target="_blank"
        rel="noopener noreferrer nofollow"
      >
        {text}
      </a>
    );
  });
}

export function ArticleBody({
  body,
  products,
  locale,
  currency,
  labels,
}: {
  body: string;
  products: CatalogProduct[];
  locale: Locale;
  currency: Currency;
  labels: ProductCardLabels;
}) {
  const cards = new Map(products.map((p) => [p.sku.toLowerCase(), p]));
  const column = "mx-auto max-w-[70ch]";
  return (
    <div className="space-y-5 text-base leading-relaxed wrap-anywhere text-foreground">
      {parseArticleBody(body).map((block, index) => {
        switch (block.type) {
          case "products": {
            const row = block.skus.flatMap(
              (sku) => cards.get(sku.toLowerCase()) ?? [],
            );
            return row.length ? (
              <div
                key={index}
                className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-3 lg:grid-cols-4"
              >
                {row.map((product, i) => (
                  <ProductCard
                    key={i}
                    product={product}
                    labels={labels}
                    locale={locale}
                    currency={currency}
                    headingLevel="h3"
                  />
                ))}
              </div>
            ) : null;
          }
          case "image":
            return (
              <figure className={column} key={index}>
                <Image
                  unoptimized
                  src={block.url}
                  alt={block.alt}
                  width={1200}
                  height={630}
                  className="h-auto w-full rounded-xl"
                />
              </figure>
            );
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List
                key={index}
                className={
                  column +
                  " space-y-2 pl-6 " +
                  (List === "ul" ? "list-disc" : "list-decimal")
                }
              >
                {block.items.map((item, i) => (
                  <li key={i}>{inline(item)}</li>
                ))}
              </List>
            );
          }
          case "h2":
            return (
              <div className={column + " pt-5"} key={index}>
                <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  {inline(block.text)}
                </h2>
              </div>
            );
          case "h3":
            return (
              <div className={column + " pt-2"} key={index}>
                <h3 className="text-lg font-bold">{inline(block.text)}</h3>
              </div>
            );
          case "p":
            return (
              <p key={index} className={column + " whitespace-pre-line"}>
                {inline(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
