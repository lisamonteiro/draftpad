(function () {
  const bodyEl = document.getElementById("draft-body");
  const wordEl = document.getElementById("word-count");
  const charEl = document.getElementById("char-count");

  function update() {
    const text = bodyEl.value;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    wordEl.textContent = words === 1 ? "1 word" : words + " words";
    charEl.textContent = text.length === 1 ? "1 character" : text.length + " characters";
  }

  bodyEl.addEventListener("input", update);
  update();
})();
