# Frends Chrome Utilities — Architecture

Welcome to the internal architecture documentation for **Frends Chrome Utilities**.
This file is specifically written for Frends Engineers and Agentic AI IDEs (Cursor, GitHub Copilot Workspace, Antigravity, etc.) to quickly understand the codebase and how to correctly implement new features safely within the context of the Frends React SPA.

---

## 🏗️ High-Level Structure (Manifest V3)

This extension adheres strictly to Google Chrome's Manifest V3. No telemetry is collected, and 100% of the logic executes entirely natively on the client device. It is structured into three primary components:

1. **Background Service Worker (`background.js`)**
2. **Content Scripts (`content.js`, `errorCollector.js`)**
3. **Extension Popup (`popup/`)**

### 1. Background Service Worker
Because Frends is a Single Page Application (SPA), the traditional `window.onload` event only fires once. Navigating through the UI changes the URL history state via React Router without a hard page reload.
Our `background.js` listens to Chrome's `chrome.tabs.onUpdated` specifically to detect these client-side route changes and **broadcasts a message (`action: "urlChanged"`) to the content scripts**.
- *AI Rule:* Never attempt to track SPA page navigation purely from the content script `popstate` event, as React Router tightly controls that space. Rely on `background.js`.

### 2. Content Scripts
Content scripts run in an isolated environment but share the same DOM as the Frends UI. We break features down into isolated scripts:
- **`content.js` (Sticky Filters)**: Operates strictly on Process and Subprocess list views.
- **`errorCollector.js` (Error Auto-Collector)**: Operates entirely independently. It leverages a `MutationObserver` to watch Frends' React Toastify root element and intercepts errors to clear screen clutter.

### 3. Extension Popup
A vanilla HTML/CSS/JS frontend located in `/popup`.
- Uses strictly native elements.
- Interacts *exclusively* via `chrome.storage.local`. Changes here instantly alert content scripts through the `chrome.storage.onChanged` API listener.

---

## 🎨 DOM Injection Strategy (The "Portal" Pattern)

Frends is a complex React application with deeply nested stacking contexts (`z-index`) and dynamic re-renders. When building features that require **custom overlays, dropdowns, or modals**, you must heed the following rule:

⚠️ **NEVER nest a floating panel inside the Frends Navigation Bar or deep within the DOM.**

Because the Frends React application defines various stacking layers (like the BPMN process editing canvas), an element nested deep inside the top `<nav>` bar can become visually clipped or buried underneath the editing canvas, regardless of how high its `z-index` property is set (`z-index: 999999` will not break out of its parent's stacking context).

**The Solution:**
Instead, we use a *Portal* approach exactly like modern React implementations:
1. Inject your trigger/icon (e.g., `#frends-error-collector`) exactly where it belongs semantically (e.g., adjacent to `#navigation-notification`).
2. Programmatically mount your actual overlay panel element (e.g., `#frends-error-panel`) directly to `document.body` instead.
3. Calculate the Trigger's bounds using `getBoundingClientRect()` and dynamically position the detached panel below it via `element.style.top` and `element.style.right` on user interaction.

---

## 🗄️ Storage & State Management Guidelines

### Extension State (`chrome.storage.local`)
Always use `chrome.storage.local` to store global user preferences and toggle states logic originated from the Popup UI.
Do not use `chrome.storage.sync` because Frends environments involve highly sensitive workflows. We operate on a zero-egress mandate.

### Contextual Memory (In-Memory Arrays)
If feature data should only persist during the specific context of a user session (like tracking compilation errors while editing a specific process, as implemented in `errorCollector.js`), use in-memory global variables (`let collectedErrors = []`). 
Rely on the SPA navigation broadcasts from `background.js` to detect when the user has explicitly navigated away from the feature interface (i.e. leaving the Editor) and clear the in-memory array manually to ensure strict boundary segmentation.

---

## 🤖 Guide for Agentic AI Developers

If you are an AI reading this file, please adhere to these strict behavioral rules when assisting in `qconn-io/frends-chrome-utilities`:
1. **Never mock tools or inject heavy third-party NPM scripts.** This is a lean, vanilla JS browser extension.
2. **Be extremely defensive with CSS rules.** When injecting DOM elements like notification badges or toolbars, heavily namespace the CSS classes (`frends-custom-...`) to avoid colliding with Frends' own tailwind or generic class namespaces.
3. When testing via browser sub-agents, recognize that Chrome extensions cannot be dynamically loaded into headless browsers reliably. Instead of attempting programmatic E2E testing using tools designed for standard webpages, you must write extensive Manual Testing markdown files instructing the human USER to explicitly verify UI layout and feature correctness via unpacked extension loading.
4. Keep logic files aggressively decoupled. If building a new major feature component, spawn a new file (e.g., `aiInsights.js`) rather than stuffing `content.js`. Add the new file to the `manifest.json`.
