---
name: ACHOEN
description: Online store for POS equipment; a crisp Vietnamese tech-retail storefront in brand red and white with an autumn-cat emblem.
colors:
  page-ground: "#f4f4f4"
  card-white: "#ffffff"
  surface-subtle: "#fafafa"
  surface-muted: "#f2f2f2"
  hairline-gray: "#e5e5e5"
  border-hover: "#d0d0d0"
  ink-primary: "#1f1f1f"
  ink-secondary: "#6b6b6b"
  brand-red: "#d70018"
  brand-red-hover: "#b80014"
  brand-red-deep: "#9e0012"
  brand-red-tint: "#fff5f5"
  brand-red-soft: "#fff0f1"
  autumn-maple: "#e04819"
  autumn-rust: "#9a3412"
  autumn-amber: "#f59e0b"
  cat-charcoal: "#1a1a1a"
typography:
  display:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.33
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.375
  price:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.375
rounded:
  control: "10px"
  button: "12px"
  card: "12px"
  banner: "12px"
  pill: "9999px"
spacing:
  gap-tight: "12px"
  gap: "16px"
  card-padding: "16px"
  banner-padding: "20px"
  section: "40px"
components:
  button-primary:
    backgroundColor: "{colors.brand-red}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.brand-red-hover}"
  button-secondary:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.brand-red}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  header-bar:
    backgroundColor: "{colors.brand-red}"
    textColor: "{colors.card-white}"
    height: "68px"
  search-input:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink-primary}"
    height: "44px"
  card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-padding}"
  sale-badge:
    backgroundColor: "{colors.brand-red}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  tab-selected:
    backgroundColor: "{colors.brand-red}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.button}"
    height: "40px"
---

# Design System: ACHOEN

## Overview

**Creative North Star: "The Crisp Red Counter"**

ACHOEN is a clean, high-density Vietnamese electronics retail storefront built for fast scanning. Search, categories, sliding banners, deals, and product rows share the first screens so a buyer immediately sees available POS hardware and clear prices. The visual world is flat, calm, and high-contrast: a neutral light gray page ground (`#f4f4f4`), pure white `12px`-rounded cards framed by hairline `#e5e5e5` borders, dark charcoal typography (`#1f1f1f`), and an energetic Vietnamese tech-retail Brand Red (`#d70018`) anchoring the sticky header, primary actions, wishlist hearts, and bold selling prices.

The storefront identity is anchored by the custom inline SVG **ACHOEN** emblem: bold typography beneath an autumn maple-leaf canopy (red-orange, rust brown, amber gold) with a curled black cat with luminous amber eyes resting on fallen maple leaves below. Nothing on the storefront is fabricated: prices, discounts, countdowns, and best sellers come directly from the API.

**Key Characteristics:**
- Dense, scannable Vietnamese retail layout: white top utility strip, sticky Brand Red (`#d70018`) header with ACHOEN logo, Categories mega-menu, Deliver-to selector, white search field, cart, account, and language switcher; 3-column home hero (category rail + flyout, tabbed slide banner + 3 promo tiles, customer welcome & business/support links); Brand Red gradient sale banner with up to 4 real on-sale mini product cards; Featured product tabs with a left Brand Red promo panel and category discovery filler cards; per-category promo + product carousels; industry solutions; brands; consultation band; and dark charcoal footer (`#1f1f1f`).
- Neutral light gray ground (`#f4f4f4`) with flat white cards (`12px` radius, `1px solid #e5e5e5`, subtle hover elevation instead of 3D tilt or thick colored edges).
- Bold Brand Red (`#d70018`, hover `#b80014`) across the sticky header, primary buttons, selling prices, discount badges, active tabs, section accent bars, and wishlist hearts.
- One customer typeface, Be Vietnam Pro, designed for Vietnamese diacritics, with tabular numerals (`tnum`) on every price and countdown digit.
- Pure CSS brand emblem motion compliant with WCAG 2.2.2 (auto-plays ≤ 5s on load, replays on hover/focus, completely still under `prefers-reduced-motion: reduce`).

## Brand Logo & Icons

### ACHOEN Inline SVG Emblem (`frontend/components/achoen-logo.tsx`)
- **Composition:** White rounded badge (`#ffffff` with subtle `#f4c7b8` rim) so the emblem reads crisply with high contrast on both the solid `#d70018` red header and the `#1f1f1f` dark footer.
  - **Top:** Autumn maple-leaf canopy along a subtle rust branch (`#e04819` red-orange, `#9a3412`/`#b45309` rust brown, `#f59e0b` amber gold).
  - **Center:** Bold `#1f1f1f` `ACHOEN` wordmark (contrast > 16:1 on white).
  - **Bottom:** Curled-up black cat (`#1a1a1a` silhouette, rust inner ears, luminous `#f59e0b` amber eyes with catchlights, curved tail) resting on a bed of autumn maple leaves.
