(function () {
  const { analyzeDraft } = window.DraftPad.stats;
  const { loadDraft, saveDraft } = window.DraftPad.storage;

  const titleEl = document.getElementById("draft-title");
  const bodyEl = document.getElementById("draft-body");
  const wordEl = document.getElementById("word-count");
  const charEl = document.getElementById("char-count");
  const sentenceEl = document.getElementById("sentence-count");
  const paragraphEl = document.getElementById("paragraph-count");
  const readTimeEl = document.getElementById("read-time");
  const statusEl = document.getElementById("save-status");

  let saveTimer = null;

  function pluralize(count, singular, plural) {
    return count + " " + (count === 1 ? singular : plural);
  }

  function updateMetrics() {
    const metrics = analyzeDraft(bodyEl.value);
    wordEl.textContent = pluralize(metrics.words, "word", "words");
    charEl.textContent = pluralize(metrics.characters, "character", "characters");
    sentenceEl.textContent = pluralize(metrics.sentences, "sentence", "sentences");
    paragraphEl.textContent = pluralize(metrics.paragraphs, "paragraph", "paragraphs");
    readTimeEl.textContent =
      metrics.readingMinutes === 0 ? "0 min read" : metrics.readingMinutes + " min read";
  }

  function flushSave() {
    saveDraft({ title: titleEl.value, body: bodyEl.value });
    statusEl.textContent = "Saved";
  }

  function handleChange() {
    updateMetrics();
    statusEl.textContent = "Saving...";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 350);
  }

  const saved = loadDraft();
  titleEl.value = saved.title;
  bodyEl.value = saved.body;

  titleEl.addEventListener("input", handleChange);
  bodyEl.addEventListener("input", handleChange);
  window.addEventListener("beforeunload", flushSave);
  updateMetrics();
})();
