(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const LEGACY_KEY = "draftpad:current";
  const DRAFTS_KEY = "draftpad:drafts";
  const ACTIVE_KEY = "draftpad:activeId";

  function safeParse(raw, fallback) {
    if (typeof raw !== "string" || !raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return fallback;
    }
  }

  function createDraftRecord(overrides) {
    const now = Date.now();
    const base = overrides || {};
    return {
      id: typeof base.id === "string" && base.id ? base.id : "draft-" + now + "-" + Math.random().toString(36).slice(2, 7),
      title: typeof base.title === "string" ? base.title : "",
      body: typeof base.body === "string" ? base.body : "",
      updatedAt: typeof base.updatedAt === "number" ? base.updatedAt : now,
    };
  }

  function loadDrafts(storage) {
    const store = storage || root.localStorage;
    const saved = safeParse(store.getItem(DRAFTS_KEY), null);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved
        .filter((item) => item && typeof item === "object")
        .map((item) => createDraftRecord(item))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    }

    const legacy = safeParse(store.getItem(LEGACY_KEY), null);
    if (legacy && typeof legacy === "object" && (legacy.title || legacy.body)) {
      const migrated = [createDraftRecord(legacy)];
      saveDrafts(migrated, store);
      return migrated;
    }

    const initial = [createDraftRecord()];
    saveDrafts(initial, store);
    return initial;
  }

  function saveDrafts(drafts, storage) {
    const store = storage || root.localStorage;
    try {
      store.setItem(DRAFTS_KEY, JSON.stringify(drafts));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function loadActiveId(storage) {
    const store = storage || root.localStorage;
    return store.getItem(ACTIVE_KEY) || "";
  }

  function saveActiveId(id, storage) {
    const store = storage || root.localStorage;
    try {
      store.setItem(ACTIVE_KEY, id);
      return true;
    } catch (_err) {
      return false;
    }
  }

  ns.storage = {
    LEGACY_KEY,
    DRAFTS_KEY,
    ACTIVE_KEY,
    safeParse,
    createDraftRecord,
    loadDrafts,
    saveDrafts,
    loadActiveId,
    saveActiveId,
  };
})(globalThis);
