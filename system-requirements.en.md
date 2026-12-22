# System Requirements: AI-Assisted Point-of-Sale Equipment Store

Draft 1 · 2026-12-21

## 1. Overview

An online store for POS machines, handheld POS and PDAs, barcode scanners, thermal printers and cash drawers. Visitors can browse, compare, order or request a quote, with help from an AI assistant.

- **Goals:** generate orders and leads, cut repetitive consulting time, support customers after sale.
- **Customers:** shop owners, restaurants and cafes, mini-marts, warehouses, resellers.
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
| Search | SearchName column, lowercase with accents removed |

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
| URL | lowercase with hyphens | `/products/thermal-printer` |
| Acronyms | treated as ordinary words | `userId`, `HttpClient`, `ApiUrl` |

Enforced by `.editorconfig`, .NET analyzers and architecture tests (backend), ESLint and Prettier (frontend).

## 2. Roles and permissions

| Role | Permissions |
|---|---|
| Guest | Browse, search, chat with AI, order, request a quote, track an order |
| Registered customer | Plus saved details and order history; later wishlist, reviews and warranty |
| Sales staff | Handle orders, leads and conversations handed over by AI |
| Warehouse and technical staff | Stock in and out, serial numbers, warranty |
| Administrator | Full access, including products, prices, users and settings |

## 3. Customer features

