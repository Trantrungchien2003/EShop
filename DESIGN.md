---
name: ACHOEN
description: Online store for POS equipment and tech accessories; a crisp Vietnamese tech-retail storefront in brand red with a sea-blue-to-white light theme, a warm-black dark theme, and an autumn-cat emblem.
colors:
  page-ground: "#ffffff"
  page-ground-top: "#dff0fc"
  page-ground-mid: "#eef7fd"
  card-white: "#ffffff"
  surface-subtle: "#fafafa"
  surface-muted: "#f1f5f8"
  hairline-gray: "#e2e8ee"
  border-hover: "#c9d3dc"
  ink-primary: "#1f1f1f"
  ink-secondary: "#6b6b6b"
  brand-red: "#d70018"
  brand-red-hover: "#b80014"
  brand-red-deep: "#9e0012"
  brand-red-tint: "#fff5f5"
  brand-red-soft: "#fff0f1"
  sale-orange: "#ff7a1f"
  sale-gold: "#ffd43b"
  night-ground: "#0c0809"
  night-card: "#171213"
  night-popover: "#1d1718"
  night-surface: "#241c1d"
  night-ink: "#f3efee"
  night-ink-secondary: "#b4aaa8"
  night-red-text: "#ff6b77"
  night-footer: "#070505"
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

ACHOEN is a clean, high-density Vietnamese electronics retail storefront built for fast scanning across both a light and a dark theme. Search, categories, sliding banners, deals, and product rows share the first screens so a buyer immediately sees available products and clear prices. Both customer and staff pages switch between a light theme (a pale sea-blue page fade to white with flat white `12px`-rounded cards) and a dark theme (warm black `#0c0809` with dark-red and burnt-orange glows and charcoal `#171213` cards), anchored by Vietnamese tech-retail Brand Red (`#d70018`) for the sticky header, filled primary actions, badges, and wishlist hearts, paired with tokenised red text (`#d70018` in customer light, `#ff6b77` in dark) for crisp selling prices and links.

`data-theme="light"|"dark"` sits on `<html>`, set before the first paint by an inline script in the `<head>` of both root layouts (`frontend/lib/theme/theme-script.ts`) from the visitor's saved choice (`localStorage` `"theme"`) or the device's colour scheme. Tailwind's `dark:` variant reads `[data-theme="dark"]`. The theme switch (`frontend/components/theme-switch.tsx`) sits in the customer header's red bar next to the language switcher, in the staff top bar, and at the top right of the staff sign-in page.

The storefront identity is anchored by the custom inline SVG **ACHOEN** emblem: bold typography beneath an autumn maple-leaf canopy (red-orange, rust brown, amber gold) with a curled black cat with luminous amber eyes resting on fallen maple leaves below. Nothing on the storefront is fabricated: prices, discounts, countdowns, and best sellers come directly from the API.

**Key Characteristics:**
- Dense, scannable Vietnamese retail layout: theme-aware top utility strip, sticky autumn header (Brand Red into rust orange under static maple leaves) with ACHOEN logo, Categories mega-menu, Deliver-to selector, theme-following search field, cart, account, theme switch, and language switcher; 3-column home hero (category rail + flyout, tabbed slide banner + 3 promo tiles, customer welcome & business/support links); Brand Red gradient sale banner with fine diagonal stripe texture and up to 8 real on-sale mini product cards that slide when they do not fit; Featured product tabs with a left Brand Red promo panel and category discovery filler cards; per-category promo + product carousels; industry solutions; brands; consultation band; installation guides (`/{lang}/guides`) with flat SVG step illustrations; and dark footer (`#1f1f1f` light, `#070505` dark).
- Two coordinated themes across customer (`.shop-theme`) and staff (`.admin-theme`) pages: light mode uses a sea-blue-to-white page fade (`#dff0fc` → `#eef7fd` → `#ffffff`) with flat white cards (`#e2e8ee` hairline borders); dark mode uses warm black (`#0c0809`) with dark-red and burnt-orange glows and `#171213` charcoal cards (`rgb(255 255 255 / 0.1)` hairlines). No 3D card tilt, blue pedestals, or thick colored bottom edges.
- White image wells (`#ffffff`, `bg-image-well` + `stay-light`) keep product photos, logos, banner pictures, video posters, guide illustrations, and dark-theme device cut-outs crisp in both themes.
- Bold Brand Red (`#d70018`, hover `#b80014`) on the sticky header, filled primary buttons, discount badges, active tabs, section accent bars, and wishlist hearts, paired with tokenised red text (`text-primary-text`, `text-sale-text`, `text-primary-hover-text`) so prices and links read cleanly on both light and dark cards.
- One customer typeface, Be Vietnam Pro, designed for Vietnamese diacritics, with tabular numerals (`tnum`) on every price and countdown digit.
- Pure CSS brand emblem motion compliant with WCAG 2.2.2 (auto-plays ≤ 5s on load, replays on hover/focus, completely still under `prefers-reduced-motion: reduce`), plus purposeful interactive feedback (`button-sheen`, hover lift, theme switch) that turns still under reduced motion.

