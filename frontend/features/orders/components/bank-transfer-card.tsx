"use client";

import { InfoIcon, QrCodeIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { OrderTracking } from "@/lib/orders/types";

import { CopyButton } from "./copy-button";

type BankTransferCardProps = {
  order: OrderTracking;
  labels: Dictionary["orderTracking"];
};

export function BankTransferCard({ order, labels }: BankTransferCardProps) {
  const currency: Currency = order.currency === "usd" ? "USD" : "VND";

  if (order.bankTransfer) {
    const { bankTransfer } = order;
    const formattedAmount = formatPrice(bankTransfer.amount, currency);

    return (
      <section
        aria-labelledby="bank-transfer-heading"
        className="space-y-5 rounded-xl border border-primary/25 bg-card p-5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <QrCodeIcon
            className="size-5 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <h2
            id="bank-transfer-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {labels.bankTransferHeading}
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
          <div className="flex justify-center md:justify-start">
            <div className="stay-light inline-block rounded-xl border border-border bg-image-well p-3 shadow-xs">
              <QRCodeSVG
                value={bankTransfer.qrPayload}
                size={224}
                level="M"
                marginSize={4}
                bgColor="#FFFFFF"
                fgColor="#000000"
                role="img"
                aria-label={formatTemplate(labels.qrAriaLabel, {
                  code: order.code,
                })}
                className="block h-auto max-w-full"
              />
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <dl className="divide-y divide-border rounded-lg border border-border bg-muted/20">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <dt className="text-sm text-muted-foreground">
                  {labels.bankName}
                </dt>
                <dd className="text-sm font-semibold break-words text-foreground sm:text-base">
                  {bankTransfer.bankName}
                </dd>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">
                    {labels.accountNumber}
                  </dt>
                  <dd className="font-mono text-base font-bold break-all text-foreground">
                    {bankTransfer.accountNumber}
                  </dd>
                </div>
                <CopyButton
                  value={bankTransfer.accountNumber}
                  fieldLabel={labels.accountNumber}
                  copyText={labels.copy}
                  copiedText={labels.copied}
                  copyAriaTemplate={labels.copyLabel}
                  copiedAnnouncementTemplate={labels.copiedAnnouncement}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <dt className="text-sm text-muted-foreground">
                  {labels.accountName}
                </dt>
                <dd className="text-sm font-semibold break-words text-foreground sm:text-base">
                  {bankTransfer.accountName}
                </dd>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">
                    {labels.transferAmount}
                  </dt>
                  <dd className="text-base font-bold text-primary-text">
                    {formattedAmount}
                  </dd>
                </div>
                <CopyButton
                  value={String(bankTransfer.amount)}
                  fieldLabel={labels.transferAmount}
                  copyText={labels.copy}
                  copiedText={labels.copied}
                  copyAriaTemplate={labels.copyLabel}
                  copiedAnnouncementTemplate={labels.copiedAnnouncement}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">
                    {labels.transferContent}
                  </dt>
                  <dd className="font-mono text-base font-bold break-all text-foreground">
                    {bankTransfer.content}
                  </dd>
                </div>
                <CopyButton
                  value={bankTransfer.content}
                  fieldLabel={labels.transferContent}
                  copyText={labels.copy}
                  copiedText={labels.copied}
                  copyAriaTemplate={labels.copyLabel}
                  copiedAnnouncementTemplate={labels.copiedAnnouncement}
                />
              </div>
            </dl>

            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
              <p className="font-medium">{labels.keepContentNotice}</p>
              {order.shippingFee === null && (
                <p className="text-amber-900 dark:text-amber-300">
                  {labels.amountExcludesShipping}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (
    order.paymentMethod === "bankTransfer" &&
    order.paymentStatus === "unpaid" &&
    order.status !== "cancelled"
  ) {
    return (
      <section
        aria-labelledby="bank-transfer-pending-heading"
        className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-foreground"
      >
        <InfoIcon
          className="mt-0.5 size-5 shrink-0 text-primary-text"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h2 id="bank-transfer-pending-heading" className="font-semibold">
            {labels.bankTransferHeading}
          </h2>
          <p className="text-muted-foreground">{labels.bankTransferPending}</p>
        </div>
      </section>
    );
  }

  return null;
}
