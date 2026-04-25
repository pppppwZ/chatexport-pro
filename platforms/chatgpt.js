/**
 * ChatGPTAdapter — Platform adapter for chatgpt.com.
 *
 * DOM structure:
 *   - Chat container  : element with class containing "react-scroll-to-bottom"
 *   - AI messages     : [data-message-author-role="assistant"]
 *   - Code blocks     : pre code
 *   - Streaming check : [data-testid="stop-button"] presence
 */
class ChatGPTAdapter extends PlatformAdapter {
  getChatContainer() {
    return document.querySelector('[class*="react-scroll-to-bottom"]') || document.body;
  }

  getAIResponseElements() {
    return document.querySelectorAll('[data-message-author-role="assistant"]');
  }

  getUserMessageElements() {
    return document.querySelectorAll('[data-message-author-role="user"]');
  }

  getCodeBlocks(el) {
    return el ? Array.from(el.querySelectorAll('pre code')) : [];
  }

  getPlatformName() {
    return 'chatgpt';
  }

  isStreaming(el) {
    return !!document.querySelector('[data-testid="stop-button"]');
  }
}

if (typeof window !== 'undefined') window.ChatGPTAdapter = ChatGPTAdapter;
