# System Requirements: AI-Assisted Point-of-Sale Equipment Store

Draft 1 · 2026-12-21

## 1. Overview

An online store for POS machines, handheld POS and PDAs, barcode scanners, thermal printers and cash drawers and, since 2026-12-29, tech accessories: headphones, speakers, keyboards, computer mice, chargers, power banks and cables. Visitors can browse, compare, order or request a quote, with help from an AI assistant.

- **Goals:** generate orders and leads, cut repetitive consulting time, support customers after sale.
- **Customers:** shop owners, restaurants and cafes, mini-marts, warehouses, offices, resellers; people buying for work, study, gaming and travel.
- **Language and currency:** Vietnamese and English; VND for Vietnam, USD for international.
- **Technology:** C# .NET backend, SQL Server database, Next.js frontend.
- **Out of scope:** separate mobile app, multi-vendor marketplace, sales software running on the POS terminals.

### Two markets: Vietnam and international

One website, one codebase and one database serve both markets.

| Item | Vietnam | International |
|---|---|---|
| Default language | Vietnamese, `/vi` | English, `/en` |
| Currency | VND | USD |
| Payment | COD, QR, VNPay, MoMo | PayPal, card, international transfer; no COD |
| Shipping | GHN, GHTK | DHL, FedEx or quoted separately |
| Contact | Zalo | WhatsApp, email |
| Documents | VAT e-invoice | Commercial invoice, customs papers |

- Customers can switch language at any time. Currency follows the delivery country, not the language.
- The site suggests a market from the visitor's location and confirms it from the delivery address at checkout.
- VND and USD prices are entered separately, not converted by exchange rate. Money columns use `decimal(18,2)`.
- Reports keep VND and USD apart and never add them together.
- The AI replies in the customer's language and quotes the matching currency.
- International orders need a check of plug types and shipping rules for devices with lithium batteries.
- Extra data: `ProductPrices` (ProductId, CurrencyCode, Price), `ProductTranslations` (ProductId, Language, Name, Slug, Description, SearchName), `CategoryTranslations` (CategoryId, Language, Name, Slug).
- Phase 1: two languages, two price lists, sales in Vietnam; international customers request a quote. Phase 2: international payment and shipping.
- Legal: get advice on showing USD prices before opening to international customers.

### Technology and architecture

| Layer | Choice |
|---|---|
| Backend | ASP.NET Core Web API, .NET 10 (LTS), C# |
| Data access | Entity Framework Core 10, code-first migrations |
| Database | SQL Server 2025 |
| Frontend | Next.js 16 (React, TypeScript), Tailwind CSS, shadcn/ui |
| Authentication | ASP.NET Core Identity, HttpOnly cookie |
| Background jobs | Hangfire: email and order notifications |
| AI assistant | Called from .NET through Microsoft.Extensions.AI, with function calling |
| Search | SearchName column, lowercase with accents removed and đ mapped to d |

Request flow: browser → Next.js → ASP.NET Core API → SQL Server. The frontend never accesses the database directly.

```
backend/
  Shop.Domain/            entities and rules, no dependencies
    Common/
    Products/             Product.cs, ProductPrice.cs
    Orders/               Order.cs, OrderItem.cs, OrderStatus.cs
  Shop.Application/       use cases, DTOs, interfaces for data and outside services
    Common/
    Products/             ProductService.cs, ProductDto.cs, IProductRepository.cs
    Orders/               OrderService.cs, CreateOrderRequest.cs, IOrderRepository.cs
  Shop.Infrastructure/    implements the Application interfaces
    Persistence/          ShopDbContext.cs, Configurations/, Repositories/, Migrations/
    Email/  Payments/  Ai/
  Shop.Api/               HTTP, authentication, configuration, dependency wiring
    Controllers/          ProductsController.cs, Admin/
  Shop.Tests/             folders mirror the project under test
frontend/
  app/                    routes only: (shop)/[lang]/ customer pages, admin/ admin pages
  features/               one folder per feature: products/, cart/, orders/
    products/             components/, api/, types.ts
  components/             shared components; ui/ holds shadcn/ui
  lib/                    API client, formatting, configuration
```

### Clean Architecture rules

Dependencies point inward: Api → Infrastructure → Application → Domain.

- **Domain** references no other project and no NuGet package. Business rules live here.
- **Application** references only Domain. It never uses EF Core or ASP.NET Core; it declares interfaces such as `IOrderRepository`.
- **Infrastructure** implements those interfaces. EF Core mapping goes in `Configurations/`, not in entities.
- **Api** controllers only call Application and return DTOs, never entities. Only `Program.cs` uses Infrastructure, to register services.
- **Frontend:** `app` uses `features`, and both may use `components` and `lib`. A feature does not import another feature.

### File and folder names

| Scope | Convention | Example |
|---|---|---|
| C#: file | Same name as its type, one top-level type per file | `OrderService.cs`, `IOrderRepository.cs` |
| C#: folder | PascalCase, namespace matches the path | `Shop.Domain/Orders` → `Shop.Domain.Orders` |
| C#: feature folder | Plural noun | `Products`, `Orders`, `Leads` |
| C#: suffix by role | Service, Repository, Controller, Configuration, Dto, Request, Tests | `ProductConfiguration.cs`, `OrderServiceTests.cs` |
| Frontend: file and folder | kebab-case | `product-card.tsx`, `use-cart.ts` |
| Frontend: Next.js files | Names required by Next.js | `page.tsx`, `layout.tsx`, `[slug]` |
| Frontend: test | Same name with `.test` | `product-card.test.tsx` |
| Documents, images | kebab-case | `system-requirements.en.md` |

### Naming conventions

All source code in this project follows this table.

| Scope | Convention | Example |
|---|---|---|
| C#: namespace, class, record, enum, method, property, constant | PascalCase | `OrderService`, `ProductDto`, `MaxItems` |
| C#: interface | I + PascalCase | `IOrderService` |
| C#: local variable, parameter | camelCase | `totalPrice` |
| C#: private field | _camelCase | `_dbContext` |
| C#: async method | Async suffix | `CreateOrderAsync` |
| TypeScript: variable, function, property | camelCase | `isLoggedIn`, `calculateTotalPrice` |
| TypeScript: type, interface, React component | PascalCase | `UserProfile`, `ProductCard` |
| TypeScript: global constant | UPPER_SNAKE_CASE | `API_BASE_URL` |
| SQL Server: table, column | PascalCase | `OrderItems.UnitPrice` |
| API JSON | camelCase | `unitPrice` |
| URL | lowercase with hyphens | `/products/wireless-keyboard` |
| Acronyms | treated as ordinary words | `userId`, `HttpClient`, `ApiUrl` |

