document.addEventListener('DOMContentLoaded', () => {
    const toggleSwitch = document.getElementById('toggleSwitch');
    const clearAllBtn = document.getElementById('clearAllBtn');

    // 1. Initialize the toggle state
    chrome.storage.local.get(['stickyFiltersEnabled'], (data) => {
        // Defaults to true if not set
        toggleSwitch.checked = data.stickyFiltersEnabled !== false;
    });

    // 2. Handle toggle changes
    toggleSwitch.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        chrome.storage.local.set({ 'stickyFiltersEnabled': isEnabled });
    });

    // 3. Handle clearing saved filters
    clearAllBtn.addEventListener('click', () => {
        chrome.storage.local.get(null, (items) => {
            const keysToRemove = [];
            // Find all keys that start with our custom prefix
            for (let key in items) {
                if (key.startsWith('frends_filters_')) {
                    keysToRemove.push(key);
                }
            }
            
            if (keysToRemove.length > 0) {
                chrome.storage.local.remove(keysToRemove, () => {
                    showToast(`Cleared ${keysToRemove.length} saved filter(s)!`);
                });
            } else {
                showToast('No saved filters found.', true);
            }
        });
    });

    // Helper for Toast Notifications
    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.style.backgroundColor = isError ? '#64748b' : '#10b981';
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2200);
    }
});
