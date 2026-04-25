/**
 * I18n — Lightweight internationalization for ChatExport Pro.
 *
 * Supported: en, zh-CN, zh-TW, ja, ko
 * Auto-detects browser language, falls back to en.
 *
 * Public API:
 *   I18n.setLocale(code)     — switch language
 *   I18n.getLocale()         — current locale code
 *   I18n.t(key)              — get translated string
 *   I18n.t(key, params)      — get translated string with {{param}} replacement
 *   I18n.detectLocale()      — detect from navigator.language
 *   I18n.getAvailableLocales()
 *
 * Exported as window.I18n.
 */
const I18n = (() => {
  'use strict';

  let currentLocale = 'en';

  const translations = {
    'en': {
      // Header
      'app.title': 'ChatExport Pro',

      // Tabs
      'tab.export': 'Export',
      'tab.search': 'Search',
      'tab.stats': 'Stats',
      'tab.bookmarks': 'Bookmarks',
      'tab.settings': 'Settings',

      // Export tab
      'export.loadAll': 'Load All',
      'export.loading': 'Loading {{pct}}%',
      'export.done': 'Done',
      'export.selectall': 'Select all',
      'export.selected': '{{count}}/{{total}} selected',
      'export.messages': '{{count}} messages',
      'export.includeThinking': 'Include thinking',
      'export.empty': 'Click "Load All" to fetch messages',

      // Search tab
      'search.placeholder': 'Search messages...',
      'search.all': 'All',
      'search.user': 'User',
      'search.ai': 'AI',
      'search.noResults': 'No results',
      'search.empty': 'Type to search messages',
      'search.loadFirst': 'Load messages first',

      // Stats tab
      'stats.rounds': 'Rounds',
      'stats.totalChars': 'Total chars',
      'stats.codeBlocks': 'Code blocks',
      'stats.thinkingChars': 'Thinking chars',
      'stats.userChars': 'User',
      'stats.aiChars': 'AI',
      'stats.chars': 'chars',
      'stats.languages': 'Languages',
      'stats.empty': 'Load messages first',

      // Bookmarks tab
      'bookmarks.empty': 'No bookmarks for this session',
      'bookmarks.export': 'Export bookmarks',
      'bookmarks.untitled': 'Untitled',

      // Settings tab
      'settings.thinking': 'Include thinking by default',
      'settings.code': 'Include code blocks',
      'settings.format': 'Default export format',
      'settings.theme': 'Theme',
      'settings.theme.dark': 'Dark',
      'settings.theme.light': 'Light',
      'settings.theme.auto': 'Auto',
      'settings.language': 'Language',

      // Format labels
      'format.md': 'Markdown (.md)',
      'format.json': 'JSON (.json)',
      'format.txt': 'Plain text (.txt)',
      'format.pdf': 'PDF (.pdf)',

      // Footer
      'footer.refresh': 'Refresh',

      // Popup
      'popup.subtitle': 'Export AI chat history with formatting preserved',
      'popup.platform': 'Platform',
      'popup.detecting': 'Detecting...',
      'popup.detected': '{{name}} detected',
      'popup.unsupported': 'Not a supported platform',
      'popup.openPanel': 'Open Export Panel',
      'popup.quickExport': 'Quick Export Markdown',

      // Roles
      'role.user': 'User',
      'role.ai': 'AI',

      // PDF
      'pdf.title': 'Chat Export',
      'pdf.thinking': 'Thinking',
    },

    'zh-CN': {
      'app.title': 'ChatExport Pro',
      'tab.export': '导出',
      'tab.search': '搜索',
      'tab.stats': '统计',
      'tab.bookmarks': '书签',
      'tab.settings': '设置',
      'export.loadAll': '加载全部',
      'export.loading': '加载中 {{pct}}%',
      'export.done': '完成',
      'export.selectall': '全选',
      'export.selected': '已选 {{count}}/{{total}}',
      'export.messages': '{{count}} 条消息',
      'export.includeThinking': '包含思考过程',
      'export.empty': '点击"加载全部"获取消息',
      'search.placeholder': '搜索消息...',
      'search.all': '全部',
      'search.user': '用户',
      'search.ai': 'AI',
      'search.noResults': '无结果',
      'search.empty': '输入关键词搜索消息',
      'search.loadFirst': '请先加载消息',
      'stats.rounds': '对话轮次',
      'stats.totalChars': '总字数',
      'stats.codeBlocks': '代码块',
      'stats.thinkingChars': '思考字数',
      'stats.userChars': '用户',
      'stats.aiChars': 'AI',
      'stats.chars': '字',
      'stats.languages': '语言分布',
      'stats.empty': '请先加载消息',
      'bookmarks.empty': '当前会话暂无书签',
      'bookmarks.export': '导出书签',
      'bookmarks.untitled': '无标题',
      'settings.thinking': '默认包含思考过程',
      'settings.code': '包含代码块',
      'settings.format': '默认导出格式',
      'settings.theme': '主题',
      'settings.theme.dark': '深色',
      'settings.theme.light': '浅色',
      'settings.theme.auto': '跟随系统',
      'settings.language': '语言',
      'format.md': 'Markdown (.md)',
      'format.json': 'JSON (.json)',
      'format.txt': '纯文本 (.txt)',
      'format.pdf': 'PDF (.pdf)',
      'footer.refresh': '刷新',
      'popup.subtitle': '导出 AI 聊天记录，保留原始格式',
      'popup.platform': '平台',
      'popup.detecting': '检测中...',
      'popup.detected': '已检测到 {{name}}',
      'popup.unsupported': '当前页面不受支持',
      'popup.openPanel': '打开导出面板',
      'popup.quickExport': '快速导出 Markdown',
      'role.user': '用户',
      'role.ai': 'AI',
      'pdf.title': '聊天记录导出',
      'pdf.thinking': '思考过程',
    },

    'zh-TW': {
      'app.title': 'ChatExport Pro',
      'tab.export': '匯出',
      'tab.search': '搜尋',
      'tab.stats': '統計',
      'tab.bookmarks': '書籤',
      'tab.settings': '設定',
      'export.loadAll': '載入全部',
      'export.loading': '載入中 {{pct}}%',
      'export.done': '完成',
      'export.selectall': '全選',
      'export.selected': '已選 {{count}}/{{total}}',
      'export.messages': '{{count}} 則訊息',
      'export.includeThinking': '包含思考過程',
      'export.empty': '點擊「載入全部」取得訊息',
      'search.placeholder': '搜尋訊息...',
      'search.all': '全部',
      'search.user': '使用者',
      'search.ai': 'AI',
      'search.noResults': '無結果',
      'search.empty': '輸入關鍵字搜尋訊息',
      'search.loadFirst': '請先載入訊息',
      'stats.rounds': '對話輪次',
      'stats.totalChars': '總字數',
      'stats.codeBlocks': '程式碼區塊',
      'stats.thinkingChars': '思考字數',
      'stats.userChars': '使用者',
      'stats.aiChars': 'AI',
      'stats.chars': '字',
      'stats.languages': '語言分佈',
      'stats.empty': '請先載入訊息',
      'bookmarks.empty': '目前工作階段無書籤',
      'bookmarks.export': '匯出書籤',
      'bookmarks.untitled': '無標題',
      'settings.thinking': '預設包含思考過程',
      'settings.code': '包含程式碼區塊',
      'settings.format': '預設匯出格式',
      'settings.theme': '主題',
      'settings.theme.dark': '深色',
      'settings.theme.light': '淺色',
      'settings.theme.auto': '跟隨系統',
      'settings.language': '語言',
      'format.md': 'Markdown (.md)',
      'format.json': 'JSON (.json)',
      'format.txt': '純文字 (.txt)',
      'format.pdf': 'PDF (.pdf)',
      'footer.refresh': '重新整理',
      'popup.subtitle': '匯出 AI 聊天紀錄，保留原始格式',
      'popup.platform': '平台',
      'popup.detecting': '偵測中...',
      'popup.detected': '已偵測到 {{name}}',
      'popup.unsupported': '目前頁面不受支援',
      'popup.openPanel': '開啟匯出面板',
      'popup.quickExport': '快速匯出 Markdown',
      'role.user': '使用者',
      'role.ai': 'AI',
      'pdf.title': '聊天紀錄匯出',
      'pdf.thinking': '思考過程',
    },

    'ja': {
      'app.title': 'ChatExport Pro',
      'tab.export': 'エクスポート',
      'tab.search': '検索',
      'tab.stats': '統計',
      'tab.bookmarks': 'ブックマーク',
      'tab.settings': '設定',
      'export.loadAll': '全て読み込む',
      'export.loading': '読み込み中 {{pct}}%',
      'export.done': '完了',
      'export.selectall': '全選択',
      'export.selected': '{{count}}/{{total}} 選択',
      'export.messages': '{{count}} 件のメッセージ',
      'export.includeThinking': '思考過程を含む',
      'export.empty': '「全て読み込む」をクリック',
      'search.placeholder': 'メッセージを検索...',
      'search.all': '全て',
      'search.user': 'ユーザー',
      'search.ai': 'AI',
      'search.noResults': '結果なし',
      'search.empty': 'キーワードを入力',
      'search.loadFirst': '先にメッセージを読み込んでください',
      'stats.rounds': 'ラウンド',
      'stats.totalChars': '合計文字数',
      'stats.codeBlocks': 'コードブロック',
      'stats.thinkingChars': '思考文字数',
      'stats.userChars': 'ユーザー',
      'stats.aiChars': 'AI',
      'stats.chars': '文字',
      'stats.languages': '言語分布',
      'stats.empty': '先にメッセージを読み込んでください',
      'bookmarks.empty': 'ブックマークなし',
      'bookmarks.export': 'ブックマークをエクスポート',
      'bookmarks.untitled': '無題',
      'settings.thinking': 'デフォルトで思考過程を含む',
      'settings.code': 'コードブロックを含む',
      'settings.format': 'デフォルトエクスポート形式',
      'settings.theme': 'テーマ',
      'settings.theme.dark': 'ダーク',
      'settings.theme.light': 'ライト',
      'settings.theme.auto': 'システム',
      'settings.language': '言語',
      'format.md': 'Markdown (.md)',
      'format.json': 'JSON (.json)',
      'format.txt': 'テキスト (.txt)',
      'format.pdf': 'PDF (.pdf)',
      'footer.refresh': '更新',
      'popup.subtitle': 'AIチャット履歴をフォーマット保持してエクスポート',
      'popup.platform': 'プラットフォーム',
      'popup.detecting': '検出中...',
      'popup.detected': '{{name}} を検出',
      'popup.unsupported': '未対応のページ',
      'popup.openPanel': 'パネルを開く',
      'popup.quickExport': 'Markdownでエクスポート',
      'role.user': 'ユーザー',
      'role.ai': 'AI',
      'pdf.title': 'チャットエクスポート',
      'pdf.thinking': '思考過程',
    },

    'ko': {
      'app.title': 'ChatExport Pro',
      'tab.export': '내보내기',
      'tab.search': '검색',
      'tab.stats': '통계',
      'tab.bookmarks': '북마크',
      'tab.settings': '설정',
      'export.loadAll': '모두 로드',
      'export.loading': '로딩 {{pct}}%',
      'export.done': '완료',
      'export.selectall': '전체 선택',
      'export.selected': '{{count}}/{{total}} 선택됨',
      'export.messages': '{{count}}개 메시지',
      'export.includeThinking': '사고 과정 포함',
      'export.empty': '"모두 로드"를 클릭하세요',
      'search.placeholder': '메시지 검색...',
      'search.all': '전체',
      'search.user': '사용자',
      'search.ai': 'AI',
      'search.noResults': '결과 없음',
      'search.empty': '검색어를 입력하세요',
      'search.loadFirst': '먼저 메시지를 로드하세요',
      'stats.rounds': '대화 횟수',
      'stats.totalChars': '총 글자 수',
      'stats.codeBlocks': '코드 블록',
      'stats.thinkingChars': '사고 글자 수',
      'stats.userChars': '사용자',
      'stats.aiChars': 'AI',
      'stats.chars': '글자',
      'stats.languages': '언어 분포',
      'stats.empty': '먼저 메시지를 로드하세요',
      'bookmarks.empty': '북마크 없음',
      'bookmarks.export': '북마크 내보내기',
      'bookmarks.untitled': '제목 없음',
      'settings.thinking': '기본으로 사고 과정 포함',
      'settings.code': '코드 블록 포함',
      'settings.format': '기본 내보내기 형식',
      'settings.theme': '테마',
      'settings.theme.dark': '다크',
      'settings.theme.light': '라이트',
      'settings.theme.auto': '시스템',
      'settings.language': '언어',
      'format.md': 'Markdown (.md)',
      'format.json': 'JSON (.json)',
      'format.txt': '텍스트 (.txt)',
      'format.pdf': 'PDF (.pdf)',
      'footer.refresh': '새로고침',
      'popup.subtitle': 'AI 채팅 기록을 형식 유지하여 내보내기',
      'popup.platform': '플랫폼',
      'popup.detecting': '감지 중...',
      'popup.detected': '{{name}} 감지됨',
      'popup.unsupported': '지원되지 않는 페이지',
      'popup.openPanel': '패널 열기',
      'popup.quickExport': 'Markdown 빠른 내보내기',
      'role.user': '사용자',
      'role.ai': 'AI',
      'pdf.title': '채팅 내보내기',
      'pdf.thinking': '사고 과정',
    },
  };

  const LOCALE_NAMES = {
    'en': 'English',
    'zh-CN': '简体中文',
    'zh-TW': '繁體中文',
    'ja': '日本語',
    'ko': '한국어',
  };

  const LOCALE_ALIASES = {
    'zh': 'zh-CN',
    'zh-Hans': 'zh-CN',
    'zh-Hans-CN': 'zh-CN',
    'zh-Hant': 'zh-TW',
    'zh-Hant-TW': 'zh-TW',
    'zh-TW': 'zh-TW',
    'zh-HK': 'zh-TW',
    'zh-MO': 'zh-TW',
    'ja': 'ja',
    'ja-JP': 'ja',
    'ko': 'ko',
    'ko-KR': 'ko',
  };

  function detectLocale() {
    const nav = (typeof navigator !== 'undefined') ? navigator : {};
    const langs = nav.languages || [nav.language || 'en'];

    for (const lang of langs) {
      if (translations[lang]) return lang;
      if (LOCALE_ALIASES[lang]) return LOCALE_ALIASES[lang];
      // Try base: 'zh-CN' → check 'zh'
      const base = lang.split('-')[0];
      if (translations[base]) return base;
      if (LOCALE_ALIASES[base]) return LOCALE_ALIASES[base];
    }

    return 'en';
  }

  function t(key, params) {
    const dict = translations[currentLocale] || translations['en'];
    let str = dict[key] || translations['en'][key] || key;

    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replace(new RegExp('\\{\\{' + k + '\\}\\}', 'g'), String(v));
      }
    }

    return str;
  }

  function setLocale(code) {
    if (translations[code]) {
      currentLocale = code;
    }
  }

  function getLocale() {
    return currentLocale;
  }

  function getAvailableLocales() {
    return Object.entries(LOCALE_NAMES).map(([code, name]) => ({ code, name }));
  }

  return { setLocale, getLocale, t, detectLocale, getAvailableLocales };
})();

if (typeof window !== 'undefined') window.I18n = I18n;
