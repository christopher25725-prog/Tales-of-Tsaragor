/* Tales of Tsaragor — saves.
   Every save the game keeps in the browser goes through TS_STORE. Loaded before js/game.js.

   Stores (name → localStorage key):
     run      "tsaragor-run-v2"             the run in progress (R), or null
     meta     "tsaragor-record-v2"          unlocks, seen cards, run history (M)
     options  "tsaragor-options-v1"         sound, motion, text size (O)
     profile  "tsaragor_player_profile_v1"  lifetime play statistics
     records  "tsaragor_records_v2"         Chronicles and achievements
     story    "tsaragor_story_v1"           Horned Boar, chapters, elite stories, story flags

   API:
     TS_STORE.get(name)          a fresh copy of the store, filled in with its defaults
     TS_STORE.set(name, value)   replace the whole store; returns false if the browser refused
     TS_STORE.update(name, fn)   read fresh → fn(value) changes it (or returns a new one) → write.
                                 Use this for any partial change, so writes from different
                                 features never overwrite each other.
     TS_STORE.exportAll()        every store as one JSON string (a backup)
     TS_STORE.importAll(json)    restore a backup; returns the names restored
     TS_STORE.onError = fn       called once per failing store with (name, error)

   Profiles: every store except options belongs to the active profile. The "default"
   profile uses the keys above unchanged (saves from before profiles are its saves);
   any other profile adds "@<id>" to each key. The profile list is kept under
   "tsaragor-profiles-v1". Switching profile means reloading the page (the game reads its
   saves once, on load).
     TS_STORE.profiles()                 { active, list: [{ id, name, created }] }
     TS_STORE.peek(id, name)             a store of another profile, read-only
     TS_STORE.createProfile(name)        → the new id
     TS_STORE.renameProfile(id, name)
     TS_STORE.useProfile(id)             make it active (then reload)
     TS_STORE.resetProfile(id)           empty any profile, the active one too (then reload)
     TS_STORE.deleteProfile(id)          not the active one, nor "default"; removes all its saves

   Versions: object stores carry "_v". When a store's shape changes, raise its version
   and add a migration from the old number; migrations run on read, oldest first. */
