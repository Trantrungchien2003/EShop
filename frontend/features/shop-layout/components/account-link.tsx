"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";
import { cn } from "cn";
import {
  ChevronDownIcon,
  CircleUserRoundIcon,
  HeartIcon,
  LogOutIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { signOut } from "@/lib/account/account-api";
import {
  getAccountHref,
  getSignInHref,
  getWishlistHref,
} from "@/lib/account/account-paths";
import { loadFullPage } from "@/lib/account/load-full-page";
import type { Locale } from "@/lib/i18n/locales";
import { useWishlist } from "@/lib/wishlist/use-wishlist";

export type AccountLinkLabels = {
  signIn: string;
  register: string;
  account: string;
  accountMenu: string;
  wishlist: string;
  signOut: string;
  signingOut: string;
  signInOrRegister: string;
};

type AccountLinkProps = {
  locale: Locale;
  labels: AccountLinkLabels;
};

const LINK_CLASS =
  "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:outline-none motion-reduce:transition-none sm:min-h-10 sm:min-w-10 lg:px-2.5";

/**
 * "Sign in / Register" for guests and an account menu (account, wishlist, sign out)
 * for a signed-in customer. Only the browser knows the session, so pages stay static;
 * until the API answers, the guest link keeps its place without showing.
 */
export function AccountLink({ locale, labels }: AccountLinkProps) {
  const { session, ids: wishlistIds } = useWishlist();
  const router = useRouter();
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await signOut();
    loadFullPage(`/${locale}`);
  }

  if (session.status === "signedIn") {
    return (
      <div ref={containerRef} onBlur={handleBlur} className="relative shrink-0">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? menuId : undefined}
          aria-label={labels.account}
          onClick={() => setIsOpen((open) => !open)}
          className={cn(LINK_CLASS, isOpen && "bg-white/18")}
        >
          <CircleUserRoundIcon className="size-5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline" aria-hidden="true">
            {labels.account}
          </span>
          <ChevronDownIcon
            className={cn(
              "hidden size-3.5 shrink-0 transition-[rotate] duration-150 motion-reduce:transition-none lg:inline",
              isOpen && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>

        {isOpen && (
          <nav
            id={menuId}
            aria-label={labels.accountMenu}
            className="absolute top-full right-0 z-50 mt-2 w-56 tile-3d p-1.5 text-foreground"
          >
            <div className="mb-1 border-b border-border px-2.5 py-2">
              <p className="truncate text-sm font-bold text-foreground">
                {session.customer.fullName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {session.customer.email}
              </p>
            </div>

            <ul className="space-y-0.5">
              <li>
                <Link
                  href={getAccountHref(locale)}
                  onClick={() => setIsOpen(false)}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10"
                >
                  <CircleUserRoundIcon
                    className="size-4 shrink-0 text-primary-text"
                    aria-hidden="true"
                  />
                  <span>{labels.account}</span>
                </Link>
              </li>

              <li>
                <Link
                  href={getWishlistHref(locale)}
                  onClick={() => setIsOpen(false)}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <HeartIcon
                      className="size-4 shrink-0 text-primary-text"
                      aria-hidden="true"
                    />
                    <span className="truncate">{labels.wishlist}</span>
                  </span>
                  {wishlistIds.length > 0 && (
                    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-bold price text-primary-text">
                      {wishlistIds.length}
                    </span>
                  )}
                </Link>
              </li>
            </ul>

            <div className="my-1 border-t border-border" role="separator" />

            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:min-h-10"
            >
              <LogOutIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>{signingOut ? labels.signingOut : labels.signOut}</span>
            </button>
          </nav>
        )}
      </div>
    );
  }

  // Comes back to this page after signing in. Read on click, because the server does not render the query.
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    router.push(
      getSignInHref(
        locale,
        "sign-in",
        window.location.pathname + window.location.search,
      ),
    );
  }

  return (
    <Link
      href={getSignInHref(locale, "sign-in")}
      aria-label={labels.signInOrRegister}
      onClick={handleClick}
      className={cn(LINK_CLASS, session.status === "loading" && "invisible")}
    >
      <UserRoundIcon className="size-5" aria-hidden="true" />
      <span className="hidden lg:inline" aria-hidden="true">
        {labels.signIn}
        <span className="hidden xl:inline"> / {labels.register}</span>
      </span>
    </Link>
  );
}
