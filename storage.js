(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const LEGACY_KEY = "draftpad:current";

  function safeParse(raw, fallback) {
    if (typeof raw !== "string" || !raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return fallback;
    }
  }

  function loadDraft(storage) {
    const store = storage || root.localStorage;
    const parsed = safeParse(store.getItem(LEGACY_KEY), null);
    if (!parsed || typeof parsed !== "object") {
      return { title: "", body: "" };
    }
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      body: typeof parsed.body === "string" ? parsed.body : "",
    };
  }

  function saveDraft(draft, storage) {
    const store = storage || root.localStorage;
    try {
      store.setItem(
        LEGACY_KEY,
        JSON.stringify({
          title: draft.title || "",
          body: draft.body || "",
          updatedAt: Date.now(),
        })
      );
      return true;
    } catch (_err) {
      return false;
    }
  }

  ns.storage = {
    LEGACY_KEY,
    safeParse,
    loadDraft,
    saveDraft,
  };
})(globalThis);