## Brand Logo & Icons

### ACHOEN Inline SVG Emblem (`frontend/components/achoen-logo.tsx`)
- **Composition:** White rounded badge (`#ffffff` with subtle `#f4c7b8` rim) so the emblem reads crisply with high contrast on the solid `#d70018` red header and on both the `#1f1f1f` (light) and `#070505` (dark) footers.
  - **Top:** Autumn maple-leaf canopy along a subtle rust branch (`#e04819` red-orange, `#9a3412`/`#b45309` rust brown, `#f59e0b` amber gold).
  - **Center:** Bold `#1f1f1f` `ACHOEN` wordmark.
  - **Bottom:** Curled-up black cat (`#1a1a1a` silhouette, rust inner ears, luminous `#f59e0b` amber eyes with catchlights, curved tail) resting on a bed of autumn maple leaves.
- **Static App Icons:** `frontend/app/icon.svg` (tab favicon) and `frontend/app/apple-icon.tsx` (180×180 Apple touch icon) render a static circular ACHOEN medallion with the brand-red outer ring, warm cream interior, autumn maple leaves, and curled black cat with amber eyes.

### Named Logo Rules
**The Five-Second Logo Rule (WCAG 2.2.2).** The header logo animates with pure CSS (`transform` and `opacity` keyframes in `app/globals.css`, zero JS timers, no external libraries): three small maple leaves drift down from the canopy while the cat gently sways, bounces, and wags its tail. The auto-play entrance completes within 4.8 seconds and settles cleanly at rest. Hovering or keyboard-focusing the logo link (`.achoen-logo-trigger`) replays the animation via dedicated inner SVG groups so unhovering never retriggers the entrance. Under `prefers-reduced-motion: reduce`, all logo animations are disabled and falling leaves remain hidden. The footer logo uses `autoPlay={false}` and animates only on hover or focus.

## Colors

ACHOEN pairs one Brand Red (`#d70018`) across a sea-blue-to-white light theme and a warm-black dark theme. Every text pair meets WCAG AA (≥ 4.5:1 for normal text), and form field and checkbox edges meet WCAG 1.4.11 (≥ 3:1).

### Primary & Red Text Tokens
- **Brand Red** (`#d70018`, `bg-primary`): sticky header bar, filled primary buttons, sale discount badges, active tabs, section accent bars, and wishlist hearts in both themes. White text on `#d70018` passes WCAG AA at **5.4:1**.
- **Brand Red Hover** (`#b80014`): primary button hover state.
- **Brand Red Deep** (`#9e0012`): dark end of the Featured promo panel gradient on its non-sale tabs.
- **Sale Orange** (`#ff7a1f`) and **Sale Gold** (`#ffd43b`): promotions only, echoing the logo's autumn leaves, so orange and gold always mean a sale. The `bg-sale-gradient` utility (`linear-gradient(120deg, #c4001a, #d70018 30%, #e8401c 68%, #ff7a1f)`) fills the hero's sale slide, the sale banner and the Featured promo panel on its "On sale" tab. On them the `-x%` figure (large text, **3.8:1** on `#d70018`), the `-x%` and count pills (`#5a1800` text) and the faint maple leaves are gold. The header, buttons, prices and product card badges stay Brand Red.
- **Brand Red Tint** (`--accent`): `#fff5f5` in the light theme; `rgb(215 0 24 / 0.16)` with `#ffd9dd` text in the dark theme, used for selected banner tabs, soft button hover tints, and subtle highlights.
- **Brand Red Soft** (`#fff0f1`): light-theme icon badge backgrounds and highlight chips.
- **Red Text Tokens (`text-primary-text`, `text-sale-text`, `text-primary-hover-text`)**: Red text never uses the filled button red directly. `text-primary-text` resolves to `#d70018` in customer light, `#ff6b77` in customer dark (**6.5:1** on `#171213`), `#c40016` in staff light, and `#ff6b77` in staff dark. `text-sale-text` styles sale prices and labels; `text-primary-hover-text` styles hovered red links (lighter in the dark theme). `bg-primary` stays `#d70018` with white text in every theme.

