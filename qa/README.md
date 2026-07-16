# mapcn QA harness

A lightweight browser-automation QA suite built on [bunwright](https://github.com/jonaspm/bunwright),
driving a local **Brave** (default) or **Helium** browser. It walks every docs
and marketing route and, per route, verifies the page renders, captures desktop
and 375px mobile screenshots, checks that maps mount, collects console errors,
and detects horizontal overflow at mobile width.

## Prerequisites

- **Bun** (the project runtime).
- A local **Brave** (`/opt/brave-bin/brave`) or **Helium**
  (`/opt/helium-browser-bin/helium`) install. bunwright does not download a
  browser — it drives one already on the machine.
- A running dev or preview server (see below).

> On Linux, bunwright's `Bun.WebView` locates the browser through the
> `BUN_CHROME_PATH` env var. The harness resolves this for you (Brave → Helium →
> generic Chromium) and sets it before launching. The `viewport` option is
> avoided because Brave/Helium reject the CDP `Emulation.setDeviceMetricsOverride`
> call in this mode; the harness uses `page.resize()` instead.

## Running

In one terminal, start the app:

```bash
bun run dev        # http://localhost:3000
# or a production build:
bun run build && bun run preview
```

In another, run the harness:

```bash
bun run qa
```

### Options (env vars)

| Var             | Default                 | Purpose                                   |
| --------------- | ----------------------- | ----------------------------------------- |
| `QA_BASE_URL`   | `http://localhost:3000` | Server to test against.                   |
| `QA_BROWSER`    | `brave`                 | `brave`, `helium`, or `chrome`.           |
| `BUN_CHROME_PATH` | (auto)                | Explicit browser binary path (overrides). |

Examples:

```bash
QA_BROWSER=helium bun run qa
QA_BASE_URL=http://localhost:3000 QA_BROWSER=brave bun run qa
```

## Output

Written to `qa/output/`:

- `report.md` — human-readable summary table + per-route notes/errors.
- `report.json` — machine-readable results.
- `screenshots/<slug>.desktop.png` and `<slug>.mobile.png` — one pair per route.

The process exits non-zero if any route fails (map never mounted, console
error, horizontal overflow, or an exception), so it can gate CI later.

## What counts as a failure

- A map/example page whose canvas never mounts within the timeout.
- Any `console.error`, uncaught error, or unhandled promise rejection during load.
- Horizontal scrolling at 375px beyond a small tolerance.
- An exception while driving the page.

Transient external-service slowness (map tiles, routing APIs) can cause
flaky map-mount timing; re-run before treating a single map failure as real.

## Known limitation: `matchMedia`-gated UI

The harness sets viewport size via CDP `page.resize()`. That does **not** emit
a `MediaQueryList` `change` event, so libraries that read responsive state
through `matchMedia` (e.g. VueUse `useMediaQuery`, which drives the mobile
sidebar drawer) keep their initial value and won't flip to the mobile branch on
resize alone. Real mobile browsers initialize this correctly, so it's a harness
artifact, not a site bug. To exercise such UI in a script, dispatch a synthetic
change after resizing:

```ts
await page.resize(375, 812);
await page.evaluate(() =>
  window.matchMedia("(max-width: 768px)").dispatchEvent(new Event("change")),
);
```
