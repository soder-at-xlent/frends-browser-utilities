# Frends Browser Utilities

A suite of 100% client-side browser extensions built to augment the [Frends iPaaS](https://frends.com/) web interface for enterprise solutions architectures. Supports Chrome and Firefox.

## Features

### 1. Sticky Process Filters
Persists filters independently per list view — Process List and Subprocess List each remember their own filters. When navigating between lists, the Frends SPA carries over query parameters from the previous view; this extension detects that and restores only the target list's own saved filters, preventing cross-contamination.

- **Per-List Isolation**: Filters saved for Process List never leak to Subprocess List, and vice versa.
- **Carried-Over Filter Stripping**: Filters inherited from SPA navigation between list views are automatically stripped.
- **Toggle Switch**: A dedicated extension popup lets you quickly turn the stickiness on/off or clear all saved filters.

### 2. Error Toast Auto-Collector
When introducing a compilation error in a Process or Subprocess and clicking "Save" or "Validate", Frends produces error popups (toasts) that natively persist on the screen forever until manually resolved or dismissed. 
This feature intelligently collects those errors into a dedicated "Error Collector" icon located next to the notification bell in the top navigation bar, and automatically dismisses the persistent popups. 

- **Auto-dismiss**: Configurable timeout (3-15 seconds) to automatically dismiss error toasts.
- **Overlay Panel**: Click the new warning icon in the navbar to open an overlay panel containing all errors from your current editing session.
- **Copy Text**: One-click copy raw error text to your clipboard.

## Installation (Unpacked)

A single `manifest.json` works for both Chrome and Firefox — no file swapping needed.

1. Clone this repository to your local machine:
   ```bash
   git clone git@github.com:qconn-io/frends-chrome-utilities.git
   ```

### Chrome

2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right.
4. Click **Load unpacked** and select the cloned directory.

### Firefox (120+)

2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and select the `manifest.json` file in the cloned directory.

> **Note:** Temporary add-ons are removed when Firefox closes. For persistent installation, the extension must be signed via [addons.mozilla.org](https://addons.mozilla.org/) or installed in Firefox Developer/Nightly with `xpinstall.signatures.required` set to `false`.

## Enterprise Security & Privacy

This extension complies with strict enterprise security policies and Frends Terms of Service:
- **100% Client-Side execution.**
- **No Telemetry.**
- **No External Data Transmission:** Absolute zero egress of tokens, tenant information, session cookies, or filter texts to any external server. 
- All data is stored strictly in your browser's local extension sandbox (`storage.local`).

Please refer to the [SECURITY.md](SECURITY.md) file for more information.

## Developer Notes
- **Manifest V3** compliant.
- `background.js` leverages `chrome.tabs.onUpdated` for dynamic SPA event interception.
- `content.js` persists filters per list view using in-memory tracking to distinguish "just arrived" from "user is interacting", preventing carried-over filter contamination across list views. Transient parameters like `highlightProcess` are preserved during filter restoration.
- `errorCollector.js` gracefully captures and intercepts React Toastify compilation errors avoiding visual clutter while building process data mapping inputs.

### Important: For Developers & AI Agents
If you are planning to contribute or build new features for this extension, you **MUST** read [ARCHITECTURE.md](ARCHITECTURE.md) first. It contains critical information about interacting with the Frends React SPA, dealing with complex `z-index` stacking modules (the Portal pattern), and guidelines for AI coding assistants (like Cursor, GitHub Copilot, and Antigravity).
