import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getPublicStore } from "@/lib/store/get-public-store";

import type { ChatWidgetLabels } from "../types";
import { ChatWidget } from "./chat-widget";

/** Server wrapper rendered inside Suspense so region and store details stream in cleanly. */
export async function ChatWidgetLoader() {
  const [locale, region, store, dictionary] = await Promise.all([
    getLocale(),
    getRegion(),
    getPublicStore(),
    getDictionary(),
  ]);

  const labels: ChatWidgetLabels = {
    ...dictionary.chat,
    quoteOnly: dictionary.product.quoteOnly,
    originalPrice: dictionary.product.originalPrice,
    outOfStock: dictionary.product.outOfStock,
  };

  return (
    <ChatWidget
      locale={locale}
      region={region}
      initialStore={store}
      labels={labels}
    />
  );
}
