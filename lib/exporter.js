/**
 * Exporter — Chat export engine for ChatExport Pro.
 *
 * Public API:
 *   loadAllMessages(platform, onProgress) → Promise
 *   collectMessages(platform)             → Array<{role, content, thinking, index}>
 *   findScrollContainer()                 → HTMLElement|null
 *   exportMarkdown(messages, options)     → string
 *   exportJSON(messages, options)         → string
 *   exportText(messages, options)         → string
 *   downloadFile(content, filename, mimeType)
 *
 * Options: { includeThinking: boolean, includeCode: boolean }
 *
 * Exported as window.Exporter.
 */
const Exporter = (() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Scrolling / Loading
  // ---------------------------------------------------------------------------

  /**
   * Find the nearest scrollable ancestor of the chat container.
   * Walks up the DOM tree checking overflow styles.
   * @returns {HTMLElement|null}
   */
  function findScrollContainer() {
    // Walk up from body to find the deepest scrollable container (much faster than querySelectorAll('*'))
    const queue = [document.body];
    let best = null;
    while (queue.length > 0) {
      const el = queue.shift();
      if (!el || !el.tagName) continue;
      const style = getComputedStyle(el);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
        best = el; // keep the deepest one
        // Only search children of scrollable elements
        for (const child of el.children) {
          queue.push(child);
        }
      }
    }
    return best;
  }

  /**
   * Auto-scroll upward to trigger lazy-loading of older messages.
   * Resolves when the scroll height stops changing (all messages loaded).
   *
   * @param {PlatformAdapter} platform
   * @param {function(number): void} [onProgress] — called with percentage 0-100
   * @returns {Promise<void>}
   */
  async function loadAllMessages(platform, onProgress) {
    const container = platform.getChatContainer() || findScrollContainer();
    if (!container) {
      if (onProgress) onProgress(100);
      return;
    }

    let previousHeight = 0;
    let stableCount = 0;
    const maxStable = 3; // stop after 3 consecutive unchanged heights
    const scrollDelay = 400; // ms between scrolls

    while (stableCount < maxStable) {
      // Scroll to top
      container.scrollTop = 0;

      await delay(scrollDelay);

      const currentHeight = container.scrollHeight;

      if (currentHeight === previousHeight) {
        stableCount += 1;
      } else {
        stableCount = 0;
        previousHeight = currentHeight;
      }

      if (onProgress) {
        const delta = currentHeight - previousHeight;
        const pct = stableCount >= maxStable ? 100 : Math.min(95, Math.round((1 - delta / (currentHeight || 1)) * 100));
        onProgress(pct);
      }
    }

    // Scroll back to bottom when done
    container.scrollTop = container.scrollHeight;
    if (onProgress) onProgress(100);
  }

  // ---------------------------------------------------------------------------
  // Message collection
  // ---------------------------------------------------------------------------

  /**
   * Walk the DOM and collect all user/AI messages in order.
   *
   * For DeepSeek:
   *   - User messages: .ds-message.d29f3d7d → role 'user'
   *   - AI messages  : .ds-message without .d29f3d7d → role 'assistant'
   *     - Thinking : first child div that is NOT .ds-markdown, strip "已思考（用时 X 秒）"
   *     - Content  : .ds-markdown converted via HtmlToMd
   *
   * For generic platforms (ChatGPT, Claude):
   *   - User messages are inferred from DOM siblings adjacent to AI messages.
   *
   * @param {PlatformAdapter} platform
   * @returns {Array<{role: string, content: string, thinking: string, index: number}>}
   */
  function collectMessages(platform) {
    const name = platform.getPlatformName();

    if (name === 'deepseek') {
      return collectDeepSeekMessages();
    }

    return collectGenericMessages(platform);
  }

  function collectDeepSeekMessages() {
    const allMessages = Array.from(document.querySelectorAll('.ds-message'));
    const results = [];
    let index = 0;

    for (const msg of allMessages) {
      const isUser = msg.classList.contains('d29f3d7d');

      if (isUser) {
        const text = msg.textContent ? msg.textContent.trim() : '';
        if (text) {
          results.push({ role: 'user', content: text, thinking: '', index: index++ });
        }
        continue;
      }

      // AI message
      const markdownEl = msg.querySelector('.ds-markdown');
      const content = markdownEl ? (HtmlToMd.convert(markdownEl) || '') : '';

      // Thinking block: first child div that is NOT .ds-markdown
      let thinking = '';
      const childDivs = Array.from(msg.children);
      for (const child of childDivs) {
        if (child.tagName && child.tagName.toLowerCase() === 'div' && !child.classList.contains('ds-markdown')) {
          const rawText = child.textContent || '';
          // Strip prefix like "已思考（用时 12 秒）" or "已思考"
          const cleaned = rawText.replace(/^已思考（[^）]*）\s*/, '').replace(/^已思考\s*/, '').trim();
          if (cleaned) {
            thinking = cleaned;
            break;
          }
        }
      }

      results.push({ role: 'assistant', content, thinking, index: index++ });
    }

    return results;
  }

  function collectGenericMessages(platform) {
    const results = [];
    let index = 0;

    // Collect user messages via platform adapter (precise) or fallback to sibling scan
    const userElements = platform.getUserMessageElements
      ? Array.from(platform.getUserMessageElements())
      : [];

    const aiElements = Array.from(platform.getAIResponseElements());

    if (userElements.length > 0) {
      // Adapter provides user message selectors — use them directly
      for (const aiEl of aiElements) {
        const aiIdx = aiElements.indexOf(aiEl);
        // Pair each AI response with the user message at same index
        if (aiIdx < userElements.length) {
          const userEl = userElements[aiIdx];
          const userText = userEl.textContent ? userEl.textContent.trim() : '';
          if (userText) {
            results.push({ role: 'user', content: userText, thinking: '', index: index++ });
          }
        }
        const content = aiEl.textContent ? HtmlToMd.convert(aiEl) : '';
        results.push({ role: 'assistant', content, thinking: '', index: index++ });
      }
    } else {
      // Fallback: interleave by assuming user/AI alternate in DOM order
      const allMsgs = platform.getAllMessageElements
        ? Array.from(platform.getAllMessageElements())
        : [];

      if (allMsgs.length > 0) {
        for (const el of allMsgs) {
          const isAI = aiElements.includes(el);
          const content = isAI ? HtmlToMd.convert(el) : (el.textContent ? el.textContent.trim() : '');
          if (content) {
            results.push({ role: isAI ? 'assistant' : 'user', content, thinking: '', index: index++ });
          }
        }
      } else {
        // Last resort: sibling scan (original behavior)
        const processed = new Set();
        for (const aiEl of aiElements) {
          let prev = aiEl.previousElementSibling;
          while (prev) {
            if (!processed.has(prev)) {
              const userText = prev.textContent ? prev.textContent.trim() : '';
              if (userText) {
                results.push({ role: 'user', content: userText, thinking: '', index: index++ });
              }
              processed.add(prev);
            }
            break;
          }
          const content = aiEl.textContent ? HtmlToMd.convert(aiEl) : '';
          results.push({ role: 'assistant', content, thinking: '', index: index++ });
          processed.add(aiEl);
        }
      }
    }

    return results;
  }

  // ---------------------------------------------------------------------------
  // Export formatters
  // ---------------------------------------------------------------------------

  function exportMarkdown(messages, options) {
    const opts = Object.assign({ includeThinking: false, includeCode: true }, options);
    const lines = [];

    lines.push('# Chat Export');
    lines.push('');
    lines.push('> Exported by ChatExport Pro');
    lines.push('');

    for (const msg of messages) {
      if (msg.role === 'user') {
        lines.push('## User');
        lines.push('');
        lines.push(msg.content);
        lines.push('');
      } else {
        lines.push('## Assistant');
        lines.push('');

        if (opts.includeThinking && msg.thinking) {
          lines.push('<details>');
          lines.push('<summary>Thinking</summary>');
          lines.push('');
          lines.push(msg.thinking);
          lines.push('');
          lines.push('</details>');
          lines.push('');
        }

        lines.push(msg.content);
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  function exportJSON(messages, options) {
    const opts = Object.assign({ includeThinking: false, includeCode: true }, options);

    const filtered = messages.map(msg => {
      const obj = {
        index: msg.index,
        role: msg.role,
        content: msg.content,
      };
      if (opts.includeThinking && msg.thinking) {
        obj.thinking = msg.thinking;
      }
      return obj;
    });

    return JSON.stringify({ exportedAt: new Date().toISOString(), messages: filtered }, null, 2);
  }

  function exportText(messages, options) {
    const opts = Object.assign({ includeThinking: false, includeCode: true }, options);
    const lines = [];

    for (const msg of messages) {
      const label = msg.role === 'user' ? '[User]' : '[Assistant]';
      lines.push(label);
      lines.push(msg.content);
      lines.push('');

      if (opts.includeThinking && msg.thinking) {
        lines.push('[Thinking]');
        lines.push(msg.thinking);
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  // ---------------------------------------------------------------------------
  // Download helper
  // ---------------------------------------------------------------------------

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();

    // Cleanup
    setTimeout(() => {
      URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }, 100);
  }

  // ---------------------------------------------------------------------------
  // Utility
  // ---------------------------------------------------------------------------

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {
    loadAllMessages,
    collectMessages,
    findScrollContainer,
    exportMarkdown,
    exportJSON,
    exportText,
    downloadFile,
  };
})();

if (typeof window !== 'undefined') window.Exporter = Exporter;
