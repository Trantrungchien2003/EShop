import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";

import type { PublicStoreInfo } from "./types";

export type { PublicStoreInfo } from "./types";

/** Reads public store info once per request. Returns null when the API cannot be reached. */
export const getPublicStore = cache(
  async (): Promise<PublicStoreInfo | null> => {
    try {
      return await getFromPublicApi<PublicStoreInfo>("/api/store");
    } catch (error) {
      // Next.js uses errors for its own signals, such as dynamic rendering or redirects.
      unstable_rethrow(error);
      console.error("The store information could not be loaded.", error);
      return null;
    }
  },
);
