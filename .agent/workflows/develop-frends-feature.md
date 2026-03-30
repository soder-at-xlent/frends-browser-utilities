---
description: How to develop a new feature for the Frends Chrome Utilities extension
---

# Feature Development Workflow

This workflow explicitly defines the step-by-step methodology an agentic AI should use when asked to build or extend Frends Chrome Utilities. 

1. **Review Architecture**: Run the `view_file` tool to read `/ARCHITECTURE.md`. You must internalize the extension's SPA interception strategies and DOM clipping rules before proposing code logic.
2. **Review Manifest Limits**: Check `manifest.json`. If your feature requires new host accesses or `chrome` permissions, prompt the user for clearance before editing.
3. **Draft Implementation Plan**: Because Frends relies on complex React canvases, create an implementation plan artifact outlining:
   - What UI inputs you want to insert.
   - The DOM elements you'll target using the `IntersectionObserver` or `MutationObserver` (`frendsapp.com` IDs like `#navigation-notification`).
   - Any local state variables for session cleanup.
4. **Isolate Code Components**: Create a brand new standalone `.js` file (like `aiInsights.js`) to contain the specific new toolset logic. Register the file to the `content_scripts` array inside the `manifest.json` instead of packing more lines into an existing `content.js`.
5. **Portal Injection**: 
   - DO NOT nest floating modal DOMs directly into deep nesting elements.
   - Instead, append them to `document.body`. Use `element.getBoundingClientRect()` against the triggering container to establish absolute position coordinates.
6. **No Subagent Validations**: You cannot physically leverage headless sub-agents to browse Chrome and E2E test unpacked extensions. Stop attempting this pattern immediately.
7. **Write Walkthrough**: After coding, supply the User with a `walkthrough.md` containing explicit Manual Steps telling the human exactly how to:
   - Hard refresh `chrome://extensions`.
   - Re-open the Frends UI.
   - Test your specific UI inputs manually.
