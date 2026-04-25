/**
 * PlatformAdapter — Abstract base class for chat platform DOM adapters.
 *
 * Each subclass must override every method that throws.
 * Instances are used by the Exporter, Search, and Stats modules
 * to extract messages from a supported chat platform page.
 */
class PlatformAdapter {
  /**
   * Return the DOM element that contains the entire chat thread.
   * @returns {HTMLElement|null}
   */
  getChatContainer() {
    throw new Error('not implemented');
  }

  /**
   * Return a collection (NodeList|Array) of DOM elements that
   * represent individual AI responses.
   * @returns {Array<HTMLElement>|NodeList}
   */
  getAIResponseElements() {
    throw new Error('not implemented');
  }

  /**
   * Given an AI response element, extract its code-block elements.
   * @param {HTMLElement} el
   * @returns {Array<HTMLElement>}
   */
  getCodeBlocks(el) {
    throw new Error('not implemented');
  }

  /**
   * Return a short, lowercase platform identifier used in filenames
   * and UI labels.
   * @returns {string}
   */
  getPlatformName() {
    throw new Error('not implemented');
  }

  /**
   * Return true when the given element (or the page) indicates
   * the AI is still streaming its response.
   * @param {HTMLElement} el
   * @returns {boolean}
   */
  isStreaming(el) {
    return false;
  }
}

if (typeof window !== 'undefined') window.PlatformAdapter = PlatformAdapter;
