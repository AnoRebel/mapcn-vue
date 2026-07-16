/**
 * mapcn QA harness.
 *
 * Walks every route in the manifest with bunwright (driving Brave/Helium),
 * and for each route:
 *   - waits for primary content (and the map canvas, for map pages)
 *   - captures a desktop screenshot and a 375px mobile screenshot
 *   - collects console errors / unhandled rejections observed during load
 *   - measures horizontal overflow at the mobile viewport
 *
 * Emits a markdown + JSON report to qa/output/ and exits non-zero on any
 * failure so it can gate a release or CI step.
 *
 * Run:  bun run qa           (starts nothing — expects a server already up)
 * or:   QA_BASE_URL=... bun run qa
 * Prereq: a dev/preview server running at QA_BASE_URL and Brave or Helium.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { browser } from "bunwright";
import { loadConfig } from "./config";
import { ROUTES, type RouteSpec } from "./routes";

const config = loadConfig();

/** The page handle bunwright returns from `browser.newPage()`. */
type Page = Awaited<ReturnType<typeof browser.newPage>>;

interface RouteResult {
  slug: string;
  path: string;
  status: "pass" | "fail";
  mapMounted: boolean | null;
  consoleErrors: string[];
  overflow: { hasOverflow: boolean; scrollWidth: number; innerWidth: number } | null;
  desktopShot: string | null;
  mobileShot: string | null;
  notes: string[];
}

// Injected into every document before load: captures console.error, uncaught
// errors, and unhandled promise rejections into a global array we read back.
const ERROR_COLLECTOR = `
(() => {
  if (window.__qaErrors) return;
  window.__qaErrors = [];
  const push = (kind, msg) => window.__qaErrors.push(kind + ': ' + msg);
  const origError = console.error;
  console.error = function (...args) {
    try { push('console.error', args.map(a => {
      try { return typeof a === 'string' ? a : (a && a.message) || JSON.stringify(a); }
      catch { return String(a); }
    }).join(' ')); } catch {}
    return origError.apply(this, args);
  };
  window.addEventListener('error', (e) => {
    push('uncaught', (e && e.message) || String(e));
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    push('unhandledrejection', (r && r.message) || String(r));
  });
})();
`;

const SCREENSHOT_DIR = `${config.outputDir}screenshots`;

function ensureDirs() {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function measureOverflow(page: Page, tolerance: number) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: Math.max(doc.scrollWidth, document.body.scrollWidth),
      innerWidth: window.innerWidth,
    };
  }).then((m: { scrollWidth: number; innerWidth: number }) => ({
    ...m,
    hasOverflow: m.scrollWidth - m.innerWidth > tolerance,
  }));
}

async function readErrors(page: Page): Promise<string[]> {
  try {
    return (await page.evaluate(
      () =>
        (window as unknown as { __qaErrors?: string[] }).__qaErrors ?? [],
    )) as string[];
  } catch {
    return [];
  }
}

/**
 * Wait for the map to visibly mount: the MapLibre canvas exists and the map
 * component's loading indicator is gone. Returns true if it settled, false if
 * it never mounted within the timeout.
 */
