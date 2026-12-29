import { mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { chromium, devices, webkit } from "playwright-core";

const CART_STORAGE_KEY = "eshop-cart";
const SEARCH_QUERY = "tai nghe";
const CHECKOUT_CONSENT_LABEL =
  "Tôi đồng ý để cửa hàng lưu thông tin trên nhằm xử lý và giao đơn hàng này.";

// Intentional 4xx calls can be listed here as { method, pathname, status }.
// Note: GET /api/account/me returns 204 for guests, which is already < 400.
const EXPECTED_CLIENT_ERRORS = [];

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..", "..");

const BROWSER_MATRIX = [
  {
    id: "chrome",
    label: "Chrome",
    browserType: chromium,
    launchOptions: { channel: "chrome", headless: true },
    mobileDeviceName: "Pixel 7",
  },
  {
    id: "edge",
    label: "Edge",
    browserType: chromium,
    launchOptions: { channel: "msedge", headless: true },
    mobileDeviceName: "Pixel 7",
  },
  {
    id: "webkit",
    label: "Safari (WebKit)",
    browserType: webkit,
    launchOptions: { headless: true },
    mobileDeviceName: "iPhone 13",
  },
];

function parseCliArgs() {
  const { values } = parseArgs({
    options: {
      base: { type: "string", default: "http://localhost:3000" },
      out: { type: "string" },
    },
    strict: true,
  });

  const baseUrl = normalizeBaseUrl(values.base);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = values.out
    ? path.resolve(values.out)
    : path.join(os.tmpdir(), "eshop-browsers", stamp);

  assertOutsideRepo(outDir, "--out");
  return { baseUrl, outDir };
}

function normalizeBaseUrl(raw) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid --base URL "${raw}".`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`--base must use http or https: "${raw}".`);
  }
  return parsed.toString().replace(/\/+$/, "");
}

function assertOutsideRepo(targetPath, flagName) {
  const normalizedRoot =
    process.platform === "win32" ? REPO_ROOT.toLowerCase() : REPO_ROOT;
  const normalizedTarget =
    process.platform === "win32" ? targetPath.toLowerCase() : targetPath;
  const relative = path.relative(normalizedRoot, normalizedTarget);
  const isInside =
    relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative));
  if (isInside) {
    throw new Error(
      `${flagName} must point outside the repository (${REPO_ROOT}): ${targetPath}`,
    );
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      accept: "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) {
    throw new Error(
      `API request failed: ${options.method ?? "GET"} ${url} -> HTTP ${response.status}`,
    );
  }
  return response.json();
}

/**
 * Resolves real category/product slugs, 2 fixed-price in-stock items for cart/checkout,
 * and an orderable product slug for the interactive add-to-cart flow.
 */
async function discoverTargets(baseUrl) {
  const [categories, firstProductPage, candidatePage] = await Promise.all([
    fetchJson(`${baseUrl}/api/categories`),
    fetchJson(`${baseUrl}/api/products?language=vi&pageSize=1`),
    fetchJson(`${baseUrl}/api/products?language=vi&pageSize=50`),
  ]);

  const firstCategory = Array.isArray(categories)
    ? categories.find(
        (item) =>
          item &&
          item.isActive !== false &&
          typeof item.vi?.slug === "string" &&
          item.vi.slug.trim().length > 0,
      )
    : null;
  if (!firstCategory) {
    throw new Error(
      "Could not find an active category with a Vietnamese slug from GET /api/categories.",
    );
  }

  const firstProduct = firstProductPage?.items?.[0];
  if (!firstProduct || typeof firstProduct.slug !== "string") {
    throw new Error(
      "Could not find a product from GET /api/products?language=vi&pageSize=1.",
    );
  }

  // ProductCardDto omits stock, so confirm in-stock fixed-price items via POST /api/cart/summary.
  const fixedPriceCandidates = (candidatePage?.items ?? []).filter(
    (item) =>
      item &&
      !item.isQuoteOnly &&
      item.priceVnd !== null &&
      typeof item.id === "number" &&
      typeof item.slug === "string",
  );
  if (fixedPriceCandidates.length < 2) {
    throw new Error(
      "Fewer than 2 fixed-price products were returned by GET /api/products.",
    );
  }

  const cartSummary = await fetchJson(`${baseUrl}/api/cart/summary`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      language: "vi",
      currency: "vnd",
      items: fixedPriceCandidates.slice(0, 50).map((item) => ({
        productId: item.id,
        quantity: 1,
      })),
    }),
  });

  const availableIdSet = new Set(
    (cartSummary?.items ?? [])
      .filter((item) => item?.status === "available")
      .map((item) => item.productId),
  );
  const availableProducts = fixedPriceCandidates.filter((item) =>
    availableIdSet.has(item.id),
  );
  if (availableProducts.length < 2) {
    throw new Error(
      "Fewer than 2 fixed-price, in-stock products were available for cart/checkout.",
    );
  }

  const cartItems = availableProducts.slice(0, 2).map((item) => ({
    productId: item.id,
    quantity: 1,
  }));

  // Prefer the first product for the interactive flow when it is fixed-price and in stock.
  const flowProduct = availableIdSet.has(firstProduct.id)
    ? firstProduct
    : availableProducts[0];

  const pages = [
    { id: "home", label: "/vi", path: "/vi", seedCart: false },
    {
      id: "category",
      label: `/vi/categories/${firstCategory.vi.slug}`,
      path: `/vi/categories/${encodeURIComponent(firstCategory.vi.slug)}`,
      seedCart: false,
    },
    {
      id: "search",
      label: `/vi/search?q=${SEARCH_QUERY}`,
      path: `/vi/search?q=${encodeURIComponent(SEARCH_QUERY)}`,
      seedCart: false,
    },
    {
      id: "product",
      label: `/vi/products/${firstProduct.slug}`,
      path: `/vi/products/${encodeURIComponent(firstProduct.slug)}`,
      seedCart: false,
    },
    { id: "cart", label: "/vi/cart", path: "/vi/cart", seedCart: true },
    {
      id: "checkout",
      label: "/vi/checkout",
      path: "/vi/checkout",
      seedCart: true,
    },
  ];

  return { pages, cartItems, flowProductSlug: flowProduct.slug };
}

function getDeviceConfigs(mobileDeviceName) {
  const preset = devices[mobileDeviceName];
  if (!preset) {
    throw new Error(`Unknown Playwright device preset "${mobileDeviceName}".`);
  }
  return [
    {
      id: "mobile",
      label: `Điện thoại (${mobileDeviceName})`,
      contextOptions: { ...preset, locale: "vi-VN" },
    },
    {
      id: "desktop",
      label: "Máy tính (1366×800)",
      contextOptions: {
        viewport: { width: 1366, height: 800 },
        locale: "vi-VN",
      },
    },
  ];
}

function shortenUrlForLog(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return rawUrl;
  }
}

function isExpected4xx(response) {
  const status = response.status();
  if (status < 400 || status >= 500) return false;
  const method = response.request().method().toUpperCase();
  let pathname = "";
  try {
    pathname = new URL(response.url()).pathname;
  } catch {
    return false;
  }
  return EXPECTED_CLIENT_ERRORS.some(
    (rule) =>
      rule.method === method &&
      rule.pathname === pathname &&
      rule.status === status,
  );
}

function isBenignNavigationAbort(errorText) {
  if (!errorText) return false;
  const lower = errorText.toLowerCase();
  return (
    lower.includes("err_aborted") ||
    lower.includes("cancelled") ||
    lower.includes("canceled") ||
    lower.includes("-999")
  );
}

function attachPageMonitors(page, errors, options = {}) {
  let active = true;
  const { ignoreNavigationAborts = false } = options;

  page.on("console", (message) => {
    if (!active || message.type() !== "error") return;
    errors.push(`console.error: ${truncateText(message.text(), 140)}`);
  });

  page.on("pageerror", (error) => {
    if (!active) return;
    errors.push(`pageerror: ${truncateText(error.message, 140)}`);
  });

  page.on("requestfailed", (request) => {
    if (!active) return;
    const errorText = request.failure()?.errorText ?? "unknown";
    if (ignoreNavigationAborts && isBenignNavigationAbort(errorText)) {
      return;
    }
    errors.push(
      `requestfailed: ${request.method()} ${shortenUrlForLog(request.url())} (${errorText})`,
    );
  });

  page.on("response", (response) => {
    if (!active) return;
    const status = response.status();
    if (status < 400) return;
    if (status < 500 && isExpected4xx(response)) return;
    errors.push(
      `HTTP ${status}: ${response.request().method()} ${shortenUrlForLog(response.url())}`,
    );
  });

  return () => {
    active = false;
  };
}

async function seedCartOnContext(context, cartItems) {
  await context.addInitScript(
    ({ key, serialized }) => {
      try {
        if (window.location.origin !== "null") {
          window.localStorage.setItem(key, serialized);
        }
      } catch {
        // Ignore opaque origins such as about:blank before navigation.
      }
    },
    { key: CART_STORAGE_KEY, serialized: JSON.stringify(cartItems) },
  );
}

/**
 * Only a customer account with a confirmed email may order, so the flow answers the session
 * requests itself. No account is needed, and the order is never sent.
 */
async function mockConfirmedCustomer(context) {
  await context.route("**/api/account/me", (route) =>
    route.fulfill({
      json: {
        resellerLevel: null,
        fullName: "Khách Kiểm Thử",
        email: "khach@example.com",
        phone: null,
        emailConfirmed: true,
      },
    }),
  );
  await context.route("**/api/account/wishlist**", (route) =>
    route.fulfill({ json: [] }),
  );
  await context.route("**/api/account/reviews/eligibility**", (route) =>
    route.fulfill({
      json: { canReview: false, reason: "notPurchased", displayName: "" },
    }),
  );
}

async function checkHorizontalOverflow(page) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (dims.scrollWidth > dims.innerWidth + 1) {
    return `Cuộn ngang (scrollWidth=${dims.scrollWidth} > innerWidth=${dims.innerWidth})`;
  }
  return null;
}

async function checkSinglePage({
  browser,
  deviceConfig,
  baseUrl,
  pageDef,
  cartItems,
  screenshotPath,
}) {
  const errors = [];
  const context = await browser.newContext(deviceConfig.contextOptions);

  try {
    if (pageDef.seedCart) {
      await seedCartOnContext(context, cartItems);
    }

    const page = await context.newPage();
    const stopMonitoring = attachPageMonitors(page, errors);
    const url = new URL(pageDef.path, `${baseUrl}/`).toString();

    const response = await page.goto(url, {
      waitUntil: "load",
      timeout: 45_000,
    });
    if (!response) {
      errors.push("Không nhận được phản hồi điều hướng");
    }

    await page
      .waitForLoadState("networkidle", { timeout: 15_000 })
      .catch(() => {
        // Keep checking even if a background connection stays open.
      });

    // Wait for client views (CartView, CheckoutView) to replace skeletons with real headings.
    await page
      .locator("h1:visible")
      .first()
      .waitFor({ state: "visible", timeout: 10_000 })
      .catch(() => {});

    await page
      .evaluate(() => document.fonts?.ready)
      .catch(() => {
        // Ignore if document.fonts is unavailable.
      });

    const visibleH1Count = await page.locator("h1:visible").count();
    if (visibleH1Count !== 1) {
      errors.push(`Số h1 hiển thị là ${visibleH1Count} (cần đúng 1)`);
    }

    const overflowError = await checkHorizontalOverflow(page);
    if (overflowError) {
      errors.push(overflowError);
    }

    await page.screenshot({ path: screenshotPath, fullPage: true });
    stopMonitoring();
  } catch (error) {
    errors.push(truncateText(formatErrorMessage(error), 160));
  } finally {
    await context.close();
  }

  return errors;
}

function parseCartCount(ariaLabel) {
  if (!ariaLabel) return 0;
  const match = ariaLabel.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

/**
 * Interactive smoke flow: product -> add to cart -> verify badge count rises ->
 * open cart -> proceed to checkout as a confirmed customer -> fill required fields (never submit).
 */
async function runCheckoutFlow({
  browser,
  deviceConfig,
  baseUrl,
  productSlug,
  screenshotPath,
}) {
  const errors = [];
  const context = await browser.newContext(deviceConfig.contextOptions);

  try {
    await mockConfirmedCustomer(context);
    const page = await context.newPage();
    // Client-side navigation unmounts effects that call AbortController.abort().
    const stopMonitoring = attachPageMonitors(page, errors, {
      ignoreNavigationAborts: true,
    });

    const productUrl = new URL(
      `/vi/products/${encodeURIComponent(productSlug)}`,
      `${baseUrl}/`,
    ).toString();

    await page.goto(productUrl, { waitUntil: "load", timeout: 45_000 });
    await page
      .waitForLoadState("networkidle", { timeout: 15_000 })
      .catch(() => {});

    const header = page.getByRole("banner").filter({ visible: true }).first();
    const cartLinkBefore = header
      .getByRole("link", { name: /^Giỏ hàng/ })
      .filter({ visible: true })
      .first();
    await cartLinkBefore.waitFor({ state: "visible", timeout: 15_000 });
    const countBefore = parseCartCount(
      await cartLinkBefore.getAttribute("aria-label"),
    );

    const addToCartButton = page
      .getByRole("button", { name: "Thêm vào giỏ hàng", exact: true })
      .filter({ visible: true })
      .first();
    await addToCartButton.waitFor({ state: "visible", timeout: 15_000 });
    await addToCartButton.click();

    const expectedCount = countBefore + 1;
    const cartLinkAfter = header
      .getByRole("link", {
        name: `Giỏ hàng, ${expectedCount} sản phẩm`,
        exact: true,
      })
      .filter({ visible: true })
      .first();
    await cartLinkAfter.waitFor({ state: "visible", timeout: 15_000 });

    const cartLinkText = ((await cartLinkAfter.textContent()) ?? "").trim();
    if (!cartLinkText.includes(String(expectedCount))) {
      errors.push(
        `Số trên biểu tượng giỏ không hiện ${expectedCount} (text="${cartLinkText}")`,
      );
    }

    await cartLinkAfter.click();
    await page.waitForURL(/\/vi\/cart(?:$|\?)/, { timeout: 15_000 });

    const checkoutLink = page
      .getByRole("link", { name: "Đặt hàng", exact: true })
      .filter({ visible: true })
      .first();
    await checkoutLink.waitFor({ state: "visible", timeout: 15_000 });
    await checkoutLink.click();

    await page.waitForURL(/\/vi\/checkout(?:$|\?)/, { timeout: 15_000 });

    const nameInput = page
      .getByLabel("Họ tên", { exact: true })
      .filter({ visible: true })
      .first();
    await nameInput.waitFor({ state: "visible", timeout: 15_000 });
    await nameInput.fill("Nguyễn Văn Kiểm Thử");

    const phoneInput = page
      .getByLabel("Số điện thoại", { exact: true })
      .filter({ visible: true })
      .first();
    await phoneInput.fill("0912 345 678");

    const provinceSelect = page
      .getByLabel("Tỉnh/thành phố", { exact: true })
      .filter({ visible: true })
      .first();
    await provinceSelect.selectOption("Hà Nội");

    const addressInput = page
      .getByLabel("Địa chỉ", { exact: true })
      .filter({ visible: true })
      .first();
    await addressInput.fill("123 Đường Kiểm Thử, Phường Ba Đình");

    const consentCheckbox = page
      .getByRole("checkbox", { name: CHECKOUT_CONSENT_LABEL })
      .filter({ visible: true })
      .first();
    await consentCheckbox.check();

    // Confirm submit button is ready without placing a real order.
    const submitButton = page
      .getByRole("button", { name: "Đặt hàng", exact: true })
      .filter({ visible: true })
      .first();
    await submitButton.waitFor({ state: "visible", timeout: 10_000 });
    if (await submitButton.isDisabled()) {
      errors.push('Nút "Đặt hàng" bị vô hiệu sau khi điền đủ ô bắt buộc');
    }

    if ((await nameInput.inputValue()) !== "Nguyễn Văn Kiểm Thử") {
      errors.push('Ô "Họ tên" không giữ giá trị vừa nhập');
    }
    if ((await provinceSelect.inputValue()) !== "Hà Nội") {
      errors.push('Ô "Tỉnh/thành phố" không giữ lựa chọn "Hà Nội"');
    }
    if (!(await consentCheckbox.isChecked())) {
      errors.push("Ô đồng ý lưu thông tin chưa được chọn");
    }

    const overflowError = await checkHorizontalOverflow(page);
    if (overflowError) {
      errors.push(overflowError);
    }

    await page.screenshot({ path: screenshotPath, fullPage: true });
    stopMonitoring();
  } catch (error) {
    errors.push(truncateText(formatErrorMessage(error), 160));
  } finally {
    await context.close();
  }

  return errors;
}

function truncateText(text, maxLength) {
  const singleLine = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (singleLine.length <= maxLength) return singleLine;
  return `${singleLine.slice(0, maxLength - 1)}…`;
}

function formatErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function escapeCell(text) {
  return String(text ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

function renderMarkdownTable(rows) {
  const lines = [
    "| Trình duyệt | Thiết bị | Trang | Kết quả |",
    "| --- | --- | --- | --- |",
  ];

  for (const row of rows) {
    const outcome =
      row.errors.length === 0 ? "Đạt" : row.errors.map(escapeCell).join("; ");
    lines.push(
      `| ${escapeCell(row.browser)} | ${escapeCell(row.device)} | ${escapeCell(row.page)} | ${outcome} |`,
    );
  }

  return lines.join("\n");
}

async function main() {
  const { baseUrl, outDir } = parseCliArgs();
  await mkdir(outDir, { recursive: true });

  const { pages, cartItems, flowProductSlug } = await discoverTargets(baseUrl);
  const rows = [];
  let hasFailure = false;

  for (const browserConfig of BROWSER_MATRIX) {
    process.stderr.write(`Khởi chạy ${browserConfig.label}...\n`);
    let browser;
    try {
      browser = await browserConfig.browserType.launch(
        browserConfig.launchOptions,
      );
    } catch (error) {
      hasFailure = true;
      rows.push({
        browser: browserConfig.label,
        device: "—",
        page: "(khởi chạy)",
        errors: [truncateText(formatErrorMessage(error), 160)],
      });
      continue;
    }

    try {
      const deviceConfigs = getDeviceConfigs(browserConfig.mobileDeviceName);
      for (const deviceConfig of deviceConfigs) {
        for (const pageDef of pages) {
          process.stderr.write(
            `  ${browserConfig.label} | ${deviceConfig.label} | ${pageDef.label}\n`,
          );
          const screenshotPath = path.join(
            outDir,
            `${browserConfig.id}-${deviceConfig.id}-${pageDef.id}.png`,
          );
          const errors = await checkSinglePage({
            browser,
            deviceConfig,
            baseUrl,
            pageDef,
            cartItems,
            screenshotPath,
          });
          if (errors.length > 0) {
            hasFailure = true;
          }
          rows.push({
            browser: browserConfig.label,
            device: deviceConfig.label,
            page: pageDef.label,
            errors,
          });
        }

        process.stderr.write(
          `  ${browserConfig.label} | ${deviceConfig.label} | Luồng thêm giỏ → thanh toán\n`,
        );
        const flowScreenshotPath = path.join(
          outDir,
          `${browserConfig.id}-${deviceConfig.id}-flow-checkout.png`,
        );
        const flowErrors = await runCheckoutFlow({
          browser,
          deviceConfig,
          baseUrl,
          productSlug: flowProductSlug,
          screenshotPath: flowScreenshotPath,
        });
        if (flowErrors.length > 0) {
          hasFailure = true;
        }
        rows.push({
          browser: browserConfig.label,
          device: deviceConfig.label,
          page: "Luồng thêm giỏ → thanh toán",
          errors: flowErrors,
        });
      }
    } finally {
      await browser.close();
    }
  }

  console.log(renderMarkdownTable(rows));
  console.log(`\nẢnh chụp toàn trang: ${outDir}`);

  if (hasFailure) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(formatErrorMessage(error));
  process.exitCode = 1;
});
