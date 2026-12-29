# Performance and Browser Checks

Records mobile page speed and cross-browser check results so we can compare them after major frontend changes.

Target: the home, category, search, product, cart, and checkout pages show main content (LCP) within 2.5 s on 4G, with nothing broken on Chrome, Edge, and Safari (WebKit) across phones and desktop.

## How to measure

1. Start the API with sample data from the repository root:

   ```bash
   dotnet run --project backend/Shop.Api -- seed
   dotnet run --project backend/Shop.Api
   ```

2. Build and start the frontend in production mode from `frontend/`:

   ```bash
   npm run build
   npm start
   ```

3. Run the speed and browser checks from `frontend/` (both default to `--base http://localhost:3000`):

   ```bash
   npm run speed
   npm run browsers
   ```

   Optional flags:
   - `npm run speed -- --runs 3 --out <file-outside-repo.json>`
   - `npm run speed -- --network slow-4g`
   - `npm run browsers -- --out <dir-outside-repo>` (defaults to a timestamped folder in the OS temp directory)

### Emulation settings (`npm run speed`)

- Device: mobile `412×823`, device scale factor `1.75`, touch enabled, Android Chrome user agent, locale `vi-VN`.
- Isolation: a fresh browser context per run (no cache, no stored data; cart/checkout seed `localStorage` before navigation).
- Network profiles:
  - `4g` (default, pass/fail target): `60 ms` latency, `9 Mbit/s` download, `1.5 Mbit/s` upload.
  - `slow-4g` (Lighthouse mobile throttling, reference only): `150 ms` latency, `1.6 Mbit/s` download, `750 kbit/s` upload.
- CPU: `4×` slowdown.
- Server location: Next.js and the API run on the same local machine, so real production network and server latency will add to these numbers.

## Results

### 4G (target)

Measured on: 2026-12-23, with the changes of #35 on top of `e89f611`. Median of 3 runs.
The shop sold only point-of-sale equipment then; the scripts now search for headphones, one of the goods added on 2026-12-29.

| Page | TTFB (s) | FCP (s) | LCP (s) | CLS | Requests | KB | LCP element | ≤ 2.5 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `/vi` | 0.06 | 0.72 | 0.72 | 0.041 | 63 | 589.6 | Product image | Pass |
| `/vi/categories/may-in-nhiet` | 0.06 | 0.46 | 0.72 | 0.005 | 58 | 504.6 | Product image | Pass |
| `/vi/search?q=máy in` | 0.06 | 0.46 | 0.73 | 0.005 | 56 | 500.0 | Product image | Pass |
| `/vi/products/may-in-hoa-don-di-dong-ocom-ocpp-m15` | 0.06 | 0.47 | 0.47 | 0.005 | 54 | 486.1 | Product image | Pass |
| `/vi/cart` | 0.06 | 0.43 | 1.12 | 0.016 | 55 | 467.0 | Product name (`h2`) | Pass |
| `/vi/checkout` | 0.06 | 0.43 | 1.10 | 0.005 | 51 | 461.0 | Sign-in hint (`p`) | Pass |

The LCP element of checkout does not depend on prices, so the time until the order total shows was also measured on 4G: 1.13 s on the cart and 1.15 s on checkout (median of 3 runs), with one cart summary request per page load.

### Slow 4G (reference)

Measured on: 2026-12-23, with the changes of #35 on top of `e89f611`. Median of 3 runs.

| Page | TTFB (s) | FCP (s) | LCP (s) | CLS | Requests | KB | LCP element | ≤ 2.5 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `/vi` | 0.15 | 1.49 | 1.49 | 0.023 | 63 | 589.6 | Product image | Pass |
| `/vi/categories/may-in-nhiet` | 0.15 | 1.29 | 1.84 | 0.005 | 58 | 504.8 | Product image | Pass |
| `/vi/search?q=máy in` | 0.15 | 1.32 | 1.99 | 0.005 | 56 | 500.2 | Product image | Pass |
| `/vi/products/may-in-hoa-don-di-dong-ocom-ocpp-m15` | 0.15 | 1.32 | 1.39 | 0.005 | 54 | 486.3 | Product image | Pass |
| `/vi/cart` | 0.15 | 0.86 | 2.86 | 0.016 | 53 | 459.8 | Product name (`h2`) | Fail |
| `/vi/checkout` | 0.15 | 0.90 | 2.97 | 0.005 | 51 | 461.3 | Sign-in hint (`p`) | Fail |

On Slow 4G, the cart and checkout pages miss 2.5 s. The cart is kept in the browser, so these pages must load their JavaScript before they can ask the API for prices.

## Browsers

Checked on: 2026-12-28, on top of `7bd457e`. The flow answers the session requests itself as a customer with a confirmed email, because guests cannot order; it never sends the order.

| Browser | Device | Pages (6) | Add-to-cart → checkout flow | Notes |
| --- | --- | --- | --- | --- |
| Chrome | Mobile (Pixel 7) | 6/6 pass | Pass | |
| Chrome | Desktop (1366×800) | 6/6 pass | Pass | |
| Edge | Mobile (Pixel 7) | 6/6 pass | Pass | |
| Edge | Desktop (1366×800) | 6/6 pass | Pass | |
| Safari (WebKit) | Mobile (iPhone 13) | 6/6 pass | Pass | A full-page screenshot leaves lazy images below the first screen blank; they load when the page is scrolled. |
| Safari (WebKit) | Desktop (1366×800) | 6/6 pass | Pass | |
