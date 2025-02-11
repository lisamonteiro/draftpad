(function () {
  const { analyzeDraft } = window.DraftPad.stats;
  const bodyEl = document.getElementById("draft-body");
  const wordEl = document.getElementById("word-count");
  const charEl = document.getElementById("char-count");

  function pluralize(count, singular, plural) {
    return count + " " + (count === 1 ? singular : plural);
  }

  function updateMetrics() {
    const metrics = analyzeDraft(bodyEl.value);
    wordEl.textContent = pluralize(metrics.words, "word", "words");
    charEl.textContent = pluralize(metrics.characters, "character", "characters");
  }

  bodyEl.addEventListener("input", updateMetrics);
  updateMetrics();
})();
