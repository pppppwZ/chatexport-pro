/**
 * HtmlToMd — Convert an HTMLElement tree into a Markdown string.
 *
 * Handles:
 *   <a>            → [text](url)
 *   <strong>/<b>   → **text**
 *   <em>/<i>       → *text*
 *   <code>         → `code`
 *   <pre><code>    → fenced code block with optional language
 *   <p>            → paragraph (double newline)
 *   <h1>–<h6>     → # headers
 *   <ul>/<ol>/<li> → list items
 *   <table>        → markdown table
 *   <img>          → ![alt](src)
 *   <br>           → newline
 *
 * Exported as window.HtmlToMd with a single convert(element) method.
 */
const HtmlToMd = (() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /** Escape characters that have special meaning in Markdown. */
  function escapeMd(text) {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/\*/g, '\\*')
      .replace(/_/g, '\\_')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]')
      .replace(/`/g, '\\`');
  }

  /** Collapse 3+ consecutive newlines down to 2. */
  function collapseNewlines(text) {
    return text.replace(/\n{3,}/g, '\n\n');
  }

  /** Trim trailing spaces from every line (keeps intentional leading indent). */
  function trimTrailingSpaces(text) {
    return text.replace(/[ \t]+$/gm, '');
  }

  // ---------------------------------------------------------------------------
  // Node converters
  // ---------------------------------------------------------------------------

  /**
   * Convert a single DOM node to Markdown text.
   * @param {Node} node
   * @param {number} listDepth  - nesting level for indentation
   * @param {string} listType   - 'ul' | 'ol' | ''
   * @param {number} listIndex  - current ol counter (1-based)
   * @returns {string}
   */
  function convertNode(node, listDepth, listType, listIndex) {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeMd(node.textContent || '');
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const tag = node.tagName.toLowerCase();
    const children = () => convertChildren(node, listDepth, listType, listIndex);

    switch (tag) {
      // --- Inline formatting ------------------------------------------------
      case 'strong':
      case 'b':
        return '**' + children() + '**';

      case 'em':
      case 'i':
        return '*' + children() + '*';

      case 'del':
      case 's':
        return '~~' + children() + '~~';

      case 'code':
        // Standalone inline code (not inside <pre>)
        if (node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre') {
          return children();
        }
        return '`' + (node.textContent || '') + '`';

      case 'a': {
        const href = node.getAttribute('href') || '';
        const text = children();
        return '[' + text + '](' + href + ')';
      }

      case 'img': {
        const src = node.getAttribute('src') || '';
        const alt = node.getAttribute('alt') || '';
        return '![' + alt + '](' + src + ')';
      }

      case 'br':
        return '\n';

      // --- Headings ---------------------------------------------------------
      case 'h1': return '\n\n# ' + children() + '\n\n';
      case 'h2': return '\n\n## ' + children() + '\n\n';
      case 'h3': return '\n\n### ' + children() + '\n\n';
      case 'h4': return '\n\n#### ' + children() + '\n\n';
      case 'h5': return '\n\n##### ' + children() + '\n\n';
      case 'h6': return '\n\n###### ' + children() + '\n\n';

      // --- Paragraphs -------------------------------------------------------
      case 'p':
        return '\n\n' + children() + '\n\n';

      // --- Code blocks (fenced) ---------------------------------------------
      case 'pre': {
        // Handle <pre><code class="language-xxx"> or <pre><code>
        let lang = '';
        let codeEl = node.querySelector('code');
        let text = '';

        if (codeEl) {
          const cls = codeEl.getAttribute('class') || '';
          const langMatch = cls.match(/language-(\S+)/);
          if (langMatch) lang = langMatch[1];
          text = codeEl.textContent || '';
        } else {
          text = node.textContent || '';
        }

        return '\n\n```' + lang + '\n' + text + '\n```\n\n';
      }

      // --- Lists ------------------------------------------------------------
      case 'ul':
        return '\n' + convertChildren(node, listDepth + 1, 'ul', 1) + '\n';

      case 'ol':
        return '\n' + convertChildren(node, listDepth + 1, 'ol', 1) + '\n';

      case 'li': {
        const indent = '  '.repeat(listDepth);
        const prefix = listType === 'ol' ? (listIndex + '. ') : '- ';
        const content = convertChildren(node, listDepth, listType, 1).trim();
        return '\n' + indent + prefix + content;
      }

      // --- Tables -----------------------------------------------------------
      case 'table': {
        return '\n\n' + convertTable(node) + '\n\n';
      }

      // --- Block-level containers (div, section, article, etc.) --------------
      case 'div':
      case 'section':
      case 'article':
      case 'main':
      case 'header':
      case 'footer':
      case 'nav':
      case 'aside':
      case 'figure':
      case 'figcaption':
      case 'details':
      case 'summary':
      case 'blockquote':
        return '\n' + children() + '\n';

      // --- Catch-all --------------------------------------------------------
      default:
        return children();
    }
  }

  /**
   * Convert all child nodes of an element.
   * Tracks ordered-list item index per list depth.
   */
  function convertChildren(parent, listDepth, listType, listIndex) {
    let result = '';
    let olCounter = 1;

    for (const child of parent.childNodes) {
      if (child.nodeType !== Node.ELEMENT_NODE) {
        result += convertNode(child, listDepth, listType, olCounter);
        continue;
      }

      const childTag = child.tagName.toLowerCase();

      // Reset counter for each <ol>
      if (childTag === 'ol') {
        result += convertNode(child, listDepth, 'ol', 1);
        continue;
      }

      // Increment counter for each <li> inside an <ol>
      if (childTag === 'li' && listType === 'ol') {
        result += convertNode(child, listDepth, listType, olCounter);
        olCounter += 1;
        continue;
      }

      result += convertNode(child, listDepth, listType, listIndex);
    }

    return result;
  }

  // ---------------------------------------------------------------------------
  // Table converter
  // ---------------------------------------------------------------------------

  function convertTable(table) {
    const rows = Array.from(table.querySelectorAll('tr'));
    if (rows.length === 0) return '';

    const parsedRows = rows.map(row => {
      const cells = Array.from(row.querySelectorAll('th, td'));
      return cells.map(cell => (cell.textContent || '').trim().replace(/\|/g, '\\|'));
    });

    // Determine column widths for alignment
    const colCount = Math.max(...parsedRows.map(r => r.length));
    const widths = [];
    for (let c = 0; c < colCount; c++) {
      let maxW = 3; // minimum width "---"
      for (const row of parsedRows) {
        if (row[c]) maxW = Math.max(maxW, row[c].length);
      }
      widths.push(maxW);
    }

    function formatRow(cells) {
      const padded = [];
      for (let c = 0; c < colCount; c++) {
        const val = (cells[c] || '').padEnd(widths[c]);
        padded.push(val);
      }
      return '| ' + padded.join(' | ') + ' |';
    }

    function separatorRow() {
      return '| ' + widths.map(w => '-'.repeat(w)).join(' | ') + ' |';
    }

    // Detect header row: first row contains only <th> cells
    const hasHeader = rows[0] && rows[0].querySelectorAll('th').length > 0;

    let md = '';
    let startIdx = 0;

    if (hasHeader) {
      md += formatRow(parsedRows[0]) + '\n';
      md += separatorRow() + '\n';
      startIdx = 1;
    }

    for (let i = startIdx; i < parsedRows.length; i++) {
      md += formatRow(parsedRows[i]) + '\n';
    }

    return md.trimEnd();
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {
    /**
     * Convert an HTMLElement to a Markdown string.
     * @param {HTMLElement} element
     * @returns {string}
     */
    convert(element) {
      if (!element) return '';
      const raw = convertNode(element, 0, '', 1);
      return collapseNewlines(trimTrailingSpaces(raw)).trim();
    }
  };
})();

if (typeof window !== 'undefined') window.HtmlToMd = HtmlToMd;
