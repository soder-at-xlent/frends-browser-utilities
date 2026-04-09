// content.js — Sticky Filters

// Matches exactly /Process/List/{group}/{group} or /SubProcess/List/{group}/{group}
// but not sub-paths like /Process/List/Default/Default/instances
const LIST_VIEW_PATTERN = /^\/(process|subprocess)\/list\/[^/]+\/[^/]+$/i;

function isListViewPath(pathname) {
    return LIST_VIEW_PATTERN.test(pathname);
}

// Track whether the user has interacted with filters on the current list
// via SPA navigation (URL changes without full page reload).
let currentListPath = null;

function checkUrl(urlStr, isPageLoad) {
    chrome.storage.local.get(['stickyFiltersEnabled'], (data) => {
        if (data.stickyFiltersEnabled === false) return;

        const currentUrlObj = new URL(urlStr);
        const currentPath = currentUrlObj.pathname;
        const isList = isListViewPath(currentPath);

        if (!isList) {
            currentListPath = null;
            return;
        }

        const storageKey = 'frends_filters_' + currentPath;
        const transientParams = ['highlightProcess'];

        const currentParams = new URLSearchParams(currentUrlObj.search);
        let hasActualFilters = false;
        currentParams.forEach((value, key) => {
            if (!transientParams.includes(key)) {
                hasActualFilters = true;
            }
        });

        const isOnSameList = currentListPath === currentPath;

        if (isOnSameList) {
            // User is interacting with this list (SPA filter change).
            if (hasActualFilters) {
                // Save the user's filters for this list
                const filtersToSave = new URLSearchParams();
                currentParams.forEach((value, key) => {
                    if (!transientParams.includes(key)) {
                        filtersToSave.set(key, value);
                    }
                });
                const obj = {};
                obj[storageKey] = '?' + filtersToSave.toString();
                chrome.storage.local.set(obj);
            } else {
                // User cleared filters on this list
                chrome.storage.local.remove(storageKey);
            }
        } else {
            // Arriving at this list from elsewhere (page load, menu nav, editor back).
            // Ignore whatever filters are in the URL — they may be carried over.
            // Restore this list's own saved filters instead.
            currentListPath = currentPath;

            // Collect any transient params from the current URL to preserve them
            const currentTransient = new URLSearchParams();
            currentParams.forEach((value, key) => {
                if (transientParams.includes(key)) {
                    currentTransient.set(key, value);
                }
            });

            chrome.storage.local.get(storageKey, (savedData) => {
                const savedSearch = savedData[storageKey];
                const cleanUrl = currentUrlObj.origin + currentPath;

                if (savedSearch) {
                    // Merge saved filters with any transient params from the current URL
                    const merged = new URLSearchParams(savedSearch);
                    currentTransient.forEach((value, key) => {
                        merged.set(key, value);
                    });
                    const targetUrl = cleanUrl + '?' + merged.toString();
                    if (currentUrlObj.href !== targetUrl) {
                        window.location.replace(targetUrl);
                    }
                } else if (hasActualFilters) {
                    // No saved filters for this list — strip carried-over filters
                    // but keep transient params
                    if (currentTransient.toString()) {
                        window.location.replace(cleanUrl + '?' + currentTransient.toString());
                    } else {
                        window.location.replace(cleanUrl);
                    }
                }
            });
        }
    });
}

// 1. Listen for background script SPA navigation events (e.g. History API updates)
chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "urlChanged" && message.url) {
        checkUrl(message.url, false);
    }
});

// 2. Initial Page Load check
checkUrl(window.location.href, true);
