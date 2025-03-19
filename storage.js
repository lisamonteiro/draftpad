(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const LEGACY_KEY = "draftpad:current";

  function loadDraft(storage) {
    const store = storage || root.localStorage;
    const raw = store.getItem(LEGACY_KEY);
    if (!raw) return { title: "", body: "" };
    const parsed = JSON.parse(raw);
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      body: typeof parsed.body === "string" ? parsed.body : "",
    };
  }

  function saveDraft(draft, storage) {
    const store = storage || root.localStorage;
    store.setItem(
      LEGACY_KEY,
      JSON.stringify({
        title: draft.title || "",
        body: draft.body || "",
        updatedAt: Date.now(),
      })
    );
  }

  ns.storage = {
    LEGACY_KEY,
    loadDraft,
    saveDraft,
  };
})(globalThis);
