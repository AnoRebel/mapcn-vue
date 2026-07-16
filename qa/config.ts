/**
 * QA harness configuration.
 *
 * Browser selection: bunwright drives a local Chromium-family browser via
 * `Bun.WebView`. On Linux the browser binary is chosen through the
 * `BUN_CHROME_PATH` env var. This module resolves that path (defaulting to
 * Brave, with Helium as a documented fallback) and exposes the base URL of the
 * running dev/preview server.
 *
 * Override examples:
 *   QA_BROWSER=helium bun run qa
 *   BUN_CHROME_PATH=/custom/chrome bun run qa
 *   QA_BASE_URL=http://localhost:3000 bun run qa
 */

import { existsSync } from "node:fs";

export interface QaConfig {
  baseUrl: string;
  browserPath: string;
  browserName: string;
  /** Desktop viewport used for the "desktop" screenshot pass. */
  desktop: { width: number; height: number };
  /** Mobile viewport used for the "mobile" screenshot + overflow pass. */
  mobile: { width: number; height: number };
  /** Tolerance (px) before horizontal scroll width counts as overflow. */
  overflowTolerance: number;
  /** Directory screenshots + reports are written to. */
  outputDir: string;
}

/** Known browser binaries on this machine, in preference order per name. */
const BROWSER_CANDIDATES: Record<string, string[]> = {
  brave: ["/opt/brave-bin/brave", "/usr/lib/brave-bin/brave"],
  helium: ["/opt/helium-browser-bin/helium"],
  chrome: [
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ],
};

function firstExisting(paths: string[]): string | null {
  return paths.find((p) => existsSync(p)) ?? null;
}

/**
 * Resolve the browser binary path. Precedence:
 *   1. BUN_CHROME_PATH (explicit path) — used as-is.
 *   2. QA_BROWSER=<name> — resolved against the candidate list.
 *   3. Default: Brave, then Helium, then a generic Chrome/Chromium.
 */
export function resolveBrowser(): { path: string; name: string } {
  const explicit = process.env.BUN_CHROME_PATH;
  if (explicit) {
    if (!existsSync(explicit)) {
      throw new Error(`BUN_CHROME_PATH points to a missing file: ${explicit}`);
    }
    return { path: explicit, name: `custom (${explicit})` };
  }

  const requested = process.env.QA_BROWSER?.toLowerCase();
  if (requested) {
    const candidates = BROWSER_CANDIDATES[requested];
    if (!candidates) {
      throw new Error(
        `Unknown QA_BROWSER "${requested}". Known: ${Object.keys(BROWSER_CANDIDATES).join(", ")}`,
      );
    }
    const found = firstExisting(candidates);
    if (!found) {
      throw new Error(
        `QA_BROWSER=${requested} requested but no binary found at: ${candidates.join(", ")}`,
      );
    }
    return { path: found, name: requested };
  }

  // Default preference: Brave -> Helium -> generic Chrome/Chromium.
  for (const name of ["brave", "helium", "chrome"]) {
    const found = firstExisting(BROWSER_CANDIDATES[name]!);
    if (found) return { path: found, name };
  }

  throw new Error(
    "No browser found. Install Brave or Helium, or set BUN_CHROME_PATH to a Chromium-family binary.",
  );
}

export function loadConfig(): QaConfig {
  const { path, name } = resolveBrowser();
  // bunwright's Bun.WebView reads BUN_CHROME_PATH from the OS process
  // environment at spawn time; setting process.env here is too late to take
  // effect. The `qa/run.sh` launcher exports it before bun starts. If it is
  // missing, fail fast with guidance rather than hitting an opaque spawn error.
  if (!process.env.BUN_CHROME_PATH) {
    throw new Error(
      `BUN_CHROME_PATH is not set. Run the harness via "bun run qa" (which uses qa/run.sh), ` +
        `or set it yourself, e.g.:\n  BUN_CHROME_PATH=${path} bun run qa/harness.ts`,
    );
  }

  return {
    baseUrl: (process.env.QA_BASE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
    browserPath: process.env.BUN_CHROME_PATH || path,
    browserName: name,
    desktop: { width: 1440, height: 900 },
    mobile: { width: 375, height: 812 },
    overflowTolerance: 2,
    outputDir: new URL("./output/", import.meta.url).pathname,
  };
}
