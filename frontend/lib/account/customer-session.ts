import type { Customer } from "./types";

export type CustomerSession =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "signedIn"; customer: Customer };

const LOADING: CustomerSession = { status: "loading" };

let session: CustomerSession = LOADING;
let request: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setSession(next: CustomerSession): void {
  session = next;
  for (const listener of listeners) listener();
}

/**
 * Asks the API once per page load who is signed in; the session cookie is HttpOnly, so the browser cannot tell.
 * A failed request counts as a guest, so the rest of the shop keeps working. Signing in or out loads a whole new
 * page, which asks again.
 */
function load(): void {
  request ??= fetch("/api/account/me", { cache: "no-store" })
    .then(async (response) => {
      setSession(
        response.status === 200
          ? {
              status: "signedIn",
              customer: (await response.json()) as Customer,
            }
          : { status: "guest" },
      );
    })
    .catch(() => setSession({ status: "guest" }));
}

// Start asking as soon as this module runs in the browser, without waiting for hydration to subscribe.
if (typeof window !== "undefined" && typeof fetch === "function") {
  load();
}

export function subscribeCustomerSession(listener: () => void): () => void {
  listeners.add(listener);
  load();
  return () => {
    listeners.delete(listener);
  };
}

export function getCustomerSessionSnapshot(): CustomerSession {
  return session;
}

/** The server never knows the session, so the first render always shows the loading state. */
export function getCustomerSessionServerSnapshot(): CustomerSession {
  return LOADING;
}

/** Shows a changed name or phone number everywhere on the page, the header included. */
export function setSignedInCustomer(customer: Customer): void {
  setSession({ status: "signedIn", customer });
}
