#!/usr/bin/env bash
# QA harness launcher.
#
# bunwright's Bun.WebView reads the browser binary from BUN_CHROME_PATH in the
# OS process environment at spawn time — setting it from JS at runtime is too
# late. This wrapper resolves the browser (Brave default, Helium fallback, then
# a generic Chromium) and exports BUN_CHROME_PATH *before* launching bun.
#
# Overrides:
#   QA_BROWSER=helium ./qa/run.sh
#   BUN_CHROME_PATH=/path/to/chrome ./qa/run.sh
#   QA_BASE_URL=http://localhost:3001 ./qa/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."

resolve_browser() {
  # Explicit path wins.
  if [[ -n "${BUN_CHROME_PATH:-}" ]]; then
    [[ -x "$BUN_CHROME_PATH" || -f "$BUN_CHROME_PATH" ]] || {
      echo "BUN_CHROME_PATH set but not found: $BUN_CHROME_PATH" >&2; exit 1; }
    echo "$BUN_CHROME_PATH"; return
  fi

  declare -A CANDIDATES=(
    [brave]="/opt/brave-bin/brave /usr/lib/brave-bin/brave"
    [helium]="/opt/helium-browser-bin/helium"
    [chrome]="/usr/bin/google-chrome-stable /usr/bin/chromium /usr/bin/chromium-browser"
  )

  # Requested browser by name.
  if [[ -n "${QA_BROWSER:-}" ]]; then
    for p in ${CANDIDATES[${QA_BROWSER}]:-}; do
      [[ -f "$p" ]] && { echo "$p"; return; }
    done
    echo "QA_BROWSER=$QA_BROWSER requested but no binary found." >&2; exit 1
  fi

  # Default order: brave -> helium -> chrome.
  for name in brave helium chrome; do
    for p in ${CANDIDATES[$name]}; do
      [[ -f "$p" ]] && { echo "$p"; return; }
    done
  done

  echo "No browser found. Install Brave/Helium or set BUN_CHROME_PATH." >&2
  exit 1
}

BUN_CHROME_PATH="$(resolve_browser)"
export BUN_CHROME_PATH
echo "[qa] browser binary: $BUN_CHROME_PATH"

exec bun run qa/harness.ts
