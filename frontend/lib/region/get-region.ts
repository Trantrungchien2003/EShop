import "server-only";

import { cookies } from "next/headers";

import { parseRegion, REGION_COOKIE, type Region } from "./region";

export async function getRegion(): Promise<Region> {
  const value = (await cookies()).get(REGION_COOKIE)?.value;
  return parseRegion(value);
}
