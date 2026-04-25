/**
 * ClaudeAdapter — Platform adapter for claude.ai.
 *
 * DOM structure:
 *   - Chat container  : element with class containing "thread-content"
 *   - AI messages     : [data-is-streaming] elements
 *   - Code blocks     : pre code or .code-block code
 *   - Streaming check : data-is-streaming attribute value
 */
class ClaudeAdapter extends PlatformAdapter {
  getChatContainer() {
    return document.querySelector('[class*="thread-content"]') || document.body;
  }

  getAIResponseElements() {
    return document.querySelectorAll('[data-is-streaming]');
  }

  getUserMessageElements() {
    // Claude user messages: try multiple selectors for robustness
    const els = document.querySelectorAll('[data-testid="human-message"], .human-message');
    return els.length > 0 ? els : document.querySelectorAll('[data-message-author-role="user"]');
  }

  getCodeBlocks(el) {
    return el ? Array.from(el.querySelectorAll('pre code, .code-block code')) : [];
  }

  getPlatformName() {
    return 'claude';
  }

  isStreaming(el) {
    return el.getAttribute('data-is-streaming') === 'true';
  }
}

if (typeof window !== 'undefined') window.ClaudeAdapter = ClaudeAdapter;
