/** True on a public demo (DEMO_MODE=true), which says so on every customer page and stays out of search results. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}
