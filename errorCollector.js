// errorCollector.js
console.log("Frends Error Collector Initialized");

// State
let collectedErrors = [];
let isErrorCollectorEnabled = true;
let autoDismissTimeoutSec = 2;

// Constants
const EDITOR_PATHS = ['/process/edit/', '/subprocess/edit/'];
const STOP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M7.068.727c.243-.97 1.62-.97 1.864 0l.071.286a.96.96 0 0 0 1.622.434l.205-.211c.695-.719 1.888-.03 1.613.931l-.08.284a.96.96 0 0 0 1.187 1.187l.283-.081c.96-.275 1.65.918.931 1.613l-.211.205a.96.96 0 0 0 .434 1.622l.286.071c.97.243.97 1.62 0 1.864l-.286.071a.96.96 0 0 0-.434 1.622l.211.205c.719.695.03 1.888-.931 1.613l-.284-.08a.96.96 0 0 0-1.187 1.187l.081.283c.275.96-.918 1.65-1.613.931l-.205-.211a.96.96 0 0 0-1.622.434l-.071.286c-.243.97-1.62.97-1.864 0l-.071-.286a.96.96 0 0 0-1.622-.434l-.205.211c-.695.719-1.888.03-1.613-.931l.08-.284a.96.96 0 0 0-1.186-1.187l-.284.081c-.96.275-1.65-.918-.931-1.613l.211-.205a.96.96 0 0 0-.434-1.622l-.286-.071c-.97-.243-.97-1.62 0-1.864l.286-.071a.96.96 0 0 0 .434-1.622l-.211-.205c-.719-.695-.03-1.888.931-1.613l.284.08a.96.96 0 0 0 1.187-1.186l-.081-.284c-.275-.96.918-1.65 1.613-.931l.205.211a.96.96 0 0 0 1.622-.434l.071-.286zM12.973 8.5H8.25l-2.834 3.779A4.998 4.998 0 0 0 12.973 8.5zm0-1a4.998 4.998 0 0 0-7.557-3.779l2.834 3.78h4.723zM5.048 3.967c-.03.021-.058.043-.087.065l.087-.065zm-.431.355A4.984 4.984 0 0 0 3.002 8c0 1.455.622 2.765 1.615 3.678L7.375 8H4.617zM8 14a6 6 0 1 1 0-12 6 6 0 0 1 0 12z"/></svg>`;

function isEditorPath(pathname) {
    const p = pathname.toLowerCase();
    return EDITOR_PATHS.some(prefix => p.includes(prefix));
}

// Ensure panel styles are injected
function injectStyles() {
    if (document.getElementById('frends-custom-error-styles')) return;
    const style = document.createElement('style');
    style.id = 'frends-custom-error-styles';
    style.innerHTML = `
        .frends-error-badge {
            position: absolute;
            top: -4px;
            right: -8px;
            background: #ef4444;
            color: white;
            border-radius: 9999px;
            padding: 2px 6px;
            font-size: 10px;
            font-weight: bold;
            line-height: 1;
        }
        .frends-error-panel-overlay {
            position: absolute;
            top: 100%;
            right: 0;
            width: 320px;
            background: white;
            border-radius: 6px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
            border: 1px solid #e2e8f0;
            z-index: 2147483647;
            display: none;
            flex-direction: column;
            max-height: 400px;
            color: #1e293b;
        }
        .frends-error-panel-header {
            padding: 12px 16px;
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 600;
        }
        .frends-error-clear-btn {
            background: #f1f5f9;
            border: none;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            cursor: pointer;
            color: #475569;
        }
        .frends-error-clear-btn:hover {
            background: #e2e8f0;
            color: #0f172a;
        }
        .frends-error-list {
            overflow-y: auto;
            flex: 1;
            margin: 0;
            padding: 0;
            list-style: none;
        }
        .frends-error-item {
            padding: 12px 16px;
            border-bottom: 1px solid #f1f5f9;
            font-size: 13px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .frends-error-item:last-child {
            border-bottom: none;
        }
        .frends-error-item-top {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 8px;
        }
        .frends-error-message {
            flex: 1;
            word-break: break-word;
            line-height: 1.4;
        }
        .frends-error-item-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11px;
            color: #64748b;
        }
        .frends-error-action-btn {
            background: transparent;
            border: 1px solid #e2e8f0;
            padding: 2px 6px;
            border-radius: 4px;
            cursor: pointer;
            color: #475569;
        }
        .frends-error-action-btn:hover {
            background: #f1f5f9;
        }
        .frends-error-dismiss {
            color: #ef4444;
            cursor: pointer;
            padding: 2px;
            font-size: 16px;
            line-height: 1;
            opacity: 0.6;
        }
        .frends-error-dismiss:hover {
            opacity: 1;
        }
        .frends-error-empty {
            padding: 24px;
            text-align: center;
            color: #64748b;
            font-style: italic;
        }
    `;
    document.head.appendChild(style);
}

