(function (root) {
  const ns = (root.DraftPad = root.DraftPad || {});
  const LEGACY_KEY = "draftpad:current";
  const DRAFTS_KEY = "draftpad:drafts";
  const ACTIVE_KEY = "draftpad:activeId";
  const PREFS_KEY = "draftpad:prefs";

  const DEFAULT_PREFS = {
    theme: "light",
    charLimit: 280,
    numbered: true,
    wordGoal: 0,
  };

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

  function loadPrefs(storage) {
    const store = storage || root.localStorage;
    const saved = safeParse(store.getItem(PREFS_KEY), null);
    if (!saved || typeof saved !== "object") {
      return { ...DEFAULT_PREFS };
    }
    return {
      theme: saved.theme === "dark" ? "dark" : "light",
      charLimit: [280, 300, 500].includes(Number(saved.charLimit)) ? Number(saved.charLimit) : 280,
      numbered: typeof saved.numbered === "boolean" ? saved.numbered : true,
      wordGoal: Number.isFinite(Number(saved.wordGoal)) && Number(saved.wordGoal) >= 0 ? Math.floor(Number(saved.wordGoal)) : 0,
    };
  }

  function savePrefs(prefs, storage) {
    const store = storage || root.localStorage;
    try {
      store.setItem(PREFS_KEY, JSON.stringify(prefs));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function serializeBackup(drafts) {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        drafts,
      },
      null,
      2
    );
  }

  function isValidImportedDraft(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    if (typeof item.title !== "string" || typeof item.body !== "string") return false;
    if (item.id !== undefined && (typeof item.id !== "string" || !item.id.trim())) return false;
    if (item.updatedAt !== undefined && !Number.isFinite(item.updatedAt)) return false;
    return true;
  }

  function parseBackup(raw) {
    const parsed = safeParse(raw, null);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Backup file is not valid JSON.", drafts: [] };
    }
    if (!Array.isArray(parsed.drafts)) {
      return { ok: false, error: "Backup file must contain a drafts array.", drafts: [] };
    }
    const valid = parsed.drafts.filter(isValidImportedDraft).map((item) => createDraftRecord(item));
    if (parsed.drafts.length > 0 && valid.length === 0) {
      return { ok: false, error: "No valid draft records found in backup.", drafts: [] };
    }
    return {
      ok: true,
      error: "",
      drafts: valid,
      skipped: parsed.drafts.length - valid.length,
    };
  }

  ns.storage = {
    LEGACY_KEY,
    DRAFTS_KEY,
    ACTIVE_KEY,
    PREFS_KEY,
    DEFAULT_PREFS,
    safeParse,
    createDraftRecord,
    loadDrafts,
    saveDrafts,
    loadActiveId,
    saveActiveId,
    loadPrefs,
    savePrefs,
    serializeBackup,
    parseBackup,
  };
})(globalThis);
