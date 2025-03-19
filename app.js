(function () {
  const { analyzeDraft } = window.DraftPad.stats;
  const { loadDraft, saveDraft } = window.DraftPad.storage;

  const titleEl = document.getElementById("draft-title");
  const bodyEl = document.getElementById("draft-body");
  const wordEl = document.getElementById("word-count");
  const charEl = document.getElementById("char-count");
  const readTimeEl = document.getElementById("read-time");

  function pluralize(count, singular, plural) {
    return count + " " + (count === 1 ? singular : plural);
  }

  function updateMetrics() {
    const metrics = analyzeDraft(bodyEl.value);
    wordEl.textContent = pluralize(metrics.words, "word", "words");
    charEl.textContent = pluralize(metrics.characters, "character", "characters");
    readTimeEl.textContent =
      metrics.readingMinutes === 0 ? "0 min read" : metrics.readingMinutes + " min read";
  }

  function handleChange() {
    updateMetrics();
    saveDraft({ title: titleEl.value, body: bodyEl.value });
  }

  const saved = loadDraft();
  titleEl.value = saved.title;
  bodyEl.value = saved.body;

  titleEl.addEventListener("input", handleChange);
  bodyEl.addEventListener("input", handleChange);
  updateMetrics();
})();
