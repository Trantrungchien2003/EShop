# ACHOEN

[Tiếng Việt](README.vi.md)

An online store for point-of-sale equipment and tech accessories, in Vietnamese and English, with the staff area that runs it: orders, stock, serial numbers, warranties, repairs and reports.

**Live demo: [achoen-shop.vercel.app](https://achoen-shop.vercel.app/en)**. It runs on free hosting, so the first page may take a few seconds.

It is a personal project. The shop does not trade: prices, stock and customers are sample data.

![Home page](docs/images/home.jpg)

| Dark theme | AI assistant |
|---|---|
| ![Home page in the dark theme](docs/images/home-dark.jpg) | ![AI assistant suggesting two printers](docs/images/ai-assistant.jpg) |
| **Staff overview** | **Orders** |
| ![Staff overview with 30 days of revenue](docs/images/admin-overview.jpg) | ![Order list](docs/images/admin-orders.jpg) |

## What it does

### For customers

| Area | Functions |
|---|---|
| Finding products | Search without accents, filters by specs, brand and price, sorting, sale prices with a countdown, compare up to 4 products, wishlist |
| Product page | Photos, video, specs, driver downloads, accessories, lower prices for larger quantities, reviews from buyers, questions and answers |
| Ordering | Cart, discount codes, cash on delivery, bank transfer with a VietQR code, VNPay, order tracking by code and phone number |
| Quotes | Build a set of equipment, download a PDF quote, ask for the price of products without a fixed one |
| After buying | Warranty check by serial number, repair requests and their progress |
| Help | AI assistant that reads prices and stock from the database, Zalo, WhatsApp and phone buttons, setup guides with pictures, buying guides |
| Account | Register, confirm the email, reset the password, order history, delete the account, reseller prices |
| Languages and looks | Vietnamese and English, VND and USD, light and dark, phones and computers |

### For staff

| Role | Functions |
|---|---|
| Sales | Orders from confirmation to delivery, quote requests turned into orders, questions, reviews, AI conversations, customer profiles with notes and follow-up dates |
| Warehouse | Stock in and out with full history, serial numbers, serials for each order, low-stock alerts, repair tickets |
| Administrators | Everything above, and: categories, brands, products, import from Excel or CSV, AI drafts of product descriptions, percentage sales, discount codes, banners, articles, resellers, customer and staff accounts, sales reports, shop details |

Email, VNPay and the AI assistant need their own accounts and stay off until they are set up.

## Built with

| Part | Technology |
|---|---|
| Website | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| API | ASP.NET Core on .NET 10, EF Core 10, ASP.NET Core Identity, Hangfire |
| Database | SQL Server 2025 |
| Tests | xUnit (1,232 tests, the API ones against a real SQL Server) and Vitest (1,016 tests) |

## How it is put together

```
Browser → Next.js (frontend/) → ASP.NET Core API (backend/) → SQL Server
```

The backend follows Clean Architecture, and a test fails when a project breaks the layering:

- `Shop.Domain`: entities and business rules, no packages
- `Shop.Application`: use cases and the interfaces they need
- `Shop.Infrastructure`: EF Core, files, email, payments, AI
- `Shop.Api`: controllers that return DTOs, never entities

Some decisions worth a look:

- **The server works out every price.** The browser's total is only compared. If it differs, the order is refused and the customer sees the new cart. See [`CartCalculator`](backend/Shop.Application/Carts/CartCalculator.cs).
- **Stock always equals the sum of its movements.** Confirming an order takes stock, cancelling returns it, and a row version stops two people changing the same product at once.
- **VND and USD never mix.** Each has its own price, chosen by delivery country and not by language, and reports keep them apart.
- **Two separate sessions.** Staff and customers have their own HttpOnly cookies. Staff roles are checked again on every request, and a test calls every admin route with every role.
- **Accessible motion and themes.** Light and dark looks, with a still version of every animation for people who turn motion off.

The full requirements are in [system-requirements.en.md](system-requirements.en.md), and the look is described in [DESIGN.md](DESIGN.md).

## Run it on your computer

You need the .NET 10 SDK, Node.js 26 and SQL Server 2025 with Windows sign-in.

```bash
# Database, sample products and a staff account (prints its password)
dotnet tool restore
dotnet ef database update --project backend/Shop.Infrastructure --startup-project backend/Shop.Api
dotnet run --project backend/Shop.Api -- seed
dotnet run --project backend/Shop.Api -- staff-account admin@example.com Administrator

# API
dotnet run --project backend/Shop.Api --launch-profile http

# Website, in a second terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 for the shop and http://localhost:3000/admin for the staff area.

Run the tests with `dotnet test backend/Shop.slnx`, and `npm test` in `frontend/`.

## Credits

- OCOM product names, logo and photos belong to their owner and are here only as sample data.
- ACHOEN accessories do not exist. Their photos were made with AI.
- Third-party interface elements are listed in [THIRD_PARTY_NOTICES.md](frontend/THIRD_PARTY_NOTICES.md).
