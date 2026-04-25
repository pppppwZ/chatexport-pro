/**
 * ChatExport Pro — Content Script (Main Panel).
 *
 * Renders a floating 5-tab panel:
 *   Export | Search | Stats | Bookmarks | Settings
 *
 * Uses: PlatformAdapter, HtmlToMd, Exporter, Search, Stats, Bookmarks, I18n
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  let platform = null;
  let messages = [];
  let selectedIndices = new Set();
  let bookmarkedIndices = new Set();
  let settings = {
    includeThinking: false,
    includeCode: true,
    defaultFormat: 'md',
    theme: 'auto',
    locale: '',
  };
  let currentTab = 'export';
  let isPanelVisible = false;
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };

  const t = (key, params) => I18n.t(key, params);

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------

  function init() {
    platform = detectPlatform();
    if (!platform) return;

    loadSettings();
    initLocale();
    createToggle();
    createPanel();
    applyTheme();
    injectStyles();
    observeDOM();
  }

  function initLocale() {
    if (settings.locale && settings.locale !== 'auto') {
      I18n.setLocale(settings.locale);
    } else {
      I18n.setLocale(I18n.detectLocale());
    }
  }

  function detectPlatform() {
    const host = location.hostname;
    const map = {
      'chat.deepseek.com': DeepSeekAdapter,
      'chatgpt.com': ChatGPTAdapter,
      'claude.ai': ClaudeAdapter,
    };

    for (const [domain, Adapter] of Object.entries(map)) {
      if (host.endsWith(domain)) {
        return new Adapter();
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Theme
  // ---------------------------------------------------------------------------

  function resolveTheme() {
    if (settings.theme === 'light') return 'light';
    if (settings.theme === 'dark') return 'dark';
    // auto
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme() {
    const theme = resolveTheme();
    const panel = document.getElementById('cep-panel');
    const toggle = document.getElementById('cep-toggle-btn');

    if (panel) {
      panel.classList.toggle('cep-theme-light', theme === 'light');
    }
    if (toggle) {
      toggle.classList.toggle('cep-theme-light', theme === 'light');
    }
  }

  // ---------------------------------------------------------------------------
  // Toggle Button
  // ---------------------------------------------------------------------------

  function createToggle() {
    if (document.getElementById('cep-toggle-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'cep-toggle-btn';
    btn.className = 'cep-visible';
    btn.innerHTML = '&#x2913;';
    btn.title = 'ChatExport Pro';
    btn.addEventListener('click', () => {
      isPanelVisible = !isPanelVisible;
      const panel = document.getElementById('cep-panel');
      if (panel) {
        panel.classList.toggle('cep-hidden', !isPanelVisible);
      }
    });
    document.body.appendChild(btn);
  }

  // ---------------------------------------------------------------------------
  // Panel DOM
  // ---------------------------------------------------------------------------

  function createPanel() {
    if (document.getElementById('cep-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'cep-panel';
    panel.classList.add('cep-hidden');
    panel.innerHTML = buildPanelHTML();

    document.body.appendChild(panel);
    bindPanelEvents(panel);
    initDrag(panel);
  }

  function buildPanelHTML() {
    const locales = I18n.getAvailableLocales();
    const localeOptions = locales.map(l =>
      `<option value="${l.code}"${(settings.locale === l.code || (!settings.locale && l.code === I18n.getLocale())) ? ' selected' : ''}>${l.name}</option>`
    ).join('');

    return `
      <div class="cep-panel-header">
        <div class="cep-title"><span class="cep-dot"></span>${t('app.title')}</div>
        <div class="cep-actions">
          <button class="cep-btn cep-collapse-btn" title="Collapse">&#x2014;</button>
          <button class="cep-btn cep-close-btn" title="Close">&#x2715;</button>
        </div>
      </div>
      <div class="cep-panel-tabs">
        <div class="cep-tab active" data-tab="export">${t('tab.export')}</div>
        <div class="cep-tab" data-tab="search">${t('tab.search')}</div>
        <div class="cep-tab" data-tab="stats">${t('tab.stats')}</div>
        <div class="cep-tab" data-tab="bookmarks">${t('tab.bookmarks')}<span class="cep-tab-badge" id="cep-bm-count">0</span></div>
        <div class="cep-tab" data-tab="settings">${t('tab.settings')}</div>
      </div>
      <div class="cep-panel-body">
        <div class="cep-tab-content active" id="cep-tab-export">
          <div class="cep-export-toolbar">
            <button class="cep-load-btn" id="cep-load-all">${t('export.loadAll')}</button>
            <label class="cep-toggle-label">
              <input type="checkbox" id="cep-include-thinking" />
              <span>${t('export.includeThinking')}</span>
            </label>
          </div>
          <div class="cep-export-select-bar" id="cep-select-bar">
            <label class="cep-toggle-label">
              <input type="checkbox" id="cep-select-all" />
              <span>${t('export.selectall')}</span>
            </label>
            <span class="cep-msg-count" id="cep-msg-count">${t('export.selected', { count: 0, total: 0 })}</span>
          </div>
          <div class="cep-export-list" id="cep-export-list"></div>
          <div class="cep-export-actions" id="cep-export-actions">
            <button class="cep-export-btn cep-md-btn" data-format="md">.md</button>
            <button class="cep-export-btn cep-json-btn" data-format="json">.json</button>
            <button class="cep-export-btn cep-txt-btn" data-format="txt">.txt</button>
            <button class="cep-export-btn cep-pdf-btn" data-format="pdf">.pdf</button>
          </div>
        </div>

        <div class="cep-tab-content" id="cep-tab-search">
          <div class="cep-search-bar">
            <input type="text" id="cep-search-input" placeholder="${t('search.placeholder')}" />
            <select id="cep-role-filter">
              <option value="all">${t('search.all')}</option>
              <option value="user">${t('search.user')}</option>
              <option value="assistant">${t('search.ai')}</option>
            </select>
          </div>
          <div class="cep-search-results" id="cep-search-results">
            <div class="cep-empty">${t('search.empty')}</div>
          </div>
        </div>

        <div class="cep-tab-content" id="cep-tab-stats">
          <div class="cep-stats-grid" id="cep-stats-grid">
            <div class="cep-empty">${t('stats.empty')}</div>
          </div>
        </div>

        <div class="cep-tab-content" id="cep-tab-bookmarks">
          <div class="cep-bookmarks-list" id="cep-bookmarks-list">
            <div class="cep-empty">${t('bookmarks.empty')}</div>
          </div>
          <div class="cep-bookmarks-actions">
            <button class="cep-export-btn cep-bm-export" id="cep-bm-export">${t('bookmarks.export')}</button>
          </div>
        </div>

        <div class="cep-tab-content" id="cep-tab-settings">
          <div class="cep-settings-group">
            <label class="cep-setting-row">
              <span>${t('settings.thinking')}</span>
              <input type="checkbox" id="cep-set-thinking" />
            </label>
            <label class="cep-setting-row">
              <span>${t('settings.code')}</span>
              <input type="checkbox" id="cep-set-code" />
            </label>
            <div class="cep-setting-row">
              <span>${t('settings.format')}</span>
              <select id="cep-set-format">
                <option value="md">${t('format.md')}</option>
                <option value="json">${t('format.json')}</option>
                <option value="txt">${t('format.txt')}</option>
                <option value="pdf">${t('format.pdf')}</option>
              </select>
            </div>
            <div class="cep-setting-row">
              <span>${t('settings.theme')}</span>
              <select id="cep-set-theme">
                <option value="auto">${t('settings.theme.auto')}</option>
                <option value="dark">${t('settings.theme.dark')}</option>
                <option value="light">${t('settings.theme.light')}</option>
              </select>
            </div>
            <div class="cep-setting-row">
              <span>${t('settings.language')}</span>
              <select id="cep-set-locale">
                <option value="auto">Auto</option>
                ${localeOptions}
              </select>
            </div>
          </div>
        </div>
      </div>
      <div class="cep-panel-footer">
        <span class="cep-footer-info" id="cep-footer-info">ChatExport Pro v1.0</span>
        <button class="cep-refresh-btn" id="cep-refresh">${t('footer.refresh')}</button>
      </div>
    `;
  }

  // Rebuild the entire panel with new locale
  function rebuildPanel() {
    const oldPanel = document.getElementById('cep-panel');
    if (oldPanel) oldPanel.remove();

    createPanel();
    applyTheme();
    if (isPanelVisible) {
      document.getElementById('cep-panel').classList.remove('cep-hidden');
    }
    if (messages.length > 0) {
      refreshExportList();
    }
    updateFooter();
  }

  // ---------------------------------------------------------------------------
  // Panel Events
  // ---------------------------------------------------------------------------

  function bindPanelEvents(panel) {
    // Collapse
    panel.querySelector('.cep-collapse-btn').addEventListener('click', () => {
      panel.classList.toggle('cep-collapsed');
    });

    // Close
    panel.querySelector('.cep-close-btn').addEventListener('click', () => {
      panel.classList.add('cep-hidden');
      isPanelVisible = false;
    });

    // Tabs
    panel.querySelectorAll('.cep-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        if (target === currentTab) return;
        currentTab = target;
        panel.querySelectorAll('.cep-tab').forEach(t => t.classList.remove('active'));
        panel.querySelectorAll('.cep-tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('cep-tab-' + target).classList.add('active');

        if (target === 'export') refreshExportList();
        if (target === 'stats') renderStats();
        if (target === 'bookmarks') renderBookmarks();
        if (target === 'settings') syncSettingsUI();
      });
    });

    // Load All
    panel.querySelector('#cep-load-all').addEventListener('click', handleLoadAll);

    // Select all
    panel.querySelector('#cep-select-all').addEventListener('change', (e) => {
      if (e.target.checked) {
        messages.forEach(m => selectedIndices.add(m.index));
      } else {
        selectedIndices.clear();
      }
      refreshExportList();
    });

    // Include thinking
    panel.querySelector('#cep-include-thinking').addEventListener('change', (e) => {
      settings.includeThinking = e.target.checked;
    });

    // Export buttons
    panel.querySelectorAll('.cep-export-actions .cep-export-btn').forEach(btn => {
      btn.addEventListener('click', () => handleExport(btn.dataset.format));
    });

    // Search
    const searchInput = panel.querySelector('#cep-search-input');
    let searchTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => handleSearch(), 250);
    });
    panel.querySelector('#cep-role-filter').addEventListener('change', () => handleSearch());

    // Bookmark export
    panel.querySelector('#cep-bm-export').addEventListener('click', handleExportBookmarks);

    // Settings: thinking
    panel.querySelector('#cep-set-thinking').addEventListener('change', (e) => {
      settings.includeThinking = e.target.checked;
      saveSettings();
    });
    // Settings: code
    panel.querySelector('#cep-set-code').addEventListener('change', (e) => {
      settings.includeCode = e.target.checked;
      saveSettings();
    });
    // Settings: format
    panel.querySelector('#cep-set-format').addEventListener('change', (e) => {
      settings.defaultFormat = e.target.value;
      saveSettings();
    });
    // Settings: theme
    panel.querySelector('#cep-set-theme').addEventListener('change', (e) => {
      settings.theme = e.target.value;
      applyTheme();
      saveSettings();
    });
    // Settings: locale
    panel.querySelector('#cep-set-locale').addEventListener('change', (e) => {
      const val = e.target.value;
      settings.locale = val;
      if (val && val !== 'auto') {
        I18n.setLocale(val);
      } else {
        I18n.setLocale(I18n.detectLocale());
      }
      saveSettings();
      rebuildPanel();
    });

    // Refresh
    panel.querySelector('#cep-refresh').addEventListener('click', () => {
      messages = Exporter.collectMessages(platform);
      selectedIndices.clear();
      refreshExportList();
      updateFooter();
    });
  }

  // ---------------------------------------------------------------------------
  // Drag
  // ---------------------------------------------------------------------------

  function initDrag(panel) {
    const header = panel.querySelector('.cep-panel-header');

    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('.cep-btn')) return;
      isDragging = true;
      dragOffset.x = e.clientX - panel.offsetLeft;
      dragOffset.y = e.clientY - panel.offsetTop;
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      panel.style.left = (e.clientX - dragOffset.x) + 'px';
      panel.style.top = (e.clientY - dragOffset.y) + 'px';
      panel.style.right = 'auto';
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }

  // ---------------------------------------------------------------------------
  // Export Tab
  // ---------------------------------------------------------------------------

  async function handleLoadAll() {
    const btn = document.getElementById('cep-load-all');
    btn.textContent = t('export.loading', { pct: 0 });
    btn.disabled = true;

    try {
      await Exporter.loadAllMessages(platform, (pct) => {
        btn.textContent = t('export.loading', { pct });
      });

      messages = Exporter.collectMessages(platform);
      selectedIndices.clear();
      messages.forEach(m => selectedIndices.add(m.index));
      document.getElementById('cep-select-all').checked = true;
      refreshExportList();
      updateFooter();
      btn.textContent = t('export.done');
      setTimeout(() => {
        btn.textContent = t('export.loadAll');
        btn.disabled = false;
      }, 1500);
    } catch (err) {
      btn.textContent = t('export.loadAll');
      btn.disabled = false;
    }
  }

  function refreshExportList() {
    const container = document.getElementById('cep-export-list');
    if (!container) return;

    if (messages.length === 0) {
      container.innerHTML = `<div class="cep-empty">${t('export.empty')}</div>`;
      updateMsgCount();
      return;
    }

    container.innerHTML = '';
    for (const msg of messages) {
      const item = document.createElement('div');
      item.className = 'cep-export-msg';
      item.dataset.index = msg.index;

      const checked = selectedIndices.has(msg.index) ? 'checked' : '';
      const roleClass = msg.role === 'user' ? 'user' : 'ai';
      const roleLabel = msg.role === 'user' ? t('role.user') : t('role.ai');
      const preview = truncate(msg.content, 80);
      const isBookmarked = bookmarkedIndices.has(msg.index);

      item.innerHTML = `
        <input type="checkbox" class="cep-msg-check" data-index="${msg.index}" ${checked} />
        <div class="cep-export-msg-info">
          <span class="cep-export-msg-role ${roleClass}">${roleLabel}</span>
          <span class="cep-export-msg-preview">${escapeHtml(preview)}</span>
        </div>
        <button class="cep-bm-star ${isBookmarked ? 'bookmarked' : ''}" data-index="${msg.index}" title="Bookmark">&#x2605;</button>
      `;

      item.querySelector('.cep-msg-check').addEventListener('change', (e) => {
        if (e.target.checked) {
          selectedIndices.add(msg.index);
        } else {
          selectedIndices.delete(msg.index);
        }
        updateMsgCount();
        updateSelectAllState();
      });

      item.querySelector('.cep-bm-star').addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.index);
        toggleBookmark(idx);
        e.currentTarget.classList.toggle('bookmarked');
      });

      container.appendChild(item);
    }

    updateMsgCount();
  }

  function updateMsgCount() {
    const el = document.getElementById('cep-msg-count');
    if (el) {
      el.textContent = t('export.selected', { count: selectedIndices.size, total: messages.length });
    }
  }

  function updateSelectAllState() {
    const cb = document.getElementById('cep-select-all');
    if (cb) {
      cb.checked = messages.length > 0 && selectedIndices.size === messages.length;
    }
  }

  // ---------------------------------------------------------------------------
  // Export Handler
  // ---------------------------------------------------------------------------

  function handleExport(format) {
    const selected = messages.filter(m => selectedIndices.has(m.index));
    if (selected.length === 0) return;

    const opts = {
      includeThinking: settings.includeThinking,
      includeCode: settings.includeCode,
    };

    const timestamp = new Date().toISOString().slice(0, 10);
    const platformName = platform.getPlatformName();

    switch (format) {
      case 'md': {
        const content = Exporter.exportMarkdown(selected, opts);
        Exporter.downloadFile(content, `chat-${platformName}-${timestamp}.md`, 'text/markdown');
        break;
      }
      case 'json': {
        const content = Exporter.exportJSON(selected, opts);
        Exporter.downloadFile(content, `chat-${platformName}-${timestamp}.json`, 'application/json');
        break;
      }
      case 'txt': {
        const content = Exporter.exportText(selected, opts);
        Exporter.downloadFile(content, `chat-${platformName}-${timestamp}.txt`, 'text/plain');
        break;
      }
      case 'pdf': {
        exportPDF(selected, opts);
        break;
      }
    }
  }

  function exportPDF(selected, opts) {
    const html = buildPrintHTML(selected, opts);
    // Use a hidden iframe instead of window.open to avoid popup blockers
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;left:-9999px;width:800px;height:600px;border:none;';
    document.body.appendChild(iframe);
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (e) {
        // Fallback: if iframe print fails, try window.open as last resort
        const printWin = window.open('', '_blank');
        if (printWin) {
          printWin.document.write(html);
          printWin.document.close();
          printWin.onload = () => setTimeout(() => printWin.print(), 300);
        }
      }
      // Clean up iframe after a delay
      setTimeout(() => {
        try { document.body.removeChild(iframe); } catch (_) {}
      }, 5000);
    }, 500);
  }

  function buildPrintHTML(selected, opts) {
    let body = '';
    for (const msg of selected) {
      const label = msg.role === 'user' ? t('role.user') : t('role.ai');
      const bg = msg.role === 'user' ? '#f0f4f8' : '#fff';

      body += `<div style="margin-bottom:16px;padding:12px 16px;background:${bg};border-radius:6px;border-left:3px solid ${msg.role === 'user' ? '#4a90d9' : '#2d8659'}">`;
      body += `<div style="font-weight:600;font-size:12px;color:#666;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.05em">${label}</div>`;

      if (opts.includeThinking && msg.thinking) {
        body += `<details style="margin-bottom:8px"><summary style="cursor:pointer;color:#888;font-size:12px">${t('pdf.thinking')}</summary>`;
        body += `<pre style="white-space:pre-wrap;font-size:12px;color:#666;background:#fafafa;padding:8px;border-radius:4px">${escapeHtml(msg.thinking)}</pre>`;
        body += `</details>`;
      }

      body += `<div style="white-space:pre-wrap;font-size:13px;line-height:1.6">${escapeHtml(msg.content)}</div>`;
      body += `</div>`;
    }

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${t('pdf.title')}</title>
<style>body{font-family:-apple-system,system-ui,sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#333}
h1{font-size:18px;color:#555;border-bottom:1px solid #eee;padding-bottom:8px}</style></head>
<body><h1>${t('pdf.title')} &mdash; ${escapeHtml(platform.getPlatformName())}</h1>${body}
<script>window.onafterprint=()=>window.close()<\/script></body></html>`;
  }

  // ---------------------------------------------------------------------------
  // Search Tab
  // ---------------------------------------------------------------------------

  function handleSearch() {
    const query = document.getElementById('cep-search-input').value;
    const role = document.getElementById('cep-role-filter').value;
    const container = document.getElementById('cep-search-results');

    if (messages.length === 0) {
      container.innerHTML = `<div class="cep-empty">${t('search.loadFirst')}</div>`;
      return;
    }

    const results = Search.filterMessages(messages, query, { role });

    if (results.length === 0) {
      container.innerHTML = `<div class="cep-empty">${t('search.noResults')}</div>`;
      return;
    }

    container.innerHTML = '';
    for (const msg of results) {
      const item = document.createElement('div');
      item.className = 'cep-search-result';

      const roleClass = msg.role === 'user' ? 'user' : 'ai';
      const roleLabel = msg.role === 'user' ? t('role.user') : t('role.ai');
      const content = query ? Search.highlightText(escapeHtml(msg.content), query) : escapeHtml(truncate(msg.content, 200));

      item.innerHTML = `
        <span class="cep-export-msg-role ${roleClass}">${roleLabel}</span>
        <div class="cep-search-result-text">${content}</div>
      `;
      container.appendChild(item);
    }
  }

  // ---------------------------------------------------------------------------
  // Stats Tab
  // ---------------------------------------------------------------------------

  function renderStats() {
    const container = document.getElementById('cep-stats-grid');
    if (messages.length === 0) {
      container.innerHTML = `<div class="cep-empty">${t('stats.empty')}</div>`;
      return;
    }

    const s = Stats.computeStats(messages);
    const total = s.userChars + s.assistantChars || 1;

    container.innerHTML = `
      <div class="cep-stat-card">
        <div class="cep-stat-value">${s.totalRounds}</div>
        <div class="cep-stat-label">${t('stats.rounds')}</div>
      </div>
      <div class="cep-stat-card">
        <div class="cep-stat-value">${formatNumber(s.totalChars)}</div>
        <div class="cep-stat-label">${t('stats.totalChars')}</div>
      </div>
      <div class="cep-stat-card">
        <div class="cep-stat-value">${formatNumber(s.codeBlockCount)}</div>
        <div class="cep-stat-label">${t('stats.codeBlocks')}</div>
      </div>
      <div class="cep-stat-card">
        <div class="cep-stat-value">${formatNumber(s.thinkingChars)}</div>
        <div class="cep-stat-label">${t('stats.thinkingChars')}</div>
      </div>
      <div class="cep-bar-section">
        <div class="cep-bar-label">${t('stats.userChars')} ${formatNumber(s.userChars)} ${t('stats.chars')}</div>
        <div class="cep-bar-track">
          <div class="cep-bar-fill cep-bar-user" style="width:${(s.userChars / total * 100).toFixed(1)}%"></div>
        </div>
      </div>
      <div class="cep-bar-section">
        <div class="cep-bar-label">${t('stats.aiChars')} ${formatNumber(s.assistantChars)} ${t('stats.chars')}</div>
        <div class="cep-bar-track">
          <div class="cep-bar-fill cep-bar-ai" style="width:${(s.assistantChars / total * 100).toFixed(1)}%"></div>
        </div>
      </div>
      ${s.languages.length > 0 ? `
        <div class="cep-lang-section">
          <div class="cep-stat-label">${t('stats.languages')}</div>
          <div class="cep-lang-tags">
            ${s.languages.map(l => `<span class="cep-lang-tag">${escapeHtml(l)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  // ---------------------------------------------------------------------------
  // Bookmarks Tab
  // ---------------------------------------------------------------------------

  async function renderBookmarks() {
    const container = document.getElementById('cep-bookmarks-list');
    const countBadge = document.getElementById('cep-bm-count');

    try {
      const all = await Bookmarks.getAllBookmarks();
      const url = location.href;
      const sessionBm = all[url];

      if (!sessionBm || sessionBm.messages.length === 0) {
        container.innerHTML = `<div class="cep-empty">${t('bookmarks.empty')}</div>`;
        if (countBadge) countBadge.textContent = '0';
        bookmarkedIndices.clear();
        return;
      }

      bookmarkedIndices = new Set(sessionBm.messages.map(m => m.index));

      container.innerHTML = '';
      for (const bm of sessionBm.messages) {
        const msg = messages.find(m => m.index === bm.index);
        const preview = msg ? truncate(msg.content, 60) : 'Message #' + bm.index;
        const tags = (bm.tags || []).map(t => `<span class="cep-bm-tag">${escapeHtml(t)}</span>`).join('');

        const item = document.createElement('div');
        item.className = 'cep-bm-entry';
        item.innerHTML = `
          <div class="cep-bm-header">
            <span class="cep-bm-idx">#${bm.index}</span>
            ${bm.label ? `<span class="cep-bm-label">${escapeHtml(bm.label)}</span>` : ''}
            <button class="cep-bm-remove" data-index="${bm.index}" title="Remove">&times;</button>
          </div>
          <div class="cep-bm-preview">${escapeHtml(preview)}</div>
          ${tags ? `<div class="cep-bm-tags">${tags}</div>` : ''}
        `;

        item.querySelector('.cep-bm-remove').addEventListener('click', async (e) => {
          const idx = parseInt(e.currentTarget.dataset.index);
          await Bookmarks.removeBookmark(location.href, idx);
          bookmarkedIndices.delete(idx);
          renderBookmarks();
        });

        container.appendChild(item);
      }

      if (countBadge) {
        countBadge.textContent = String(sessionBm.messages.length);
        countBadge.classList.toggle('has-items', sessionBm.messages.length > 0);
      }
    } catch (err) {
      container.innerHTML = `<div class="cep-empty">${t('bookmarks.empty')}</div>`;
    }
  }

  async function toggleBookmark(msgIndex) {
    if (bookmarkedIndices.has(msgIndex)) {
      await Bookmarks.removeBookmark(location.href, msgIndex);
      bookmarkedIndices.delete(msgIndex);
    } else {
      await Bookmarks.addBookmark(location.href, msgIndex, '', []);
      bookmarkedIndices.add(msgIndex);
    }
    updateBookmarkBadge();
  }

  async function updateBookmarkBadge() {
    const badge = document.getElementById('cep-bm-count');
    if (badge) {
      badge.textContent = String(bookmarkedIndices.size);
      badge.classList.toggle('has-items', bookmarkedIndices.size > 0);
    }
  }

  async function handleExportBookmarks() {
    const all = await Bookmarks.getAllBookmarks();
    if (Object.keys(all).length === 0) return;
    const md = Bookmarks.exportBookmarks(all);
    Exporter.downloadFile(md, 'chatexport-bookmarks.md', 'text/markdown');
  }

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  function syncSettingsUI() {
    const setThinking = document.getElementById('cep-set-thinking');
    const setCode = document.getElementById('cep-set-code');
    const setFormat = document.getElementById('cep-set-format');
    const setTheme = document.getElementById('cep-set-theme');
    const setLocale = document.getElementById('cep-set-locale');
    const incThinking = document.getElementById('cep-include-thinking');

    if (setThinking) setThinking.checked = settings.includeThinking;
    if (setCode) setCode.checked = settings.includeCode;
    if (setFormat) setFormat.value = settings.defaultFormat;
    if (setTheme) setTheme.value = settings.theme;
    if (setLocale) setLocale.value = settings.locale || 'auto';
    if (incThinking) incThinking.checked = settings.includeThinking;
  }

  function loadSettings() {
    // Try chrome.storage first (persists across page loads)
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get('cep-settings', (result) => {
        if (result['cep-settings']) {
          settings = { ...settings, ...result['cep-settings'] };
          syncSettingsUI();
        }
      });
    } else {
      // Fallback to localStorage
      try {
        const raw = localStorage.getItem('cep-settings');
        if (raw) {
          const saved = JSON.parse(raw);
          settings = { ...settings, ...saved };
        }
      } catch (_) { /* ignore */ }
    }
  }

  function saveSettings() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ 'cep-settings': settings });
    } else {
      try {
        localStorage.setItem('cep-settings', JSON.stringify(settings));
      } catch (_) { /* ignore */ }
    }
  }

  // ---------------------------------------------------------------------------
  // DOM Observer
  // ---------------------------------------------------------------------------

  function observeDOM() {
    const container = platform.getChatContainer();
    if (!container) return;

    const observer = new MutationObserver(() => {
      updateFooter();
    });

    observer.observe(container, { childList: true, subtree: true });

    // Also watch system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (settings.theme === 'auto') applyTheme();
    });
  }

  // ---------------------------------------------------------------------------
  // Footer
  // ---------------------------------------------------------------------------

  function updateFooter() {
    const el = document.getElementById('cep-footer-info');
    if (!el) return;

    if (messages.length === 0) {
      messages = Exporter.collectMessages(platform);
    }

    const name = platform.getPlatformName();
    el.textContent = `${name} · ${messages.length} ${t('export.messages', { count: messages.length })}`;
  }

  // ---------------------------------------------------------------------------
  // Style Injection
  // ---------------------------------------------------------------------------

  function injectStyles() {
    if (document.getElementById('cep-inline-styles')) return;
    const style = document.createElement('style');
    style.id = 'cep-inline-styles';
    style.textContent = `
      mark { background: oklch(0.78 0.16 75 / 0.3); color: inherit; border-radius: 2px; padding: 0 1px; }
    `;
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function truncate(str, len) {
    if (!str) return '';
    const flat = str.replace(/\n/g, ' ').trim();
    return flat.length > len ? flat.slice(0, len) + '...' : flat;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function formatNumber(n) {
    if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  }

  // ---------------------------------------------------------------------------
  // Message Listener (from popup)
  // ---------------------------------------------------------------------------

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'togglePanel') {
      isPanelVisible = !isPanelVisible;
      const panel = document.getElementById('cep-panel');
      if (panel) panel.classList.toggle('cep-hidden', !isPanelVisible);
      sendResponse({ ok: true });
    }

    if (msg.action === 'quickExport') {
      handleQuickExport(msg.format);
      sendResponse({ ok: true });
    }
  });

  async function handleQuickExport(format) {
    if (!document.getElementById('cep-panel')) init();

    if (messages.length === 0) {
      await Exporter.loadAllMessages(platform);
      messages = Exporter.collectMessages(platform);
    }

    selectedIndices.clear();
    messages.forEach(m => selectedIndices.add(m.index));
    handleExport(format || 'md');
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 500));
  } else {
    setTimeout(init, 500);
  }
})();
