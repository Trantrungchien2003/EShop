"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatTemplate } from "@/lib/format-template";

type CopyButtonProps = {
  value: string;
  fieldLabel: string;
  copyText: string;
  copiedText: string;
  copyAriaTemplate: string;
  copiedAnnouncementTemplate: string;
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to a temporary textarea when clipboard API is blocked (e.g. plain HTTP).
    }
  }

  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

export function CopyButton({
  value,
  fieldLabel,
  copyText,
  copiedText,
  copyAriaTemplate,
  copiedAnnouncementTemplate,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    const ok = await copyTextToClipboard(value);
    if (!ok) return;

    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2000);
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopy}
        aria-label={formatTemplate(copyAriaTemplate, { label: fieldLabel })}
        className="min-h-10 shrink-0 cursor-pointer gap-1.5 px-3 sm:min-h-8"
      >
        {copied ? (
          <>
            <CheckIcon
              className="size-4 text-emerald-700 dark:text-emerald-300"
              aria-hidden="true"
            />
            <span>{copiedText}</span>
          </>
        ) : (
          <>
            <CopyIcon className="size-4" aria-hidden="true" />
            <span>{copyText}</span>
          </>
        )}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied
          ? formatTemplate(copiedAnnouncementTemplate, { label: fieldLabel })
          : ""}
      </span>
    </>
  );
}
