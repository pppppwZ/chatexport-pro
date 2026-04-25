/**
 * Bookmarks — Bookmark management for ChatExport Pro.
 *
 * Uses chrome.storage.local for persistence.
 *
 * Storage format:
 *   { bookmarks: { [url]: { savedAt: string, messages: [{index, label, tags}] } } }
 *
 * Public API:
 *   addBookmark(url, messageIndex, label, tags) → Promise
 *   removeBookmark(url, messageIndex)           → Promise
 *   getBookmarks(url)                           → Promise<Array>
 *   getAllBookmarks()                           → Promise<Object>
 *   exportBookmarks(bookmarks)                  → string (markdown)
 *
 * Exported as window.Bookmarks.
 */
const Bookmarks = (() => {
  'use strict';

  const STORAGE_KEY = 'bookmarks';

  // ---------------------------------------------------------------------------
  // Storage helpers
  // ---------------------------------------------------------------------------

  function readStorage() {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve({});
        return;
      }
      chrome.storage.local.get(STORAGE_KEY, (result) => {
        resolve(result[STORAGE_KEY] || {});
      });
    });
  }

  function writeStorage(data) {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      chrome.storage.local.set({ [STORAGE_KEY]: data }, resolve);
    });
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Add a bookmark for a specific message in a conversation.
   *
   * @param {string} url          - conversation URL
   * @param {number} messageIndex - index of the message
   * @param {string} label        - user label for the bookmark
   * @param {Array<string>} tags  - array of tag strings
   * @returns {Promise<void>}
   */
  async function addBookmark(url, messageIndex, label, tags) {
    const data = await readStorage();

    if (!data[url]) {
      data[url] = {
        savedAt: new Date().toISOString(),
        messages: [],
      };
    }

    // Avoid duplicates: remove existing entry for same index
    data[url].messages = data[url].messages.filter(m => m.index !== messageIndex);

    data[url].messages.push({
      index: messageIndex,
      label: label || '',
      tags: Array.isArray(tags) ? tags : [],
    });

    // Sort by index
    data[url].messages.sort((a, b) => a.index - b.index);

    await writeStorage(data);
  }

  /**
   * Remove a bookmark for a specific message.
   *
   * @param {string} url          - conversation URL
   * @param {number} messageIndex - index to remove
   * @returns {Promise<void>}
   */
  async function removeBookmark(url, messageIndex) {
    const data = await readStorage();

    if (!data[url]) return;

    data[url].messages = data[url].messages.filter(m => m.index !== messageIndex);

    // Clean up empty entries
    if (data[url].messages.length === 0) {
      delete data[url];
    }

    await writeStorage(data);
  }

  /**
   * Get all bookmarks for a specific conversation URL.
   *
   * @param {string} url
   * @returns {Promise<Array<{index:number, label:string, tags:Array<string>}>>}
   */
  async function getBookmarks(url) {
    const data = await readStorage();
    if (!data[url]) return [];
    return data[url].messages.map(m => ({ ...m }));
  }

  /**
   * Get all bookmarks across all conversations.
   *
   * @returns {Promise<Object>}
   */
  async function getAllBookmarks() {
    const data = await readStorage();
    return { ...data };
  }

  /**
   * Export bookmarks to a Markdown string.
   *
   * @param {Object} bookmarks - the full bookmarks object (as from getAllBookmarks)
   * @returns {string}
   */
  function exportBookmarks(bookmarks) {
    const lines = [];
    lines.push('# ChatExport Pro — Bookmarks');
    lines.push('');

    const urls = Object.keys(bookmarks).sort();

    for (const url of urls) {
      const entry = bookmarks[url];
      lines.push('## ' + url);
      lines.push('');

      if (entry.savedAt) {
        lines.push('Saved: ' + entry.savedAt);
        lines.push('');
      }

      for (const msg of entry.messages) {
        const tagStr = msg.tags && msg.tags.length > 0 ? ' [' + msg.tags.join(', ') + ']' : '';
        lines.push('- **Message #' + msg.index + '**: ' + (msg.label || 'Untitled') + tagStr);
      }

      lines.push('');
    }

    return lines.join('\n');
  }

  return {
    addBookmark,
    removeBookmark,
    getBookmarks,
    getAllBookmarks,
    exportBookmarks,
  };
})();

if (typeof window !== 'undefined') window.Bookmarks = Bookmarks;
