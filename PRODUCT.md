# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Four customer groups matter equally (confirmed by the owner):

- **Cafe and restaurant owners** choosing a POS terminal, receipt printer and cash drawer for one or a few counters, often without technical knowledge.
- **Mini-mart and retail shop owners** who need POS machines, barcode scanners, receipt printers and cash drawers.
- **Warehouses and businesses** buying larger quantities (handheld PDAs, label printers), who expect a quote and a VAT invoice.
- **Resellers and installers** buying for their own customers, who care about price and stock.

The shop added tech accessories on 2026-12-29. These groups follow from the new goods and are not yet confirmed by the owner:

- **People working or studying at a computer** choosing a keyboard, mouse, headphones or speakers for their desk, often without technical knowledge.
- **Gamers, travellers and people who exercise** who look for one feature: a microphone, noise cancelling, water resistance or battery life.
- **Offices and businesses** buying larger quantities, who expect a quote and a VAT invoice.

Customers in Vietnam use the site in Vietnamese and pay in VND; customers abroad use English, see USD and request a quote. The spec makes the customer site mobile first.

Shop staff use the admin area: administrators (catalog, prices, sales, staff accounts, store settings), sales staff (orders, quote requests) and warehouse staff.

## Product Purpose

An online store for POS machines, handheld POS and PDAs, barcode scanners, thermal printers and cash drawers, and for tech accessories: headphones, speakers, keyboards, computer mice and charging. Visitors browse, filter, compare, order fixed-price products directly or request a quote, and track their order with its code and phone number. Staff confirm orders with the shipping fee, record payments, and turn quote requests into orders at the agreed price.

Success means more orders and qualified quote requests, less repetitive consulting time for staff, and support for customers after the sale (drivers, warranty).

## Positioning

What the owner says sets the shop apart:

- Genuine products at good prices. Products whose price changes daily are marked quote-only instead of showing a stale price.
- Attentive technical advice: helping customers choose the right equipment for their kind of business, with drivers and connection help after the sale.
- Clear warranty, set per product and starting on the delivery date, with after-sale support through Zalo.
- Serving customers abroad too: the whole site in English, separate USD prices, quotes for international orders.

## Operating Context

- Vietnam: Zalo is the main contact channel; payment is cash on delivery or bank transfer by VietQR code, confirmed by staff. The shipping fee is told when staff confirm the order.
- Abroad: WhatsApp and email; phase 1 takes quote requests only.
- Customers search by product name, SKU or brand, often without Vietnamese accents.
- Staff work from the admin area in Vietnamese and read all times in Vietnam time.

## Capabilities and Constraints

- Phase 1 is complete: catalog with filters and search, percentage sales, cart, guest checkout, order tracking, quote and consultation forms, policy/about/contact pages, SEO basics; admin catalog, import from Excel/CSV, sales, orders, quote requests, staff accounts and store settings.
- Later phases (see `system-requirements.en.md`): AI sales assistant, online payment and carriers, customer accounts, warranty lookup by serial number, inventory.
- Prices and totals always come from the server. VND and USD prices are entered separately and never converted.
- Terminology: "Yêu cầu báo giá" (quote request), "Liên hệ báo giá" (quote-only product), "Đang giảm giá" (on sale), "Tra cứu đơn hàng" (order tracking).
- Undecided: the final shop name, contact details, real prices, which countries international orders ship to.

## Brand Commitments

- "EShop" is a working name and will change. There is no logo or brand color yet; do not treat the current blue or wordmark as an identity to preserve.
- Voice: plain, polite Vietnamese ("quý khách" in policies), natural English, no exaggerated claims.

## Evidence on Hand

- Sample catalog, with photos in `frontend/public/images/products/<sku>/`: 33 real OCOM products whose prices, stock and warranty are invented, and 22 invented products under the shop's own brand ACHOEN with AI-made photos.
- Policy, about and contact texts in `frontend/features/content/`, stating only decided facts.
- No testimonials, reviews, customer logos, sales figures, address or hotline yet. Do not invent any of them.

## Product Principles

1. Truthful over persuasive: never show a price, stock level, promise or claim the shop has not confirmed.
2. Help the non-technical buyer choose: organize by business type and need, not only by specifications.
3. Contact is always one tap away (Zalo, phone, quote form), because many sales close in conversation.
4. Two markets, one site: language and currency are separate choices, and nothing assumes Vietnam for an English visitor.
5. Phone first for customers; fast, scannable screens for staff.

## Accessibility & Inclusion

No formal standard confirmed yet. Current practice in the code: pages work at 360 px wide without sideways scrolling, touch targets of at least 40 px on phones, visible keyboard focus, form errors tied to their fields.
