# Frends Chrome Utilities

A suite of 100% client-side Chrome Extensions built to augment the [Frends iPaaS](https://frends.com/) web interface for enterprise solutions architectures.

## Features

### 1. Sticky Process Filters
When navigating through the Frends UI, filters applied to the `Process List` and `Subprocess List` views are inherently dropped whenever you navigate into an editor and click "Back". This extension intelligently tracks and saves your filters to `chrome.storage.local`, perfectly restoring them without getting stuck in infinite redirect loops or improperly carrying over transient state (like `highlightProcess`).

- **SPA Aware**: Built specifically to intercept Client-Side Routing.
- **Toggle Switch**: A dedicated extension popup lets you quickly turn the stickiness on/off or clear all saved filters.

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
- `background.js` leverages `chrome.tabs.onUpdated` for dynamic SPA event interception and real-time generation of Canvas icons.
- `content.js` strictly isolates stored filter tokens by environment URL path to prevent unintended cross-contamination.
