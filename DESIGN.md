---
name: EShop
description: Online store for POS equipment; a bright retail storefront in pale sky blue where the machines have depth.
colors:
  sky-ground: "#eef6ff"
  tile-white: "#ffffff"
  ink-navy: "#0b2545"
  ink-slate: "#2b4763"
  ink-muted: "#4a6380"
  counter-blue: "#1971c2"
  counter-blue-hover: "#1864ab"
  counter-blue-deep: "#0f4f8a"
  night-blue: "#0b3d6b"
  daylight-blue: "#339af0"
  focus-blue: "#1c7ed6"
  shelf-edge: "#b9d6f5"
  hairline-blue: "#cfe2f7"
  mist-blue: "#e1effd"
  pedestal-blue: "#74c0fc"
  sale-red: "#c92a2a"
  search-yellow: "#ffd43b"
typography:
  display:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1.12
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
  button: "14px"
  tile: "14px"
  banner: "18px"
  band: "20px"
  pill: "9999px"
spacing:
  gap-tight: "12px"
  gap: "16px"
  tile-padding: "16px"
  banner-padding: "20px"
  section: "40px"
components:
  button-primary:
    backgroundColor: "{colors.counter-blue}"
    textColor: "{colors.tile-white}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.counter-blue-hover}"
  button-secondary:
    backgroundColor: "{colors.tile-white}"
    textColor: "{colors.counter-blue}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  header-bar:
    backgroundColor: "{colors.counter-blue}"
    textColor: "{colors.tile-white}"
    height: "68px"
  search-button:
    backgroundColor: "{colors.search-yellow}"
    textColor: "{colors.ink-navy}"
    height: "44px"
  tile:
    backgroundColor: "{colors.tile-white}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.tile}"
    padding: "{spacing.tile-padding}"
  sale-badge:
    backgroundColor: "{colors.sale-red}"
    textColor: "{colors.tile-white}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  tab-selected:
    backgroundColor: "{colors.counter-blue}"
    textColor: "{colors.tile-white}"
    rounded: "{rounded.button}"
    height: "40px"
---

# Design System: EShop

## Overview

**Creative North Star: "The Lit Showroom"**

EShop looks like a bright electronics retailer, not a template. Search, categories, banners, deals and products all share the first screens, the way Vietnamese electronics stores lay out their pages, so a buyer sees the range and the prices at once. The world is pale sky blue and white. Every surface that holds something stands a few pixels proud of the page, and the machines themselves stand on lit pedestals or lean toward the pointer, so the hardware has weight and depth.

The owner chose this look: a retail storefront like the electronics chains, in light blue, with 3D effects. It replaced an earlier flat blue look with a gradient hero over plain card grids. Red is held back for sales, because a page that is red everywhere reads as a discount marketplace, which the owner does not want. Nothing is invented: prices, sale percentages, countdowns and best sellers come from the API, and the page drops a section rather than fake it.

