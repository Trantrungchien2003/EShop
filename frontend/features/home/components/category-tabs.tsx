"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "cn";

export type CategoryTab = {
  id: number;
  name: string;
  panel: ReactNode;
};

type CategoryTabsProps = {
  label: string;
  tabs: readonly CategoryTab[];
};

/**
 * One category's products at a time, so the home page stays short. After the
 * first change of tab, the new products slide in from the side of the tab.
 */
export function CategoryTabs({ label, tabs }: CategoryTabsProps) {
  const baseId = useId();
  const [selected, setSelected] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev" | null>(null);

  function select(index: number) {
    if (index === selected) return;
    setDirection(index > selected ? "next" : "prev");
    setSelected(index);
  }

  function focusTab(index: number) {
    const next = (index + tabs.length) % tabs.length;
    select(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowRight") focusTab(selected + 1);
    else if (event.key === "ArrowLeft") focusTab(selected - 1);
    else if (event.key === "Home") focusTab(0);
    else if (event.key === "End") focusTab(tabs.length - 1);
    else return;
    event.preventDefault();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="mb-4 flex [scrollbar-width:thin] gap-2 overflow-x-auto pb-2"
      >
        {tabs.map((tab, index) => {
          const isSelected = index === selected;
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${index}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={handleKeyDown}
              className={cn(
                "min-h-10 shrink-0 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap transition-[translate,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none",
                isSelected
                  ? "translate-y-[3px] border-primary bg-primary text-white shadow-[0_1px_0_var(--sky-deep)]"
                  : "border-border bg-white text-foreground shadow-[0_4px_0_var(--sky-edge)] hover:text-primary",
              )}
            >
              {tab.name}
            </button>
          );
        })}
      </div>

      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          id={`${baseId}-panel-${index}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${index}`}
          hidden={index !== selected}
          data-enter={direction ?? undefined}
          onAnimationEnd={(event) => {
            // Forget the direction once the products have arrived, or they would
            // slide in again when Next.js shows the kept page again.
            if (
              event.currentTarget.getAnimations?.({ subtree: true }).length ===
              0
            ) {
              setDirection(null);
            }
          }}
          className="category-tab-panel"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
