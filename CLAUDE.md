# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

The repository contains only the requirements; no code has been scaffolded. There are no build, lint or test commands yet. Add them here (including how to run a single test) when `backend/` and `frontend/` are created.

`system-requirements.en.md` and `system-requirements.vi.md` are the same spec in two languages: update both together. Requirement IDs differ by language: `CU-xx` = `KH-xx` (customer), `AD-xx` = `QT-xx` (admin); `AI-xx` is shared. Each requirement has a phase (1-4); check it before building a feature. Section 11 lists undecided questions: ask, do not assume.

## Planned architecture

Online store for POS equipment serving Vietnam and international customers from one codebase and one database.

Browser → Next.js 16 (`frontend/`) → ASP.NET Core Web API on .NET 10 (`backend/`) → SQL Server 2025 through EF Core 10 code-first migrations. The frontend never accesses the database.

- `Shop.Api`: controllers, authentication, configuration
- `Shop.Application`: use cases, DTOs
- `Shop.Domain`: entities, rules
- `Shop.Infrastructure`: EF Core, email, payments, AI
- `frontend/app/(shop)`: customer pages; `frontend/app/admin`: admin pages

Authentication is ASP.NET Core Identity with an HttpOnly cookie. Hangfire runs background jobs. The AI assistant (phase 2) is called from .NET through Microsoft.Extensions.AI with function calling.

## Rules that span the system

- **Currency follows the delivery country, not the UI language** (`/vi`, `/en`). VND and USD prices are entered separately in `ProductPrices`: never convert between them or add them together in reports. Money is `decimal(18,2)`.
- **Translated text** lives in `ProductTranslations` and `CategoryTranslations`, including per-language slugs.
- **Search** uses `SearchName`: lowercase, accents removed, and `đ` mapped to `d` (Unicode normalization alone does not do this).
- **The server calculates all prices and totals**; never accept amounts from the browser. `OrderItems.UnitPrice` keeps the price at purchase.
- **Order status**: new → confirmed → shipping → completed; cancellation only before shipping. Stock is deducted on confirmation, restored on cancellation, and never negative.
- **`/api/admin/*`** requires sign-in and the correct role.
- **AI assistant**: prices, stock and promotions come only from the database through its functions. It never promises discounts or reveals cost prices or other customers' data. If the AI service fails, show the contact form and Zalo button.
- **Personal data**: obtain consent before saving (`Leads.ConsentAt`).

## Naming

The full table is in the spec under "Naming conventions". Points that are easy to miss: acronyms are ordinary words (`userId`, `HttpClient`, `ApiUrl`), private C# fields are `_camelCase`, async C# methods end in `Async`, TypeScript global constants are `UPPER_SNAKE_CASE`, SQL tables and columns are PascalCase, API JSON is camelCase, and URLs are lowercase with hyphens.
