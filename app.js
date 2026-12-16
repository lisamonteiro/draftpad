(function () {
  const { analyzeDraft } = window.DraftPad.stats;
  const { splitIntoPosts, measurePostLength } = window.DraftPad.splitter;
  const {
    DRAFTS_KEY,
    PREFS_KEY,
    createDraftRecord,
    loadDrafts,
    saveDrafts,
    loadActiveId,
    saveActiveId,
    loadPrefs,
    savePrefs,
    serializeBackup,
    parseBackup,
  } = window.DraftPad.storage;

  const titleEl = document.getElementById("draft-title");
  const bodyEl = document.getElementById("draft-body");
  const listEl = document.getElementById("draft-list");
  const draftCountEl = document.getElementById("draft-count");
  const searchEl = document.getElementById("draft-search");
  const newBtn = document.getElementById("new-draft-btn");
  const backupExportBtn = document.getElementById("backup-export-btn");
  const backupImportBtn = document.getElementById("backup-import-btn");
  const backupFileInput = document.getElementById("backup-file-input");
  const importFeedbackEl = document.getElementById("import-feedback");
  const deleteBtn = document.getElementById("delete-draft-btn");
  const workspaceEl = document.getElementById("workspace");
  const focusBtn = document.getElementById("focus-mode-btn");
  const exportTxtBtn = document.getElementById("export-txt-btn");
  const themeBtn = document.getElementById("theme-toggle-btn");
  const wordEl = document.getElementById("word-count");
  const charEl = document.getElementById("char-count");
  const sentenceEl = document.getElementById("sentence-count");
  const paragraphEl = document.getElementById("paragraph-count");
  const readTimeEl = document.getElementById("read-time");
  const avgSentenceEl = document.getElementById("avg-sentence");
  const longestSentenceEl = document.getElementById("longest-sentence");
  const statusEl = document.getElementById("save-status");
  const limitEl = document.getElementById("char-limit");
  const numberPostsEl = document.getElementById("number-posts");
  const threadListEl = document.getElementById("thread-list");
  const threadCountEl = document.getElementById("thread-count");
  const copyThreadBtn = document.getElementById("copy-thread-btn");
  const wordGoalEl = document.getElementById("word-goal");
  const goalLabelEl = document.getElementById("goal-label");
  const goalTrackEl = document.getElementById("goal-track");
  const goalFillEl = document.getElementById("goal-fill");

  let drafts = loadDrafts();
  let activeId = loadActiveId();
  let prefs = loadPrefs();
  if (!drafts.some((d) => d.id === activeId)) {
    activeId = drafts[0].id;
  }
  let saveTimer = null;
  let focusMode = false;
  let searchQuery = "";

  function applyPrefs() {
    document.documentElement.setAttribute("data-theme", prefs.theme);
    themeBtn.textContent = prefs.theme === "dark" ? "Light" : "Dark";
    limitEl.value = String(prefs.charLimit);
    numberPostsEl.checked = prefs.numbered;
    wordGoalEl.value = prefs.wordGoal > 0 ? String(prefs.wordGoal) : "";
  }

  function pluralize(count, singular, plural) {
    return count + " " + (count === 1 ? singular : plural);
  }

  const dateFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

  function formatUpdatedTime(timestamp) {
    return dateFormatter.format(new Date(timestamp));
  }

  function getDraftLabel(draft) {
    const explicit = draft.title.trim();
    if (explicit) return explicit;
    const firstLine = draft.body
      .split(/\n+/)
      .map((line) => line.trim())
      .find(Boolean);
    return firstLine ? firstLine.slice(0, 48) : "Untitled";
  }

  function sanitizeFilename(name) {
    const cleaned = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return cleaned || "draft";
  }

  function getActiveDraft() {
    return drafts.find((d) => d.id === activeId) || drafts[0];
  }

  function updateGoal(wordCount) {
    const goal = prefs.wordGoal;
    if (!goal || goal <= 0) {
      goalLabelEl.textContent = "";
      goalFillEl.style.width = "0%";
      goalFillEl.classList.remove("is-complete");
      goalTrackEl.setAttribute("aria-valuenow", "0");
      return;
    }
    const percent = Math.min(100, Math.round((wordCount / goal) * 100));
    goalLabelEl.textContent = wordCount + " / " + goal + " (" + percent + "%)";
    goalFillEl.style.width = percent + "%";
    goalFillEl.classList.toggle("is-complete", wordCount >= goal);
    goalTrackEl.setAttribute("aria-valuenow", String(percent));
  }

  const copyState = new WeakMap();

  function setCopyButtonState(buttonEl, label, isCopied) {
    let state = copyState.get(buttonEl);
    if (!state) {
      state = { defaultLabel: buttonEl.textContent, timerId: null };
      copyState.set(buttonEl, state);
    }
    clearTimeout(state.timerId);
    buttonEl.textContent = label;
    buttonEl.classList.toggle("is-copied", isCopied);
    state.timerId = setTimeout(() => {
      buttonEl.textContent = state.defaultLabel;
      buttonEl.classList.remove("is-copied");
      state.timerId = null;
    }, 1200);
  }

  async function copyText(text, buttonEl) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      setCopyButtonState(buttonEl, "Copy failed", false);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyButtonState(buttonEl, "Copied", true);
    } catch (_err) {
      setCopyButtonState(buttonEl, "Copy failed", false);
    }
  }

  function exportActiveDraft() {
    flushSave();
    const active = getActiveDraft();
    const content = active.title.trim()
      ? active.title.trim() + "\n\n" + active.body
      : active.body;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sanitizeFilename(getDraftLabel(active)) + ".txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  function getCurrentPosts() {
    return splitIntoPosts(bodyEl.value, {
      limit: prefs.charLimit,
      numbered: prefs.numbered,
    });
  }

  function renderThread() {
    const posts = getCurrentPosts();
    threadCountEl.textContent = String(posts.length);
    copyThreadBtn.disabled = posts.length === 0;
    threadListEl.replaceChildren();

    if (posts.length === 0) {
      const empty = document.createElement("li");
      empty.className = "thread-empty";
      empty.textContent = "No posts";
      threadListEl.appendChild(empty);
      return;
    }

    posts.forEach((post, index) => {
      const li = document.createElement("li");
      li.className = "thread-card";

      const textDiv = document.createElement("div");
      textDiv.textContent = post;
      li.appendChild(textDiv);

      const footer = document.createElement("div");
      footer.className = "thread-card-footer";

      const label = document.createElement("span");
      label.textContent = index + 1 + " / " + posts.length;

      const actions = document.createElement("div");
      actions.className = "thread-card-actions";

      const measuredLength = measurePostLength(post);
      const count = document.createElement("span");
      count.textContent = measuredLength + " / " + prefs.charLimit;
      if (measuredLength > prefs.charLimit) {
        count.className = "thread-count-over";
      }

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-small";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => copyText(post, copyBtn));

      actions.appendChild(count);
      actions.appendChild(copyBtn);
      footer.appendChild(label);
      footer.appendChild(actions);
      li.appendChild(footer);

      threadListEl.appendChild(li);
    });
  }

  function updateMetrics() {
    const metrics = analyzeDraft(bodyEl.value);
    wordEl.textContent = pluralize(metrics.words, "word", "words");
    charEl.textContent = pluralize(metrics.characters, "char", "chars");
    sentenceEl.textContent = pluralize(metrics.sentences, "sentence", "sentences");
    paragraphEl.textContent = pluralize(metrics.paragraphs, "paragraph", "paragraphs");
    readTimeEl.textContent = metrics.readingMinutes + " min";
    avgSentenceEl.textContent = "Avg sentence: " + metrics.avgSentenceWords + " words";
    longestSentenceEl.textContent =
      "Longest: " + pluralize(metrics.longestSentenceWords, "word", "words");
    updateGoal(metrics.words);
    renderThread();
  }

  function getVisibleDrafts() {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return drafts;
    return drafts.filter(
      (draft) =>
        draft.title.toLowerCase().includes(query) || draft.body.toLowerCase().includes(query)
    );
  }

  function renderDraftList() {
    draftCountEl.textContent = String(drafts.length);
    listEl.replaceChildren();
    const visibleDrafts = getVisibleDrafts();
    if (visibleDrafts.length === 0) {
      const empty = document.createElement("li");
      empty.className = "draft-empty";
      const message = document.createElement("span");
      message.textContent = "No matches";
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "btn btn-small";
      clearBtn.textContent = "Clear";
      clearBtn.addEventListener("click", () => {
        searchQuery = "";
        searchEl.value = "";
        renderDraftList();
        searchEl.focus();
      });
      empty.appendChild(message);
      empty.appendChild(clearBtn);
      listEl.appendChild(empty);
      return;
    }
    for (const draft of visibleDrafts) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = draft.id === activeId;
      btn.className = "draft-item-btn" + (isActive ? " is-active" : "");
      if (isActive) {
        btn.setAttribute("aria-current", "true");
      }
      btn.addEventListener("click", () => selectDraft(draft.id));

      const titleSpan = document.createElement("span");
      titleSpan.className = "draft-item-title";
      titleSpan.textContent = getDraftLabel(draft);
      btn.appendChild(titleSpan);

      const lines = draft.body
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean);
      const previewLine = draft.title.trim() ? lines[0] || "" : lines[1] || "";
      if (previewLine) {
        const previewSpan = document.createElement("span");
        previewSpan.className = "draft-item-preview";
        previewSpan.textContent = previewLine;
        btn.appendChild(previewSpan);
      }

      const metaSpan = document.createElement("span");
      metaSpan.className = "draft-item-meta";
      metaSpan.textContent = formatUpdatedTime(draft.updatedAt);
      btn.appendChild(metaSpan);

      li.appendChild(btn);
      listEl.appendChild(li);
    }
  }

  function renderEditor() {
    const active = getActiveDraft();
    titleEl.value = active.title;
    bodyEl.value = active.body;
    updateMetrics();
  }

  function selectDraft(id) {
    if (id === activeId) return;
    flushSave();
    activeId = id;
    saveActiveId(activeId);
    renderEditor();
    renderDraftList();
  }

  function flushSave() {
    clearTimeout(saveTimer);
    drafts = drafts
      .map((d) =>
        d.id === activeId
          ? { ...d, title: titleEl.value, body: bodyEl.value, updatedAt: Date.now() }
          : d
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
    saveDrafts(drafts);
    saveActiveId(activeId);
    statusEl.textContent = "Saved";
    renderDraftList();
  }

  function handleChange() {
    updateMetrics();
    statusEl.textContent = "Saving…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 350);
  }

  function createNewDraft() {
    flushSave();
    const fresh = createDraftRecord();
    drafts = [fresh, ...drafts];
    activeId = fresh.id;
    saveDrafts(drafts);
    saveActiveId(activeId);
    renderEditor();
    renderDraftList();
    titleEl.focus();
  }

  function deleteActiveDraft() {
    const current = getActiveDraft();
    const hasContent = Boolean(current.title.trim() || current.body.trim());
    if (hasContent && !window.confirm("Delete this draft?")) {
      return;
    }
    const remaining = drafts.filter((d) => d.id !== activeId);
    if (remaining.length === 0) {
      const fresh = createDraftRecord();
      drafts = [fresh];
      activeId = fresh.id;
    } else {
      drafts = remaining;
      activeId = remaining[0].id;
    }
    saveDrafts(drafts);
    saveActiveId(activeId);
    statusEl.textContent = "Saved";
    renderEditor();
    renderDraftList();
  }

  function setFocusMode(enabled) {
    focusMode = Boolean(enabled);
    workspaceEl.classList.toggle("is-focus", focusMode);
    focusBtn.setAttribute("aria-pressed", String(focusMode));
    focusBtn.textContent = focusMode ? "Exit focus" : "Focus";
  }

  focusBtn.addEventListener("click", () => {
    setFocusMode(!focusMode);
  });

  themeBtn.addEventListener("click", () => {
    prefs = { ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" };
    savePrefs(prefs);
    applyPrefs();
  });

  limitEl.addEventListener("change", () => {
    prefs = { ...prefs, charLimit: Number(limitEl.value) || 280 };
    savePrefs(prefs);
    renderThread();
  });

  numberPostsEl.addEventListener("change", () => {
    prefs = { ...prefs, numbered: numberPostsEl.checked };
    savePrefs(prefs);
    renderThread();
  });

  wordGoalEl.addEventListener("input", () => {
    const raw = Number(wordGoalEl.value);
    prefs = { ...prefs, wordGoal: Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0 };
    savePrefs(prefs);
    updateGoal(analyzeDraft(bodyEl.value).words);
  });

  copyThreadBtn.addEventListener("click", () => {
    const posts = getCurrentPosts();
    if (posts.length === 0) return;
    const joined = posts.join("\n\n---\n\n");
    copyText(joined, copyThreadBtn);
  });

  function exportBackup() {
    flushSave();
    const blob = new Blob([serializeBackup(drafts)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "draftpad-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function mergeImportedDrafts(incoming) {
    const byId = new Map(drafts.map((d) => [d.id, d]));
    for (const record of incoming) {
      const existing = byId.get(record.id);
      if (!existing || record.updatedAt >= existing.updatedAt) {
        byId.set(record.id, record);
      }
    }
    drafts = Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
    if (!drafts.some((d) => d.id === activeId)) {
      activeId = drafts[0].id;
    }
    saveDrafts(drafts);
    saveActiveId(activeId);
    renderEditor();
    renderDraftList();
  }

  backupExportBtn.addEventListener("click", exportBackup);
  backupImportBtn.addEventListener("click", () => backupFileInput.click());
  backupFileInput.addEventListener("change", async () => {
    const file = backupFileInput.files && backupFileInput.files[0];
    backupFileInput.value = "";
    if (!file) return;
    const text = await file.text();
    const result = parseBackup(text);
    if (!result.ok) {
      importFeedbackEl.textContent = result.error;
      importFeedbackEl.classList.add("is-error");
      return;
    }
    mergeImportedDrafts(result.drafts);
    importFeedbackEl.classList.remove("is-error");
    const skippedNote = result.skipped ? " (" + result.skipped + " skipped)" : "";
    importFeedbackEl.textContent =
      "Imported " + pluralize(result.drafts.length, "draft", "drafts") + skippedNote;
  });

  exportTxtBtn.addEventListener("click", exportActiveDraft);
  searchEl.addEventListener("input", () => {
    searchQuery = searchEl.value;
    renderDraftList();
  });

  newBtn.addEventListener("click", createNewDraft);
  deleteBtn.addEventListener("click", deleteActiveDraft);
  titleEl.addEventListener("input", handleChange);
  bodyEl.addEventListener("input", handleChange);
  document.addEventListener("keydown", (event) => {
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.shiftKey && event.key.toLowerCase() === "f") {
      event.preventDefault();
      setFocusMode(!focusMode);
      return;
    }
    if (mod && event.altKey && (event.code === "KeyN" || event.key.toLowerCase() === "n")) {
      event.preventDefault();
      createNewDraft();
      return;
    }
    if (event.key === "Escape" && focusMode) {
      setFocusMode(false);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === DRAFTS_KEY) {
      drafts = loadDrafts();
      if (!drafts.some((d) => d.id === activeId)) {
        activeId = drafts[0].id;
      }
      renderEditor();
      renderDraftList();
    } else if (event.key === PREFS_KEY) {
      prefs = loadPrefs();
      applyPrefs();
      updateMetrics();
    }
  });

  window.addEventListener("beforeunload", flushSave);

  applyPrefs();
  renderEditor();
  renderDraftList();
})();
