# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

The backend and frontend are scaffolded (projects, conventions, health check, `/vi` and `/en` shells), the phase 1 tables exist (catalog, discounts, orders, leads, users) with sample products for development, and staff can sign in at `/admin/sign-in` and see a menu that matches their role. Administrators can manage categories, brands and products, with their images, drivers, video and accessories, import products from Excel or CSV, and run percentage sales. The public API can search, filter and sort visible products (`GET /api/products`), offer the filter values (`/filters`), return one product by its slug and list categories. Customers have a home page in the style of an electronics retailer (a 3D hero with side banners, categories, a sale band with a countdown, products by category in tabs, best sellers, business types and a consultation form), a header with a search box, categories, delivery country and language, and can browse categories, search results and products on sale, all with filters, and open a product. Guests can order fixed-price products for delivery in Vietnam (cash on delivery or bank transfer with a QR code), track the order with its code and phone number, and ask for a quote (`/quote-request`, also for delivery abroad); Zalo and call buttons float on every customer page. Sales staff process orders (confirm with the shipping fee, ship, complete, cancel, payment, notes) and quote requests, and create an order from a quote request at the agreed price. New orders and requests are emailed in the background. Administrators enter contact details and the bank account at `/admin/store` and manage staff accounts at `/admin/staff`; every staff member can change their password at `/admin/account`. Customers can create an account with email and password, sign in from the header, see the orders placed while signed in at `/account`, change their details and password, reset a forgotten password through an emailed link, and delete the account (CU-12, brought forward from phase 3). Customers can build a set of equipment category by category at `/bundle-builder` and download a PDF quote of the set or of the cart (CU-11, phase 2). Administrators see sales reports at `/admin/reports` (AD-11, brought forward from phase 4). An AI sales assistant (phase 2) answers customers and hands quotes and discounts to staff, who read the conversations at `/admin/chats`; it is off until `Ai:Enabled` is set. Customers can pay confirmed orders through VNPay (sandbox until the shop has a merchant contract), compare up to 4 products and, when signed in, keep a wishlist (CU-14, brought forward from phase 4). Warehouse staff receive and remove stock at `/admin/stock`, where every product shows the history of its stock (phase 3, #40). The shop has policy, about and contact pages, a sitemap, `robots.txt`, structured data for products and the shop, and an icon. The other admin pages are placeholders. Phase 1 work is tracked as GitHub issues `[01]`-`[31]`, where the issue number equals the task number; all of them are done and its acceptance criteria pass. The remaining work is issues `[32]`-`[66]` on the same GitHub project (board 3, with Status, Priority, Size and Target date): Ready ones can start, and those labelled `waiting for shop` need a decision, an account or documents from the shop first. Before launch the shop still needs an HTTPS web server in front, the daily backup scheduled on the server with a copy kept off it (scripts in `ops/backup`, restore tested on the development machine), and the legal checks in the spec.

## Commands

Run the backend commands from the repository root. `global.json` pins the .NET 10 SDK, because newer SDKs may also be installed.

```bash
dotnet build backend/Shop.slnx
dotnet test backend/Shop.slnx
dotnet test backend/Shop.slnx --filter "FullyQualifiedName~HealthReturnsOkAsync"   # single test
dotnet format backend/Shop.slnx --verify-no-changes                                # lint; omit the flag to fix
dotnet run --project backend/Shop.Api --launch-profile https                       # https://localhost:7287
```

The API serves `/health`, and `/openapi/v1.json` in Development.

- Warnings fail the build. `backend/.editorconfig` enforces the naming conventions through IDE1006, including the `Async` suffix on test methods.
- Shared build settings are in `backend/Directory.Build.props`. Package versions go in `backend/Directory.Packages.props`, never in a `.csproj`.
- `Shop.Tests/Architecture/CleanArchitectureTests.cs` fails when a project breaks the layering or a file is not named after its only top-level type. Fix the code, not the test.

Database commands (EF Core, local SQL Server 2025 with Windows sign-in, database `EShop`):

```bash
dotnet tool restore
dotnet ef database update --project backend/Shop.Infrastructure --startup-project backend/Shop.Api
dotnet run --project backend/Shop.Api -- seed                                       # sample products, only into an empty catalog
dotnet run --project backend/Shop.Api -- staff-account <email> <Administrator|Sales|Warehouse>   # creates or resets the account and prints a new password
dotnet run --project backend/Shop.Api -- chat-check --report <file outside the repository>      # asks the real AI 30 sample questions; --only vi-01,en-02, --keep
dotnet ef migrations add <Name> --project backend/Shop.Infrastructure --startup-project backend/Shop.Api --output-dir Persistence/Migrations
```

- Secrets (`Ai:ApiKey`, `VnPay:HashSecret`, `Email:Password`) go in user secrets, which the API reads in Development: `dotnet user-secrets set "Ai:ApiKey" "<key>" --project backend/Shop.Api`. Elsewhere use environment variables (`Ai__ApiKey`).
- While the API is running, its files are locked and `dotnet build` and `dotnet test` fail. Set `UseArtifactsOutput=true` and `ArtifactsPath=<absolute path of backend/artifacts>` as environment variables (folder ignored by Git) to build beside it; this also works for `dotnet ef`. When an API already runs from that folder, use a subfolder such as `backend/artifacts/b`, never a folder outside the repository: the architecture and seeding tests look for `Shop.slnx` and `global.json` above their output.
- `dotnet test` needs SQL Server: it migrates a temporary `EShopTests_*` database and drops it. `SHOP_TEST_SERVER` overrides the connection string.
- `chat-check` (Development only) needs `Ai:Enabled` and a key. It creates `<database>_ChatCheck_<time>` beside the configured database, migrates it and seeds the sample catalog, so the configured database is never read or changed. It asks the questions in `Shop.Infrastructure/Chats/Checks/ChatCheckQuestions.json` 12 seconds apart (`--delay`) to stay within Gemini's free tier, retries once after a rate limit or a server error (`--retry-wait`), compares prices, specs, cards and handoffs with the database, writes a Markdown report (default: the temp folder) and drops the database unless `--keep`. Exit codes: 0 all passed, 1 failures, 2 assistant off, 130 cancelled. The checks are rules and regular expressions, so read the answers in the report before trusting a pass or a fail.
- A test fails when the model has changes without a migration. Never edit a migration that has been pushed; add a new one.
- `ShopDbContext` sets decimal precision, enum storage (`vi`, `VND`) and collation for every column. Do not switch to a Vietnamese collation: it breaks partial searches.
- `Products.Specs` is a native `json` column holding language-neutral values by key (`{"connectivity": ["USB", "LAN"]}`). The API accepts only the keys in `SpecKeys`; a new key also needs a label in `frontend/features/products/spec-labels.ts`, `specs` in both dictionaries and `SpecHeaders` (tests compare them). A value that is a code (`directThermal`) needs its text in `specValues`.
- Other enums are stored as their name (`New`, `CashOnDelivery`), so renaming a member needs a data migration.
- `User` lives in `Shop.Infrastructure/Users` because it depends on Identity, so Domain entities keep only the `int` id; `UserConfiguration` adds the foreign keys.
- The database does not stop overlapping sales or sales on quote-only products; `DiscountService` checks both. Whatever changes a sale loads the product first and calls `TouchProduct`, so `Products.Version` refuses two changes at the same moment (412) and outdated product forms.
- Sample products are in `Shop.Infrastructure/Persistence/Seeding/SampleCatalog.json`, with pictures in `frontend/public/images/products/<sku>/`. The products are real; prices, stock and warranty are invented.

Backups (`ops/backup`, Windows PowerShell): `Backup-EShop.ps1` saves the database and the uploads folder with a manifest of row counts and hashes, `Restore-EShop.ps1` restores into a new database and an empty folder and compares the counts, and `Register-EShopBackupTask.ps1` schedules the daily run. `ops/backup/README.md` (Vietnamese) has the steps and the log of restore tests. Backups hold personal data: the scripts refuse any destination inside a Git repository, and `*.bak` is ignored. They call Windows' own `tar.exe`, because the GNU tar that Git puts in PATH reads `C:` as a host name.

Run the frontend commands from `frontend/` (Node.js 26, npm):

```bash
npm install
npm run dev            # http://localhost:3000
npm run build
npm run lint           # ESLint, including naming and layering rules
npm run format         # Prettier; format:check only reports
npm run typecheck
npm test               # Vitest
npx vitest run proxy.test.ts -t "redirects"   # single file or test
npx shadcn@latest add <component>             # adds to components/ui
npm run speed                                 # LCP of six customer pages on emulated 4G (--network slow-4g, --base)
npm run browsers                              # the same pages and the cart-to-checkout flow in Chrome, Edge and WebKit
```

- The admin area needs the API running too. `API_URL` (default `http://localhost:5180`) tells Next.js where it is; production needs it both when building and when running.
- `npm run speed` and `npm run browsers` need the API with sample data and a production build (`npm run build`, `npm start`). They use the installed Chrome and Edge and Playwright's WebKit (`npx playwright-core install webkit`). `PERFORMANCE.md` holds the target (main content within 2.5 s on 4G) and the last results; measure again after large frontend changes.
- Next.js 16 differs from older versions. Read the relevant guide in `frontend/node_modules/next/dist/docs/` before using an API; `frontend/AGENTS.md` is maintained by Next.js itself.
- `frontend/eslint.config.mjs` fails on non-kebab-case files and folders, names such as `userID`, imports against the layering, and imports between features.

## Specification

`system-requirements.en.md` and `system-requirements.vi.md` are the same spec in two languages: update both together. Requirement IDs differ by language: `CU-xx` = `KH-xx` (customer), `AD-xx` = `QT-xx` (admin); `AI-xx` is shared. Each requirement has a phase (1-4); check it before building a feature. Section 11 lists undecided questions: ask, do not assume.

## Architecture

Online store for POS equipment serving Vietnam and international customers from one codebase and one database.

Browser → Next.js 16 (`frontend/`) → ASP.NET Core Web API on .NET 10 (`backend/`) → SQL Server 2025 through EF Core 10 code-first migrations. The frontend never accesses the database.

The backend follows Clean Architecture; the full rules and folder tree are in the spec under "Technology and architecture". Dependencies point inward (Api → Infrastructure → Application → Domain):

- `Shop.Domain`: entities and business rules; no packages, no other projects
- `Shop.Application`: use cases, DTOs, and interfaces such as `IOrderRepository`; no EF Core or ASP.NET Core
- `Shop.Infrastructure`: implements those interfaces (EF Core, email, payments, AI); entity mapping goes in `Persistence/Configurations`
- `Shop.Api`: controllers that call Application and return DTOs, never entities; only `Program.cs` uses Infrastructure

Categories are the model for a new admin feature: `CategoriesController` → `CategoryService` → `ICategoryRepository`. A service throws `DuplicateValueException` with the JSON names of the fields (`vi.slug`) when a unique value is taken, and the API answers 409 with `fields`. Repositories save with `SaveUniqueChangesAsync`, which covers two people saving at the same moment. Rules that attributes cannot check go in a validator (`ProductValidator`), and `InvalidValueException` answers 400 with `errors` by JSON field name, as attribute errors do. A request that the browser gives up on ends with 499 through `AbortedRequestHandler` instead of being logged as a failure, because SqlClient reports that cancellation as a `SqlException`. `Products.Version` is a row version: the form sends back the version it opened, and an outdated one answers 412, so an open form never restores stock that an order took. Slugs follow `Slug.Pattern`, repeated in `frontend/lib/slug.ts`. Literal routes under `api/products` (`compare`, `best-sellers`, `filters`) would hide a product with that slug, so `ProductSlugs.Reserved` refuses them in the form and the import, and a test keeps the list in step with the routes.

Images, drivers and accessories are changed on their own (`ProductImageService`, `ProductDownloadService`, `ProductAccessoryService`), apart from the product form, and do not change `Products.Version`. `FileRules` recognizes files by their content and holds the limits, repeated in `frontend/features/products/file-rules.ts` (a test compares both). `IFileStorage` keeps files under random names in `FileStorage:RootPath`: `backend/uploads` in Development, required elsewhere, and it must be outside the program's folder and in the backups. `FilesController` serves them at `/api/files/*` without sign-in; drivers are always sent as attachments. Pictures of the sample products are not in this storage.

`ProductImportService` plans every row of an import file and either returns the plan (preview) or saves it, so both always agree. `ProductImportColumns` lists the columns; each reads a cell into a `SaveProductRequest` and shows the value again to compare old and new. The rules come from the request's attributes and `ProductValidator`, so a new product field or rule needs a column but no second check. The API answers with codes (`ProductImportErrorCode`), whose messages are in `frontend/features/products/import-messages.ts`. Enums in JSON are camelCase text.

`SalePrice.Calculate` (Domain) is the only place that calculates a sale price, and `ProductDiscount.StatusAt` decides whether a sale runs. When rounding would make a product free or not cheaper, the original price stays. `POST /api/admin/discounts` saves all products or none and answers 400 with a `DiscountErrorCode` under `products.{id}` for each refused product. A running sale can only change its end or be ended; only an upcoming one can be deleted.

`OrderService.PlaceAsync` recalculates the cart. The browser's `expectedTotal` is only compared: when it differs, or a product cannot be ordered, the answer is 409 with `reason` and the new cart, and nothing is saved. `requestId` is unique, so sending the same order again returns the first one. The browser keeps the id only while the content stays the same. Orders keep the SKU, name and prices of each product as ordered; `Order.RecalculateTotal` is the only place that sets `Total`. Save and compare phone numbers only after `PhoneNumber.Normalize`.

Customers reach an order only with both its code and phone number, through a POST so that neither ends up in a log. `OrderTrackingDto` must never contain names, addresses or staff notes. The shop's bank account is entered in the store settings, never committed, and is sent only with an unpaid bank transfer order. `VietQr` builds the text of the QR code.

Staff change an order through `AdminOrderService` (`/api/admin/orders`, Sales). Every change sends back the order's `version` (412 when outdated) and writes an `OrderLogs` row whose `Kind` says what changed (`Status`, `ShippingFee`, `Payment`, `Note`); the order page shows them as its history. Confirming needs the shipping fee and deducts stock, cancelling a confirmed order restores it, and cancelling needs a reason. Not enough stock answers 409 with `reason: notEnoughStock` and `items`. Stock changes touch `Products.Version`, so they retry when a product changed at the same moment.

Stock changes only through `Product` (`ReceiveStock`, `RemoveStock`, `CorrectStock`, `DeductStock`, `RestoreStock`), and each call returns a `StockMovements` row saved with it, holding the kind, the user, the order for the two order kinds and `StockAfter`, so stock always equals the sum of its movements. `StockService` (`/api/admin/stock`, warehouse staff) receives and removes stock; removing more than the stock answers 409 `notEnoughStock` with `stock`, and the reason `other` needs a note. The product form and the import write a `Correction` for a changed stock, and refuse it for a product with `TracksSerials`. Movements keep their product (`Restrict`), like order lines, so a product with history cannot be deleted. The migration gave every product in stock an `Opening` movement, and the seeder does the same.

Quote requests (`POST /api/leads`, rate limited by `RateLimits:LeadsPerMinute`) are leads: phone or email, `ConsentAt`, a unique `requestId` like orders, and a hidden `website` field that bots fill, answered with 204 and not saved. `OrderService.CreateFromLeadAsync` (`POST /api/admin/leads/{id}/order`) takes the agreed `unitPrice` for quote-only products only and prices fixed-price products itself; a lead with an order that is not cancelled answers 409 `alreadyConverted`. The currency follows the delivery country (`CountryCode.CurrencyFor`).

PDF quotes (`POST /api/quotes/pdf`, `RateLimits:QuotePdfsPerMinute`) save nothing. `QuoteCalculator` prices them with `CartCalculator.PriceFixedProduct`, so a quote and a cart always agree; unlike a cart, a product out of stock keeps its price with a note. `MigraDocQuotePdfRenderer` lays the PDF out with the store settings (never the bank account) and Be Vietnam Pro, embedded from `Shop.Infrastructure/Quotes/Fonts` under the OFL, because PDFsharp has no fonts of its own outside Windows. PDFsharp-MigraDoc stays on 6.2: from 6.5 it is AGPL, which would oblige the shop to publish its source.

Reports (`GET /api/admin/reports/sales`, administrators only) count orders by the Vietnam date they were placed (`VietnamTime`), for at most 366 days, 30 by default. `ReportRepository` loads plain rows and `SalesReportCalculator` does the sums, keeping a total per currency: VND and USD never meet. Revenue is completed orders, shipping included; best sellers and converted leads count orders that were not cancelled.

`INotificationScheduler` queues emails after an order or lead is saved: staff get one at `StoreSettings.NotificationEmail` (or the shop email), customers who gave an email get an order confirmation. Hangfire keeps the queue in the `Hangfire` schema of the same database and starts only in the web API (not for `seed`, `staff-account` or `dotnet ef`, and not when `BackgroundJobs:Enabled` is false). `SmtpEmailSender` reads `Email:*` (Host, Port, UserName, Password, FromAddress, FromName, StartTls); without `Email:Host` it logs and sends nothing. Keep the password in user secrets or the environment, never in a committed file. `Site:BaseUrl` builds the links in the emails.

What customers may see is read through `ICatalogRepository`, separate from the administrators' `IProductRepository`, so hidden products and internal fields cannot leak. `SalePriceSql` repeats `SalePrice.Calculate` in SQL for price filters and sorting; change both together (a test compares them). LINQ cannot look inside `Specs`, so spec filters use `OPENJSON` through `SqlQuery`, composed into the same query. Search matches the start of words, so "in" finds "máy in" but not "machine"; brand and category names are normalized in memory.

In every project, code is grouped by feature in plural folders (`Products`, `Orders`), and `Shop.Tests` mirrors the project under test.

In `frontend/`, `app/` holds routes only (`(shop)/[lang]` for customers, `admin` for staff) and `features/<name>/` holds the feature code. A feature never imports another feature; shared code goes in `components/` or `lib/`.

The rewrite for `/api/*` keeps request bodies in memory and cuts them off at 10 MB. Larger uploads need a route handler that streams, excluded from the rewrite, like `app/api/admin/products/[id]/downloads/route.ts`. Do not raise the limit: it applies to visitors too. A `fallback` rewrite does not work, because the customer routes match `/api/*` first.

There are two root layouts, `app/(shop)/[lang]/layout.tsx` and `app/admin/layout.tsx` (Vietnamese only), and no `app/layout.tsx`. `proxy.ts` redirects customer URLs without a language using `Accept-Language`. Server Components read text through `getDictionary()` in `lib/i18n/`, without passing the language down; `vi.json` defines the keys and a key missing from `en.json` fails the type check. `cacheComponents` is on: pages are static unless they read request data, which must sit inside `<Suspense>`.

Browsers call the API as `/api/*` on the frontend's own site, which `next.config.ts` forwards; Server Components call `API_URL` directly and pass the session cookie on (`lib/auth/current-user.ts`). Next.js forwards the visitor's `X-Forwarded-*` headers unchanged, so production needs a web server in front that sets `X-Forwarded-For` and `X-Forwarded-Proto` and redirects to HTTPS. Without it, all visitors share one sign-in limit or can fake their address.

Customer pages:

- Read data with `getFromPublicApi()`, which never runs while building, so `npm run build` works without the API. Menus use `getMenuCategories()`, which is empty when the API does not answer, so the rest of the page still works.
- The currency comes from `getRegion()` (cookie `region`, "Deliver to" in the header, Vietnam by default), never from the language.
- Category, search and on-sale pages share `ProductCatalog`; its `scope` says which products it lists and must go into every link it builds, or the search text is lost.
- `GET /api/products/{slug}` finds a slug in either language, so the language link keeps the slug and the product page redirects to the translated one. It says only whether a product is in stock, never how many.
- `lib/cart/cart-storage.ts` keeps the cart in `localStorage` as product ids and quantities only; read it with `useCart()`, which follows changes in other tabs. Prices, totals and what cannot be ordered always come from `POST /api/cart/summary`. `CartCalculator` works them out and is the one place to do so, for orders too. Cart and checkout start that request during their first browser render (`prefetchCartSummary`); the effect reuses it only for the same cart, language and currency within 5 seconds, and any other prefetch is aborted.
- The bundle builder keeps its set in the address bar (`?items=12x1.15x2`, `features/bundles/bundle-items.ts`) and changes it with `window.history.replaceState`, which Next.js keeps in step with `useSearchParams` without loading the page again. `components/quote-pdf-download.tsx` is the PDF quote button of the cart and the builder.
- Direct children of `<main>` get the page width from CSS; `data-full-bleed` lets one span the whole screen, with `page-width` on its content.
- The header has a utility strip (from 768px; not sticky) above the sticky blue bar, which holds the logo, the "Categories" button (`components/category-mega-menu.tsx`: a dropdown on wide screens, a sheet on phones), delivery country, search, cart, account and language. `--shop-sticky-h` in `app/globals.css` is the bar's height: change it with the header. Anchors and focused fields scroll clear of it through `scroll-padding-top`, and a sticky side panel uses `lg:top-[calc(var(--shop-sticky-h)+1.5rem)]`.
- The header menu and the home page read every category's filters, newest products and cheapest product in one call to `GET /api/categories/menu` (`CategoryMenuService`), which reuses the catalog queries one category after another.
- The home page follows a large retailer's arrangement in the shop's own look: a hero row (category rail with flyouts, banner slides built from the API with tabs, moving on every 5 seconds unless the pointer or keyboard focus is on them, the tab is hidden or the pause button was pressed (`features/home/hero-autoplay.ts`), a welcome card), the sale strip, featured tabs, one section per category, industries, brands and the consultation form. Slides and category panels use the cut-outs in `public/images/home/` when `lib/catalog/category-visuals.ts` matches the category (each `.webp.json` says how they were made), else the newest product photo; replace them when the catalog changes.
- The links by industry on the home page are search words in the dictionaries. They are written for the sample products, so check them when the products change.
- `DESIGN.md` records the customer look (pale sky blue with depth) and its rules: red only for a sale, an error or deleting an account, edges straight down, no card inside a card. Its tokens are the `.shop-theme` variables and the `tile-3d`, `press-3d` and `price` utilities in `app/globals.css`, with Be Vietnam Pro from `lib/fonts.ts`; cards tilt through `components/tilt-card.tsx`. `.impeccable/design.json` repeats it for the design tool, so change both together.
- The sale countdown counts to the earliest `endAt` of the running sales and renders nothing until it has ticked once, because the server's clock and the browser's differ. Large Vietnamese headings keep compound words together with `\u00a0` in the dictionary, as in `home.title`.
- Motion lives in `app/globals.css` and follows DESIGN.md's Showroom and Stillness rules: nothing loops on its own except the hero banner's slides, and every animation has a reduced-motion path (browsers report reduced motion when Windows animation effects are off). Next.js restarts CSS animations when it shows a kept page again, so the home entrance stops after its first run (`data-hero-entered` on `<html>`) and tab and countdown animations run only while something changes. Tailwind 4 moves elements with the `translate` property, so transition `translate`, not `transform`.
- Filters live in the address bar (`features/catalog/catalog-filters.ts`). `/search` also lists products for a `brand` or `sort` without a search text, which the brands strip uses. A price range counts only with the same `currency` in the address.
- Compare (`/{lang}/compare?ids=12.15.3`, `GET /api/products/compare`, at most 4) keeps its list in `localStorage` through `useCompare()` (`lib/compare/`) and in the address, so a comparison can be shared; `components/compare-tray.tsx` follows the customer on every other page. The wishlist (`/api/account/wishlist`, `[CustomerOnly]`, at most `WishlistService.MaxItems`) loads its ids once per page through `lib/wishlist/`; a guest's heart leads to sign-in and back. `WishlistRepository` locks the `Users` row first, then the customer's range, so an add racing an account deletion ends in 401 and never a deadlock. Hearts are the primary blue, never red. A scroll box that holds `sr-only` text needs `relative`, or the text escapes it and the page scrolls sideways.
- Show products with `components/product-card.tsx`. Every new customer page must be added to `getSwitchLanguageHref`, or the language link leads to the home page, and to `app/sitemap.ts` when search engines should find it.
- `SITE_URL` (default `http://localhost:3000`, read by `lib/site-url.ts`) is the public address used for canonical links, `hreflang` alternates, the sitemap and structured data; production needs it. Cart, checkout, search results and a quote form for one product are `noindex`; `robots.txt` also keeps crawlers out of `/admin`, `/api` and order tracking.
- Policy, about and contact texts are in `features/content/content-{vi,en}.ts`. They state only what the shop has decided; change them when a policy changes, with the date at the end. Contact details always come from `GET /api/store`.
- A link that looks like a button is `<Link className={cn(buttonVariants(...))}>`, never `<Button render={<Link />}>`, which gives the link `role="button"`.
- Who is signed in is known only in the browser: `useCustomerSession()` (`lib/account/`) asks `GET /api/account/me` once per page load, so pages stay static. Signing in or out and deleting the account go through `loadFullPage()`. Sign-in links carry `returnUrl`, which `getSafeReturnUrl()` limits to this shop's pages and never to a sign-in page. Account and sign-in pages are `noindex`, and `robots.txt` keeps crawlers out of `/account`.

Admin pages go in `app/admin/(staff)/<name>/`:

- Every page wraps its content in `<RoleGate allowed={[...]}>` (administrators only without `allowed`) and loads data in a component inside it. The layout is not enough, because Next.js does not run it again when moving between its pages. `proxy.ts` only checks that a session cookie exists.
- `features/admin-layout/menu-items.ts` lists the menu and the roles for each item. An item without a folder is served by the placeholder in `[section]`; adding the folder replaces it.
- Each page folder needs its own `loading.tsx`, or `npm run dev` reports a blocked navigation. The build does not report it.
- Lists keep their filters in the address bar. Read them with a function that ignores bad values (`readProductFilters`), because the API answers 400 to them.
- Read data with `getFromApi()` in Server Components. A link that looks like a button needs `cn(buttonVariants(...))`, or it loses its border. Forms save from the browser with `saveToApi()`, then `router.replace()` to the list. The shared form fields are in `components/` (`text-field`, `select-field`, `textarea-field`, `name-slug-fields`, `visible-field`, `save-bar`).
- Next.js keeps pages hidden instead of removing them, state included. `RoleGate` resets them on every link; customer pages with forms need the same care.
- Staff enter and read times in Vietnam time whatever their computer says: use `lib/vietnam-time.ts`. When a form does not change a time, send back the original value, because the input drops the seconds.
- After signing in or out, load the full page (`window.location.assign`) so nothing from the previous user stays in memory.

Authentication is ASP.NET Core Identity with an HttpOnly, Secure, SameSite=Lax cookie:

- Put `[StaffOnly]` or `[StaffOnly(RoleNames.Sales)]` on admin controllers; administrators are always allowed. An endpoint without a rule is for administrators only, so public endpoints need `[AllowAnonymous]`.
- SameSite=Lax is the CSRF protection: a GET must never change data, and the browser must reach the API on the same site as the frontend.
- Public forms that save or look something up need a rate limit in `RateLimitingExtensions` (`RateLimits:*PerMinute`); `ApiFixture` raises the limits.
- Staff cookies are checked against the database on every request (`StaffSessionValidator`): a changed role, a lock or a reset password ends the account's other sessions at once. Changing one's own password (`PUT /api/auth/password`) keeps the current session. Administrators manage accounts at `/api/admin/staff`; the last unlocked administrator cannot be locked or lose the role (409 `lastAdministrator`), and the check runs in a serializable transaction. The `staff-account` command also unlocks, as a way back in.
- Sign-in (`/api/auth/sign-in`) never says why it failed. An account locks for 15 minutes after 5 wrong passwords, and each address gets 10 attempts per minute (`SignIn:AttemptsPerMinute`).
- Customers have their own cookie scheme (`CustomerAuthentication.Scheme`, cookie `EShop.Customer`: 30 days with "remember me", otherwise until the browser closes) beside the staff cookie (`EShop.Session`, 8 hours). Customer endpoints are under `/api/account` with `[CustomerOnly]`. An account with a role is staff and one without is a customer; each signs in only on its own side, and both sign-ins give the other kind the same 401 as a wrong password.
- `CustomerSessionValidator` checks the security stamp on every request, so changing or resetting a password ends the other sessions. It ignores the lockout, so someone guessing a customer's password cannot sign them out. `GET /api/account/me` answers 204 to a guest, not 401.
- Forgot password always answers 204 and queues `PasswordResetRequested`; the job finds the account and creates the token only when it sends, so no token is stored and the answer never says whether the email has an account. The emailed link carries the email and token in the fragment (`/{lang}/reset-password#email=…&token=…`), which browsers do not send to servers, and the page removes it from the address bar. Tokens last `CustomerAccountService.ResetLinkLifetime`.
- Orders placed with a customer cookie get `Orders.UserId`, and `/api/account/orders/{code}` answers 404 for another customer's order. Deleting an account (`POST /api/account/delete`, with the password) clears `Orders.UserId` and deletes the user in one transaction, so the orders stay.
- API tests use `ApiFixture`, which has one account for each role on a temporary database.
- `AdminEndpointAccessTests` calls every mapped `/api/admin` route anonymously and with each role. A new route open to sales staff must also be added to its `_salesPrefixes`, or the test fails.
- `lib/security-headers.ts` adds headers to every page through `next.config.ts`: no framing, `nosniff`, a referrer policy, and HSTS in production. Next.js does not add them to the answers it forwards from the API, so `UseSecurityHeaders` in the API sets its own. There is no script policy yet, because nonces would make every page dynamic.
- Spam protection: every public form that saves has a rate limit; quote and consultation forms also have the hidden `website` field. Orders rely on the rate limit and on staff confirming each order.

The AI assistant (`ChatService`, `POST /api/chat`) calls Claude through the `Anthropic` SDK or Gemini through Google's `Google.GenAI` SDK. Both use Microsoft.Extensions.AI for function calling. `Ai:Provider` selects `Anthropic` (default) or `Gemini`. `Ai:Model` defaults to `claude-opus-5-5` for Claude and `gemini-flash-lite-latest` for Gemini, because on the free tier the larger Flash models were often busy (503) or slower than a customer waits. The free tier allows 15 calls a minute per model, and one customer message takes one to three calls. The assistant stays off until `Ai:Enabled` is true, because Claude bills every message and Gemini's free tier lets Google use prompts and answers to improve its products (its paid tier does not). The shop runs on the free tier until real customers arrive (decided 2026-12-22). Google's terms for that tier allow no users in the EEA, Switzerland or the UK and no personal data in prompts, so the chat window asks customers not to type contact details, the privacy policy says Google may read the chats, and the spec lists the tier as a check before real customers. Set `Ai:ApiKey` in user secrets or use the SDK's environment variable (`ANTHROPIC_API_KEY` for Claude, `GOOGLE_API_KEY` or `GEMINI_API_KEY` for Gemini); Claude also supports `ant auth login`. Without any Gemini key the provider gives no client, so chat stays unavailable. `ChatPrompt` holds the instructions and `ChatTools` the functions, which read through `ICatalogRepository`, so the assistant sees only what customers see. `search_products` filters by connection, paper width and barcode type like the catalog pages and returns specs, so most questions take one tool round. `get_product` takes a slug or a model code and answers a notice instead of nothing when no product matches, so the model searches before saying the shop does not sell something. The window shows as cards only the looked-up products whose SKU (as a whole word) or full name the reply contains, in the order they are mentioned (`ChatProductMentions`), so the prompt asks for the model code of every product suggested. `AiChatClientProvider` puts `ReplyDeadlineChatClient` around the function-calling loop: an answer must come within `ReplyTimeout` (25 seconds), because Next.js gives up on a forwarded request after 30. Each Gemini call has its own 15-second limit, since the SDK has none, and one more try on a 5xx; a 429 is not tried again, because the limit counts per minute. Any failure except the browser leaving answers 503. A conversation allows `ChatService.MaxUserMessages` messages (429 `messageLimit`), each address `RateLimits:ChatMessagesPerMinute`, and conversations older than 90 days are deleted when a new one starts. `request_staff` ends in a handoff: the window shows a button that sends the customer to the quote form with the summary and source `chat`. Staff receive nothing until the customer sends that form, so the prompt forbids saying a request was sent. When the AI fails or refuses, the API answers 503 `reason: unavailable` and the window offers the form and Zalo. Tests script the model with `FakeChatClient` and never call the real service. In the browser, `ChatWidgetLoader` shows the window (`features/chat/`) only when `GET /api/chat/status` says it is available; the conversation stays in `sessionStorage`, answers are plain text in which only this shop's `/vi/` and `/en/` paths become links, and the handoff passes its summary and the conversation's id to the quote form through `lib/leads/lead-draft.ts`, never the address bar. The request keeps the conversation (`Leads.ChatSessionId`) only when that conversation handed over to staff, so staff open the chat from the request and its email; deleting the conversation after 90 days clears the link and keeps the request. Staff know a conversation only by its `Number` (`/admin/chats/{number}`): the id is the customer's key to it, so it never appears in the admin API, admin pages or emails.

VNPay (`PaymentService`, `VnPayGateway`, `/api/payments/vnpay`) follows VNPay's payment API 2.1.0: parameters sorted by name, each encoded with `WebUtility.UrlEncode`, signed with HMAC-SHA512. `VnPay:TmnCode` and `VnPay:HashSecret` (user secrets or the environment, never committed) turn it on, and `VnPay:PaymentUrl` is the sandbox by default. A VNPay order can be paid (`OnlinePaymentRules.CanPay`, `canPayOnline` on the order) only after staff confirm the shipping fee. Each link is an `OnlinePayments` row whose `Reference` is VNPay's `vnp_TxnRef` and whose `Amount` the answer must match. The IPN (`GET .../ipn`, called by VNPay's server, which is why it may be a GET) and the return page (`POST .../return`, from the customer's browser) share one handler, so whichever arrives first records the payment through `Order.RecordOnlinePayment` and the other answers `02`. The return page records too because the IPN cannot reach a computer without a public HTTPS address; the IPN address is entered in VNPay's merchant portal. Tests sign answers with `VnPayGateway.Sign` and the made-up account in `ApiFixture`. VNPay sends the customer back to `/{lang}/payment-result`, which posts the query to `return` and is kept out of search engines.

## Rules that span the system

- **Currency follows the delivery country, not the UI language** (`/vi`, `/en`). VND and USD prices are entered separately in `ProductPrices`: never convert between them or add them together in reports. Money is `decimal(18,2)`.
- **Translated text** lives in `ProductTranslations` and `CategoryTranslations`, including per-language slugs.
- **Search** uses `SearchName`: lowercase, accents removed, and `đ` mapped to `d` (Unicode normalization alone does not do this).
- **The server calculates all prices and totals**; never accept amounts from the customer's browser (sole exception: the agreed unit price staff enter for quote-only products). `OrderItems.UnitPrice` keeps the price at purchase.
- **Quote-only products** (`Products.IsQuoteOnly`, for prices that change daily) store no price and cannot be ordered by customers; the site and the AI create a lead instead. Staff agree the price with the customer, then create the order from the lead (`Orders.LeadId`). The server must enforce this. Fixed-price products are ordered directly.
- **Percentage sales** (`ProductDiscounts`) apply only to fixed-price products, at most one at a time, and are active strictly by `StartAt`/`EndAt`. The server recalculates the sale price at checkout; price filters and sorting use it. `OrderItems` stores the original price, percentage and final `UnitPrice`.
- **Order status**: new → confirmed → shipping → completed; cancellation only before shipping. Stock is deducted on confirmation, restored on cancellation, and never negative.
- **`/api/admin/*`** requires sign-in and the correct role.
- **AI assistant**: prices, stock and promotions come only from the database through its functions. It never promises discounts or reveals cost prices or other customers' data. If the AI service fails, show the contact form and Zalo button.
- **Personal data**: obtain consent before saving (`Leads.ConsentAt`).

## Naming

The full tables are in the spec under "File and folder names" and "Naming conventions". Points that are easy to miss: acronyms are ordinary words (`userId`, `HttpClient`, `ApiUrl`), private C# fields are `_camelCase`, async C# methods end in `Async`, TypeScript global constants are `UPPER_SNAKE_CASE`, SQL tables and columns are PascalCase, API JSON is camelCase, and URLs are lowercase with hyphens. C# files and folders are PascalCase with the namespace matching the path; frontend files and folders are kebab-case (`product-card.tsx`).

## Quy tắc điều phối Multi-Agent (Claude làm sếp)

Bạn là **Tech Lead / Orchestrator** chịu trách nhiệm phân tích yêu cầu, chia nhỏ công việc, giao cho đúng AI chuyên trách bên dưới và nghiệm thu kết quả cuối cùng trước khi báo cáo người dùng.

### 1. Bảng phân công & lệnh gọi (Môi trường Windows PowerShell)

* **Claude (Chính bạn) — Kiến trúc & Nghiệm thu:**
  * Đảm nhận: Lên kế hoạch, thiết kế kiến trúc hệ thống, xử lý logic nghiệp vụ phức tạp, ghép nối các phần và kiểm tra chéo kết quả từ Codex/Gemini.
  * Không tự làm thủ công các tác vụ lặp lại nhiều file hoặc gõ boilerplate dài.

* **Codex — Backend, Fix bug & Review (`codex-plugin-cc`):**
  * Giao việc khi: Viết code backend trong `backend/` (domain, service, repository, migration, test API), sửa lỗi cụ thể, viết unit test hoặc rà soát bảo mật/logic diff.
  * Cách gọi:
    * Giao code/sửa lỗi: Gọi slash command `/codex:rescue <mô tả rõ file mục tiêu, input/output và điều kiện pass test>` (thêm `--background` nếu chạy song song nhiều việc).
    * Giao review code: Gọi `/codex:review` (hoặc `/codex:adversarial-review` cho phần thanh toán, xác thực).
  * Khi Claude không gõ được slash command (lượt tự chạy, hoặc plugin chưa cài), gọi cùng công cụ đó qua `Bash`: `codex exec -C 'D:\EShop-work' -s workspace-write --json -o <file kết quả> - < <file đề bài>` để giao việc, và `codex exec review` để review. Không bao giờ dùng `--dangerously-bypass-approvals-and-sandbox`.

* **Gemini / Antigravity CLI — Giao diện UX/UI, việc nhiều & quét ngữ cảnh lớn (`agy`):**
  * Giao việc khi: Làm giao diện UX/UI trong `frontend/` (trang, component và test của chúng), đọc/tóm tắt hàng loạt file, sinh dữ liệu mẫu (seed/mock), viết tài liệu hoặc đổi tên/refactor diện rộng.
  * Cách gọi qua tool `Bash` (`agy` là `agy.exe` trong `%LOCALAPPDATA%\agy\bin`; không có `agy.cmd`):
    * Chạy tác vụ có sửa file: `agy -p "<yêu cầu chi tiết + danh sách file>" --mode accept-edits --output-format json`
    * Chạy tác vụ chỉ đọc/quét codebase: `agy -p "<yêu cầu phân tích>" --mode plan --output-format json`
  * Dùng `--output-format json` để báo được số token, mã cuộc trò chuyện và `denied_actions`. Chế độ headless tự từ chối việc đọc file ngoài thư mục làm việc rồi dừng mà không báo lỗi, nên đề bài chỉ nhắc file trong `D:\EShop-work`.

### 2. Quy trình phối hợp & Báo cáo tiến độ

1. **Chia việc trước khi chạy:** Với yêu cầu lớn, hãy liệt kê ngắn gọn kế hoạch chia việc (ai làm phần nào) rồi mới kích hoạt lệnh gọi agent. Việc có cả backend và giao diện: Claude chốt hợp đồng API (route, tên trường JSON) trước, rồi cho Codex và agy chạy song song.
2. **Chống gọi vòng lặp:** Khi viết prompt giao cho `codex` hoặc `agy`, luôn ghi rõ ở đầu prompt: *"Bạn là worker thực thi, chỉ hoàn thành đúng phạm vi được giao, KHÔNG tự ý gọi ngược lại claude, codex hay agy."*
3. **Ghi log trạng thái vào `TASKS.md`:** Sau mỗi lần giao việc hoặc nhận kết quả từ Codex/Gemini, cập nhật bảng tiến độ trong file `TASKS.md` ở thư mục gốc (`D:\EShop`, không commit: nằm trong `.git/info/exclude`) theo mẫu:
   `| Thời gian | Đầu việc | AI thực hiện | Trạng thái | Ghi chú / File đã sửa |`
4. **Nghiệm thu:** Sau khi worker báo xong, bạn phải kiểm tra lại `git status` / `git diff` hoặc chạy test để xác nhận code biên dịch sạch trước khi kết thúc lượt.
