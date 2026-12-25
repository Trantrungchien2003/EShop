"use client";

import { useEffect, useState } from "react";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "../product-detail-helpers";

type Props = { productId: number; currency: Currency; label: string };

export function ResellerPrice(props: Props) {
  const session = useCustomerSession();
  const level =
    session.status === "signedIn" ? session.customer.resellerLevel : null;
  return level == null ? null : (
    <CustomerPrice key={level} {...props} level={level} />
  );
}

function CustomerPrice({
  productId,
  currency,
  label,
  level,
}: Props & { level: number }) {
  const [price, setPrice] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch(
        `/api/account/reseller-prices?ids=${productId}&currency=${currency.toLowerCase()}`,
        { cache: "no-store", signal: controller.signal },
      );
      if (!response.ok) return;
      const result: {
        level: number | null;
        items: { productId: number; price: number }[];
      } = await response.json();
      if (!controller.signal.aborted && result.level === level)
        setPrice(
          result.items.find((item) => item.productId === productId)?.price ??
            null,
        );
    }
    void load().catch(() => {
      /* The public price remains available. */
    });
    return () => controller.abort();
  }, [productId, currency, level]);
  return price == null ? null : (
    <p className="font-semibold text-primary-text">
      {formatTemplate(label, { price: formatPrice(price, currency) })}
    </p>
  );
}
