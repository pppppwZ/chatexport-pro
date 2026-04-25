/**
 * ChatExport Pro — Popup Script.
 *
 * Detects the current tab's platform and offers quick actions.
 * Supports light/dark theme and i18n.
 */
(() => {
  'use strict';

  const PLATFORMS = [
    { pattern: 'chat.deepseek.com', name: 'DeepSeek' },
    { pattern: 'chatgpt.com', name: 'ChatGPT' },
    { pattern: 'claude.ai', name: 'Claude' },
  ];

  // Minimal i18n for popup (same keys as lib/i18n.js)
  const MESSAGES = {
    'en': {
      'popup.subtitle': 'Export AI chat history with formatting preserved',
      'popup.platform': 'Platform',
      'popup.detecting': 'Detecting...',
      'popup.detected': '{{name}} detected',
      'popup.unsupported': 'Not a supported platform',
      'popup.openPanel': 'Open Export Panel',
      'popup.quickExport': 'Quick Export Markdown',
    },
    'zh-CN': {
      'popup.subtitle': '导出 AI 聊天记录，保留原始格式',
      'popup.platform': '平台',
      'popup.detecting': '检测中...',
      'popup.detected': '已检测到 {{name}}',
      'popup.unsupported': '当前页面不受支持',
      'popup.openPanel': '打开导出面板',
      'popup.quickExport': '快速导出 Markdown',
    },
    'zh-TW': {
      'popup.subtitle': '匯出 AI 聊天紀錄，保留原始格式',
      'popup.platform': '平台',
      'popup.detecting': '偵測中...',
      'popup.detected': '已偵測到 {{name}}',
      'popup.unsupported': '目前頁面不受支援',
      'popup.openPanel': '開啟匯出面板',
      'popup.quickExport': '快速匯出 Markdown',
    },
    'ja': {
      'popup.subtitle': 'AIチャット履歴をフォーマット保持してエクスポート',
      'popup.platform': 'プラットフォーム',
      'popup.detecting': '検出中...',
      'popup.detected': '{{name}} を検出',
      'popup.unsupported': '未対応のページ',
      'popup.openPanel': 'パネルを開く',
      'popup.quickExport': 'Markdownでエクスポート',
    },
    'ko': {
      'popup.subtitle': 'AI 채팅 기록을 형식 유지하여 내보내기',
      'popup.platform': '플랫폼',
      'popup.detecting': '감지 중...',
      'popup.detected': '{{name}} 감지됨',
      'popup.unsupported': '지원되지 않는 페이지',
      'popup.openPanel': '패널 열기',
      'popup.quickExport': 'Markdown 빠른 내보내기',
    },
  };

  function detectLocale() {
    const nav = navigator || {};
    const langs = nav.languages || [nav.language || 'en'];
    for (const lang of langs) {
      if (MESSAGES[lang]) return lang;
      const base = lang.split('-')[0];
      if (MESSAGES[base]) return base;
      if (lang.startsWith('zh')) {
        return lang.includes('Hant') || lang.includes('TW') || lang.includes('HK') ? 'zh-TW' : 'zh-CN';
      }
    }
    return 'en';
  }

  function t(key, params) {
    const locale = detectLocale();
    const dict = MESSAGES[locale] || MESSAGES['en'];
    let str = dict[key] || MESSAGES['en'][key] || key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replace(new RegExp('\\{\\{' + k + '\\}\\}', 'g'), String(v));
      }
    }
    return str;
  }

  // Apply theme
  function applyTheme() {
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    document.body.classList.toggle('cep-theme-light', prefersLight);
  }

  // Apply i18n
  function applyI18n() {
    const subtitle = document.getElementById('popup-subtitle');
    const platformLabel = document.getElementById('popup-platform-label');
    const openPanel = document.getElementById('popup-open-panel');
    const quickExport = document.getElementById('popup-export-md');

    if (subtitle) subtitle.textContent = t('popup.subtitle');
    if (platformLabel) platformLabel.textContent = t('popup.platform');
    if (openPanel) openPanel.textContent = t('popup.openPanel');
    if (quickExport) quickExport.textContent = t('popup.quickExport');
  }

  // Init
  applyTheme();
  applyI18n();

  const platformEl = document.getElementById('popup-platform');
  const dotEl = document.getElementById('popup-dot');
  const openPanelBtn = document.getElementById('popup-open-panel');
  const exportMdBtn = document.getElementById('popup-export-md');

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url) {
      setStatus(t('popup.unsupported'), false);
      return;
    }

    const url = new URL(tab.url);
    const match = PLATFORMS.find(p => url.hostname.includes(p.pattern));

    if (match) {
      setStatus(t('popup.detected', { name: match.name }), true);
    } else {
      setStatus(t('popup.unsupported'), false);
    }
  });

  function setStatus(text, active) {
    if (platformEl) platformEl.textContent = text;
    if (dotEl) {
      dotEl.classList.toggle('active', active);
      dotEl.classList.toggle('inactive', !active);
    }
    if (openPanelBtn) openPanelBtn.disabled = !active;
    if (exportMdBtn) exportMdBtn.disabled = !active;
  }

  // Open panel
  openPanelBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'togglePanel' });
      window.close();
    });
  });

  // Quick export
  exportMdBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'quickExport', format: 'md' });
      window.close();
    });
  });
})();
