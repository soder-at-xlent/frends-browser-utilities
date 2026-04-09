# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Frends Browser Utilities is a browser extension (Manifest V3) for Chrome and Firefox that augments the [Frends iPaaS](https://frends.com/) web interface. It is **vanilla JS only** — no build step, no bundler, no NPM dependencies. All code runs 100% client-side with zero external data egress.

## Browser Support

The codebase targets both Chrome and Firefox from a single `manifest.json`. The `background` key includes both `service_worker` (for Chrome) and `scripts` (for Firefox) — each browser uses the key it supports and ignores the other. Chrome ignores the `browser_specific_settings.gecko` block.

Firefox polyfills the `chrome.*` namespace, so all JS files work on both browsers. However, Firefox content scripts use Xray wrappers that can break `for...of` on Web API iterators (e.g., `URLSearchParams.keys()`). Use `.forEach()` instead of `for...of` when iterating Web API collections in content scripts.

## Development

There is no build, lint, or test command. The extension is loaded as an unpacked extension in Chrome:
1. Navigate to `chrome://extensions/`, enable Developer mode
2. Click "Load unpacked" and select this repository directory
3. After code changes, click the refresh icon on the extension card and hard-refresh the Frends tab

Automated E2E testing is not feasible — Chrome extensions cannot be reliably loaded in headless browsers. After implementing features, provide manual testing steps for the user to verify.

## Architecture

The extension has three layers that communicate via Chrome APIs:

- **`background.js`** — Service worker that detects SPA route changes via `chrome.tabs.onUpdated` and broadcasts `action: "urlChanged"` to content scripts. This is necessary because Frends uses React Router (no hard page reloads).
- **Content scripts** (`content.js`, `errorCollector.js`) — Run in the page's DOM context. Each feature gets its own isolated file registered in `manifest.json` `content_scripts` array.
- **`popup/`** — Vanilla HTML/CSS/JS settings UI. Communicates with content scripts exclusively through `chrome.storage.local` (never `chrome.storage.sync` — zero-egress policy).

### Key architectural rules

**Portal pattern for floating UI**: Never nest overlays/panels inside the Frends navbar or deep DOM nodes. Frends' React app creates stacking contexts that trap child elements under the BPMN canvas regardless of `z-index`. Instead:
1. Inject the trigger element where it belongs semantically (e.g., next to `#navigation-notification`)
2. Append the overlay/panel to `document.body`
3. Position it using `getBoundingClientRect()` on the trigger

**SPA navigation**: Never rely on `popstate` or `window.onload` for page changes. React Router controls navigation. Use the `urlChanged` message broadcast from `background.js`. Note that navigating between major sections (e.g., Process List to Subprocess List) triggers a full page reload, not SPA navigation — content scripts re-initialize and in-memory state is lost.

**Sticky Filters design**: `content.js` uses in-memory `currentListPath` to distinguish "just arrived at a list" from "user is changing filters on the current list". On arrival, it always restores saved filters (or strips carried-over ones), while preserving transient params like `highlightProcess` by merging them into the restored URL. It only saves filters when the user interacts with the current list via SPA URL changes. This prevents Frends' cross-list query parameter leakage.

**Storage**: Use `chrome.storage.local` for persistent user preferences. Use in-memory variables for session-scoped data (like collected errors). Clear session data when `background.js` signals navigation away from the relevant context.

**New features**: Create a new standalone `.js` file (e.g., `aiInsights.js`) rather than adding to existing content scripts. Register it in `manifest.json`. Keep features decoupled.

**CSS namespacing**: Always prefix custom IDs and classes with `frends-custom-` or similar to avoid collisions with Frends' own Tailwind/generic selectors.

**Permissions**: If a new feature requires additional `permissions` or `host_permissions` in `manifest.json`, confirm with the user before adding them.
