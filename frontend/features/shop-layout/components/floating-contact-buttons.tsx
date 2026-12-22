import { cn } from "cn";
import { MailIcon, PhoneIcon } from "lucide-react";

import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getPublicStore } from "@/lib/store/get-public-store";

import {
  getFloatingContactLinks,
  type FloatingContactKind,
} from "../contact-links";

function ZaloBadge() {
  return (
    <span
      aria-hidden="true"
      className="text-[13px] leading-none font-bold tracking-tight"
    >
      Zalo
    </span>
  );
}

function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
      aria-hidden="true"
    >
      <path d="M20.5 11.8a8.5 8.5 0 0 1-12.5 7.5L3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 20.5 11.8Z" />
      <path d="M9.6 8.8c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.1 2.9c.1.2 2 3.1 4.9 4.2 2.4 1 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.1-.2-.2-.5-.3l-1.6-.8c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.5-.6c.1-.2.2-.3.2-.5 0-.2 0-.3-.1-.5l-.7-1.6Z" />
    </svg>
  );
}

const BUTTON_STYLES: Record<FloatingContactKind, string> = {
  zalo: "bg-[#0068FF] text-white hover:bg-[#0056d6]",
  call: "bg-emerald-700 text-white hover:bg-emerald-800",
  whatsApp: "bg-emerald-700 text-white hover:bg-emerald-800",
  email: "bg-primary text-primary-foreground hover:bg-primary/90",
};

function renderContactIcon(kind: FloatingContactKind) {
  switch (kind) {
    case "zalo":
      return <ZaloBadge />;
    case "call":
      return <PhoneIcon className="size-5" aria-hidden="true" />;
    case "whatsApp":
      return <WhatsAppIcon />;
    case "email":
      return <MailIcon className="size-5" aria-hidden="true" />;
  }
}

export async function FloatingContactButtons() {
  const [store, region, { contact }] = await Promise.all([
    getPublicStore(),
    getRegion(),
    getDictionary(),
  ]);

  const links = getFloatingContactLinks(store, region);
  if (links.length === 0) return null;

  const ariaLabels: Record<FloatingContactKind, string> = {
    zalo: contact.zalo,
    call: contact.call,
    whatsApp: contact.whatsApp,
    email: contact.email,
  };

  return (
    <aside
      aria-label={contact.regionLabel}
      className="fixed right-4 bottom-4 z-40 flex flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      {links.map((link) => (
        <a
          key={link.kind}
          href={link.href}
          aria-label={ariaLabels[link.kind]}
          target={link.external ? "_blank" : undefined}
          rel={link.external ? "noopener noreferrer" : undefined}
          className={cn(
            "inline-flex size-12 items-center justify-center rounded-full shadow-lg ring-1 ring-black/10 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none",
            BUTTON_STYLES[link.kind],
          )}
        >
          {renderContactIcon(link.kind)}
        </a>
      ))}
    </aside>
  );
}