### Light Theme (`.shop-theme`)
- **Page Ground**: `linear-gradient(180deg, #dff0fc 0, #eef7fd 26rem, #ffffff 56rem)`, then `#ffffff`. The sea blue is strictly this top page fade.
- **Card / Surface** (`#ffffff`, `--card`): product cards, popovers, panels, forms, search field, and utility strip.
- **Surface Subtle** (`#fafafa`): alternating comparison rows, chat disclosure strip, and service cells.
- **Surface Muted / Secondary** (`#f1f5f8`, `--muted`, `--secondary`): secondary pills, chips, skeletons, and filter hover fills.
- **Hairline Border** (`#e2e8ee`, `--border`): 1px card borders and dividers.
- **Border Hover / Strong** (`#c9d3dc`, `--border-strong`): hover and stronger dividers.
- **Input & Checkbox Edges**: input borders use `#808d9a` (**3.4:1** on white, WCAG 1.4.11); `.ui-checkbox` uses `#7d8b97`.
- **Ink Primary** (`#1f1f1f`, `--foreground`): headings, product names, primary copy, and the light-theme footer (`#1f1f1f`).
- **Ink Secondary** (`#6b6b6b`, `--muted-foreground`): descriptions, counts, labels, and struck-through original prices.
- **Top-of-Page Contrast (`#dff0fc`)**: `#d70018` is **4.6:1**, `#6b6b6b` is **4.6:1**; white on `#d70018` is **5.4:1**.

### Dark Theme (`[data-theme="dark"] .shop-theme`)
- **Page Ground**: warm black `#0c0809` with a dark-red glow at the top left (`rgb(120 0 18 / 0.3)`) and a burnt-orange glow on the right (`rgb(140 52 0 / 0.16)`).
- **Card** (`#171213`, `--card`), **Popover** (`#1d1718`, `--popover`), **Secondary** (`#241c1d`), **Muted** (`#211a1b`).
- **Brand Red Tint** (`--accent`): `rgb(215 0 24 / 0.16)` with `#ffd9dd` text.
- **Ink Primary** (`#f3efee`, `--foreground`) and **Ink Secondary** (`#b4aaa8`, `--muted-foreground`).
- **Borders & Field Edges**: hairlines `rgb(255 255 255 / 0.1)` (`--border`), stronger edges `rgb(255 255 255 / 0.24)` (`--border-strong`), input edges `rgb(255 255 255 / 0.36)` (**3.3:1** on `#171213`, WCAG 1.4.11), `.ui-checkbox` edge `rgb(255 255 255 / 0.55)`.
- **Focus Ring, Error Text & Footer**: focus ring `#ff5c6a`, error text `#ff6b6b`, footer `#070505` (`--footer`).
- **Filled Red vs. Red Text**: filled red buttons (`bg-primary`) and the sticky header bar remain `#d70018` with white text (**5.4:1**). Red text (prices, links, active states) uses `--primary-text` (`#ff6b77`, **6.5:1** on `#171213`) because `#d70018` is too faint on dark cards.

### Staff Area (`.admin-theme`)
- **Light Theme**: sea-blue page fading to white (`linear-gradient(180deg, #d4ebfa 0, #e8f4fc 18rem, #ffffff 44rem)`), white cards, ink `#18181b`, secondary ink `#52606d`, and red text `#c40016` (`text-primary-text`).
- **Dark Theme**: `#0e0e10` ground with dark-red and burnt-orange glows, charcoal cards, and red text `#ff6b77` (`text-primary-text`).
- **Sign-In & Overview**: the staff sign-in card stays white in both themes; its star field is drawn in sea blue with a little red on the light backdrop and in warm colours on the dark backdrop. On the overview, KPI tiles show a light red edge and soft shadow on hover, table rows highlight on hover in both themes, and the most urgent tile and current menu item keep `--admin-glow`.

