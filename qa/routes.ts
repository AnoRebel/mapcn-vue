/**
 * Route manifest driving the QA harness.
 *
 * Each entry describes one page to test. `hasMap` marks pages that embed a
 * MapLibre/deck.gl example so the harness waits for the map canvas to mount
 * before capturing screenshots. `waitFor` is an optional CSS selector for the
 * page's primary content (defaults to `main`).
 */

export interface RouteSpec {
  /** Path appended to the base URL, e.g. "/docs/deckgl". */
  path: string;
  /** Short slug used to name screenshots/report entries. */
  slug: string;
  /** Whether the page embeds one or more maps/examples. */
  hasMap: boolean;
  /** Optional selector to wait for as the primary content signal. */
  waitFor?: string;
}

export const ROUTES: RouteSpec[] = [
  { path: "/", slug: "home", hasMap: false },
  { path: "/docs", slug: "docs-index", hasMap: false },
  { path: "/docs/installation", slug: "docs-installation", hasMap: false },
  { path: "/docs/basic-map", slug: "docs-basic-map", hasMap: true },
  { path: "/docs/markers", slug: "docs-markers", hasMap: true },
  { path: "/docs/popups", slug: "docs-popups", hasMap: true },
  { path: "/docs/controls", slug: "docs-controls", hasMap: true },
  { path: "/docs/clusters", slug: "docs-clusters", hasMap: true },
  { path: "/docs/routes", slug: "docs-routes", hasMap: true },
  { path: "/docs/layers", slug: "docs-layers", hasMap: true },
  { path: "/docs/deckgl", slug: "docs-deckgl", hasMap: true },
  { path: "/docs/advanced-usage", slug: "docs-advanced-usage", hasMap: true },
  { path: "/docs/examples", slug: "docs-examples", hasMap: true },
  { path: "/docs/api-reference", slug: "docs-api-reference", hasMap: false },
];
