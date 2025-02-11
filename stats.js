(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const WORDS_PER_MINUTE = 220;

  function countWords(text) {
    if (typeof text !== "string") return 0;
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function countCharacters(text) {
    if (typeof text !== "string") return 0;
    return text.length;
  }

  function estimateReadingMinutes(wordCount) {
    if (!wordCount || wordCount <= 0) return 0;
    return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
  }

  function analyzeDraft(text) {
    const words = countWords(text);
    return {
      words,
      characters: countCharacters(text),
      readingMinutes: estimateReadingMinutes(words),
    };
  }

  ns.stats = {
    WORDS_PER_MINUTE,
    countWords,
    countCharacters,
    estimateReadingMinutes,
    analyzeDraft,
  };
})(globalThis);