### Emblem Accents (Logo & Favicon Only)
- **Autumn Maple** (`#e04819`), **Autumn Rust** (`#9a3412`), **Autumn Amber** (`#f59e0b`), and **Cat Charcoal** (`#1a1a1a`): used strictly inside the ACHOEN SVG logo and app icons, never as general UI chrome.

### Named Color Rules
**The Primary Red Rule.** Brand Red (`#d70018`) carries the storefront's retail energy on the solid sticky header, filled primary CTAs (`bg-primary`), discount badges, active states, and wishlist hearts in both themes. Red text (prices, links, active labels) reads `--primary-text` / `text-primary-text` (`#d70018` in customer light, `#ff6b77` in dark, `#c40016` in staff light), `text-sale-text`, and `text-primary-hover-text` so contrast stays high on both light and dark surfaces.

**The Scannable Price Rule.** Selling prices on product cards, detail pages, mega-menus, bundle items, and comparison tables are set in bold `text-primary-text` / `text-sale-text` (`#d70018` in light, `#ff6b77` in dark) with tabular numerals; original prices when discounted sit beside them in struck-through secondary ink (`#6b6b6b` in light, `#b4aaa8` in dark); discount percentages sit in a `#d70018` pill with white bold text.

**The White Well Rule.** Product photos, brand logos, banner pictures, and video posters are shot on white, so they keep a `#ffffff` white well (`bg-image-well`) in both themes. Transparent cut-outs of devices also receive a white well behind them in the dark theme, because dark hardware vanishes against `#171213` cards. Any box that stays white in the dark theme (photo wells, white pills, and white buttons on red) carries the `stay-light` class, which pins the light-theme text and token colours inside it.

## Typography

**Display, body and label font:** Be Vietnam Pro (Google Fonts, Latin and Vietnamese subsets, weights 400 to 800), with system sans-serif fallback. Staff pages keep Inter in `frontend/lib/admin-font.ts` so customer pages do not load it.

### Hierarchy
- **Display** (800, 2.25rem on wide screens, 1.5rem on phones, line height 1.15, tracking -0.02em): hero banner headlines.
- **Headline** (800, 1.25rem on phones and 1.5rem from 640px, tracking -0.015em): home section headings led by a 4px vertical Brand Red bar.
- **Title** (700, 15px, line height 1.375): category, need, and promo tile names; product card titles use 500 weight clamped to 2 lines.
- **Price** (700, 18px on cards and 30px on detail pages, tabular numerals, tracking -0.01em): bold `text-primary-text` / `text-sale-text` (`#d70018` light, `#ff6b77` dark) selling price; struck-through original price at 12px–16px in secondary ink (`#6b6b6b` light, `#b4aaa8` dark).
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
Heavy 3D borders, blue pedestals, and mouse-tilt card transforms remain banned in favor of crisp flat-card retail depth:
- **Card / Tile at rest** (`bg-card`, `1px solid var(--border)`, `12px` radius, `0 1px 2px rgb(0 0 0 / 0.04)`): product cards, panels, forms, and promo tiles.
- **Product Card on hover / `focus-within`**: border tints to brand red at about 28% (dark: `#ff6b77` at 30%), paired with a soft shadow (cool gray in light; faint red glow in dark), a `2px` card rise, and a `1.04` photo scale inside the white well (`translate`/`scale`, `150–300ms`, `cubic-bezier(0.16, 1, 0.3, 1)`), with motion enabled only when reduced motion is off.
- **Primary Red Buttons (`bg-primary`)**: soft red glow on hover (`0 8px 20px -8px rgb(215 0 24 / 0.55)`), `1px` downward press on active, and a single `1s` light streak (`button-sheen`) on hover or keyboard focus.
- **Sticky Red Header**: a soft shadow appears once the page scrolls via CSS scroll-driven animation inside `@supports` (no script); no shadow where unsupported or under reduced motion.
- **Staff Overview**: KPI tiles receive a light red edge and soft shadow on hover; table rows highlight on hover in both themes; the most urgent tile and current menu item keep `--admin-glow`.
- **Floating Controls / Chat Panel** (`shadow-md`, `shadow-lg`, `shadow-2xl`): standard neutral shadows.