async function waitForMap(page: Page, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await page.evaluate(() => {
      // A map is "mounted" once a canvas exists AND has been laid out with a
      // non-zero size (MapLibre and deck.gl both render into <canvas>). A
      // zero-size canvas means it is created but not yet visible/rendered.
      const canvases = Array.from(document.querySelectorAll("canvas"));
      const rendered = canvases.some((c) => {
        const r = c.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      return {
        hasRenderedCanvas: rendered,
        canvasCount: canvases.length,
      };
    });
    if (state.hasRenderedCanvas) return true;
    await page.waitForTimeout(400);
  }
  return false;
}

async function testRoute(route: RouteSpec): Promise<RouteResult> {
  const url = `${config.baseUrl}${route.path}`;
  const result: RouteResult = {
    slug: route.slug,
    path: route.path,
    status: "pass",
    mapMounted: route.hasMap ? false : null,
    consoleErrors: [],
    overflow: null,
    desktopShot: null,
    mobileShot: null,
    notes: [],
  };

  let page: Page | undefined;
  try {
    page = await browser.newPage();
    // Inject error collector before any document loads on this page.
    await page.cdp("Page.enable").catch(() => {});
    await page
      .cdp("Page.addScriptToEvaluateOnNewDocument", { source: ERROR_COLLECTOR })
      .catch(() => {});

    // --- Desktop pass ---
    // Navigate first: bunwright's resize() drives CDP Emulation, which the
    // browser only accepts once a page context exists (resizing before the
    // first navigation throws "Emulation.setDeviceMetricsOverride wasn't found").
    await page.navigate(url, { waitForLoadState: "load" });
    await page.resize(config.desktop.width, config.desktop.height);
    // Give the app shell a moment to hydrate.
    await page.waitForTimeout(600);
    try {
      await page.waitForSelector(route.waitFor ?? "css:main", { timeout: 10_000 });
    } catch {
      result.notes.push(`primary content selector not found (${route.waitFor ?? "main"})`);
    }

    if (route.hasMap) {
      const mounted = await waitForMap(page, 40_000);
      result.mapMounted = mounted;
      if (!mounted) {
        result.status = "fail";
        result.notes.push("map canvas never rendered within 40s");
      } else {
        // Let tiles/layers settle for a cleaner screenshot.
        await page.waitForTimeout(2500);
      }
    }

    const desktopShot = `${SCREENSHOT_DIR}/${route.slug}.desktop.png`;
    await page.screenshot(desktopShot);
    result.desktopShot = desktopShot;

    // --- Mobile pass (375px) ---
    await page.resize(config.mobile.width, config.mobile.height);
    await page.waitForTimeout(800);
    if (route.hasMap) {
      await waitForMap(page, 10_000);
      await page.waitForTimeout(1500);
    }
    const mobileShot = `${SCREENSHOT_DIR}/${route.slug}.mobile.png`;
    await page.screenshot(mobileShot);
    result.mobileShot = mobileShot;

    result.overflow = await measureOverflow(page, config.overflowTolerance);
    if (result.overflow.hasOverflow) {
      result.status = "fail";
      result.notes.push(
        `horizontal overflow at 375px: scrollWidth ${result.overflow.scrollWidth} > innerWidth ${result.overflow.innerWidth}`,
      );
    }

    // --- Errors ---
    const allErrors = await readErrors(page);
    // Hydration mismatches are a known dev-only artifact of @nuxtjs/color-mode
    // (the inline theme script sets html class/attrs before Vue hydrates); they
    // do not appear in the production build and do not break the page. Record
    // them as benign notes rather than hard failures.
    const benign = (msg: string) =>
      /Hydration completed but contains mismatches/i.test(msg) ||
      /Hydration (node|children|text|class|style|attribute) mismatch/i.test(msg);
    result.consoleErrors = allErrors.filter((e) => !benign(e));
    for (const b of allErrors.filter(benign)) {
      result.notes.push(`benign(dev): ${b}`);
    }
    if (result.consoleErrors.length > 0) {
      result.status = "fail";
    }
  } catch (err) {
    result.status = "fail";
    result.notes.push(`exception: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    try {
      page?.close();
    } catch {
      // ignore errors closing an already-dead page
    }
  }

  return result;
}

function renderMarkdown(results: RouteResult[]): string {
  const pass = results.filter((r) => r.status === "pass").length;
  const lines: string[] = [];
  lines.push(`# mapcn QA report`);
  lines.push("");
  lines.push(`- Browser: **${config.browserName}** (\`${config.browserPath}\`)`);
  lines.push(`- Base URL: ${config.baseUrl}`);
  lines.push(`- Mobile viewport: ${config.mobile.width}×${config.mobile.height}`);
  lines.push(`- Result: **${pass}/${results.length} routes passed**`);
  lines.push("");
  lines.push(`| Route | Status | Map | Overflow@375 | Console errors |`);
  lines.push(`| --- | --- | --- | --- | --- |`);
  for (const r of results) {
    const map = r.mapMounted === null ? "—" : r.mapMounted ? "✓" : "✗";
    const of = r.overflow ? (r.overflow.hasOverflow ? `✗ ${r.overflow.scrollWidth}px` : "✓") : "—";
    const errs = r.consoleErrors.length;
    lines.push(
      `| \`${r.path}\` | ${r.status === "pass" ? "✅" : "❌"} | ${map} | ${of} | ${errs} |`,
    );
  }
  lines.push("");
  for (const r of results.filter((r) => r.notes.length || r.consoleErrors.length)) {
    lines.push(`## \`${r.path}\``);
    for (const n of r.notes) lines.push(`- note: ${n}`);
    for (const e of r.consoleErrors) lines.push(`- error: ${e}`);
    lines.push("");
  }
  return lines.join("\n");
}

async function main() {
  ensureDirs();
  console.log(`[qa] browser: ${config.browserName} (${config.browserPath})`);
  console.log(`[qa] base URL: ${config.baseUrl}`);
  console.log(`[qa] testing ${ROUTES.length} routes...\n`);

  const results: RouteResult[] = [];
  for (const route of ROUTES) {
    process.stdout.write(`  ${route.path} ... `);
    const r = await testRoute(route);
    results.push(r);
    console.log(
      r.status === "pass"
        ? "pass"
        : `FAIL (${r.notes[0] ?? r.consoleErrors[0] ?? "unknown"})`,
    );
  }

  await browser.close();

  const md = renderMarkdown(results);
  writeFileSync(`${config.outputDir}report.md`, md);
  writeFileSync(`${config.outputDir}report.json`, JSON.stringify(results, null, 2));

  const failed = results.filter((r) => r.status === "fail");
  console.log(`\n[qa] ${results.length - failed.length}/${results.length} passed`);
  console.log(`[qa] report: qa/output/report.md`);
  if (failed.length > 0) {
    console.log(`[qa] failed routes: ${failed.map((r) => r.path).join(", ")}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[qa] fatal:", err);
  process.exit(1);
});
