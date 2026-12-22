/**
 * Opens a shop page with a full page load. Signing in or out and deleting the account go through here, so that nothing
 * of the previous customer stays in the memory of the open page, as it would when moving between pages. `replace`
 * leaves the current page out of the history, for a sign-in page that a signed-in customer should not come back to.
 */
export function loadFullPage(href: string, { replace = false } = {}): void {
  if (replace) {
    window.location.replace(href);
  } else {
    window.location.assign(href);
  }
}
