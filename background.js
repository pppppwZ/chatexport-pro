/**
 * ChatExport Pro — Background service worker.
 *
 * Minimal service worker that initializes default settings on install
 * and handles storage-related message passing from content scripts.
 */

const DEFAULT_SETTINGS = {
  defaultFormat: 'md',
  includeThinking: false,
  includeCode: true,
  theme: 'dark',
};

// Initialize default settings on first install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get('settings', (result) => {
    if (!result.settings) {
      chrome.storage.local.set({ settings: { ...DEFAULT_SETTINGS } });
    }
  });
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.local.get('settings', (result) => {
      sendResponse(result.settings || { ...DEFAULT_SETTINGS });
    });
    return true; // keep channel open for async response
  }

  if (message.type === 'SAVE_SETTINGS') {
    chrome.storage.local.set({ settings: message.settings }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
