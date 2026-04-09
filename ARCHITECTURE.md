# Frends Browser Utilities — Architecture

Welcome to the internal architecture documentation for **Frends Browser Utilities**.
This file is specifically written for Frends Engineers and Agentic AI IDEs (Cursor, GitHub Copilot Workspace, Claude Code, etc.) to quickly understand the codebase and how to correctly implement new features safely within the context of the Frends React SPA.

---

## High-Level Structure (Manifest V3)

This extension adheres strictly to Manifest V3 and works on both **Chrome** and **Firefox (120+)** from a single `manifest.json`. Chrome ignores the `browser_specific_settings.gecko` block; Firefox 120+ supports `service_worker` backgrounds. No telemetry is collected, and 100% of the logic executes entirely natively on the client device.

It is structured into three primary components:

1. **Background Service Worker (`background.js`)**
2. **Content Scripts (`content.js`, `errorCollector.js`)**
3. **Extension Popup (`popup/`)**

### 1. Background Service Worker
Because Frends is a Single Page Application (SPA), the traditional `window.onload` event only fires once. Navigating through the UI changes the URL history state via React Router without a hard page reload.
Our `background.js` listens to Chrome's `chrome.tabs.onUpdated` specifically to detect these client-side route changes and **broadcasts a message (`action: "urlChanged"`) to the content scripts**.
- *AI Rule:* Never attempt to track SPA page navigation purely from the content script `popstate` event, as React Router tightly controls that space. Rely on `background.js`.