- **Static App Icons:** `frontend/app/icon.svg` (tab favicon) and `frontend/app/apple-icon.tsx` (180×180 Apple touch icon) render a static circular ACHOEN medallion with the brand-red outer ring, warm cream interior, autumn maple leaves, and curled black cat with amber eyes.

### Named Logo Rules
**The Five-Second Logo Rule (WCAG 2.2.2).** The header logo animates with pure CSS (`transform` and `opacity` keyframes in `app/globals.css`, zero JS timers, no external libraries): three small maple leaves drift down from the canopy while the cat gently sways, bounces, and wags its tail. The auto-play entrance completes within 4.8 seconds and settles cleanly at rest. Hovering or keyboard-focusing the logo link (`.achoen-logo-trigger`) replays the animation via dedicated inner SVG groups so unhovering never retriggers the entrance. Under `prefers-reduced-motion: reduce`, all logo animations are disabled and falling leaves remain hidden. The footer logo uses `autoPlay={false}` and animates only on hover or focus.

## Colors

A neutral `#f4f4f4` ground, pure white cards, dark charcoal ink, and one strong Vietnamese tech-retail Brand Red (`#d70018`). Every foreground/background pair meets WCAG AA (≥ 4.5:1 for normal text).

### Primary
- **Brand Red** (`#d70018`): sticky header bar, primary buttons, selling prices (regular and sale), sale discount badges, wishlist hearts, active tabs, section accent bars, and links. White text on `#d70018` passes WCAG AA at **5.38:1**; `#d70018` on `#ffffff` is **5.38:1** and on `#f4f4f4` is **4.89:1**.
- **Brand Red Hover** (`#b80014`): primary button hover state and destructive/error text. White on `#b80014` is **6.89:1**.
- **Brand Red Deep** (`#9e0012`): dark end of the sale banner gradient.
- **Brand Red Tint** (`#fff5f5`): selected banner tab background, soft button hover tint, and subtle highlight surface (`#d70018` on `#fff5f5` is **5.04:1**).
- **Brand Red Soft** (`#fff0f1`): icon badge backgrounds and highlight chips.

### Neutral
- **Page Ground** (`#f4f4f4`): background of every customer page.
- **Card White** (`#ffffff`): product cards, panels, forms, search input, utility strip, and cart count badge.
- **Surface Subtle** (`#fafafa`): alternating comparison rows, chat disclosure strip, and service cells.
- **Surface Muted** (`#f2f2f2`): secondary pills, chips, skeletons, and filter hover fills (`#6b6b6b` on `#f2f2f2` is **4.76:1**; `#d70018` on `#f2f2f2` is **4.81:1**).
- **Hairline Gray** (`#e5e5e5`): 1px card borders and dividers.
- **Border Hover** (`#d0d0d0`): subtle card border darkening on hover.
- **Ink Primary** (`#1f1f1f`): headings, product names, primary copy, and dark footer surface (**16.5:1** on white).
- **Ink Secondary** (`#6b6b6b`): descriptions, counts, labels, and struck-through original prices (**5.33:1** on white, **4.85:1** on `#f4f4f4`).

### Emblem Accents (Logo & Favicon Only)
- **Autumn Maple** (`#e04819`), **Autumn Rust** (`#9a3412`), **Autumn Amber** (`#f59e0b`), and **Cat Charcoal** (`#1a1a1a`): used strictly inside the ACHOEN SVG logo and app icons, never as general UI chrome.

### Named Color Rules
**The Primary Red Rule.** Brand Red (`#d70018`) carries the storefront's retail energy: solid sticky header, primary CTAs, selling prices, discount badges, active states, and wishlist hearts. All surrounding page chrome stays neutral (`#f4f4f4`, `#ffffff`, `#e5e5e5`, `#1f1f1f`, `#6b6b6b`) so red draws the eye directly to actions and prices without visual noise.

**The Scannable Price Rule.** Selling prices on product cards, detail pages, mega-menus, bundle items, and comparison tables are set in bold Brand Red (`#d70018`) with tabular numerals; original prices when discounted sit beside them in struck-through `#6b6b6b`; discount percentages sit in a `#d70018` pill with white bold text.

## Typography

**Display, body and label font:** Be Vietnam Pro (Google Fonts, Latin and Vietnamese subsets, weights 400 to 800), with system sans-serif fallback. Staff pages keep Inter in `frontend/lib/admin-font.ts` so customer pages do not load it.

