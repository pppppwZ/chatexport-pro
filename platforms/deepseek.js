/**
 * DeepSeekAdapter — Platform adapter for chat.deepseek.com.
 *
 * DOM structure:
 *   - Chat container  : .ds-virtual-list
 *   - All messages    : .ds-message
 *   - User messages   : .ds-message with user indicators (hash class, content alignment, etc.)
 *   - AI messages     : .ds-message WITHOUT user indicators
 *   - AI content      : .ds-markdown inside the AI .ds-message
 *   - Thinking block  : first child div that is NOT .ds-markdown;
 *                       text content starts with "已思考"
 *   - Code blocks     : div.md-code-block > pre  (no inner <code>)
 *
 * NOTE: DeepSeek uses CSS module hashes (e.g. .d29f3d7d) that may change on UI updates.
 * We use multiple detection strategies with graceful fallback.
 */
class DeepSeekAdapter extends PlatformAdapter {
  // Known hash classes for user messages (add new ones as discovered)
  static USER_HASH_CLASSES = ['d29f3d7d', '_d29f3d7d'];

  getChatContainer() {
    return document.querySelector('.ds-virtual-list');
  }

  /**
   * Detect if a .ds-message element is a user message.
   * Strategy order: hash class → data attributes → layout/alignment → content heuristics
   */
  _isUserMessage(el) {
    // Strategy 1: Known hash classes
    for (const cls of DeepSeekAdapter.USER_HASH_CLASSES) {
      if (el.classList.contains(cls)) return true;
    }

    // Strategy 2: Check for data-* attributes that might indicate role
    if (el.dataset && (el.dataset.role === 'user' || el.dataset.author === 'user')) {
      return true;
    }

    // Strategy 3: User messages typically have right-aligned content or no .ds-markdown
    const hasMarkdown = el.querySelector('.ds-markdown');
    const hasThinkingLabel = el.querySelector('[class*="think"]');
    // User messages: no .ds-markdown AND no thinking block
    if (!hasMarkdown && !hasThinkingLabel) {
      return true;
    }

    return false;
  }

  getAIResponseElements() {
    return Array.from(document.querySelectorAll('.ds-message'))
      .filter(m => !this._isUserMessage(m))
      .map(m => m.querySelector('.ds-markdown'))
      .filter(Boolean);
  }

  getUserMessageElements() {
    return Array.from(document.querySelectorAll('.ds-message'))
      .filter(m => this._isUserMessage(m));
  }

  getCodeBlocks(el) {
    if (!el) return [];
    return Array.from(el.querySelectorAll('.md-code-block pre, pre code'));
  }

  getPlatformName() {
    return 'deepseek';
  }

  isStreaming(el) {
    return !!el.querySelector('[class*="cursor"]');
  }
}

if (typeof window !== 'undefined') window.DeepSeekAdapter = DeepSeekAdapter;