**Key Characteristics:**
- Dense retail layout: static utility strip, sticky header with a Categories mega menu and wide search, 3-column hero (category rail + flyout, tabbed slide banner + 3 promo tiles, customer welcome & quick links), sale strip, Featured product tabs, per-category promo + product carousels, industry grid, brands strip and consultation band.
- Pale sky ground (#eef6ff) with white tiles that have a visible blue edge underneath.
- Real depth: cut-out machines on pedestals in the hero slides and category promo panels, cards that tilt toward the pointer, buttons that sink when pressed.
- Equal items share hairline-divided surfaces (banner tabs, right-column link groups, store promises in the consultation band) without nesting cards inside cards.
- One face, Be Vietnam Pro, drawn for Vietnamese, with tabular numerals for every price.
- Red only for sales; yellow only for the search button and the cart count badge.

## Colors

A pale sky ground, white tiles, one strong counter blue and navy ink; red and yellow are signals, not decoration.

### Primary
- **Counter Blue** (#1971c2): the header bar, primary buttons, selected tabs, links, the deals band and the best-seller banner. White text on it passes 4.5:1.
- **Counter Blue Hover** (#1864ab): primary buttons under the pointer.
- **Counter Blue Deep** (#0f4f8a): the pressed edge under primary buttons and the dark end of blue banners.
- **Night Blue** (#0b3d6b): the edge and shadow under blue bands and banners.
- **Daylight Blue** (#339af0): the light end of radial gradients on blue banners; never behind small white text.
- **Focus Blue** (#1c7ed6): focus rings.

### Secondary
- **Sale Red** (#c92a2a): sale prices, sale percentages, the link to the sale page, and error messages.
- **Search Yellow** (#ffd43b): the search button, the cart count badge and the "best seller" sticker.

### Neutral
- **Sky Ground** (#eef6ff): the page background of every customer page.
- **Tile White** (#ffffff): tiles, cards, the category bar, inputs.
- **Shelf Edge** (#b9d6f5): the 4px edge under tiles and the input border.
- **Hairline Blue** (#cfe2f7): borders and the 1px lines that split a shared tile.
- **Mist Blue** (#e1effd): muted fills, chips, hover backgrounds.
- **Pedestal Blue** (#74c0fc): pedestal sides and the light under the machines.
- **Ink Navy** (#0b2545): headings, product names and prices.
- **Ink Slate** (#2b4763): body text on light blue banners.
- **Ink Muted** (#4a6380): secondary text, counts and descriptions.

### Named Rules
**The Red Means Sale Rule.** On the storefront, red marks a sale and nothing else: the sale price, the sale percentage and the link to the sale page. The only other red is an error message. Headings, buttons and the deals band stay blue, navy or white.

**The Blue Bar Rule.** The only solid blue regions are the header bar, the deals band and the best-seller banner. Everything else is white or pale sky, so the blue keeps pointing at what matters.

## Typography

**Display, body and label font:** Be Vietnam Pro (Google Fonts, Latin and Vietnamese subsets, weights 400 to 800), with the system sans-serif as fallback. It was drawn for Vietnamese, so stacked accents such as "ể" and "ặ" stay clear at heavy weights. The staff pages keep Inter, declared in its own module (`frontend/lib/admin-font.ts`) so customer pages do not load it.

### Hierarchy
- **Display** (800, 2.5rem on wide screens, 2.25rem from 640px and 1.9rem on phones, line height 1.12, tracking -0.02em): the one h1 in the hero banner, balanced across lines.
- **Headline** (800, 1.25rem on phones and 1.5rem from 640px, tracking -0.015em): section headings on the home page, each led by the small cube mark; the deals band and the consultation band use 1.5rem rising to 1.875rem.
- **Title** (700, 15px, line height 1.375): category, business-type and banner names; product names use 500 weight and are clamped to two lines.
- **Price** (700, 18px, tabular numerals, tracking -0.01em): every price; sale prices in Sale Red with the original struck through at 12px in Ink Muted.
- **Body** (400, 15 to 16px, line height 1.625): descriptions, at most about 70 characters per line.
- **Label** (600, 12 to 13px): counts, chips, countdown units, service notes.

### Named Rules
**The Tabular Price Rule.** Every price and every countdown digit uses tabular numerals, so prices line up in rows and digits do not jump while counting down.

**The Whole Word Rule.** A large Vietnamese heading never breaks inside a compound word such as "bán hàng" or "cửa hàng"; the dictionary text joins them with a no-break space.

## Layout

The content column is at most 1440px wide (90rem) with 16px side padding on phones, 24px from 640px and 32px from 1024px. The home page opens with a 3-column grid from 1280px (`220px | minmax(0,1fr) | 260px`, 16px gap, equal column heights): the category rail on the left, the tabbed slide banner over 3 small promo tiles in the center, and the welcome card with Business/Support links on the right. Between 1024px and 1280px the grid keeps the left rail and center column while the right links move into a horizontal chip strip below; below 1024px only the center banner, promo tiles and chip strip show. Sections follow 40px apart. Product carousels show 2 cards on phones, 3 from 640px, 4 from 1024px and 5 from 1280px (4 inside category sections beside the 240–260px left promo panel), with 12px gaps (16px from 640px). Industry tiles form a 1/2/4-column grid. The consultation band spans the full screen width and meets the footer. Breakpoints: 640px, 768px, 1024px, 1280px.

## Elevation & Depth

Depth is the signature of this world and comes from two layers: a short solid edge directly under a surface (its thickness), and a long soft blue shadow below it (its height). Surfaces never float without an edge, and shadows are tinted blue, never grey.

### Shadow Vocabulary
- **Tile** (`0 4px 0 #b9d6f5, 0 18px 30px -18px rgb(25 113 194 / 0.28)`): cards, category tiles, shared tiles, forms.
- **Pressable** (`0 4px 0 #0f4f8a, 0 12px 20px -12px rgb(25 113 194 / 0.28)`; pressed `0 1px 0 #0f4f8a, 0 4px 8px -6px rgb(25 113 194 / 0.28)` with a 3px drop): primary and secondary buttons. Secondary buttons use a #9cc7f0 edge.
- **Blue band** (`0 5px 0 #0b3d6b, 0 26px 40px -26px rgb(11 37 69 / 0.7)`): the deals band; the best-seller banner uses a 4px edge.
- **Machine** (`drop-shadow(0 18px 14px rgb(11 37 69 / 0.28))`): cut-out machines standing on pedestals.

### Named Rules
**The Thickness Rule.** An edge is always straight down (0 offset sideways), 1 to 6px, in the darker blue of its surface. It shows the thickness of the surface; it is never a sideways offset block.

**The Tilt Rule.** Only cards lean toward the pointer (4 to 9 degrees at most), their picture rises toward the viewer, and they settle back over 500ms with an ease-out. Touch screens and reduced motion get flat cards.

**The Showroom Rule.** Motion has one authored moment: when the home page opens, the text rises (560ms, 70ms apart) and the machines land on their pedestals one by one (650ms each, 90ms apart) while each pedestal's light flares and fades. It plays once per visit, and after it nothing moves on its own. The one exception, chosen by the owner on 2026-12-22, is the hero banner: it moves to the next slide every 5 seconds while nobody uses it. All other motion answers the visitor: a chosen tab sinks 3px in 150ms, its products nudge 12px in from that side in 320ms, a chosen banner slide pushes the old one out sideways in 500ms, a changed countdown value rolls like an odometer in 280ms, and the cart count pops in 500ms. Arrivals use cubic-bezier(0.16, 1, 0.3, 1); only the cart count overshoots.

**The Stillness Rule.** With reduced motion nothing moves: the entrance fades in place, a new banner slide fades in over the old one, tabs and their products change at once, the countdown cross-fades and the cart count flashes yellow. Content is never hidden while it changes: products stay opaque as they arrive, and an old countdown value leaves as the new one comes in.

## Shapes

Corners are generous and consistent: 14px for tiles, cards and buttons, 18px for banners, 20px for the deals band, 10px for inputs and small controls, and full pills for badges and chips. Borders are 1px Hairline Blue. Pedestals are true ellipses stacked into a cylinder. Product photos keep their own studio background inside a white-to-mist panel; only the hero and banner machines are cut out.

## Components

### Buttons
Raised blocks that sink when pressed. Primary: Counter Blue, white bold text (15px, 14px on phones), 48px tall (44px on phones), 24px side padding (20px on phones), 14px corners, Pressable edge; hover #1864ab; pressed drops 3px over 120ms. Secondary: white with a Shelf Edge border and Counter Blue text, same size. Focus shows a 3px blue ring with a 2px offset.

### Utility strip
A static 36px bar (`#f4f9ff`, 1px Hairline Blue bottom border) above the sticky header, hidden below 768px. Left: icon links to order tracking, quote request and bundle builder. Right: the store phone from `/api/store` as a `tel:` link, hidden when unset. Never scrolls or animates.

### Header
A sticky Counter Blue bar, 68px tall from 1024px (`--shop-sticky-h: 4.25rem`; `7.25rem` on phones across two rows), holding the cube logo, the "Danh mục / Categories" mega-menu button, the stacked "Giao đến" delivery country select (VND/USD pill on phones), the white search field with its yellow search button, the cart with a yellow count badge that pops when a product is added, the account link and the language switch. On desktop the Categories button opens the category rail and flyout as a full-width dropdown under the header; below 1024px it opens a full-height white sheet where tapping any category goes straight to its page.

### Category rail & flyout
A 220px white `tile-3d` vertical list (hidden below 1024px in the hero, also used in the header dropdown and without flyouts in catalog sidebars). Each category row pairs a slug-matched lucide icon, name and chevron, followed by a divider and rows for On sale (Sale Red), Build a set and Request a quote. On desktop hover or keyboard focus, a `tile-3d` flyout panel opens across the center and right hero columns (150ms close delay on pointer leave, Escape/ArrowLeft closes, ArrowUp/Down/Right navigates) with three flat groups: Quick filters (spec chips with counts), Brands and up to 6 Featured products. Touch devices treat every row as a plain link.

### Banner tabs & slide area
One elevated banner (`18px` radius, Tile shadow) with equal hairline-divided labelled tabs across the top (title + one-line subtitle per slide; active tab gets a 3px Counter Blue underline on `#f0f7ff`). Slides come from real API data: a Counter Blue sale slide first when a sale runs (highest percent, `SaleCountdown`, `/on-sale` CTA), then one pale-sky slide per non-empty category with its lowest real price ("Giá từ ...") and cut-out or product image on an elliptical blue pedestal. Tabs and prev/next buttons slide the chosen slide in sideways in 500ms with cubic-bezier(0.65, 0, 0.35, 1), pushing the old one out (from the right for a later slide, from the left for an earlier one; with reduced motion the new slide fades in over the old one in 150ms); phones swipe with scroll-snap. Slides move on by themselves every 5 seconds (`HERO_AUTOPLAY_MS`), also with reduced motion, where they fade; they wait while the pointer rests on the banner, while keyboard focus is inside it and while the browser tab is in the background, and a round pause button in the bottom-right corner stops them (WCAG 2.2.2). Below sit three compact `tile-3d` promo tiles (bundle builder, kiosk/quote request, order tracking).

### Product card
A white `tile-3d` with the photo in a white-to-mist panel, equal heights across rows, the name clamped to two lines, and the price at the bottom. A sale shows a top-left Sale Red pill badge (`-x%`), the sale price in red and the original struck through. When relevant, the top-right shows an "Hết hàng / Out of stock" pill (dark navy) or a "Liên hệ báo giá / Request a quote" pill (sky border on white); quote-only products keep the dashed blue label in the price row. The whole card is one link and tilts toward the pointer.

### Product row (carousel)
A horizontal scroll-snap row (`ProductCarousel`) showing 2 cards on phones, 3 at 640px, 4 at 1024px and 5 at 1280px (4 inside category sections beside the promo panel), with equal card heights and keyboard-focusable prev/next round `tile-3d` buttons that fade out when at an edge and jump instantly with reduced motion. Used in the Featured tabs block and every category section.

### Sale strip
A full-width white `tile-3d` band shown only while a sale runs: a Sale Red `-x%` badge (the only red on the band), the sale label, the on-sale count, `SaleCountdown` in light-surface digit blocks, and a Counter Blue `press-3d` "See all" button to `/on-sale`.

### Featured tabs & category sections
"Nổi bật / Featured" pairs raised Counter Blue tabs (On sale when running, Best sellers when present, New arrivals) with category filter chips (`aria-pressed`) above a 5-up `ProductCarousel`. Below it, each non-empty category gets a section with a 240–260px left pale-sky promo panel (icon, name, count, cut-out or product photo on a pedestal, "See all" button; collapses to a slim header below 1024px) beside the category heading, spec quick-filter chips with counts, and a 4-up `ProductCarousel`.

### Back-to-top & floating actions
A round 48px white button (`ArrowUpIcon` in Counter Blue, Tile edge shadow) stacked above the floating Zalo/call/WhatsApp/email buttons in the bottom-right corner. Appears after scrolling 600px (200ms fade-in, instant with reduced motion), keyboard focusable only when visible, and scrolls smoothly (or instantly with reduced motion) to the top.

### Consultation band
A full-width band from white to light sky with the heading, three benefits, the hairline-divided store promises grid and the quote link on the left and the `tile-3d` consultation form on the right.

### Account pages
Signing in, registering and setting a password use one white tile, 448px wide and centred under the breadcrumb; sign-in and register are two tabs at its top, the chosen one Counter Blue. The account page lists the orders on the left and stacks the profile, password and account deletion tiles on the right from 1024px. Each order is one white tile that links to its details, with the status in a grey pill. The button that deletes the account is red, because it cannot be undone.

## Do's and Don'ts

### Do:
- **Do** put every new surface on the Sky Ground (#eef6ff) and every content box on a white tile with the Tile shadow.
- **Do** use Counter Blue (#1971c2) for primary actions and links, and give buttons the Pressable edge.
- **Do** group a set of equal items into one shared tile split by 1px Hairline Blue lines.
- **Do** set every price in Be Vietnam Pro with tabular numerals.
- **Do** take prices, sale percentages, end times and best sellers from the API, and hide a section when there is nothing true to show.
- **Do** show products with the shared product card so tilt, badges and quote-only labels stay consistent.

### Don't:
- **Don't** use red for anything but a sale, an error message or the button that deletes an account.
- **Don't** put a card inside a card; a band or a banner may hold a card, a card holds only content.
- **Don't** add sideways offset shadows, grey shadows, glass, blur or gradient text.
- **Don't** draw decorative grid backgrounds behind the 3D stage or any section.
- **Don't** invent promotions, counts or reviews to fill a banner.
- **Don't** add motion that loops on its own (the hero banner's slides are the one exception) or replays when a visitor comes back to a page.
- **Don't** move or tilt anything for visitors who ask for reduced motion; fade or change colour instead.