### Named Motion Rules
**The Purposeful Motion Rule.** Only three elements animate on their own: the ACHOEN header logo (one run of under 4.8 seconds on load and again every 15 seconds, `LOGO_REPLAY_MS`, never in a background tab or under the pointer or keyboard focus; still under reduced motion), the hero banner slides (auto-advance every 5 seconds via `HERO_AUTOPLAY_MS`, pausing on pointer hover, keyboard focus, or a hidden tab), and the sale banner's product row when its cards do not fit (one card left every 2.5 seconds via `SALE_STRIP_STEP_MS`, pausing on pointer hover, keyboard focus, a swipe, or a hidden tab; no pause button). All other motion answers user actions directly: `button-sheen` sweeps once (`1s`) on hover or keyboard focus and never loops; the theme switch animates only when pressed; product card hover/focus rises `2px` and scales the photo to `1.04` (`translate`/`scale`, `150–300ms`, `cubic-bezier(0.16, 1, 0.3, 1)`); "See all" pill arrows nudge `2px` on hover; slide push (`500ms`), banner arrow hover/focus reveal (`200ms ease-out` via opacity and `translate`), featured tab fade-in (`200ms ease-out`), odometer countdown and sale banner discount (`280ms`, the new value rising from below), cart badge pop (`500ms`), and back-to-top fade (`200ms`).

**The Stillness Rule.** Under `prefers-reduced-motion: reduce`, the ACHOEN logo stays completely still, `button-sheen` turns off, the theme switch drops all transitions, product card rise and photo scale disable, the sticky header scroll shadow disables, hero slides cross-fade in `150ms`, the sale banner's row steps without sliding, hero prev/next arrows fade opacity without sliding, featured tabs swap without fading, countdown values cross-fade, and the cart count flashes softly without scaling.

## Shapes

Consistent `12px` (`rounded-xl`) corners across product cards, promo tiles, hero banner, primary/secondary buttons, and form panels; `10px` for compact header controls and inputs; `9999px` pills for badges, filter chips, "See all" links, and floating action buttons. Card borders are `1px solid var(--border)` (`#e2e8ee` light, `rgb(255 255 255 / 0.1)` dark); input borders use `#808d9a` (light) and `rgb(255 255 255 / 0.36)` (dark) to meet WCAG 1.4.11. Product photos, logos, banner pictures, video posters, and guide illustrations sit on a `#ffffff` white well (`bg-image-well`) in both themes.

## Components

### Utility strip
Static `36px` bar (`bg-card`, `1px solid var(--border)` bottom border: `#ffffff`/`#e2e8ee` light, `#171213`/`rgb(255 255 255 / 0.1)` dark) above the sticky red header, hidden below `768px`. Left: order tracking, warranty check, quote request, and bundle builder links (`text-muted-foreground` text with `text-primary-text` icons). Right: store phone from `/api/store` in bold `text-primary-text`.

### Header
Sticky autumn bar (`68px` tall from `1024px`, `--shop-sticky-h: 4.25rem`; `7.25rem` across two rows on phones) that reveals a soft shadow once the page scrolls using CSS scroll-driven animation inside `@supports` (no script; none where unsupported or under reduced motion). Its ground is `bg-header-autumn` (`linear-gradient(100deg, #b80016, #d70018 34%, #d92a14 64%, #cc3a0e)`): Brand Red warming into rust orange, which stops at `#cc3a0e` so the white labels keep **5.0:1** wherever they sit. About 15 static maple leaves (`components/maple-leaf.tsx`, gold `#ffd43b` and amber `#ffb020` at `35–50%`) peek in along its top and bottom edges, clear of the labels. Contains the white-badged ACHOEN SVG logo, translucent white-bordered "Danh mục / Categories" mega-menu trigger, "Giao đến / Deliver to" region selector, theme-following search field (`bg-card` with integrated red search button), cart link with count badge, account menu, theme switch (`frontend/components/theme-switch.tsx`), and `EN`/`VI` language switcher. In both the category rail and the category menu, hovered or current items show a `3px` red bar on the left and a soft red-tint background.

### Theme switch
Adapted from Uiverse.io "strong-squid-82" by Galahhad (MIT, `frontend/THIRD_PARTY_NOTICES.md`) in `frontend/components/theme-switch.tsx` (`.theme-switch`). A `<button>` with `role="switch"` showing a sun that turns into a moon over a sky with clouds and stars: about `56 × 25 px` inside a `44 px` touch area, with `#3d7eae` day sky and `#1b1416` night sky. Sits in the customer header's red bar next to the language switcher, in the staff top bar, and at the top right of the staff sign-in page. All transitions disable under `prefers-reduced-motion: reduce`.

