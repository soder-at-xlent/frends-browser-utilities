// content.js
console.log("Frends Sticky Filters Initialized");

// Supported paths for sticky filters
const PREFIXES = ['/process/list/', '/subprocess/list/'];

function isListViewPath(pathname) {
    const p = pathname.toLowerCase();
    return PREFIXES.some(prefix => p.includes(prefix));
}

function checkUrl(urlStr) {
    // Rely exclusively on Chrome's local storage which persists forever as per user request
    chrome.storage.local.get(['stickyFiltersEnabled', 'frends_last_url'], (data) => {
        // Toggle defaults to true
        const isEnabled = data.stickyFiltersEnabled !== false; 

        if (!isEnabled) {
            return;
        }

        const currentUrl = urlStr;
        const currentUrlObj = new URL(currentUrl);
        const currentPath = currentUrlObj.pathname;
        
        const lastKnownUrlStr = data.frends_last_url || '';
        let lastUrlObj = null;
        if (lastKnownUrlStr) {
            try { lastUrlObj = new URL(lastKnownUrlStr); } catch(e) {}
        }
        
        const isList = isListViewPath(currentPath);
        const wasList = lastUrlObj && isListViewPath(lastUrlObj.pathname);

        if (isList) {
            // Key based on the exact path (e.g. /Process/List/Default/Default) to prevent cross-contamination
            const storageKey = 'frends_filters_' + currentPath;

            // Define known non-filter parameters that can appear even when filters are cleared
            const transientParams = ['highlightProcess'];
            
            const currentParams = new URLSearchParams(currentUrlObj.search);
            let hasActualFilters = false;
            
            // Check if the query string has ANY parameter that is not transient
            for (const key of currentParams.keys()) {
                if (!transientParams.includes(key)) {
                    hasActualFilters = true;
                    break;
                }
            }

            if (hasActualFilters) {
                // Save the latest actual filters (stripping out transient ones)
                const filtersToSave = new URLSearchParams();
                for (const [key, value] of currentParams.entries()) {
                    if (!transientParams.includes(key)) {
                        filtersToSave.set(key, value);
                    }
                }
                const obj = {};
                obj[storageKey] = '?' + filtersToSave.toString();
                chrome.storage.local.set(obj);
            } else {
                // The URL has no actual filter parameters (might be empty or just have transient ones like highlightProcess).
                if (wasList && currentPath === lastUrlObj.pathname) {
                    // Scenario A: User was already on this specific list and cleared the parameters.
                    chrome.storage.local.remove(storageKey);
                } else {
                    // Scenario B: User navigated from a different page (like an Editor).
                    // Re-apply if we have saved filters.
                    chrome.storage.local.get(storageKey, (savedData) => {
                        const savedSearch = savedData[storageKey];
                        if (savedSearch) {
                            // Merge the saved filters with any current transient params
                            const savedParamsObj = new URLSearchParams(savedSearch);
                            const mergedParams = new URLSearchParams(currentUrlObj.search);
                            
                            for (const [key, value] of savedParamsObj.entries()) {
                                mergedParams.set(key, value);
                            }
                            
                            const finalSearchStr = '?' + mergedParams.toString();
                            
                            // Prevent infinite loops by checking equality
                            if (currentUrlObj.search !== finalSearchStr) {
                                window.location.replace(currentUrlObj.origin + currentPath + finalSearchStr);
                            }
                        }
                    });
                }
            }
        }

        // Always update the tracker so we know the 'previous' state next time
        chrome.storage.local.set({ 'frends_last_url': currentUrl });
    });
}

// 1. Listen for background script SPA navigation events (e.g. History API updates)
chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "urlChanged" && message.url) {
        checkUrl(message.url);
    }
});

// 2. Initial Page Load check
checkUrl(window.location.href);