Enforced by `.editorconfig`, .NET analyzers and architecture tests (backend), ESLint and Prettier (frontend).

## 2. Roles and permissions

| Role | Permissions |
|---|---|
| Guest | Browse, search, chat with AI, fill the cart, request a quote, track an order; look up warranty, submit and track repair requests (phase 3). Ordering needs an account with a confirmed email (decided 2026-12-25) |
| Registered customer | Plus saved details, order history and wishlist; later reviews |
| Sales staff | Handle orders, leads, conversations handed over by AI, view orders awaiting serials and assign serial numbers to orders, serial lookup and repair tickets |
| Warehouse and technical staff | Stock in and out, low-stock levels, view orders awaiting serials and assign serial numbers (without customer details), serial lookup and repair tickets |
| Administrator | Full access, including products, prices, users and settings |

## 3. Customer features

| ID | Requirement | Phase |
|---|---|---|
| CU-01 | Home page: banner, categories, shop by industry and need, best sellers, consultation form | 1 |
| CU-02 | Category page: filter by price, brand, connectivity, paper width, 1D/2D; sorting and paging | 1 |
| CU-03 | Search by name, SKU or brand, ignoring accents | 1 |
| CU-04 | Product page: photos, video, price, specs, compatibility, drivers, accessories | 1 |
| CU-05 | Cart and checkout; placing an order needs a customer account with a confirmed email (decided 2026-12-25) | 1 |
| CU-06 | Vietnam: cash on delivery and QR bank transfer (confirmed manually) | 1 |
| CU-07 | Order tracking by order code and phone number | 1 |
| CU-08 | Quote request form and Zalo chat button | 1 |
| CU-09 | Policy, about and contact pages | 1 |
| CU-10 | VND: VNPay (sandbox built 2026-12-22) or MoMo, GHN or GHTK fees. USD: PayPal or card gateway, DHL or FedEx fees | 2 |
| CU-11 | Bundle builder and PDF quotes (built 2026-12-22) | 2 |
| CU-12 | Customer account, order history and status (brought forward from phase 3 on 2026-12-22) | 1 |
| CU-13 | Warranty lookup by serial number, repair requests | 3 |
| CU-14 | Compare, wishlist (both brought forward 2026-12-22), reviews, questions and answers | 4 |
| CU-15 | Discount codes, volume pricing, reseller pricing | 4 |
| CU-16 | Blog, guides, Zalo OA integration | 4 |
| CU-17 | Percentage sales on fixed-price products: sale price, struck-through original price, "-X%" badge, end date; "On sale" list; savings shown in the cart | 1 |

## 4. Admin features

| ID | Requirement | Phase |
|---|---|---|
| AD-01 | Sign-in and role-based access | 1 |
| AD-02 | Add, edit and hide products, categories and brands; upload images and drivers | 1 |
| AD-03 | Bulk product import from Excel or CSV | 1 |
| AD-04 | Order processing, notes, status history | 1 |
| AD-05 | Quote request list with assigned staff; staff create an order from a request after agreeing the price with the customer | 1 |
| AD-06 | Review AI conversations, take over handed-off customers | 2 |
| AD-07 | Inventory: stock in and out, serial numbers, low-stock alerts | 3 |
| AD-08 | Warranty and repair tickets; e-invoices once the shop chooses a provider (see section 11) | 3 |
| AD-09 | Promotions, banners, articles | 4 |
| AD-10 | Customer profiles and follow-up schedule | 4 |
| AD-11 | Reports: revenue, best sellers, conversion rate (built 2026-12-22) | 4 |
| AD-12 | AI drafts product descriptions, approved by a person before publishing | 4 |
| AD-13 | Set a percentage sale with start and end times for one or many products; view upcoming, running and ended sales | 1 |
| AD-14 | Manage staff accounts: add, change role, lock, reset password; staff change their own password | 1 |

## 5. AI sales assistant (phase 2)

### Features

- **AI-01:** asks about business type, budget, software and current devices, then suggests up to 3 options with reasons.
- **AI-02:** answers questions on specs and compatibility from product data.
- **AI-03:** guides driver installation and common fixes from uploaded documents.
- **AI-04:** creates a quote request when the customer agrees to leave contact details.
- **AI-05:** hands over to staff on request, for complaints or discounts, or when it has no data.

AI-01, AI-02, AI-04 and AI-05 were built on 2026-12-22; AI-03 waits for driver documents the AI can read. The assistant runs on Claude (Anthropic) or Gemini (Google), as chosen in the settings, and stays off until the shop turns it on. On 2026-12-22 the shop chose Gemini's free tier until real customers arrive. For AI-04 it fills the quote form with a summary of the conversation, and the customer sends it.

### Functions the AI can call

| Function | Input | Result |
|---|---|---|
| search_products | keyword, category, highest price, on sale only, connection, paper width, barcode type | Up to 8 visible products: price (none for quote-only products), sale, in stock or not, specs |
| get_product | product slug | Price, sale, specs, compatible devices, warranty, documents, in stock or not |
| list_categories | none | Visible categories |
| get_store_contact | none | Store name, phone, Zalo, email and address |
| request_staff | reason, summary | The customer gets the quote form, filled with the summary; from phase 3, a faulty device, a warranty claim or a repair request gets the repair request form instead |

### Rules

- Prices, stock and promotions come only from the database. The AI never guesses or promises discounts.
- Never reveal cost prices, other customers' data or system configuration.
- Answer only about the store's products and services.
- The chat window states that the customer is talking to an AI and always offers a staff button.
- The API key stays on the server. Limits: 30 customer messages per conversation and 10 per minute from one address. Conversations are deleted after 90 days; sales staff read them in the admin area.
- If the AI service fails, show the contact form and Zalo button.

## 6. Data

All money columns are `decimal(18,2)` in VND or USD.