### Buttons, checkboxes and switches
- **Primary button streak (`button-sheen`)**: Adapted from Uiverse.io "angry-quail-96" by elijahgummer (MIT, `frontend/THIRD_PARTY_NOTICES.md`). Filled `#d70018` primary buttons carry a soft red hover glow (`0 8px 20px -8px rgb(215 0 24 / 0.55)`), a `1px` downward press on active, and a light streak that sweeps once (`1s`) on hover or keyboard focus. Never loops, turns off under reduced motion, and does not run on disabled buttons. Named `button-sheen` (never `shimmer`).
- **Checkbox (`.ui-checkbox`)**: Adapted from Uiverse.io "dangerous-puma-90" by ke1221 (MIT, `frontend/THIRD_PARTY_NOTICES.md`). A Brand Red box with a white tick that turns in, framed by a `2px` edge at ≥ 3:1 (`#7d8b97` in light, `rgb(255 255 255 / 0.55)` in dark). Falls back to the native checkbox in `forced-colors` mode.
- **On/off switch (`.ui-switch`, `<input>` with `role="switch"`)**: Adapted from Uiverse.io "quiet-panther-93" by namecho (MIT, `frontend/THIRD_PARTY_NOTICES.md`). The knob stretches while pressed, and the track fills Brand Red when on. Reserved for settings that turn something on or off—never for consents or filters.

### Product card
Flat `12px`-rounded `bg-card` card (`1px solid var(--border)`), pure white square photo well (`bg-image-well` + `stay-light`) in both themes, top-left `#d70018` `-x%` sale pill when discounted, top-right dark out-of-stock pill or white/red quote-only pill (`stay-light`), 2-line `text-foreground` name, bold `text-primary-text` / `text-sale-text` selling price (with secondary-ink struck-through original price on sales), and bottom action row with Compare toggle and Brand Red Wishlist heart. On hover or `focus-within`: edge tints to brand red (~28% in light, `#ff6b77` at 30% in dark), soft shadow (cool gray light, faint red glow dark), `2px` rise, and `1.04` photo scale inside the white well (motion disabled under reduced motion).

### Hero banner
`12px`-rounded `bg-card` card with hairline-divided top tabs (active tab uses `--accent` — `#fff5f5` light, `rgb(215 0 24 / 0.16)` dark — with a `3px` Brand Red bottom underline) over a sliding viewport: red-to-orange `bg-sale-gradient` sale slide first when a sale runs (fine diagonal stripe texture `repeating-linear-gradient` at opacity `0.06`, soft white radial light behind the product photo, gold `-x%` pill, white countdown blocks with a thin light edge and faint inner shadow, white `stay-light` CTA), followed by theme-following category slides whose transparent device cut-outs sit on a white well in the dark theme, with tokenised red price and Brand Red CTA. Auto-advances every 5 seconds, pausing on pointer hover, keyboard focus, or a hidden tab (no pause button). Prev/next arrow buttons stay hidden at rest on pointer devices, fade and slide slightly inward (`200ms ease-out` via `opacity` and `translate`, opacity-only under reduced motion) on banner hover or button `focus-visible`, and stay hidden on touch devices (`@media (hover: none)`), where swipe and tabs navigate slides.

### Sale banner
Full-width red-to-orange `bg-sale-gradient` banner (`12px` radius, ~160–200px tall on desktop) rendered only while at least one sale is active, layered with a fine diagonal stripe texture (`repeating-linear-gradient`, opacity `0.06`), a soft white radial light behind the product photos, and static translucent gold autumn maple-leaf accents echoing the ACHOEN emblem (no new motion). Left: oversized gold `-x%` discount figure, heading, active sale count in a gold pill, `SaleCountdown` with thin light edges and faint inner shadows, white-on-red `stay-light` "See all" CTA. Right: up to 8 real on-sale products as compact cards with white photo wells (`-x%` pill, bold selling price, struck-through original price). Up to 4 stand still, right-aligned on desktop (horizontal spotlight cards when 1–2 items, compact vertical cards when 3–4 items), and the figure shows the highest discount and the earliest end. With more, and only when they do not fit, the row (`SaleStripCarousel`) slides one card left every 2.5 seconds and loops through a hidden copy of the cards, running to the banner edge so the last card is cut cleanly; the figure and the countdown roll up to the discount and end of the card at the left edge. Swiping works on phones, without page overflow.

