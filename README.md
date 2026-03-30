# Frends Chrome Utilities

A suite of 100% client-side Chrome Extensions built to augment the [Frends iPaaS](https://frends.com/) web interface for enterprise solutions architectures.

## Features

### 1. Sticky Process Filters
When navigating through the Frends UI, filters applied to the `Process List` and `Subprocess List` views are inherently dropped whenever you navigate into an editor and click "Back". This extension intelligently tracks and saves your filters to `chrome.storage.local`, perfectly restoring them without getting stuck in infinite redirect loops or improperly carrying over transient state (like `highlightProcess`).

- **SPA Aware**: Built specifically to intercept Client-Side Routing.
- **Toggle Switch**: A dedicated extension popup lets you quickly turn the stickiness on/off or clear all saved filters.

### 2. Error Toast Auto-Collector
When introducing a compilation error in a Process or Subprocess and clicking "Save" or "Validate", Frends produces error popups (toasts) that natively persist on the screen forever until manually resolved or dismissed. 
This feature intelligently collects those errors into a dedicated "Error Collector" icon located next to the notification bell in the top navigation bar, and automatically dismisses the persistent popups. 

- **Auto-dismiss**: Configurable timeout (3-15 seconds) to automatically dismiss error toasts.
- **Overlay Panel**: Click the new warning icon in the navbar to open an overlay panel containing all errors from your current editing session.
- **Copy Text**: One-click copy raw error text to your clipboard.

## Installation (Unpacked)

1. Clone this repository to your local machine:
   ```bash
   git clone git@github.com:qconn-io/frends-chrome-utilities.git
   ```
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right.
4. Click **Load unpacked** and select the cloned directory.

## Enterprise Security & Privacy

This extension complies with strict enterprise security policies and Frends Terms of Service:
- **100% Client-Side execution.**
- **No Telemetry.**
- **No External Data Transmission:** Absolute zero egress of tokens, tenant information, session cookies, or filter texts to any external server. 
- All data is stored strictly in your browser's local sandbox (`chrome.storage.local`).

Please refer to the [SECURITY.md](SECURITY.md) file for more information.

## Developer Notes
- **Manifest V3** compliant.
- `background.js` leverages `chrome.tabs.onUpdated` for dynamic SPA event interception.
- `content.js` isolates stored filter tokens by URL path.
- `errorCollector.js` gracefully captures and intercepts React Toastify compilation errors avoiding visual clutter while building process data mapping inputs.

### Important: For Developers & AI Agents
If you are planning to contribute or build new features for this extension, you **MUST** read [ARCHITECTURE.md](ARCHITECTURE.md) first. It contains critical information about interacting with the Frends React SPA, dealing with complex `z-index` stacking modules (the Portal pattern), and guidelines for AI coding assistants (like Cursor, GitHub Copilot, and Antigravity).