window.TS_STORE = (function () {
  const STORES = {
    run: { key: "tsaragor-run-v2", empty: () => null },
    meta: { key: "tsaragor-record-v2", empty: () => ({ unlocks: [1, 1, 1, 1], seen: [], history: [] }) },
    options: { key: "tsaragor-options-v1", shared: true, empty: () => ({ sound: false, motion: false, largeText: false }) },
    profile: { key: "tsaragor_player_profile_v1", empty: () => ({}) },
    records: { key: "tsaragor_records_v2", empty: () => ({}) },
    story: {
      key: "tsaragor_story_v1",
      version: 2,
      empty: () => ({ _v: 2, seen: {}, visits: 0, talked: {}, found: {}, el: {}, links: {} }),
      migrate: {
        // v1 (unversioned): parts were filled in lazily by whichever feature wrote first
        1: (s) => Object.assign({ seen: {}, visits: 0, talked: {}, found: {}, el: {}, links: {} }, s),
      },
    },
  };
  const failed = new Set();
  const api = { onError: null };

  /* ── profiles ── */
  const PROFILES_KEY = "tsaragor-profiles-v1";
  function profiles() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PROFILES_KEY)); } catch (e) {}
    if (!p || !Array.isArray(p.list)) p = { active: "default", list: [] };
    if (!p.list.some((x) => x.id === "default")) p.list.unshift({ id: "default", name: "Default", created: 0 });
    if (!p.list.some((x) => x.id === p.active)) p.active = "default";
    return p;
  }
  const saveProfiles = (p) => { try { localStorage.setItem(PROFILES_KEY, JSON.stringify(p)); return true; } catch (e) { report("profiles", e); return false; } };
  const active = profiles().active; // fixed for this page load
  const keyFor = (d, id) => (d.shared || id === "default" ? d.key : d.key + "@" + id);
  const keyOf = (d) => keyFor(d, active);

  function report(name, err) {
    console.error("[TS_STORE] " + name + ":", err);
    (window.__tsStoreErrors = window.__tsStoreErrors || []).push({ store: name, message: String(err && err.message), at: Date.now() });
    if (!failed.has(name)) {
      failed.add(name);
      try { api.onError && api.onError(name, err); } catch (e) {}
    }
  }
  function def(name) {
    const d = STORES[name];
    if (!d) throw new Error("Unknown store: " + name);
    return d;
  }
  function fill(d, value) {
    const base = d.empty();
    if (value == null || typeof value !== "object" || Array.isArray(value) || base == null) return value ?? base;
    let v = Object.assign(base, value);
    if (d.version) {
      let n = v._v || 1;
      while (n < d.version) {
        if (d.migrate && d.migrate[n]) v = d.migrate[n](v) || v;
        n++;
      }
      v._v = d.version;
    }
    return v;
  }
  function get(name) {
    const d = def(name);
    let raw = null;
    try {
      raw = localStorage.getItem(keyOf(d));
    } catch (e) {
      report(name, e);
      return fill(d, null);
    }
    if (raw == null) return fill(d, null);
    try {
      return fill(d, JSON.parse(raw));
    } catch (e) {
      // a damaged save is kept aside rather than lost, then the store starts fresh
      try { localStorage.setItem(keyOf(d) + ".damaged", raw); } catch (e2) {}
      report(name, e);
      return fill(d, null);
    }
  }
  function set(name, value) {
    const d = def(name);
    try {
      if (value === null || value === undefined) localStorage.removeItem(keyOf(d));
      else localStorage.setItem(keyOf(d), JSON.stringify(value));
      return true;
    } catch (e) {
      report(name, e);
      return false;
    }
  }
  function update(name, fn) {
    const v = get(name);
    const out = fn(v);
    const next = out === undefined ? v : out;
    set(name, next);
    return next;
  }
  function exportAll() {
    const all = { game: "tales-of-tsaragor", exported: new Date().toISOString(), stores: {} };
    for (const [name, d] of Object.entries(STORES)) {
      try {
        const raw = localStorage.getItem(keyOf(d));
        if (raw != null) all.stores[name] = JSON.parse(raw);
      } catch (e) {}
    }
    return JSON.stringify(all);
  }
  function importAll(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;
    if (!data || data.game !== "tales-of-tsaragor" || typeof data.stores !== "object") throw new Error("Not a Tales of Tsaragor backup");
    const done = [];
    for (const [name, value] of Object.entries(data.stores)) if (STORES[name] && set(name, value)) done.push(name);
    return done;
  }
  function peek(id, name) {
    const d = def(name);
    try { const raw = localStorage.getItem(keyFor(d, id)); return fill(d, raw == null ? null : JSON.parse(raw)); } catch (e) { return fill(d, null); }
  }
  function createProfile(name) {
    const p = profiles();
    const id = "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    p.list.push({ id, name: String(name || "").trim().slice(0, 40) || "Profile " + p.list.length, created: Date.now() });
    saveProfiles(p);
    return id;
  }
  function renameProfile(id, name) {
    const p = profiles(), x = p.list.find((e) => e.id === id);
    if (!x || !String(name || "").trim()) return false;
    x.name = String(name).trim().slice(0, 40);
    return saveProfiles(p);
  }
  function useProfile(id) {
    const p = profiles();
    if (!p.list.some((e) => e.id === id)) return false;
    p.active = id;
    return saveProfiles(p);
  }
  // empty a profile (any one, the active and default ones included); the caller reloads if it was active
  function resetProfile(id) {
    if (!profiles().list.some((e) => e.id === id)) return false;
    for (const d of Object.values(STORES)) if (!d.shared) try { localStorage.removeItem(keyFor(d, id)); localStorage.removeItem(keyFor(d, id) + ".damaged"); } catch (e) {}
    return true;
  }
  function deleteProfile(id) {
    const p = profiles();
    if (id === p.active || id === "default" || !p.list.some((e) => e.id === id)) return false; // the default profile stays
    for (const d of Object.values(STORES)) if (!d.shared) try { localStorage.removeItem(keyFor(d, id)); localStorage.removeItem(keyFor(d, id) + ".damaged"); } catch (e) {}
    p.list = p.list.filter((e) => e.id !== id);
    return saveProfiles(p);
  }
  return Object.assign(api, {
    get, set, update, exportAll, importAll, names: () => Object.keys(STORES), key: (n) => def(n).key,
    profiles, peek, createProfile, renameProfile, useProfile, resetProfile, deleteProfile,
  });
})();
