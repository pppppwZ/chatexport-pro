/**
 * Stats — Conversation statistics for ChatExport Pro.
 *
 * Public API:
 *   computeStats(messages) → object
 *
 * Returned object:
 *   totalRounds     — number of user-AI exchanges (pairs)
 *   totalChars      — total character count across all messages
 *   userChars       — characters in user messages
 *   assistantChars  — characters in assistant messages
 *   codeBlockCount  — number of ``` fenced code blocks
 *   thinkingChars   — total thinking text length
 *   languages       — array of detected languages from ```lang markers
 *   duration        — null (no timestamp available from DOM)
 *
 * Exported as window.Stats.
 */
const Stats = (() => {
  'use strict';

  /**
   * Compute statistics from a message array.
   *
   * @param {Array<{role:string, content:string, thinking:string, index:number}>} messages
   * @returns {object}
   */
  function computeStats(messages) {
    let userChars = 0;
    let assistantChars = 0;
    let thinkingChars = 0;
    let codeBlockCount = 0;
    const languageSet = new Set();

    // Regex to capture fenced code block openings: ```lang
    const codeBlockRe = /```(\S*)/g;

    for (const msg of messages) {
      const len = (msg.content || '').length;

      if (msg.role === 'user') {
        userChars += len;
      } else {
        assistantChars += len;
      }

      thinkingChars += (msg.thinking || '').length;

      // Count code blocks and extract languages
      let match;
      codeBlockRe.lastIndex = 0;
      while ((match = codeBlockRe.exec(msg.content || '')) !== null) {
        codeBlockCount += 1;
        const lang = match[1];
        if (lang) {
          languageSet.add(lang.toLowerCase());
        }
      }
    }

    // A round = one user + one assistant message pair.
    // Count by finding how many times role switches to 'user'.
    const userCount = messages.filter(m => m.role === 'user').length;
    const assistantCount = messages.filter(m => m.role === 'assistant').length;
    const totalRounds = Math.min(userCount, assistantCount) || Math.max(userCount, assistantCount);

    return {
      totalRounds,
      totalChars: userChars + assistantChars,
      userChars,
      assistantChars,
      codeBlockCount,
      thinkingChars,
      languages: Array.from(languageSet).sort(),
      duration: null,
    };
  }

  return { computeStats };
})();

if (typeof window !== 'undefined') window.Stats = Stats;