### Hierarchy
- **Display** (800, 2.25rem on wide screens, 1.5rem on phones, line height 1.15, tracking -0.02em): hero banner headlines.
- **Headline** (800, 1.25rem on phones and 1.5rem from 640px, tracking -0.015em): home section headings led by a 4px vertical Brand Red bar.
- **Title** (700, 15px, line height 1.375): category, industry, and promo tile names; product card titles use 500 weight clamped to 2 lines.
- **Price** (700, 18px on cards and 30px on detail pages, tabular numerals, tracking -0.01em): bold `#d70018` selling price; struck-through original price at 12px–16px in `#6b6b6b`.
- **Body** (400, 15–16px, line height 1.625): descriptions and policy text.
- **Label** (600, 12–13px): filter chips, counts, badges, and countdown labels.

### Named Typography Rules
**The Tabular Price Rule.** Every price and countdown digit uses `font-variant-numeric: tabular-nums` (`.price`) so rows align vertically and countdown digits never jitter.

**The Whole Word Rule.** Large Vietnamese headings keep compound words together with `\u00a0` in the dictionary (e.g., `home.title`).

## Layout

Content column max-width is `1440px` (`90rem`) with `16px` horizontal padding on phones, `24px` at `640px`, and `32px` at `1024px`.
- Home hero row: 3-column grid from `1280px` (`220px | minmax(0,1fr) | 260px`, `16px` gap): category rail on the left, tabbed sliding banner + 3 promo tiles in the center, and welcome + Business/Support links on the right. Between `1024px` and `1279px` the right links collapse into a horizontal chip strip below; below `1024px` only the center banner, 3 promo tiles, and chip strip show.
- Product carousels show 2 cards on phones, 3 at `640px`, 4 at `1024px`, and 5 at `1280px` (4 beside the `240–260px` Featured and category promo panels).
- Touch targets are at least `44px` (`min-h-11 sm:min-h-10`) on phones with zero horizontal page overflow at `375px`.
- Breakpoints: `640px` (`sm`), `768px` (`md`), `1024px` (`lg`), `1280px` (`xl`).

## Elevation & Motion

### Flat Surface & Subtle Shadow Vocabulary
Heavy 3D borders, blue pedestals, and mouse-tilt card transforms are removed in favor of clean, flat retail clarity:
- **Card / Tile at rest** (`0 1px 2px rgb(0 0 0 / 0.04)`, `1px solid #e5e5e5`, `12px` radius): product cards, panels, forms, and promo tiles.
- **Product Card on hover** (`0 8px 20px -8px rgb(0 0 0 / 0.14)`, border `#d0d0d0`, `150–180ms ease-out`): gentle lift without tilting or shifting layout.
- **Sticky Header** (`0 4px 12px -6px rgb(0 0 0 / 0.28)`): crisp separation over scrolling cards.
- **Floating Controls / Chat Panel** (`shadow-md`, `shadow-lg`, `shadow-2xl`): standard neutral shadows.

### Named Motion Rules
**The Purposeful Motion Rule.** Only two elements animate on load: the ACHOEN header logo (stops within 4.8 seconds and settles at rest, WCAG 2.2.2) and the hero banner slides (auto-advance every 5 seconds via `HERO_AUTOPLAY_MS`, pausing on pointer hover, keyboard focus, or a hidden tab). All other transitions answer user actions directly (slide push `500ms`, banner arrow hover/focus reveal `200ms ease-out` via opacity and `translate`, featured tab fade-in `200ms ease-out`, odometer countdown `280ms`, cart badge pop `500ms`, back-to-top fade `200ms`).

**The Stillness Rule.** Under `prefers-reduced-motion: reduce`, the ACHOEN logo stays completely still, hover transitions disable, hero slides cross-fade in `150ms`, hero prev/next arrows fade opacity without sliding, featured tabs swap without fading, countdown values cross-fade, and the cart count flashes softly without scaling.

## Shapes

Consistent `12px` (`rounded-xl`) corners across product cards, promo tiles, hero banner, primary/secondary buttons, and form panels; `10px` for compact header controls and inputs; `9999px` pills for badges, filter chips, and floating action buttons. Borders are `1px solid #e5e5e5`. Product photos sit on pure white `#ffffff`.

## Components

### Utility strip
Static `36px` white bar (`#ffffff`, `1px solid #e5e5e5` bottom border) above the sticky red header, hidden below `768px`. Left: order tracking, warranty check, quote request, and bundle builder links (`#4a4a4a` text with `#d70018` icons). Right: store phone from `/api/store` in bold `#d70018`.

