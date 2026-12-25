"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { CheckIcon, ScaleIcon } from "lucide-react";

import { useCompare } from "@/lib/compare/use-compare";
import { formatTemplate } from "@/lib/format-template";

const NOTICE_DURATION_MS = 4000;

export type CompareButtonLabels = {
  compare: string;
  compareProduct: string;
  compareFull: string;
  compareStorageError: string;
};

type CompareButtonProps = {
  productId: number;
  productName: string;
  labels: CompareButtonLabels;
  variant?: "card" | "detail";
  className?: string;
};

type CompareNotice = {
  kind: "limit" | "error";
  message: string;
};

/** Small client toggle that adds or removes a product from the compare list. */
export function CompareButton({
  productId,
  productName,
  labels,
  variant = "card",
  className,
}: CompareButtonProps) {
  const { has, add, remove } = useCompare();
  const [notice, setNotice] = useState<CompareNotice | null>(null);
  const timerRef = useRef<number | null>(null);

  const isCompared = has(productId);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function showNotice(next: CompareNotice) {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setNotice(next);
    timerRef.current = window.setTimeout(() => {
      setNotice(null);
      timerRef.current = null;
    }, NOTICE_DURATION_MS);
  }

  function clearNotice() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setNotice(null);
  }

  function handleClick() {
    if (isCompared) {
      const result = remove(productId);
      if (result.ok) {
        clearNotice();
      } else {
        showNotice({ kind: "error", message: labels.compareStorageError });
      }
      return;
    }

    const result = add(productId);
    if (result.ok) {
      clearNotice();
    } else if (result.error === "compareFull") {
      showNotice({ kind: "limit", message: labels.compareFull });
    } else {
      showNotice({ kind: "error", message: labels.compareStorageError });
    }
  }

  const ariaLabel = formatTemplate(labels.compareProduct, {
    name: productName,
  });

  if (variant === "detail") {
    return (
      <div className={cn("min-w-0", className)}>
        <button
          type="button"
          aria-pressed={isCompared}
          aria-label={ariaLabel}
          onClick={handleClick}
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none sm:min-h-10",
            isCompared
              ? "border-primary bg-muted text-primary-text"
              : "border-border bg-card text-foreground hover:border-border-strong hover:text-primary-text",
          )}
        >
          {isCompared ? (
            <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <ScaleIcon className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{labels.compare}</span>
        </button>

        {notice && (
          <p
            role={notice.kind === "error" ? "alert" : "status"}
            className={cn(
              "mt-1.5 text-xs leading-snug font-medium",
              notice.kind === "error"
                ? "text-destructive"
                : "text-primary-text",
            )}
          >
            {notice.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative min-w-0", className)}>
      <button
        type="button"
        aria-pressed={isCompared}
        aria-label={ariaLabel}
        onClick={handleClick}
        className={cn(
          "inline-flex min-h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10 sm:px-2.5",
          isCompared
            ? "bg-muted text-primary-text"
            : "text-muted-foreground hover:bg-muted/70 hover:text-primary-text",
        )}
      >
        {isCompared ? (
          <CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <ScaleIcon className="size-3.5 shrink-0" aria-hidden="true" />
        )}
        <span className="truncate">{labels.compare}</span>
      </button>

      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-none absolute bottom-[calc(100%+6px)] left-0 z-30 w-36 rounded-lg border bg-card px-2.5 py-1.5 text-left text-xs leading-snug font-medium shadow-md sm:w-44",
            notice.kind === "error"
              ? "border-destructive/40 text-destructive"
              : "border-primary/35 text-foreground",
          )}
        >
          {notice.message}
        </p>
      )}
    </div>
  );
}