| Table | Main fields | Phase |
|---|---|---|
| Users (ASP.NET Core Identity) | Email, PhoneNumber, PasswordHash, Role (staff only); customers also FullName, ConsentAt; ResellerLevel (1-3 for a reseller, empty for other customers) (phase 4) | 1 |
| Categories, Brands | Name, Slug, IsActive; Categories also SortOrder | 1 |
| Products | Sku, CategoryId, BrandId, Stock, Specs (json), WarrantyMonths, IsQuoteOnly, IsActive, Version, YouTubeVideoId; TracksSerials (turn serial tracking on) and LowStockLevel (low-stock level, empty for no alert) (phase 3) | 1 |
| ProductDiscounts | ProductId, Percent, StartAt, EndAt | 1 |
| ProductPriceTiers | ProductId, CurrencyCode, MinQuantity, Price (a lower unit price from a quantity upwards, per currency) | 4 |
| ProductResellerPrices | ProductId, Level, CurrencyCode, Price (the unit price for resellers of level 1, 2 or 3, per currency) | 4 |
| ProductImages | ProductId, Url, SortOrder | 1 |
| Downloads | ProductId, Title, FileName, SizeBytes, Url | 1 |
| ProductAccessories | ProductId, AccessoryId, SortOrder | 1 |
| StoreSettings | StoreName, AddressVi, AddressEn, Phone, ZaloPhone, WhatsAppPhone, Email, TaxCode, NotificationEmail, BankBin, BankName, BankAccountNumber, BankAccountName (one row) | 1 |
| Orders | Code, RequestId, UserId (optional), CustomerName, Phone, Email (optional), Province, Address, Note, Language, ConsentAt, ShippingFee (empty until staff confirm it), PaidAmount, Total, Status, PaymentMethod, PaymentStatus, CountryCode, CurrencyCode, LeadId (optional); from phase 4 DiscountCodeId, DiscountCode (the text as entered, kept if the code is deleted) and DiscountAmount (what the code took off) | 1 |
| OrderItems | OrderId, ProductId, Sku, ProductName, Quantity, OriginalUnitPrice, DiscountPercent, UnitPrice; WarrantyMonths (copied from the product when ordered, like the price; existing orders take the product's current value on migration) (phase 3); CodeDiscount (what the discount code took off this line, 0 when the product's own price was lower) TierMinQuantity (the quantity price used, if any) and ResellerLevel (the reseller price used, if any) (phase 4) | 1 |
| OrderLogs | OrderId, Kind (status, shipping fee, payment or note), Status, Amount, UserId, Note, CreatedAt | 1 |
| Leads | RequestId, Language, Name, Phone, Email (phone or email required), CountryCode, Message, ProductId, Quantity, Source, Status, StaffNote, AssignedToId, ConsentAt, Version; ChatSessionId for a request sent from the AI chat (phase 2) | 1 |
| ChatSessions, ChatMessages | Number (for staff; the id stays with the customer), Language, Currency, UserMessageCount, HandoffReason, HandoffSummary, CreatedAt, UpdatedAt; each message: SessionId, Role, Content, CreatedAt | 2 |
| OnlinePayments | OrderId, Provider, Reference, Amount, CurrencyCode, Status, ResponseCode, TransactionNo, BankCode, CreatedAt, CompletedAt, Version | 2 |
| WishlistItems | UserId, ProductId (unique together), CreatedAt | 4 |
| StockMovements | ProductId, Quantity (positive in, negative out), Kind (Opening, Receipt, Removal, Correction, OrderConfirmed, OrderCancelled), Reason (for removals: Damaged, Lost, ReturnedToSupplier, Other), Note, OrderId (for the two order kinds), UserId, StockAfter (stock after this movement), CreatedAt | 3 |
| Serials | ProductId, SerialNumber (unique across the store, stored uppercase and trimmed), Status (InStock, Sold, Removed), ReceiptMovementId, RemovalMovementId, OrderItemId, CreatedAt, Version (row version, so two orders never take the same serial) | 3 |
| Warranties | SerialId (unique), OrderItemId, StartDate, EndDate, CreatedAt | 3 |
| RepairTickets | Code, RequestId, Language, SerialNumber (entered by the customer), SerialId (when found), ProductId, ProductText (described by the customer when there is no serial), Problem, CustomerName, Phone, Email (optional), ConsentAt, Status, StaffNote, ChatSessionId (for a request sent from the AI chat), CreatedAt, UpdatedAt, Version | 3 |
| RepairTicketLogs | TicketId, Status, Note, UserId, CreatedAt | 3 |
| DiscountCodes | Code (unique, stored trimmed and uppercase), Kind (Percent or Amount), Percent, AmountVnd, AmountUsd, MinOrderVnd, MinOrderUsd, StartAt, EndAt, MaxUses (empty = no limit), UsedCount, IsActive, Note (for staff), CreatedAt, Version | 4 |
| ProductReviews | ProductId, UserId, OrderId (the completed order that allows it), Rating (1-5), Comment, DisplayName (made from the customer's name when written, e.g. "N. V. An"), CreatedAt, IsHidden, HiddenNote, HiddenAt, HiddenByUserId, Version; one per product and customer | 4 |
| ProductQuestions | ProductId, RequestId, AskerName, DisplayName, Email (optional, only to send the answer), Question, Language, ConsentAt, CreatedAt, Status (pending, answered, rejected), Answer, AnsweredAt, AnsweredByUserId, Version | 4 |
| Banners | ImagePath, MobileImagePath (optional), StartAt, EndAt, SortOrder, IsActive, CreatedAt, Version | 4 |
| BannerTranslations | BannerId, Language, Title (the tab and the picture's alternative text), Subtitle, LinkPath (optional, a page of this shop in that language) | 4 |
| Articles | Kind (News or Guide), CoverImagePath (optional), IsPublished, PublishedAt (the first time it was published), CreatedAt, UpdatedAt, Version | 4 |
| ArticleTranslations | ArticleId, Language, Title, Slug (unique per language), Summary (the description for search engines and lists), Body | 4 |
| ArticleImages | ArticleId, Path, CreatedAt (pictures uploaded for the body) | 4 |
| CustomerNotes | Phone (normalized) or Email (lowercase), exactly one; Text; FollowUpOn (a Vietnam date, optional); FollowUpDoneAt; CreatedByUserId; CreatedAt; UpdatedAt; Version | 4 |

## 7. Main API

| Method and path | Purpose |
|---|---|
| GET /api/products | List, filter, search |
| GET /api/products/filters | Brands and specs to filter by, with the number of products |
| GET /api/categories | Visible categories |
| GET /api/categories/menu | Every visible category with its filters, newest products and cheapest product, for the menu and the home page |
| GET /api/products/best-sellers | Best-selling visible products, for the home page |
| GET /api/products/compare | Up to 4 visible products side by side: price, sale, in stock or not, brand, category, warranty and specs |
| GET /api/products/{slug} | Product details |
| GET /api/products/{id}/accessories | Visible accessories of a product |
| POST /api/cart/summary | Current prices, totals and availability for the products in a cart; from phase 4 with an optional discount code, answered with what it takes off or why it does not apply (rate limited per minute) |
| POST /api/orders | Create an order, with an optional discount code from phase 4 |
| GET /api/banners | Banners running now, in order, for the home page hero (phase 4) |
| GET, POST /api/admin/banners; GET, PUT, DELETE /api/admin/banners/{id}; PUT, DELETE /api/admin/banners/{id}/image | Banners (administrators): list, create, change, delete, upload or remove the desktop and phone pictures (phase 4) |
| GET /api/articles; GET /api/articles/{slug} | Published articles, newest first, by kind; one published article by its slug in either language, with the visible products it shows (phase 4) |
| GET, POST /api/admin/articles; GET, PUT, DELETE /api/admin/articles/{id}; GET /api/admin/articles/{id}/preview; PUT, DELETE /api/admin/articles/{id}/cover; POST /api/admin/articles/{id}/images; DELETE /api/admin/articles/{id}/images/{imageId} | Articles (administrators): list, write, publish or hide, delete, preview before publishing, cover picture and pictures in the body (phase 4) |
| GET /api/admin/customers; GET /api/admin/customers/profile; GET /api/admin/customers/follow-ups; POST /api/admin/customers/notes; PUT, DELETE /api/admin/customers/notes/{id} | Customers (sales staff and administrators): find by name, phone or email; one customer's account, orders, quote requests, chats and notes by phone or email; follow-ups due; add, change, finish or delete a note (phase 4) |
| GET /api/admin/customer-accounts; GET, PUT, DELETE /api/admin/customer-accounts/{id}; POST /api/admin/customer-accounts/{id}/lock, /unlock, /reset-link | Customer accounts (administrators): list and search, one account, change name and phone, delete as the customer could, lock and unlock, email a password reset link (phase 4) |
| GET /api/admin/products/description-draft/status; POST /api/admin/products/description-draft | AI description draft (administrators): whether it is available; a draft in both languages from the product form's data, nothing saved (phase 4, rate limited per minute) |
| PUT /api/admin/staff/{id}/email; DELETE /api/admin/staff/{id}; DELETE /api/admin/categories/{id}, /brands/{id}, /products/{id}; DELETE /api/admin/leads/{id} | Deletions and the staff email (phase 4): refused with 409 and a reason when the record has history |
| GET /api/products/{id}/questions; POST /api/products/{id}/questions | Answered questions of a product, newest answer first; asking a question (phase 4) |
| GET /api/admin/questions; PUT /api/admin/questions/{id} | Questions (sales staff and administrators): list and filter, answer, change an answer or reject (phase 4) |
| GET /api/products/{id}/reviews | Visible reviews of a product, newest first, paged (phase 4) |
| GET /api/account/reviews/eligibility; POST /api/account/reviews | Whether the signed-in customer may review a product, and writing the review (phase 4) |
| GET /api/admin/reviews; PUT /api/admin/reviews/{id}/visibility | Reviews (sales staff and administrators): list and filter, hide with a note or show again (phase 4) |
| GET /api/admin/resellers; PUT /api/admin/resellers/{userId} | Resellers (administrators): find customer accounts by email or name, list resellers, give an account level 1, 2 or 3 or take it away (phase 4) |
| GET /api/account/reseller-prices | The signed-in reseller's prices for the given products and currency, never stored by a cache (phase 4) |
| GET, POST /api/admin/discount-codes; GET, PUT, DELETE /api/admin/discount-codes/{id} | Discount codes (administrators): list with their uses, create, change, delete one that was never used (phase 4) |
| POST /api/orders/lookup | Track an order by code and phone number (POST keeps the phone number out of addresses and logs) |
| GET /api/store | Contact details of the store |
| POST /api/leads | Send a quote request |
| POST /api/quotes/pdf | A PDF quote for a set of products, priced by the server (saves nothing) |
| GET /api/chat/status | Whether the AI assistant is on |
| POST /api/chat | Send a message to the AI assistant |
| GET /api/payments/vnpay/status | Whether checkout offers VNPay |
| POST /api/payments/vnpay | A VNPay link for the amount due of a confirmed order, found by code and phone or in the customer's account |
| POST /api/payments/vnpay/return | Records and reports VNPay's answer on the page VNPay sends the customer back to |
| GET /api/payments/vnpay/ipn | VNPay's server reports each payment, signed; the address is entered in the VNPay merchant portal |
| POST /api/auth/sign-in, /api/auth/sign-out | Sign in, sign out |
| GET /api/auth/me | Current user and roles |
| PUT /api/auth/password | Change one's own password |
| POST /api/account/register, /api/account/sign-in, /api/account/sign-out | Customer registration, sign-in and sign-out, with a cookie separate from staff |
| GET /api/account/me | The signed-in customer; an empty answer (204) for a guest |
| PUT /api/account/profile, /api/account/password | Change one's name and phone, or password |
| POST /api/account/forgot-password, /api/account/reset-password | Email a link to set a new password; set it |
| POST /api/account/delete | Delete one's own account after entering the password |
| GET /api/account/orders, /api/account/orders/{code} | The signed-in customer's own orders |
| GET /api/account/wishlist, GET .../ids, PUT and DELETE .../{productId} | The signed-in customer's wishlist |
| GET /api/sitemap | Slugs of visible categories and products in both languages, for the sitemap |
| GET /api/files/images/{name}, /api/files/downloads/{name} | Uploaded images and drivers |
| POST /api/warranty/lookup | Look up warranty by serial number (POST keeps the serial out of addresses and logs; rate limited per minute) |
| POST /api/repairs | Send a repair request (POST keeps the serial and phone number out of addresses and logs; rate limited per minute) |
| POST /api/repairs/lookup | Track a repair ticket by code and phone number (POST keeps the phone number out of addresses and logs; rate limited per minute) |
| GET /api/admin/reports/sales | Sales report for a period, administrators only: sales by currency, orders by status, quote requests and how many became orders, orders by day, best sellers |
| GET /api/admin/stock | Stock list, with a filter for low-stock products |
| GET /api/admin/stock/{productId}/movements | Stock movement history of a product |
| POST /api/admin/stock/receipts, POST /api/admin/stock/removals | Receive stock, remove stock |
| PUT /api/admin/stock/{productId}/low-stock-level | Set a product's low-stock level |
| GET /api/admin/stock/orders | Confirmed orders still missing serial numbers for serial-tracked products; shows order code, products, quantities and assigned serials, never the customer's name, phone number or address |
| PUT /api/admin/stock/orders/{orderId}/items/{itemId}/serials | Assign serial numbers to an order item (used by both the stock page and the sales staff's order page) |
| GET /api/admin/serials/{serialNumber} | Look up a serial number |
| GET /api/admin/repairs, GET /api/admin/repairs/{id}, POST /api/admin/repairs/{id}/status, PUT /api/admin/repairs/{id}/note | List and view repair tickets, change status and update staff notes |
| /api/admin/* | Administration; sign-in and correct role required. Administrators have full access, including products (and turning serial tracking on or off) and staff accounts (`/api/admin/staff`: create, role, lock, reset password). Sales staff: orders (status, shipping fee, payment, notes), the two `/api/admin/stock/orders...` routes (orders awaiting serials and assigning serials, also used from the order page), quote requests and creating an order from one, AI conversations (`/api/admin/chats`), serial lookup and repair tickets. Warehouse and technical staff: all `/api/admin/stock...` routes (stock list, movement history, receipts, removals, low-stock levels, orders awaiting serials without customer details and assigning serials), serial lookup and repair tickets. The `/api/admin/stock...` routes other than `/api/admin/stock/orders...` are open only to warehouse staff and administrators |

## 8. Business rules

- Order status: new → confirmed → shipping → completed. Cancellation is allowed before shipping.
- The server calculates prices and totals; it never accepts amounts from the customer's browser. The only exception is the agreed unit price that signed-in staff enter for a quote-only product; the server still calculates the total.
- An order keeps the unit price, SKU and product name at the time of purchase, and from phase 3 the number of warranty months, even if the product changes later.
- Customers order online only for delivery in Vietnam; for other countries they request a quote. The shipping fee is not known when ordering: staff enter it when they confirm the order.
- Bank transfer: the QR code contains the amount still to pay and the order code. Staff confirm the payment manually.
- VNPay (orders in VND for delivery in Vietnam): the customer chooses VNPay when ordering and pays the whole amount due after staff confirm the order and its shipping fee. A payment link lasts 15 minutes and asks for the amount due at that moment. Only answers signed with the shop's VNPay secret count, and only for the amount their link asked for. The order is marked paid once, by whichever arrives first: VNPay's server notice or the customer's return to the shop.
- AI assistant: it states facts only from the shop's data through its functions and never gives stock quantities, cost prices or other customers' data. It passes quotes, prices of quote-only products, discounts, bulk and international orders, complaints and warranty claims to staff through the quote form; from phase 3, when handing over to staff for a faulty device, a warranty claim or a repair request, the button opens the repair request form pre-filled with the summary instead of the quote form.
- Products whose price changes daily are marked quote-only (`IsQuoteOnly`). The site shows "Request a quote" instead of a price, the server rejects direct orders for them, and the AI creates a quote request instead of stating a price.
- Fixed-price products can be ordered directly. For quote-only products: the customer requests a quote → staff discuss and agree the price → staff create the order, linked to the request through `LeadId`. Customers never create these orders themselves.
- A fixed-price product needs both a VND and a USD price. A quote-only product stores no price.
- Saving a product is refused when it changed after it was opened for editing, for example because an order reduced its stock.
- Product images: JPG, PNG or WebP, at most 5 MB each and 20 for each product; the first one is the main picture. Drivers and documents: ZIP, RAR, 7Z, EXE, MSI or PDF, at most 200 MB each and 20 for each product. The server recognizes the type by the content, not by the name.
- Driver links keep working when the product is hidden, so that people who bought it can still install it. Deleting a driver ends its link.
- A product has at most one video, given as a YouTube link. The page loads nothing from YouTube until the customer plays it. Compatible devices are text with one item per line in each language. Administrators choose up to 20 accessories in order; choosing B for A does not choose A for B.
- Bulk import: an .xlsx or UTF-8 CSV file, at most 5 MB and 1,000 rows, with SKU as the required column. An existing SKU is updated and a new one is added. When updating, blank cells and missing columns keep the current values. Staff see every change and every error before importing; invalid rows are skipped and the others are saved together.
- Percentage sales apply only to fixed-price products, with the same percentage for VND and USD. They start and end automatically, and a product has at most one sale at a time.
- Sale price = original price × (100 − percent) / 100, rounded to the nearest 1,000 VND or 0.01 USD. The server recalculates it when the order is placed; if the price has changed since the cart was opened, the customer must confirm the new price.
- A sale cannot start in the past. An upcoming sale can be changed or deleted; a running sale can only change its end time or be ended early; an ended sale stays as history. Creating one sale for many products saves all of them or none.
- Price filters and sorting use the sale price.
- Combining price reductions (decided by the shop on 2026-12-23): reductions never add up on the same product; the customer always gets the one that is best for them. A product's own price is the lowest of its sale price, from phase 4 its price for the quantity in the cart and, for a signed-in reseller, its reseller price. A discount code is weighed against the own price line by line: a percent code takes its percent off each line's original price; an amount code is shared over the lines in proportion to their value at original prices, the last line taking the rounding. Each line then pays the lower of its own price and its original price minus its share of the code. What the code saves beyond the own prices is its amount on the order; when it saves nothing, the code is refused because the current prices are already better.
- Banners (phase 4): administrators add promotion banners to the home page hero: a picture (and optionally a second one cut for phones), a title and short subtitle in both languages, an optional link to a page of this shop, a start and an end, an order and an on/off switch. A banner shows only from its start until its end, while on and with a picture, before the slides built from the catalog, at most 5 at a time. The picture fills the slide and carries the banner's own message, so the title is its alternative text and the tab's label. Pictures pass the same checks as product images (JPG, PNG or WebP, by content, at most 5 MB); the form gives the sizes that fit the slide on computers (1600 x 600) and phones (800 x 1000, upright, with the message in the middle). Banners move with the hero's slides and follow the same autoplay and reduced-motion rules. Links lead only to this shop's pages, never to another site.
- Articles (phase 4): administrators write news and buying guides, each in both languages with its own title, address and short summary, an optional cover picture and a body. The body is plain text with a few marks: `## ` and `### ` headings, `- ` and `1. ` lists, `**bold**`, links to this shop's pages or to `https://` sites (which open in a new tab and are not followed by search engines), a picture uploaded for the article on a line of its own (`![description](address)`) and a product card on a line of its own (`[[product:SKU]]`). The site shows each product card with the product's current price and sale, the same card as the catalog; a hidden or deleted product simply disappears from the article. Saving refuses unknown SKUs, pictures not uploaded for the article and other links. An article appears only once published; hiding it takes it off the site and out of the sitemap at once, and a preview shows a saved article as customers would see it, published or not. Customers read the list at `/{lang}/articles` (all, news or guides) and an article at `/{lang}/articles/{slug}`, which carries the summary as its description, `Article` structured data and both language addresses, and is in the sitemap.
- Customer profiles (phase 4): sales staff search customers by name, phone or email across accounts, orders and quote requests. Guests have no account, so a customer is known by a phone number or an email address: each result is one phone number or one email, with the names used, whether an account has it, the number of orders and requests and the last activity. The profile of a phone number or email gathers the account, the orders, the quote requests and the AI chats handed over through those requests, and links to the other phone numbers and emails that appear on them, without merging them. Order and quote request pages link to the profile of their phone number. Staff add notes to a profile, each with an optional follow-up date; the overview lists the follow-ups due today and overdue, and staff mark one done. Deleting a customer account deletes the notes on its email and phone number in the same step; orders keep their details as before.
- Admin management (phase 4, decided by the shop on 2026-12-23): administrators manage customer accounts at their own page: search by name, email or phone, open one with its orders and a link to its customer profile, change the name and phone (the email stays the customer's sign-in), lock it (the customer is signed out at once and cannot sign in until unlocked), email a password reset link in the language chosen, and delete it exactly as the customer could (orders kept, notes and reviews deleted). Administrators also change a staff member's email (which signs that member out) and delete a staff account that has never handled anything; categories, brands and products can be deleted only while nothing refers to them (a category or brand without products, a product without orders, stock movements, serials or questions), and sales staff delete a quote request that has no order. A refused deletion says why and suggests locking or hiding instead, so history is never lost. Stock movements and orders have no edit or delete on purpose: a wrong receipt or removal is corrected with an opposite movement, and an order is cancelled.
- AI description drafts (AD-12, phase 4): the product form has a button that sends the form's current data (names, brand, category, SKU, specs, warranty, whether it is quote-only) to the AI provider chosen in `Ai:Provider` and fills both description fields with the draft, after asking when they already hold text. The instructions allow only those facts: no other specs, numbers, prices, stock, certifications, comparisons or promises, and no contact details. The server lists every number in the draft that does not appear in the data, and the form shows them for checking. Nothing is saved: staff read, edit and save as usual. The button is hidden while the AI is off; a failure or the rate limit says so and leaves the fields as they were.
- Admin look and overview (AD-01, AD-11, phase 4, look chosen by the shop on 2026-12-23): the staff area and its sign-in page use the ACHOEN red as the accent and a soft red glow on what needs action, in the light and dark looks below. Text meets WCAG AA contrast and keyboard focus is visible. The overview shows each role only what it may open: sales staff see orders awaiting confirmation or delivery, new quote requests, questions awaiting an answer, visible reviews of 1-2 stars, open repair tickets, orders awaiting serials, orders by status and the day's follow-ups; warehouse staff see low stock, open repair tickets and orders awaiting serials; administrators see all of it plus today's orders and revenue and, over the last 30 days, revenue by day (VND and USD in separate charts, never on one axis), orders by status and best sellers. Every figure links to its list, a figure that fails to load says so without hiding the others, and each chart has a table view.
- Light and dark looks (decided by the shop on 2026-12-25): customer pages and the staff area each have a light look (a light sea-blue page fading to white, with white cards) and a dark look (near black with the ACHOEN red and the orange of the staff sign-in page). A switch in the header of each area chooses; the choice is kept in the browser, and until a visitor chooses, the device's light or dark setting decides. Pages open in the chosen look without a flash of the other. Product photos stay on white and primary buttons stay ACHOEN red in both looks, and both meet WCAG AA contrast with visible keyboard focus.
- Installation guides (CU-16, phase 4, decided by the shop on 2026-12-25): customers read, in both languages, a guide for each kind of device the shop sells (thermal receipt and label printers, barcode scanners, POS terminals, handheld POS, cash drawers, headphones, speakers, keyboards, mice, charging) and a guide to installing UltraViewer so that staff can help from a distance, at `/{lang}/guides`. Each guide lists what to prepare, numbered steps each with an illustration drawn for the shop, tips for common problems and links to contact, repair requests and remote help; the UltraViewer guide sends customers only to the official site and warns to let only trusted people control the computer. A product page links to the guide of its category. A guide may carry a video, shown only after the shop approves it, and nothing loads from YouTube until it is played. The guides are in the sitemap.
- Questions and answers (phase 4): anyone, signed in or not, asks a question about a product with their name, an optional email to receive the answer and consent, with a rate limit and the hidden website field. Questions appear only once sales staff answer them, under the asker's shortened name like reviews, never their email; staff can also reject a question, which never appears, or change an answer. When the asker gave an email, they receive the answer by email in the language they asked in, once, when it is first answered.
- Reviews (phase 4): a customer signed in to their account may rate a product from 1 to 5 stars with an optional comment once, when one of their own orders that contains it is completed. Guests cannot review: orders placed without an account are not linked to anyone. The review appears at once under the customer's shortened name (initials and the last word, as "N. V. An"), never their email or phone; the customer cannot change or delete it, and deleting the account deletes their reviews. Sales staff and administrators hide a review with a note, or show it again; a hidden review leaves the list and the average. The product page shows the average, the number of reviews and the reviews, and its Product structured data includes the rating.
- Reseller prices (phase 4): administrators make a customer account a reseller of level 1, 2 or 3 and enter, in the product form, an optional unit price per level and currency for each fixed-price product, below the product's price. A signed-in reseller sees the price of their level on the product page and pays it in the cart and orders, when it is lower than the product's other prices. Reseller prices are read only by the signed-in reseller's browser, so they never appear in pages that are kept and served to others, the sitemap, structured data, the AI assistant or PDF quotes (which a reseller may pass on to their own customers). Orders that staff create from a quote request use the agreed or public prices.
- Prices by quantity (phase 4): administrators give a fixed-price product up to 5 lower unit prices per currency, each from a quantity of 2 to 9,999, in the product form; a larger quantity has a lower price, and each is below the product's price. Tiers are entered separately for VND and USD and never converted. The product page lists them, and the cart, orders, PDF quotes and the bundle builder use the tier for the quantity of each line. Price filters and sorting keep using the sale price.
- Discount codes (phase 4): administrators create a code with a percent (1 to 90, for both currencies) or an amount in VND and/or USD (never converted), a start and an end, an optional minimum order per currency and an optional number of uses. Codes are case-insensitive, 3 to 30 letters, digits, "-" or "_", and unique. One code per order. The minimum is compared with the cart at its own prices, shipping excluded. A code is refused with its reason: not found or switched off, not started, ended, used up, below the minimum (with the minimum), not for this currency, or not better than the current prices. Placing the order checks the code again and uses it once; when it no longer applies the order is not saved and the customer sees the new total and why. Cancelling an order gives its use back. A used code cannot be deleted, only switched off or ended; changing a code never changes orders already placed. Codes apply to fixed-price products ordered by customers, not to quotes, PDF quotes or orders staff create from a quote request. The AI assistant never reveals or invents codes.
- Hiding a category or brand removes it from menus and filters; its products stay on sale. To stop selling a product, hide the product itself.
- Stock: stock is deducted when an order is confirmed and restored on cancellation. Every stock change, order confirmations and cancellations included, writes a `StockMovements` row in the same transaction. Stock always equals the sum of its movements and is never negative.
- Stock migration to phase 3: each product that already has stock receives an `Opening` movement equal to its current stock.
- Receiving and removing stock: a receipt records the quantity and a note. A removal requires a reason, and the reason `Other` requires a note. Removing more than the current stock is refused.
- Stock edits on products: administrators can still change stock in the product form and when importing from Excel or CSV; each change writes a `Correction` movement with the user who made it. Products that track serial numbers cannot change stock this way and change stock only through stock receipts and removals.
- Low-stock alerts: a product's low-stock level is set on the stock page, not in the product form. Every day at 07:00 Vietnam time, an email is sent to the store's notification email listing active products whose stock is at or below their low-stock level; if the list is empty, no email is sent.
- Serial tracking: only administrators can turn serial tracking on or off for a product, and only when its stock is 0, no serial is in stock and no confirmed order contains it. To turn it on for stock already on hand, remove the stock with the reason `Other` and a note, then receive it again with its serial numbers.
- Receiving and removing serials: receiving a serial-tracked product requires exactly one serial number per unit; duplicate serials in the receipt or serials already in the store reject the whole receipt. Removing stock selects serials that are currently in stock. A receipt or removal holds at most 500 serials; an order item takes up to its quantity, can be saved part by part, and saving its serials replaces the previous list.
- Serials on orders: confirming an order deducts stock as before. Before an order moves to shipping, every item whose product tracks serial numbers must be assigned that many in-stock serials of the same product; without them, the order cannot ship. Warehouse staff see confirmed orders still missing serials (order code, products, quantities and assigned serials) and assign serials without seeing the customer's name, phone number or address; sales staff assign serials from the order page through the same route. Cancelling a confirmed order returns any assigned serials to stock.
- Staff serial lookup: looking up a serial number shows staff the product, its status, the order code (if sold) and its warranty; it never shows the customer's name, phone number or address here. Sales staff open the order from the order code as usual.
- Warranty: warranty starts on the delivery date — the date the order moves to completed (Vietnam time) — and lasts for the order item's `WarrantyMonths`. At that moment each serial on the order gets a `Warranties` row. Whether a device is still under warranty is calculated only from the dates: today (Vietnam time) falls between `StartDate` and `EndDate` inclusive. For products that do not track serial numbers, staff check warranty from the order.
- Customer warranty lookup: looking up a serial shows only the product, start date, end date and whether it is still under warranty; it never shows the buyer's details or the order code. An unsold or unknown serial is shown as not found.
- Repair requests: customers submit a serial number (or a product description when there is no serial), a description of the problem, their name, a required phone number (for tracking the ticket), an optional email and consent to store their data. The form uses a hidden `website` field against bots and a `requestId` so retrying does not create a second ticket, like quote requests. A ticket keeps the conversation (`ChatSessionId`) only when that conversation handed over to staff; deleting the conversation after 90 days clears the link and keeps the ticket, like `Leads`.
- Repair ticket status: `Received` → `Checking` → `Repairing` → `Ready` → `Returned`; `Rejected` or `Cancelled` with a note is allowed before the device is returned. Every change writes a `RepairTicketLogs` row with the user who made it, and updates send back the ticket's `version` like orders (412 when outdated).
- Repair warranty check: staff see whether the device is under warranty, calculated from the serial's `Warranties` record.
- Repair tracking: customers track a repair ticket by its code and phone number, like orders; they see only the status, dates and whether it is under warranty, never internal notes or staff names.
- Repair notifications: a new repair ticket sends an email to staff; a customer who entered an email receives a confirmation email.
- Compare: up to 4 products at once, kept in the browser and in the page address so a comparison can be shared; it shows whether a product is in stock, never how many.
- Wishlist: for signed-in customers only, at most 100 products, kept with the account and deleted with it. A hidden product stays saved but is not shown until it is visible again.
- Customer accounts: email and a password of at least 12 characters, with consent to the privacy policy. Only an account whose email is confirmed can place an order (decided by the shop on 2026-12-25): registering signs the customer in and emails a confirmation link valid for 24 hours, which they can ask for again; until they confirm, checkout asks them to. Guests still browse, fill the cart, request quotes, download PDF quotes and track an order with its code and phone number. When the shop has no outgoing email yet, an operator confirms an account with the `confirm-customer-email` command. Orders placed while signed in belong to the account, and a customer sees only their own. Staff accounts cannot sign in to the shop, and customer accounts cannot sign in to the admin area.
- Forgotten password: the reset link is sent by email and works for 60 minutes; setting a new password signs the account out everywhere. The form answers the same whether or not the email has an account.
- Deleting an account removes the customer's name, email, phone and password. Orders stay for the shop's records and warranty, no longer linked to any account; they still hold the delivery details given when ordering.
- Bundle builder: the customer picks products by category; the chosen set lives in the page address, so it can be shared. Totals come from the server, as for a cart.
- PDF quotes (from the bundle builder or the cart) are priced by the server like a cart and saved nowhere. A product out of stock keeps its price with a note; a quote-only product shows "Contact us" and stays out of the total. The quote states that prices are those at its date and that shipping is not included; it never shows bank details.
- Reports count orders by the day they were placed, in Vietnam time, for at most 366 days. Revenue is what completed orders came to, shipping included; orders still open and payments received are shown beside it, each currency on its own. Best sellers count orders that were not cancelled. A quote request counts as converted when it has an order that was not cancelled.

## 9. Non-functional requirements

- **Interface:** mobile first; works on Chrome, Safari and Edge.
- **Speed (proposed):** main content visible within 2.5 seconds on 4G.
- **Security:** HTTPS, hashed passwords, input validation, protection against spam and password guessing.
- **Personal data:** ask for consent before saving, state the purpose, allow deletion requests; customers delete their own account from the account page.
- **Backup:** daily, with tested restores. Covers both the database and the folder of uploaded files. The scripts and steps are in `ops/backup`; a restore was tested on the development machine on 2026-12-22. Copies older than 30 days are removed unless the shop chooses another number.
- **SEO:** clean URLs, titles, descriptions, sitemap, Product structured data.
- **Legal:** check promotion rules (including the maximum discount), the E-Commerce Law, Decree 248/2026/ND-CP, personal data rules and foreign-currency rules before launch.
- **AI assistant on Gemini's free tier:** Google's terms allow it only in an app that is not offered to users in the EEA, Switzerland or the UK and is not likely to be used by people under 18, and ask that no personal data be sent. Google may use the chats to improve its products, and people may read them. Before real customers arrive, accept these limits or move to the paid tier, which does not use the chats.

## 10. Acceptance criteria

**Phase 1**

- [x] A customer can order on a phone and track the order.
- [x] A new product added by an admin appears on the site immediately.
- [x] Changing the price in a request does not change the order total.
- [x] Users who are not signed in cannot call admin APIs.

Checked in a browser on 2026-12-22. Before launch: HTTPS web server, the daily backup scheduled on the server with a copy kept off it, a restore tested there, and the legal checks in section 9.

**Customer accounts (CU-12, brought forward to phase 1)**

- [x] A customer can register, sign in and out, change their details and password, and see the orders placed while signed in with their status.
- [x] A customer cannot open another customer's order; staff and customer accounts cannot sign in on each other's side.
- [x] A forgotten password can be reset through the emailed link, which ends the other sessions.
- [x] A customer can delete their account; their orders stay for the shop.

Checked in a browser and with API tests on 2026-12-22. The reset email reaches customers only once the SMTP settings are entered.

**Phase 2**

- [x] A customer can build a set from several categories, share its link, add it to the cart and download a PDF quote in Vietnamese or English whose prices match the cart.
- [x] On a set of 30 sample questions, AI prices and specs match the database.
- [x] Asked about a product not sold, the AI says so and invents nothing.
- [x] A request for staff creates a notification.
- [x] Successful and failed test payments both update the order correctly.

The staff notification is checked with API tests: a request from the chat queues the staff email, which links the conversation by its number (2026-12-23). VNPay was paid through its sandbox with the shop's test account on 2026-12-23: a successful payment marked the order paid once (reloading the result page added nothing), and a cancelled one left it unpaid until the customer paid again. The IPN address is entered in the merchant portal once the site has a public HTTPS address (#50).

**Compare and wishlist (CU-14, brought forward from phase 4)**

- [x] A customer can add up to 4 products to compare from a product card or page, open the comparison, share its address, show only the differences and add a product to the cart from it.
- [x] A signed-in customer can save products with the heart on a card or product page and find them under the account; a guest is sent to sign in and back. Each customer sees only their own list.

Checked in a browser and with API tests on 2026-12-22.

**Reports (AD-11, brought forward from phase 4)**

- [x] An administrator sees, for a chosen period, revenue in VND and USD kept apart, orders by status, quote requests with the share that became orders, orders by day and best sellers; sales staff cannot open the report.

Checked in a browser and with API tests on 2026-12-22.

**Phase 3**

- [x] Warehouse staff receive and remove stock with a reason; every stock change, orders included, appears in the product's history with who made it and when.
- [x] Stock never goes negative and always equals the sum of its movements.
- [x] Receiving a product with serial numbers takes one serial per unit, and a serial is never entered twice.
- [x] An order cannot ship until each item with serial numbers has its serials; staff find the product and order code of any serial, without the customer's details.
- [x] Staff see the products at or below their low-stock level, and a daily email lists them only when there are some.
- [x] A customer looks up a serial and sees the product and warranty dates, never the buyer's details.
- [x] A customer sends a repair request and follows it with its code and phone number; staff see whether the device is under warranty and every status change is logged.
- [x] When the AI assistant hands a customer over to staff for a faulty device, warranty claim or repair request, the handoff button opens the repair request form pre-filled with the summary instead of the quote form.
- [x] Warehouse staff can open only the stock, serial and repair pages, and see the list of orders awaiting serials without the customer's name, phone number or address; the admin access test covers every new route.

Checked in a browser and with API tests on 2026-12-23.

**Phase 4**

Order of work (decided by the shop on 2026-12-23): discount codes first.

- [x] A valid discount code lowers the total by its rule; an invalid, ended, used-up or below-minimum one says why (#58).
- [x] The order keeps the code and the amount it took off, and cancelling the order gives the use back (#58).
- [x] A code, a sale, a quantity price and a reseller price never add up on the same product; the customer pays the lowest (#58, #59, #60).
- [x] The server applies the quantity price for the quantity in the cart and the order, and the product page shows the tiers (#59).
- [x] A signed-in reseller sees and pays reseller prices; nobody else sees them, and they never appear in cached pages, the sitemap or structured data (#60).
- [x] Only a customer who received a product can review it, once; the product page shows the reviews and the average, and staff can hide a review (#56).
- [x] Customers ask questions on a product page with consent and a rate limit; only answered questions appear (#57).
- [x] Administrators write, preview, publish and hide articles in both languages, found in the sitemap with structured data (#61).
- [x] A promotion banner shows only between its start and end and follows the hero's rules (#62).
- [x] Sales staff find a customer by name, phone or email and see their orders, requests, chats, notes and follow-ups (#63).
- [x] The AI drafts a product description from the product's data only, and saving stays a staff action (#64).
- [x] The staff area and its sign-in page use the dark look with WCAG AA text and visible focus, and the overview shows each role its own figures from real data, with charts that have a table view and a reduced-motion path (#67).
- [ ] With the shop's Zalo Official Account, customers who agree get order updates on Zalo (#65).
- [x] Administrators manage customer accounts, change staff emails and delete staff, categories, brands, products and quote requests that have no history; the rest say why (#68).
- [x] Customers and staff switch between the light and dark looks, both with WCAG AA contrast and visible focus (decided 2026-12-25).
- [x] Only a customer account with a confirmed email places an order; a guest is sent to sign in or register and back to checkout, and the confirmation link can be sent again (decided 2026-12-25).
- [x] Each kind of device has an installation guide with illustrations, linked from its product pages, plus the UltraViewer guide; a video appears only once the shop approves it (decided 2026-12-25).

Checked again together in a browser and with API tests on 2026-12-24, on the build that holds every phase 4 change (#66). The Zalo criterion waits for the shop's Zalo Official Account (#65).

## 11. Open questions

- Which countries will international orders ship to?
- How many products at launch, and are photos and specs ready?
- The AI assistant stays on Gemini's free tier when real customers arrive (decided by the shop on 2026-12-23); the privacy policy and the chat notice already say Google may read the chats. Moving to the paid tier or Claude means changing both (see section 9).
- Stock does not sync with other software (decided by the shop on 2026-12-25): EShop is the single source of stock. If a sync is needed later, it will be done by importing stock movements.
- Which products need serial numbers? Working assumption until the shop confirms: each product has its own "track serial numbers" setting, and the shop will specify which products need it.
- Which e-invoice provider will the shop use? Working assumption until the shop confirms: e-invoices (the rest of AD-08) wait on that choice and are not part of this phase 3 design.
- How many days are backups kept, and where does the copy off the server go?