| ID | Requirement | Phase |
|---|---|---|
| CU-01 | Home page: banner, categories, shop by industry, best sellers, consultation form | 1 |
| CU-02 | Category page: filter by price, brand, connectivity, paper width, 1D/2D; sorting and paging | 1 |
| CU-03 | Search by name, SKU or brand, ignoring accents | 1 |
| CU-04 | Product page: photos, video, price, specs, compatibility, drivers, accessories | 1 |
| CU-05 | Cart and guest checkout | 1 |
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
| AD-08 | Warranty and repair tickets; e-invoices | 3 |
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
| request_staff | reason, summary | The customer gets the quote form, filled with the summary |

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
| Users (ASP.NET Core Identity) | Email, PhoneNumber, PasswordHash, Role (staff only); customers also FullName, ConsentAt | 1 |
| Categories, Brands | Name, Slug, IsActive; Categories also SortOrder | 1 |
| Products | Sku, CategoryId, BrandId, Stock, Specs (json), WarrantyMonths, IsQuoteOnly, IsActive, Version, YouTubeVideoId | 1 |
| ProductDiscounts | ProductId, Percent, StartAt, EndAt | 1 |
| ProductImages | ProductId, Url, SortOrder | 1 |
| Downloads | ProductId, Title, FileName, SizeBytes, Url | 1 |
| ProductAccessories | ProductId, AccessoryId, SortOrder | 1 |
| StoreSettings | StoreName, AddressVi, AddressEn, Phone, ZaloPhone, WhatsAppPhone, Email, TaxCode, NotificationEmail, BankBin, BankName, BankAccountNumber, BankAccountName (one row) | 1 |
| Orders | Code, RequestId, UserId (optional), CustomerName, Phone, Email (optional), Province, Address, Note, Language, ConsentAt, ShippingFee (empty until staff confirm it), PaidAmount, Total, Status, PaymentMethod, PaymentStatus, CountryCode, CurrencyCode, LeadId (optional) | 1 |
| OrderItems | OrderId, ProductId, Sku, ProductName, Quantity, OriginalUnitPrice, DiscountPercent, UnitPrice | 1 |
| OrderLogs | OrderId, Kind (status, shipping fee, payment or note), Status, Amount, UserId, Note, CreatedAt | 1 |
| Leads | RequestId, Language, Name, Phone, Email (phone or email required), CountryCode, Message, ProductId, Quantity, Source, Status, StaffNote, AssignedToId, ConsentAt, Version; ChatSessionId for a request sent from the AI chat (phase 2) | 1 |
| ChatSessions, ChatMessages | Number (for staff; the id stays with the customer), Language, Currency, UserMessageCount, HandoffReason, HandoffSummary, CreatedAt, UpdatedAt; each message: SessionId, Role, Content, CreatedAt | 2 |
| OnlinePayments | OrderId, Provider, Reference, Amount, CurrencyCode, Status, ResponseCode, TransactionNo, BankCode, CreatedAt, CompletedAt, Version | 2 |
| WishlistItems | UserId, ProductId (unique together), CreatedAt | 4 |
| StockMovements, Serials | ProductId, Quantity or SerialNumber, OrderItemId | 3 |
| Warranties | SerialId, StartDate, EndDate, Status | 3 |
| Coupons, Reviews, Posts | per feature | 4 |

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
| POST /api/cart/summary | Current prices, totals and availability for the products in a cart |
| POST /api/orders | Create an order |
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
| GET /api/admin/reports/sales | Sales report for a period, administrators only: sales by currency, orders by status, quote requests and how many became orders, orders by day, best sellers |
| /api/admin/* | Administration; sign-in and correct role required. Administrators also manage staff accounts (`/api/admin/staff`: create, role, lock, reset password). Sales staff: orders (status, shipping fee, payment, notes), quote requests and creating an order from one, and AI conversations (`/api/admin/chats`) |

## 8. Business rules

- Order status: new → confirmed → shipping → completed. Cancellation is allowed before shipping.
- The server calculates prices and totals; it never accepts amounts from the customer's browser. The only exception is the agreed unit price that signed-in staff enter for a quote-only product; the server still calculates the total.
- An order keeps the unit price, SKU and product name at the time of purchase.
- Customers order online only for delivery in Vietnam; for other countries they request a quote. The shipping fee is not known when ordering: staff enter it when they confirm the order.
- Bank transfer: the QR code contains the amount still to pay and the order code. Staff confirm the payment manually.
- VNPay (orders in VND for delivery in Vietnam): the customer chooses VNPay when ordering and pays the whole amount due after staff confirm the order and its shipping fee. A payment link lasts 15 minutes and asks for the amount due at that moment. Only answers signed with the shop's VNPay secret count, and only for the amount their link asked for. The order is marked paid once, by whichever arrives first: VNPay's server notice or the customer's return to the shop.
- AI assistant: it states facts only from the shop's data through its functions and never gives stock quantities, cost prices or other customers' data. It passes quotes, prices of quote-only products, discounts, bulk and international orders, complaints and warranty claims to staff through the quote form.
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
- Hiding a category or brand removes it from menus and filters; its products stay on sale. To stop selling a product, hide the product itself.
- Stock is deducted when an order is confirmed, restored on cancellation, and never negative.
- Warranty starts on the delivery date.
- Compare: up to 4 products at once, kept in the browser and in the page address so a comparison can be shared; it shows whether a product is in stock, never how many.
- Wishlist: for signed-in customers only, at most 100 products, kept with the account and deleted with it. A hidden product stays saved but is not shown until it is visible again.
- Customer accounts: email and a password of at least 12 characters, with consent to the privacy policy. Guests can still order without an account. Orders placed while signed in belong to the account, and a customer sees only their own. Staff accounts cannot sign in to the shop, and customer accounts cannot sign in to the admin area.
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
- [ ] On a set of 30 sample questions, AI prices and specs match the database.
- [ ] Asked about a product not sold, the AI says so and invents nothing.
- [ ] A request for staff creates a notification.
- [ ] Successful and failed test payments both update the order correctly.

VNPay is checked with API tests that sign answers the way VNPay does; a run against the VNPay sandbox needs the shop's merchant account.

**Compare and wishlist (CU-14, brought forward from phase 4)**

- [x] A customer can add up to 4 products to compare from a product card or page, open the comparison, share its address, show only the differences and add a product to the cart from it.
- [x] A signed-in customer can save products with the heart on a card or product page and find them under the account; a guest is sent to sign in and back. Each customer sees only their own list.

Checked in a browser and with API tests on 2026-12-22.

**Reports (AD-11, brought forward from phase 4)**

- [x] An administrator sees, for a chosen period, revenue in VND and USD kept apart, orders by status, quote requests with the share that became orders, orders by day and best sellers; sales staff cannot open the report.

Checked in a browser and with API tests on 2026-12-22.

**Phases 3 and 4:** write the criteria before each phase starts.

## 11. Open questions

- Which countries will international orders ship to?
- How many products at launch, and are photos and specs ready?
- Once real customers arrive, does the AI assistant stay on Gemini's free tier or move to the paid tier (see section 9)?
- Must inventory sync with software already in use?
- How many days are backups kept, and where does the copy off the server go?
