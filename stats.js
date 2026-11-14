(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const WORDS_PER_MINUTE = 220;

  function countWords(text) {
    if (typeof text !== "string") return 0;
    const normalized = text
      .replace(/[\u2014\u2013]/g, " ")
      .replace(/[\u2018\u2019]/g, "'")
      .trim();
    if (!normalized) return 0;
    const tokens = normalized.match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu);
    return tokens ? tokens.length : 0;
  }

  function countCharacters(text) {
    if (typeof text !== "string") return 0;
    return text.length;
  }

  function getSentences(text) {
    if (typeof text !== "string") return [];
    const trimmed = text.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/[.!?]+(?:\s+|$)/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function countSentences(text) {
    return getSentences(text).length;
  }

  function getSentenceMetrics(text) {
    const sentences = getSentences(text);
    if (sentences.length === 0) {
      return { averageWords: 0, longestWords: 0 };
    }
    const lengths = sentences.map((sentence) => countWords(sentence));
    const total = lengths.reduce((sum, n) => sum + n, 0);
    const longestWords = Math.max(...lengths);
    return {
      averageWords: Math.round((total / sentences.length) * 10) / 10,
      longestWords,
    };
  }

  function countParagraphs(text) {
    if (typeof text !== "string") return 0;
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed
      .split(/\n\s*\n+/)
      .map((item) => item.trim())
      .filter(Boolean).length;
  }

  function estimateReadingMinutes(wordCount) {
    if (!wordCount || wordCount <= 0) return 0;
    return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
  }

  function analyzeDraft(text) {
    const words = countWords(text);
    const sentenceMetrics = getSentenceMetrics(text);
    return {
      words,
      characters: countCharacters(text),
      sentences: countSentences(text),
      paragraphs: countParagraphs(text),
      readingMinutes: estimateReadingMinutes(words),
      avgSentenceWords: sentenceMetrics.averageWords,
      longestSentenceWords: sentenceMetrics.longestWords,
    };
  }

  ns.stats = {
    WORDS_PER_MINUTE,
    countWords,
    countCharacters,
    getSentences,
    countSentences,
    getSentenceMetrics,
    countParagraphs,
    estimateReadingMinutes,
    analyzeDraft,
  };
})(globalThis);