### Featured tabs & section headings
Section headings pair a `4px` Brand Red accent bar with a small pill "See all" link whose arrow nudges `2px` on hover; filter chips show clear hover and active states in both themes. Featured tabs place primary group tabs ("On sale" / "Best sellers" / "New arrivals") and optional category filter chips above a 2-column desktop (`lg+`) panel: a left promo panel matching card height (red-to-orange `bg-sale-gradient` with gold leaves on "On sale", Brand Red gradient on the other tabs; tab title, factual short description, real item count, white `stay-light` "See all" CTA) paired with a 4-up row of `ProductCard` items. When a tab has fewer than 4 products, empty slots fill with real "Explore category" discovery cards (white well behind cut-outs in dark mode, category name, product count, and "View" link) without mixing products across tabs. Switching tabs or category chips fades the panel in gently (`200ms ease-out`, instant under reduced motion).

### Footer
Dark surface (`#1f1f1f` in the light theme, `#070505` in the dark theme, `--footer`) topped by a `2px` red-to-orange gradient line, white-badged ACHOEN logo (`autoPlay={false}`), store details from `/api/store`, small uppercase tracked column headings, links that turn white with an offset underline on hover, and a hairline above the `© ACHOEN` copyright.

### Illustrations (Installation guides, `/{lang}/guides`)
Each installation guide step is one `bg-card` card holding a large red step number (`text-primary-text`), heading, short copy, and an illustration inside a white well (`bg-image-well` + `stay-light`, `16:10` aspect ratio). Image and text sit side by side on wide screens with the illustration alternating sides, and stack vertically on phones. Illustrations are drawn for the shop as SVG in `frontend/public/images/guides`:
- Flat line drawings with `#2b2f36` `3px` strokes and round joins.
- Light gray fills (`#eef1f4`, `#dfe4ea`, `#c9d1da`), dark device bodies (`#3a3f47`, `#50565f`), and glass `#cfe6f7`.
- ACHOEN red `#d70018` used strictly for the action of the step (arrows, the button to press), paired with `#ffd6da` halos; `#1f9d55` used strictly for "done" ticks; plus a soft ground shadow.
- No words inside illustrations (only digits and port labels `USB`, `LAN`, `DK`, `DC`), and no brand logos.

## Do's and Don'ts

### Do:
- **Do** place content inside card-coloured flat `12px` cards (`bg-card`) with `1px solid var(--border)` borders, never a hard-coded light-only white surface.
- **Do** keep product photos, brand logos, banner pictures, video posters, guide illustrations, and dark-theme device cut-outs on white wells (`bg-image-well`), and add `stay-light` to any box that stays white in the dark theme.
- **Do** use Brand Red (`bg-primary`, `#d70018`, hover `#b80014`) for the header, filled primary actions, active states, wishlist hearts, and discount badges, and use `text-primary-text` / `text-sale-text` / `text-primary-hover-text` for red text and selling prices.
- **Do** check WCAG AA contrast (≥ 4.5:1) for text and WCAG 1.4.11 (≥ 3:1) for input and control edges in both light and dark themes.
- **Do** set every price and countdown value with tabular numerals (`.price`).
- **Do** keep the ACHOEN logo auto-animation strictly ≤ 5 seconds, replayable on hover/focus, and completely static under `prefers-reduced-motion: reduce`.
- **Do** keep all data (prices, discounts, countdowns, best sellers, store contact details) backed by the API.

### Don't:
- **Don't** use sky blue for cards, buttons, text, or icons: the light theme's sea blue is only the page ground fading to white.
- **Don't** reintroduce 3D card tilt, blue pedestals, or thick colored bottom edges on customer pages.
- **Don't** name a CSS utility `shimmer`: shadcn's stylesheet already ships a `shimmer` utility that clips the background to the text and strips red from buttons (use `button-sheen` for the hover/focus streak).
- **Don't** nest cards inside cards; use `1px solid var(--border)` hairlines inside shared surfaces.
- **Don't** use `.ui-switch` for consents or filters; reserve it for settings that turn something on or off.
- **Don't** copy logos, copy, images, or exact section layouts from third-party retailers.
- **Don't** add infinite auto-playing animations (the hero carousel, pausing on hover, focus, or a hidden tab, is the sole continuous motion; the logo stops after ≤ 5s).
- **Don't** edit admin pages (`app/admin`, `features/admin-*`) with customer `.shop-theme` styling; staff pages use `.admin-theme`.
