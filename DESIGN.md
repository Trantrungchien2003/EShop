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
- Dense retail layout: header with a wide search, category bar, main banner with two side banners, then deals and products.
- Pale sky ground (#eef6ff) with white tiles that have a visible blue edge underneath.
- Real depth: cut-out machines on pedestals in the hero, cards that tilt toward the pointer, buttons that sink when pressed.
- Equal items share one tile split by thin lines (the store's promises, the business types) instead of a grid of same-size cards.
- One face, Be Vietnam Pro, drawn for Vietnamese, with tabular numerals for every price.
- Red only for sales; yellow only for the search button, the cart count and the best-seller sticker.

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

**Display, body and label font:** Be Vietnam Pro (Google Fonts, Latin and Vietnamese subsets, weights 400 to 800), with the system sans-serif as fallback. It was drawn for Vietnamese, so stacked accents such as "ể" and "ặ" stay clear at heavy weights. The staff pages keep Inter.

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

The content column is at most 1440px wide (90rem) with 16px side padding on phones, 24px from 640px and 32px from 1024px. The home page opens with a 12-column grid at 1024px and wider: the main banner takes 8 columns and is at least 420px tall, and two side banners are stacked in the other 4; between 640px and 1024px the side banners sit side by side under it. Sections follow 40px apart. Product grids use 2 columns on phones, 3 from 640px, 4 from 1024px and 5 from 1280px, with 12px gaps (16px from 640px). Shared tiles split into 1 column on phones, 2 from 640px and 4 from 1024px. On phones the category tiles and the business types scroll sideways with snap points, so the page stays short. The consultation band spans the full screen width and meets the footer. Breakpoints: 640px, 1024px, 1280px.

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

**The Showroom Rule.** Motion has one authored moment: when the home page opens, the text rises (560ms, 70ms apart) and the machines land on their pedestals one by one (650ms each, 90ms apart) while each pedestal's light flares and fades. It plays once per visit, and after it nothing moves on its own. All other motion answers the visitor: a chosen tab sinks 3px in 150ms, its products nudge 12px in from that side in 320ms, a changed countdown value rolls like an odometer in 280ms, and the cart count pops in 500ms. Arrivals use cubic-bezier(0.16, 1, 0.3, 1); only the cart count overshoots.

**The Stillness Rule.** With reduced motion nothing moves: the entrance fades in place, tabs and their products change at once, the countdown cross-fades and the cart count flashes yellow. Content is never hidden while it changes: products stay opaque as they arrive, and an old countdown value leaves as the new one comes in.

## Shapes

Corners are generous and consistent: 14px for tiles, cards and buttons, 18px for banners, 20px for the deals band, 10px for inputs and small controls, and full pills for badges and chips. Borders are 1px Hairline Blue. Pedestals are true ellipses stacked into a cylinder. Product photos keep their own studio background inside a white-to-mist panel; only the hero and banner machines are cut out.

## Components

### Buttons
Raised blocks that sink when pressed. Primary: Counter Blue, white bold text (15px, 14px on phones), 48px tall (44px on phones), 24px side padding (20px on phones), 14px corners, Pressable edge; hover #1864ab; pressed drops 3px over 120ms. Secondary: white with a Shelf Edge border and Counter Blue text, same size. Focus shows a 3px blue ring with a 2px offset.

### Header
A Counter Blue bar, 68px tall on wide screens, with the cube logo, a white search field with a yellow search button, the delivery country select, order tracking, the account link, the cart with a yellow count badge that pops when a product is added, and the language link, all in white. Below it a white category bar with the sale link in Sale Red. Below 1024px the search takes its own row; below 640px order tracking leaves the bar and stays in the footer, and the delivery country shows only its currency (VND or USD). The account link is a person icon that reads "Đăng nhập" from 1024px and "Đăng nhập / Đăng ký" from 1280px; once the customer is signed in it becomes a person in a circle that reads "Tài khoản". It stays invisible, keeping its place, until the browser knows who is signed in. The blue bar stays at the top of the screen while the page scrolls, and from 1024px the category bar stays under it; a soft shadow under the lowest one separates them from the page. Nothing else sticks to the top, and side panels that follow the scroll (cart and checkout totals) sit below them.

### Product card
A white tile with the photo in a white-to-mist panel, the name clamped to two lines, and the price at the bottom. A sale shows a red pill badge with the percentage on the photo, the sale price in red and the original struck through. A quote-only product shows "Liên hệ báo giá" in a dashed blue pill. The whole card is one link and tilts toward the pointer.

### Hero stage
Four cut-out machines on sky-blue pedestals in a shallow 3D room over a soft pool of light. They land one by one when the page opens and then stand still. The stage turns a few degrees toward the pointer. It is decorative and hidden from screen readers.

### Side banners
The best-seller banner is Counter Blue with the best-selling product's name and price, and its photo on a white tile turned toward the page with a yellow "best seller" sticker on the corner; with no best seller it links to order tracking instead. The quote banner is a white-to-mist tile with the kiosk cut-out on a pedestal and a pressable "Yêu cầu báo giá" button.

### Shared tile
One white tile split by 1px Hairline Blue lines into cells, used for the store's four promises (icon block, title, one line) and the four business types (icon block, title, description, search chips).

### Deals band
A Counter Blue band with the heading, the time left until the first sale ends (white digit blocks with tabular numerals; a changed value rolls, seconds change in place) and a "See all" button. One or two sales show as wide cards with the percentage and the amount saved; three or four show as product cards.

### Category tabs
Raised tab buttons; the selected tab is Counter Blue and pressed in, and its colour changes at once while it sinks. Arrow keys, Home and End move between tabs. One category's products are shown at a time and nudge in from the side of the chosen tab.

### Consultation band
A full-width band from white to light sky with the heading, three benefits and the quote link on the left and the form tile on the right.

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
- **Don't** add motion that loops on its own or replays when a visitor comes back to a page.
- **Don't** move or tilt anything for visitors who ask for reduced motion; fade or change colour instead.
