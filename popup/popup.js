document.addEventListener('DOMContentLoaded', () => {
    const toggleSwitch = document.getElementById('toggleSwitch');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const errorToggleSwitch = document.getElementById('errorToggleSwitch');
    const timeoutSlider = document.getElementById('timeoutSlider');
    const timeoutDisplay = document.getElementById('timeoutDisplay');
    const errorTimeoutRow = document.getElementById('errorTimeoutRow');

    // 1. Initialize the states
    chrome.storage.local.get(['stickyFiltersEnabled', 'errorCollectorEnabled', 'errorCollectorTimeout'], (data) => {
        // Defaults to true if not set
        toggleSwitch.checked = data.stickyFiltersEnabled !== false;
        errorToggleSwitch.checked = data.errorCollectorEnabled !== false;
        
        timeoutSlider.value = data.errorCollectorTimeout || 2;
        timeoutDisplay.textContent = timeoutSlider.value;
        
        // Hide slider if feature disabled
        errorTimeoutRow.style.opacity = errorToggleSwitch.checked ? '1' : '0.5';
        timeoutSlider.disabled = !errorToggleSwitch.checked;
    });

    // 2. Handle toggle changes
    toggleSwitch.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        chrome.storage.local.set({ 'stickyFiltersEnabled': isEnabled });
    });

    errorToggleSwitch.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        chrome.storage.local.set({ 'errorCollectorEnabled': isEnabled });
        errorTimeoutRow.style.opacity = isEnabled ? '1' : '0.5';
        timeoutSlider.disabled = !isEnabled;
    });

    timeoutSlider.addEventListener('input', (e) => {
        timeoutDisplay.textContent = e.target.value;
    });

    timeoutSlider.addEventListener('change', (e) => {
        chrome.storage.local.set({ 'errorCollectorTimeout': parseInt(e.target.value) });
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
