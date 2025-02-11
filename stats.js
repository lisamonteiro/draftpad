(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});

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

  function analyzeDraft(text) {
    return {
      words: countWords(text),
      characters: countCharacters(text),
    };
  }

  ns.stats = {
    countWords,
    countCharacters,
    analyzeDraft,
  };
})(globalThis);