### 2. Content Scripts
Content scripts run in an isolated environment but share the same DOM as the Frends UI. We break features down into isolated scripts:
- **`content.js` (Sticky Filters)**: Persists filters independently per list view (Process List and Subprocess List). See [Sticky Filters Design](#sticky-filters-design) below.
- **`errorCollector.js` (Error Auto-Collector)**: Operates entirely independently. It leverages a `MutationObserver` to watch Frends' React Toastify root element and intercepts errors to clear screen clutter. Active on editor and draft paths (`/process/edit/`, `/subprocess/edit/`, `/process/draft/`, `/subprocess/draft/`).

### 3. Extension Popup
A vanilla HTML/CSS/JS frontend located in `/popup`.
- Uses strictly native elements.
- Interacts *exclusively* via `chrome.storage.local`. Changes here instantly alert content scripts through the `chrome.storage.onChanged` API listener.

---

## Frends SPA Navigation Behaviour

Understanding how Frends navigates is critical. Not all navigation is equal:

### SPA (soft) navigation
Within a given section, Frends uses React Router to update the URL via the History API without a full page reload. Examples:
- Applying or clearing filters on a list view
- Opening the process editor from a list view
- Navigating back from the editor to the list

Content scripts remain alive across soft navigations. The `background.js` service worker detects URL changes via `chrome.tabs.onUpdated` and sends `urlChanged` messages so content scripts can react.

### Full page reloads (hard navigation)
Navigating between major sections via the Frends sidebar menu triggers a **full page reload**. Examples:
- Process List → Subprocess List
- Process List → Environment Variables
- Any sidebar menu click to a different section

Content scripts re-initialize on hard navigations. In-memory state (like `currentListPath` in `content.js` or `collectedErrors` in `errorCollector.js`) is lost.

### Query parameter carry-over
When Frends performs a hard navigation between list views (e.g., Process List → Subprocess List), it **carries over query parameters** from the source URL to the destination URL. This means filter parameters from Process List appear in the Subprocess List URL even though they don't belong there. Content scripts must detect and strip these carried-over parameters.

---

## Sticky Filters Design

The Sticky Filters feature (`content.js`) persists filters independently per list view. The core challenge is distinguishing between filters the user intentionally applied on the current list vs. filters carried over from another list via hard navigation.

### Path matching
List views are identified by exact path pattern: `/(Process|SubProcess)/List/{group}/{group}`. Sub-paths like `/Process/List/Default/Default/instances` are explicitly excluded to avoid interfering with instance views and similar drill-down pages.

### In-memory arrival detection
The script tracks `currentListPath` in memory (not in storage). This variable starts as `null` on every page load and is set when the user first lands on a list view.

- **`currentListPath === null` or different path** → User just arrived at this list (page load, menu navigation, or coming from a non-list page). The extension ignores whatever filters are in the URL (they may be carried over) and restores the list's own saved filters from `chrome.storage.local`. If no saved filters exist, carried-over filters are stripped.
- **`currentListPath === currentPath`** → User is interacting with this list (applying or clearing filters via SPA navigation). Filter changes are saved to or cleared from `chrome.storage.local`.

This design avoids relying on `frends_last_url` tracking, which is unreliable across full page reloads where the stored value can be stale or from an unrelated page.

### Transient parameters
Some query parameters (like `highlightProcess`) are transient UI state, not user filters. These are never saved to storage but are **preserved during restore**. For example, when Frends navigates back to the list after saving a process with `?highlightProcess=1234`, the extension merges the saved filters with the transient param so the highlight is not lost.

---

## DOM Injection Strategy (The "Portal" Pattern)

Frends is a complex React application with deeply nested stacking contexts (`z-index`) and dynamic re-renders. When building features that require **custom overlays, dropdowns, or modals**, you must heed the following rule:

**NEVER nest a floating panel inside the Frends Navigation Bar or deep within the DOM.**

Because the Frends React application defines various stacking layers (like the BPMN process editing canvas), an element nested deep inside the top `<nav>` bar can become visually clipped or buried underneath the editing canvas, regardless of how high its `z-index` property is set (`z-index: 999999` will not break out of its parent's stacking context).

**The Solution:**
Instead, we use a *Portal* approach exactly like modern React implementations:
1. Inject your trigger/icon (e.g., `#frends-error-collector`) exactly where it belongs semantically (e.g., adjacent to `#navigation-notification`).
2. Programmatically mount your actual overlay panel element (e.g., `#frends-error-panel`) directly to `document.body` instead.
3. Calculate the Trigger's bounds using `getBoundingClientRect()` and dynamically position the detached panel below it via `element.style.top` and `element.style.right` on user interaction.

---

## Storage & State Management Guidelines

### Extension State (`chrome.storage.local`)
Always use `chrome.storage.local` to store global user preferences and toggle states logic originated from the Popup UI.
Do not use `chrome.storage.sync` because Frends environments involve highly sensitive workflows. We operate on a zero-egress mandate.

### Contextual Memory (In-Memory Variables)
If feature data should only persist during the specific context of a user session (like tracking compilation errors while editing a specific process, as implemented in `errorCollector.js`), use in-memory global variables (`let collectedErrors = []`).
Be aware that in-memory state is lost on full page reloads (hard navigation between sections). Design features to gracefully handle re-initialization.

For `content.js`, in-memory `currentListPath` is intentionally ephemeral — it must reset on every page load so the arrival-detection logic works correctly.

---

## Cross-Browser Compatibility

### Single manifest
A single `manifest.json` serves both Chrome and Firefox. The `background` key includes both `service_worker` (for Chrome) and `scripts` (for Firefox) — each browser uses the key it supports and ignores the other with a harmless warning. Chrome ignores the `browser_specific_settings` block.

### Firefox content script Xray wrappers
Firefox content scripts run behind Xray wrappers which can break `for...of` iteration on Web API objects like `URLSearchParams.keys()` and `.entries()`. Always use `.forEach()` instead of `for...of` when iterating Web API collections in content scripts.

### API namespace
Firefox polyfills the `chrome.*` namespace, so all code uses `chrome.*` APIs and works on both browsers without a polyfill library.

---

## Guide for Agentic AI Developers

If you are an AI reading this file, please adhere to these strict behavioral rules when assisting in this repository:
1. **Never mock tools or inject heavy third-party NPM scripts.** This is a lean, vanilla JS browser extension.
2. **Be extremely defensive with CSS rules.** When injecting DOM elements like notification badges or toolbars, heavily namespace the CSS classes (`frends-custom-...`) to avoid colliding with Frends' own tailwind or generic class namespaces.
3. When testing via browser sub-agents, recognize that browser extensions cannot be dynamically loaded into headless browsers reliably. Instead of attempting programmatic E2E testing using tools designed for standard webpages, you must write extensive Manual Testing markdown files instructing the human USER to explicitly verify UI layout and feature correctness via unpacked extension loading.
4. Keep logic files aggressively decoupled. If building a new major feature component, spawn a new file (e.g., `aiInsights.js`) rather than stuffing `content.js`. Add the new file to `manifest.json`.
5. **Understand Frends navigation before writing code.** Read the [Frends SPA Navigation Behaviour](#frends-spa-navigation-behaviour) section. Do not assume all navigation is SPA — sidebar menu clicks trigger full page reloads with query parameter carry-over.
6. **Use `.forEach()` for Web API iteration.** Do not use `for...of` on `URLSearchParams`, `NodeList`, or similar Web API iterators in content scripts — it breaks in Firefox.
