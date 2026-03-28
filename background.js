// background.js

/**
 * Service worker to monitor SPA (Single Page Application) navigations
 * and manage Extension Icon state.
 */

// Helper to get image paths
function getIconPaths(isActive) {
    const suffix = isActive ? '_active.png' : '_inactive.png';
    return {
        "16": "icons/icon16" + suffix,
        "48": "icons/icon48" + suffix,
        "128": "icons/icon128" + suffix
    };
}

// Update icon based on tab status
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    // Determine if we are on frendsapp.com
    const isFrends = tab.url && tab.url.includes("frendsapp.com");
    
    // Set icon dynamically
    if (tab.url) {
        chrome.action.setIcon({
            tabId: tabId,
            path: getIconPaths(isFrends)
        });
    }

    // SPA routing interception
    if (changeInfo.url && isFrends) {
        chrome.tabs.sendMessage(tabId, {
            action: "urlChanged",
            url: changeInfo.url
        }).catch((err) => {
            // Content script may not be fully initialized yet
        });
    }
});

// Also update icon when switching tabs
chrome.tabs.onActivated.addListener((activeInfo) => {
    chrome.tabs.get(activeInfo.tabId, (tab) => {
        if (chrome.runtime.lastError || !tab.url) return;
        const isFrends = tab.url.includes("frendsapp.com");
        chrome.action.setIcon({
            tabId: activeInfo.tabId,
            path: getIconPaths(isFrends)
        });
    });
});
