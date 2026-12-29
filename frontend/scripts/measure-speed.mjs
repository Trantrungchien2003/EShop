import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { chromium } from "playwright-core";

const CART_STORAGE_KEY = "eshop-cart";
const LCP_TARGET_MS = 2500;
const NETWORK_IDLE_SETTLE_MS = 2000;
const SEARCH_QUERY = "tai nghe";

// CDP network throttling profiles (throughput in bytes/sec).
const NETWORK_PROFILES = {
  "4g": {
    offline: false,
    latency: 60,
    downloadThroughput: (9 * 1_000_000) / 8,
    uploadThroughput: (1.5 * 1_000_000) / 8,
  },
  "slow-4g": {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1_000_000) / 8,
    uploadThroughput: (750 * 1_000) / 8,
  },
};
const CPU_THROTTLING_RATE = 4;

const MOBILE_CONTEXT_OPTIONS = {
  viewport: { width: 412, height: 823 },
  deviceScaleFactor: 1.75,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  locale: "vi-VN",
};

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..", "..");

function parseCliArgs() {
  const { values } = parseArgs({
    options: {
      base: { type: "string", default: "http://localhost:3000" },
      runs: { type: "string", default: "3" },
      network: { type: "string", default: "4g" },
      out: { type: "string" },
    },
    strict: true,
  });

  const baseUrl = normalizeBaseUrl(values.base);
  if (!/^\d+$/.test(values.runs)) {
    throw new Error(`Invalid --runs value "${values.runs}". Expected >= 1.`);
  }
  const runs = Number(values.runs);
  if (!Number.isInteger(runs) || runs < 1) {
    throw new Error(`Invalid --runs value "${values.runs}". Expected >= 1.`);
  }

  const networkProfile = values.network;
  if (!Object.hasOwn(NETWORK_PROFILES, networkProfile)) {
    throw new Error(
      `Invalid --network value "${networkProfile}". Expected "4g" or "slow-4g".`,
    );
  }
  const network = NETWORK_PROFILES[networkProfile];

  let outPath = null;
  if (values.out) {
    outPath = path.resolve(values.out);
    assertOutsideRepo(outPath, "--out");
  }

  return { baseUrl, runs, networkProfile, network, outPath };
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
 * Resolves real category/product slugs and 2 fixed-price, in-stock products
 * for cart/checkout via the frontend's /api/* rewrite.
 */
async function discoverPagesAndCart(baseUrl) {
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

  // ProductCardDto does not expose stock, so confirm availability through POST /api/cart/summary.
  const fixedPriceCandidates = (candidatePage?.items ?? []).filter(
    (item) =>
      item &&
      !item.isQuoteOnly &&
      item.priceVnd !== null &&
      typeof item.id === "number",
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

  const availableIds = (cartSummary?.items ?? [])
    .filter((item) => item?.status === "available")
    .map((item) => item.productId);
  if (availableIds.length < 2) {
    throw new Error(
      "Fewer than 2 fixed-price, in-stock products were available for cart/checkout.",
    );
  }

  const cartItems = availableIds.slice(0, 2).map((productId) => ({
    productId,
    quantity: 1,
  }));

  const pages = [
    { label: "/vi", path: "/vi", seedCart: false },
    {
      label: `/vi/categories/${firstCategory.vi.slug}`,
      path: `/vi/categories/${encodeURIComponent(firstCategory.vi.slug)}`,
      seedCart: false,
    },
    {
      label: `/vi/search?q=${SEARCH_QUERY}`,
      path: `/vi/search?q=${encodeURIComponent(SEARCH_QUERY)}`,
      seedCart: false,
    },
    {
      label: `/vi/products/${firstProduct.slug}`,
      path: `/vi/products/${encodeURIComponent(firstProduct.slug)}`,
      seedCart: false,
    },
    { label: "/vi/cart", path: "/vi/cart", seedCart: true },
    { label: "/vi/checkout", path: "/vi/checkout", seedCart: true },
  ];

  return { pages, cartItems };
}

/** Browser-side init script installed before navigation to collect web vitals. */
function installPerfObserversInPage() {
  const state = {
    fcpMs: null,
    lcpMs: null,
    lcpElement: null,
    cls: 0,
  };

  function shortenUrl(rawUrl) {
    if (!rawUrl) return "";
    if (rawUrl.startsWith("data:")) {
      return `${rawUrl.slice(0, 57)}...`;
    }
    const origin = window.location.origin;
    if (origin && rawUrl.startsWith(origin)) {
      return rawUrl.slice(origin.length);
    }
    return rawUrl;
  }

  function describeLcpEntry(entry) {
    const element = entry.element;
    const tag = element ? element.tagName.toLowerCase() : "unknown";

    if (tag === "img" && element) {
      const src =
        element.currentSrc || element.getAttribute("src") || entry.url || "";
      return `img ${shortenUrl(src)}`.trim();
    }

    if (entry.url) {
      return `${tag} ${shortenUrl(entry.url)}`.trim();
    }

    const text = element
      ? (element.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60)
      : "";
    return text ? `${tag}: "${text}"` : tag;
  }

  function recordPaint(entries) {
    for (const entry of entries) {
      if (entry.name === "first-contentful-paint" && state.fcpMs === null) {
        state.fcpMs = entry.startTime;
      }
    }
  }

  function recordLcp(entries) {
    for (const entry of entries) {
      state.lcpMs = entry.startTime;
      state.lcpElement = describeLcpEntry(entry);
    }
  }

  function recordCls(entries) {
    for (const entry of entries) {
      if (!entry.hadRecentInput) {
        state.cls += entry.value;
      }
    }
  }

  const observers = [];

  try {
    const paintObserver = new PerformanceObserver((list) =>
      recordPaint(list.getEntries()),
    );
    paintObserver.observe({ type: "paint", buffered: true });
    observers.push([paintObserver, recordPaint]);
  } catch {
    // Paint timing unsupported.
  }

  try {
    const lcpObserver = new PerformanceObserver((list) =>
      recordLcp(list.getEntries()),
    );
    lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
    observers.push([lcpObserver, recordLcp]);
  } catch {
    // LCP observer unsupported.
  }

  try {
    const clsObserver = new PerformanceObserver((list) =>
      recordCls(list.getEntries()),
    );
    clsObserver.observe({ type: "layout-shift", buffered: true });
    observers.push([clsObserver, recordCls]);
  } catch {
    // Layout-shift observer unsupported.
  }

  window.__readPerfMetrics = () => {
    for (const [observer, handler] of observers) {
      handler(observer.takeRecords());
    }
    if (state.fcpMs === null) {
      const fcp = performance.getEntriesByName("first-contentful-paint")[0];
      if (fcp) {
        state.fcpMs = fcp.startTime;
      }
    }
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      ttfbMs: nav ? nav.responseStart : null,
      fcpMs: state.fcpMs,
      lcpMs: state.lcpMs,
      lcpElement: state.lcpElement,
      cls: state.cls,
    };
  };
}

async function measureSingleRun(browser, url, cartItems, network) {
  const context = await browser.newContext(MOBILE_CONTEXT_OPTIONS);
  try {
    await context.addInitScript(installPerfObserversInPage);
    if (cartItems) {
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

    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", network);
    await cdp.send("Emulation.setCPUThrottlingRate", {
      rate: CPU_THROTTLING_RATE,
    });

    let collecting = true;
    let requestCount = 0;
    let totalBytes = 0;
    const requestUrls = new Map();

    cdp.on("Network.requestWillBeSent", (params) => {
      if (!collecting) return;
      requestUrls.set(params.requestId, params.request?.url ?? "");
    });

    cdp.on("Network.loadingFinished", (params) => {
      if (!collecting) return;
      const reqUrl = requestUrls.get(params.requestId) ?? "";
      if (reqUrl.startsWith("data:") || reqUrl.startsWith("blob:")) {
        return;
      }
      requestCount += 1;
      totalBytes += Number(params.encodedDataLength ?? 0);
    });

    const response = await page.goto(url, {
      waitUntil: "load",
      timeout: 60_000,
    });
    if (!response || response.status() >= 400) {
      throw new Error(
        `HTTP ${response ? response.status() : "no response"} for ${url}`,
      );
    }

    // Cart and checkout render their real heading only after POST /api/cart/summary resolves.
    if (cartItems) {
      await page
        .locator("h1:visible")
        .first()
        .waitFor({ state: "visible", timeout: 15_000 })
        .catch(() => {});
    }

    await page
      .waitForLoadState("networkidle", { timeout: 30_000 })
      .catch(() => {
        // Proceed if a background connection stays open past the idle timeout.
      });
    await page.waitForTimeout(NETWORK_IDLE_SETTLE_MS);

    collecting = false;
    const metrics = await page.evaluate(() => window.__readPerfMetrics());

    return {
      ttfbMs: metrics.ttfbMs,
      fcpMs: metrics.fcpMs,
      lcpMs: metrics.lcpMs,
      lcpElement: metrics.lcpElement ?? "—",
      cls: metrics.cls,
      requests: requestCount,
      bytes: totalBytes,
    };
  } finally {
    await context.close();
  }
}

function median(values) {
  const valid = values.filter(
    (value) => typeof value === "number" && Number.isFinite(value),
  );
  if (valid.length === 0) return null;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function pickMedianLcpElement(runs) {
  const valid = runs
    .filter((run) => typeof run.lcpMs === "number")
    .sort((a, b) => a.lcpMs - b.lcpMs);
  if (valid.length === 0) return "—";
  return valid[Math.floor(valid.length / 2)].lcpElement ?? "—";
}

function formatSeconds(ms) {
  return ms === null ? "—" : (ms / 1000).toFixed(2);
}

function escapeCell(text) {
  return String(text ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

function renderMarkdownTable(results) {
  const lines = [
    "| Trang | TTFB (s) | FCP (s) | LCP (s) | CLS | Yêu cầu | KB | Phần tử LCP | ≤ 2,5 s |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |",
  ];

  for (const item of results) {
    if (item.error) {
      lines.push(
        `| ${escapeCell(item.label)} | — | — | — | — | — | — | Lỗi: ${escapeCell(item.error)} | Chưa đạt |`,
      );
      continue;
    }

    const { summary } = item;
    lines.push(
      `| ${escapeCell(item.label)} | ${formatSeconds(summary.ttfbMs)} | ${formatSeconds(summary.fcpMs)} | ${formatSeconds(summary.lcpMs)} | ${summary.cls === null ? "—" : summary.cls.toFixed(3)} | ${summary.requests === null ? "—" : Math.round(summary.requests)} | ${summary.kb === null ? "—" : summary.kb.toFixed(1)} | ${escapeCell(summary.lcpElement)} | ${item.passed ? "Đạt" : "Chưa đạt"} |`,
    );
  }

  return lines.join("\n");
}

async function main() {
  const { baseUrl, runs, networkProfile, network, outPath } = parseCliArgs();
  const { pages, cartItems } = await discoverPagesAndCart(baseUrl);

  process.stderr.write(`Cấu hình mạng: ${networkProfile}\n`);

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  });

  const results = [];
  let hasFailure = false;

  try {
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      const pageDef = pages[pageIndex];
      const url = new URL(pageDef.path, `${baseUrl}/`).toString();
      const pageRuns = [];
      let pageError = null;

      for (let runIndex = 0; runIndex < runs; runIndex += 1) {
        process.stderr.write(
          `[${pageIndex + 1}/${pages.length}] ${pageDef.label} (lần ${runIndex + 1}/${runs})...\n`,
        );
        try {
          const runResult = await measureSingleRun(
            browser,
            url,
            pageDef.seedCart ? cartItems : null,
            network,
          );
          pageRuns.push(runResult);
        } catch (error) {
          pageError = error instanceof Error ? error.message : String(error);
          break;
        }
      }

      if (pageError) {
        hasFailure = true;
        results.push({
          label: pageDef.label,
          url,
          error: pageError,
          passed: false,
          summary: null,
          runs: pageRuns,
        });
        continue;
      }

      const lcpMs = median(pageRuns.map((run) => run.lcpMs));
      const bytes = median(pageRuns.map((run) => run.bytes));
      const passed = lcpMs !== null && lcpMs <= LCP_TARGET_MS;
      if (!passed) {
        hasFailure = true;
      }

      results.push({
        label: pageDef.label,
        url,
        error: null,
        passed,
        summary: {
          ttfbMs: median(pageRuns.map((run) => run.ttfbMs)),
          fcpMs: median(pageRuns.map((run) => run.fcpMs)),
          lcpMs,
          cls: median(pageRuns.map((run) => run.cls)),
          requests: median(pageRuns.map((run) => run.requests)),
          bytes,
          kb: bytes === null ? null : bytes / 1024,
          lcpElement: pickMedianLcpElement(pageRuns),
        },
        runs: pageRuns,
      });
    }
  } finally {
    await browser.close();
  }

  console.log(renderMarkdownTable(results));

  if (outPath) {
    await mkdir(path.dirname(outPath), { recursive: true });
    const payload = {
      measuredAt: new Date().toISOString(),
      baseUrl,
      runs,
      targetLcpMs: LCP_TARGET_MS,
      viewport: MOBILE_CONTEXT_OPTIONS.viewport,
      deviceScaleFactor: MOBILE_CONTEXT_OPTIONS.deviceScaleFactor,
      networkProfile,
      network,
      cpuThrottlingRate: CPU_THROTTLING_RATE,
      results,
    };
    await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
    process.stderr.write(`Đã lưu kết quả JSON: ${outPath}\n`);
  }

  if (hasFailure) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