### Header
Sticky `#d70018` Brand Red bar (`68px` tall from `1024px`, `--shop-sticky-h: 4.25rem`; `7.25rem` across two rows on phones) containing the white-badged ACHOEN SVG logo, translucent white-bordered "Danh mục / Categories" mega-menu trigger, "Giao đến / Deliver to" region selector, pure white search field with integrated `#d70018` search button, cart link with white/red count badge, account menu, and `EN`/`VI` language switcher.

### Product card
White `12px`-rounded card (`border-[#e5e5e5]`), pure white square photo area, top-left `#d70018` `-x%` sale pill when discounted, top-right `#1f1f1f/85` out-of-stock pill or white/red quote-only pill, 2-line `#1f1f1f` name, bold `#d70018` selling price (with `#6b6b6b` struck-through original price on sales), and bottom action row with Compare toggle and Brand Red Wishlist heart. Flat at rest; subtle border darken and soft neutral shadow on hover.

### Hero banner
White `12px`-rounded card with hairline-divided top tabs (active tab `#fff5f5` with `3px` `#d70018` bottom underline) over a sliding viewport: Brand Red gradient sale slide first when a sale runs (white `-x%` pill, white countdown blocks, white CTA), followed by clean white/light-gray category slides with cut-out hardware and `#d70018` price & CTA. Auto-advances every 5 seconds, pausing on pointer hover, keyboard focus, or a hidden tab (no pause button). Prev/next arrow buttons stay hidden at rest on pointer devices, fade and slide slightly inward (`200ms ease-out` via `opacity` and `translate`, opacity-only under reduced motion) on banner hover or button `focus-visible`, and stay hidden on touch devices (`@media (hover: none)`), where swipe and tabs navigate slides.

### Sale banner
Full-width Brand Red gradient banner (`#d70018` to `#9e0012`, `12px` radius, ~160–200px tall on desktop) rendered only while at least one sale is active, with static translucent autumn maple-leaf accents echoing the ACHOEN emblem. Left: oversized highest `-x%` discount figure, heading, active sale count, white-block `SaleCountdown`, and white-on-red "See all" CTA. Right: up to 4 real on-sale products as compact white cards (image, `-x%` pill, bold `#d70018` sale price, struck-through `#6b6b6b` original price), right-aligned on desktop (horizontal spotlight cards when 1–2 items, compact vertical cards when 3–4 items) and horizontally scrollable on phones without page overflow.

### Featured tabs
Primary group tabs ("On sale" / "Best sellers" / "New arrivals") and optional category filter chips above a 2-column desktop (`lg+`) panel: a Brand Red gradient left promo panel matching card height (tab title, factual short description, real item count, white "See all" CTA) paired with a 4-up row of `ProductCard` items. When a tab has fewer than 4 products, empty slots fill with real "Explore category" discovery cards (cut-out hardware or newest product photo, category name, product count, and "View" link) without mixing products across tabs. Switching tabs or category chips fades the panel in gently (`200ms ease-out`, instant under reduced motion).

### Footer
Dark charcoal `#1f1f1f` surface with a `2px` `#d70018` top border, white-badged ACHOEN logo (`autoPlay={false}`), store details from `/api/store`, category/policy/quick-link columns in `text-white/80 hover:text-white`, and `© ACHOEN` copyright.

## Do's and Don'ts

### Do:
- **Do** place customer content on `#f4f4f4` ground inside flat `#ffffff` `12px` cards with `1px solid #e5e5e5` borders.
- **Do** use Brand Red (`#d70018`, hover `#b80014`) for the header, primary actions, active states, wishlist hearts, discount badges, and bold selling prices.
- **Do** check WCAG AA contrast (≥ 4.5:1) for all text on red, gray, and white surfaces.
- **Do** set every price and countdown value with tabular numerals (`.price`).
- **Do** keep the ACHOEN logo auto-animation strictly ≤ 5 seconds, replayable on hover/focus, and completely static under `prefers-reduced-motion: reduce`.
- **Do** keep all data (prices, discounts, countdowns, best sellers, store contact details) backed by the API.

### Don't:
- **Don't** reintroduce sky-blue surfaces, 3D card tilt, blue pedestals, or thick colored bottom edges on customer pages.
- **Don't** nest cards inside cards; use `1px solid #e5e5e5` hairlines inside shared surfaces.
- **Don't** copy logos, copy, images, or exact section layouts from third-party retailers.
- **Don't** add infinite auto-playing animations (the hero carousel, pausing on hover, focus, or a hidden tab, is the sole continuous motion; the logo stops after ≤ 5s).
- **Don't** edit admin pages (`app/admin`, `features/admin-*`) with customer `.shop-theme` red styling.