// Find nav bar and inject our icon
function setupNavIcon() {
    if (!isEditorPath(window.location.pathname)) {
        removeNavIcon();
        return;
    }

    const bell = document.querySelector('#navigation-notification');
    if (!bell) return;

    let customIcon = document.getElementById('frends-error-collector');
    if (!customIcon) {
        customIcon = document.createElement('li');
        customIcon.id = 'frends-error-collector';
        customIcon.className = bell.className; // inherit styles
        customIcon.style.position = 'relative';
        customIcon.style.display = 'flex';
        customIcon.style.alignItems = 'center';
        customIcon.style.marginRight = '8px';
        customIcon.style.cursor = 'pointer';
        
        customIcon.innerHTML = `
            <div style="color: #64748b; display: flex;" title="Collected Errors">
                ${STOP_SVG}
            </div>
            <div id="frends-error-badge" class="frends-error-badge" style="display: none;">0</div>
        `;

        bell.parentNode.insertBefore(customIcon, bell);
        
        // Create the panel in the body to avoid stacking context issues
        let panel = document.getElementById('frends-error-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'frends-error-panel';
            panel.className = 'frends-error-panel-overlay';
            document.body.appendChild(panel);
        }

        injectStyles();

        // Setup click handler for icon
        customIcon.addEventListener('click', (e) => {
            // Prevent close when clicking inside icon
            e.stopPropagation();
            const panel = document.getElementById('frends-error-panel');
            
            if (panel.style.display === 'flex') {
                panel.style.display = 'none';
            } else {
                // Position panel directly below the icon
                const rect = customIcon.getBoundingClientRect();
                panel.style.top = (rect.bottom + 8) + 'px';
                // Try to align right edges
                panel.style.right = (window.innerWidth - rect.right) + 'px';
                panel.style.left = 'auto'; // ensure it overrides any left set
                
                panel.style.display = 'flex';
                renderPanel();
            }
        });

        // Prevention for clicks inside panel
        panel.addEventListener('click', (e) => {
            e.stopPropagation();
        });

        // Close panel when clicking outside
        document.addEventListener('click', (e) => {
            const panel = document.getElementById('frends-error-panel');
            if (panel && panel.style.display === 'flex' && !customIcon.contains(e.target) && !panel.contains(e.target)) {
                panel.style.display = 'none';
            }
        });
    }
    updateBadge();
}

function removeNavIcon() {
    const icon = document.getElementById('frends-error-collector');
    if (icon) icon.remove();
    const panel = document.getElementById('frends-error-panel');
    if (panel) panel.remove();
}

// Update the badge count and icon status
function updateBadge() {
    const badge = document.getElementById('frends-error-badge');
    const icon = document.getElementById('frends-error-collector');
    if (!badge || !icon) return;

    if (collectedErrors.length > 0) {
        badge.textContent = collectedErrors.length;
        badge.style.display = 'block';
        icon.querySelector('div').style.color = '#ef4444'; // Red icon
    } else {
        badge.style.display = 'none';
        icon.querySelector('div').style.color = '#64748b'; // Muted icon
    }
    renderPanel();
}

// Render the overlay panel content
function renderPanel() {
    const panel = document.getElementById('frends-error-panel');
    if (!panel) return;

    if (collectedErrors.length === 0) {
        panel.innerHTML = `
            <div class="frends-error-panel-header">Collected Errors</div>
            <div class="frends-error-empty">No errors recorded for this editor session.</div>
        `;
        return;
    }

    let html = `
        <div class="frends-error-panel-header">
            <span>Collected Errors (${collectedErrors.length})</span>
            <button class="frends-error-clear-btn" id="frends-clear-all-errors">Clear All</button>
        </div>
        <ul class="frends-error-list">
    `;

    collectedErrors.forEach(err => {
        html += `
            <li class="frends-error-item" data-id="${err.id}">
                <div class="frends-error-item-top">
                    <div class="frends-error-message">${err.message}</div>
                    <div class="frends-error-dismiss" title="Dismiss error">✕</div>
                </div>
                <div class="frends-error-item-actions">
                    <span>${err.time}</span>
                    <button class="frends-error-action-btn frends-copy-btn" data-text="${encodeURIComponent(err.message)}">Copy</button>
                </div>
            </li>
        `;
    });

    html += '</ul>';
    panel.innerHTML = html;

    // Attach event listeners
    const clearBtn = panel.querySelector('#frends-clear-all-errors');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            collectedErrors = [];
            updateBadge();
        });
    }

    panel.querySelectorAll('.frends-error-dismiss').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const li = e.target.closest('li');
            const id = li.getAttribute('data-id');
            collectedErrors = collectedErrors.filter(err => err.id !== id);
            updateBadge();
        });
    });

    panel.querySelectorAll('.frends-copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const rawText = decodeURIComponent(btn.getAttribute('data-text'));
            navigator.clipboard.writeText(rawText).then(() => {
                const oldText = btn.textContent;
                btn.textContent = 'Copied!';
                setTimeout(() => btn.textContent = oldText, 2000);
            });
        });
    });
}

