/**
 * Search — Message search and highlight for ChatExport Pro.
 *
 * Public API:
 *   filterMessages(messages, query, options) → Array
 *   highlightText(text, query)               → string
 *
 * Options: { role: 'all'|'user'|'assistant', caseSensitive: boolean }
 *
 * Exported as window.Search.
 */
const Search = (() => {
  'use strict';

  /**
   * Filter an array of messages by search query and role.
   *
   * @param {Array<{role:string, content:string, thinking:string, index:number}>} messages
   * @param {string} query   — search string
   * @param {{role?: string, caseSensitive?: boolean}} [options]
   * @returns {Array} matching messages
   */
  function filterMessages(messages, query, options) {
    const opts = Object.assign({ role: 'all', caseSensitive: false }, options);

    if (!query || query.trim() === '') {
      return messages.filter(m => matchRole(m.role, opts.role));
    }

    const flags = opts.caseSensitive ? '' : 'i';
    let regex;
    try {
      regex = new RegExp(escapeRegex(query), flags);
    } catch (_) {
      // If the query produces an invalid regex, fall back to plain text search
      const lowerQ = opts.caseSensitive ? query : query.toLowerCase();
      return messages.filter(m => {
        if (!matchRole(m.role, opts.role)) return false;
        const haystack = opts.caseSensitive ? m.content : m.content.toLowerCase();
        return haystack.includes(lowerQ);
      });
    }

    return messages.filter(m => {
      if (!matchRole(m.role, opts.role)) return false;
      return regex.test(m.content) || (m.thinking && regex.test(m.thinking));
    });
  }

  /**
   * Wrap all occurrences of `query` in the given text with <mark> tags.
   *
   * @param {string} text
   * @param {string} query
   * @returns {string} HTML string with <mark> highlights
   */
  function highlightText(text, query) {
    if (!query || !text) return text;

    let regex;
    try {
      regex = new RegExp('(' + escapeRegex(query) + ')', 'gi');
    } catch (_) {
      return text;
    }

    return text.replace(regex, '<mark>$1</mark>');
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  function matchRole(msgRole, filterRole) {
    if (filterRole === 'all') return true;
    return msgRole === filterRole;
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return { filterMessages, highlightText };
})();

if (typeof window !== 'undefined') window.Search = Search;