// Determine if a toast is an error toast
function isErrorToast(toast) {
    if (!toast) return false;
    
    // Look for common React Toastify error class patterns if they exist
    if (toast.classList && toast.classList.contains('Toastify__toast--error')) return true;
    
    // Check text for obvious errors as fallback
    const text = (toast.textContent || "").toLowerCase();
    
    // Explicitly ignore things that look like success or info unless they have 'error'
    if (text.includes("success") || text.includes("saved successfully")) {
        return false;
    }

    if (text.includes("error") || 
        text.includes("fail") || 
        text.includes("invalid") ||
        text.includes("no outgoing") || 
        text.includes("no incoming")) {
        return true;
    }
    
    // Look for an svg that might be an error icon. The error icon in the screenshot is a red circle with a white X.
    const hasCopyBtn = text.includes("copy to clipboard");
    if (hasCopyBtn) {
        // Validation toasts usually have a copy button
        return true;
    }

    return false;
}

// Observe DOM for new toasts
const observer = new MutationObserver((mutations) => {
    if (!isErrorCollectorEnabled || !isEditorPath(window.location.pathname)) return;

    for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
            if (node.nodeType === 1) {
                if (node.classList && node.classList.contains('Toastify__toast')) {
                    if (isErrorToast(node) && !node.dataset.frendsTracked) {
                        handleNewErrorToast(node);
                    }
                } else if (node.querySelectorAll) {
                    const toasts = node.querySelectorAll('.Toastify__toast');
                    toasts.forEach(t => {
                        if (isErrorToast(t) && !t.dataset.frendsTracked) {
                            handleNewErrorToast(t);
                        }
                    });
                }
            }
        }
    }
});

function handleNewErrorToast(toast) {
    toast.dataset.frendsTracked = 'true';
    
    // Extract message. The copy button says "Copy to clipboard"
    let rawText = toast.textContent || "";
    
    // Extract everything before "Copy to clipboard"
    const copyIndex = rawText.indexOf('Copy to clipboard');
    if (copyIndex !== -1) {
        rawText = rawText.substring(0, copyIndex).trim();
    }
    
    // Clean up residual characters or close button text
    rawText = rawText.replace(/^[✖✕xX]\s*/g, '').replace(/\s*[✖✕xX]$/g, '').trim();

    const errObj = {
        id: Math.random().toString(36).substring(2, 9),
        message: rawText || "Unknown Error",
        time: new Date().toLocaleTimeString('en-US', { hour12: false })
    };
    
    collectedErrors.unshift(errObj); // Add to top
    updateBadge();

    // Auto-dismiss logic
    setTimeout(() => {
        const closeBtn = toast.querySelector('.Toastify__close-button');
        if (closeBtn) {
            closeBtn.click();
        } else {
            // Find a button with aria-label="close"
            const buttons = toast.querySelectorAll('button');
            for (const b of buttons) {
                if (b.getAttribute('aria-label') === 'close') {
                    b.click();
                    break;
                }
            }
        }
    }, autoDismissTimeoutSec * 1000);
}

// Settings initialization
function loadSettings() {
    chrome.storage.local.get(['errorCollectorEnabled', 'errorCollectorTimeout'], (data) => {
        isErrorCollectorEnabled = data.errorCollectorEnabled !== false; // default true
        autoDismissTimeoutSec = data.errorCollectorTimeout || 2;
    });
}

// React to storage changes from popup
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        if (changes.errorCollectorEnabled !== undefined) {
            isErrorCollectorEnabled = changes.errorCollectorEnabled.newValue;
        }
        if (changes.errorCollectorTimeout !== undefined) {
            autoDismissTimeoutSec = changes.errorCollectorTimeout.newValue;
        }
    }
});

// SPA URL change listener (via background script message)
chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "urlChanged") {
        const isNowEditor = isEditorPath(message.url);
        if (!isNowEditor) {
            // Clear errors when navigating away from editor
            collectedErrors = [];
            removeNavIcon();
        } else {
            // Give DOM time to rebuild navbar, then setup icon
            setTimeout(setupNavIcon, 1000);
        }
    }
});

// Initialization
function init() {
    loadSettings();
    observer.observe(document.body, { childList: true, subtree: true });
    
    // Initial setup (delay to allow Frends React app to render navbar)
    setTimeout(() => {
        if (isEditorPath(window.location.pathname)) {
            setupNavIcon();
        }
    }, 1500);
    // Keep checking occasionally in case navbar dynamically re-renders
    setInterval(() => {
        if (isEditorPath(window.location.pathname) && !document.getElementById('frends-error-collector')) {
            setupNavIcon();
        }
    }, 2000);
}

// Frends SPA renders async, wait a bit
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
