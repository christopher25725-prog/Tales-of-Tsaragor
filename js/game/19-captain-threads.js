/* Tales of Tsaragor — js/game/19-captain-threads.js
   Each captain's own story, told one step per run with that captain (text: TS_DATA.captainThreads).
   Part 19 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. */

/* ── ts-captain-threads ──
   Step 1 "why they're here": the first run with that captain, once the map is clear.
   Step 2 "the reckoning":    a later run, on reaching Act II.
   Step 3 "the ending":       a later run again, at the start of Act III, or after beating the
                              captain's own boss (that run is given the boss). Ends with a choice.
   Progress lives in the story save: story.cap["company:captain"] = { step, lastRun, ending, summary }.
   Listens to events only; wraps nothing. */
(function () {
  const THREADS = TS_DATA.captainThreads;
  const key = (co, k) => co + ":" + k;
  const thread = (co, k) => THREADS[co]?.[k] || null;
  const progress = (co, k) => TS_STORE.get("story").cap?.[key(co, k)] || { step: 0 };
  const update = (co, k, fn) => TS_STORE.update("story", (s) => { s.cap ||= {}; fn((s.cap[key(co, k)] ||= { step: 0 })); });
  const say = (q, then) => window.tsStorySay(q, then);
  const dev = () => document.body.classList.contains("ts-dev-active");
  const runId = () => R?.started || 0;
  const ACT_OF_BOSS = (id) => (TS_BOSSES.get(id)?.act || 1) - 1;

  // the next step can be told in this run: the right step, and not a second step in the same run
  function due(step) {
    if (!R || dev() || typeof R.company !== "number") return null;
    const t = thread(R.company, R.captain);
    if (!t) return null;
    const p = progress(R.company, R.captain);
    return p.step === step && p.lastRun !== runId() ? t : null;
  }
  function mark(step, extra = {}) {
    const co = R.company, k = R.captain, run = runId();
    update(co, k, (p) => Object.assign(p, { step, lastRun: run }, extra));
  }
  const mapClear = (fn) =>
    TS_EVENTS.waitFor(() => {
      const modalOpen = !document.getElementById("modal")?.classList.contains("hidden");
      const board = !!document.querySelector("#app [onclick*='tsAcceptContract'], #app .tsc-board, #app .contract-board");
      return R && screen === "map" && !modalOpen && !board && !document.querySelector(".tsb-talk");
    }, ["map:shown", "modal:closed", "dialogue:closed"], fn, 6 * 60 * 60 * 1000); // the contract board can take a while: keep waiting (the run id check drops it if the run ends)

  // a captain whose ending belongs to a boss gets that boss in the run where the ending is due
  function forceBoss(act) {
    const t = due(2);
    const at = t?.end.at || "";
    if (!at.startsWith("boss:")) return;
    const id = at.slice(5);
    if (ACT_OF_BOSS(id) !== act) return;
    const node = R.route?.[R.route.length - 1]?.[0];
    if (node && !node.done) node.tsBossId = id;
  }

  // the map may rebuild the route's nodes when it is first drawn, so set the boss again then
  TS_EVENTS.on("map:shown", () => { if (R) forceBoss(R.act); });
  TS_EVENTS.on("act:intro", ({ act }) => {
    forceBoss(act);
    // a step is recorded only when it is actually told, and only in the run that asked for it
    const run = runId();
    const tell = (step, fn) => mapClear(() => { const t = runId() === run && due(step); if (t) fn(t); });
    if (act === 0 && due(0)) tell(0, (t) => { mark(1); say(t.why); });
    else if (act === 1 && due(1)) tell(1, (t) => { mark(2); say(t.reckoning); });
    else if (act === 2 && due(2)?.end.at === "act3") tell(2, (t) => tellEnding(t));
  });
  TS_EVENTS.on("battle:won", ({ kind, bossId }) => {
    if (kind !== "boss") return;
    const t = due(2);
    if (t && t.end.at === "boss:" + bossId) setTimeout(() => tellEnding(t), 600);
  });

  let ending = null;
  function tellEnding(t) {
    if (!R || !due(2)) return;
    ending = { t, co: R.company, k: R.captain };
    say(t.end.intro, () => {
      const name = window.tsCaptainName(ending.co, ending.k);
      modal(
        `<small>THE END OF A CAPTAIN'S THREAD</small><h2>${esc(name)}</h2><p class="tsct-ask">What happens now is up to you, captain.</p>` +
          `<div class="actions tsct-choices">${t.end.choices.map((c, i) => `<button onclick="tsCaptainThreadChoose(${i})">${esc(c.label)}</button>`).join("")}</div>`,
      );
      document.querySelector("#modal .close")?.remove(); // a choice must be made
    });
  }
  window.tsCaptainThreadChoose = function (i) {
    if (!ending) return closeModal();
    const { t, co, k } = ending;
    const c = t.end.choices[i];
    ending = null;
    closeModal();
    if (!c) return;
    if (c.cost === "gold" && R) {
      R.journal.push(window.tsCaptainName(co, k) + " spent " + R.gold + " gold on the dead.");
      R.gold = 0;
      try { save(); header(); } catch (e) {}
    }
    update(co, k, (p) => Object.assign(p, { step: 3, lastRun: R?.started || p.lastRun, ending: i, summary: c.summary }));
    if (R) R.journal.push(window.tsCaptainName(co, k) + ": " + c.summary);
    say(c.lines);
  };

  // for other features (the codex, the true ending)
  window.tsCaptainThread = (co, k) => ({ ...progress(co, k), steps: 3 });
  window.tsCaptainThreadDone = (co, k) => progress(co, k).step >= 3;
  function esc(s) { return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }
})();
/* ── end ts-captain-threads ── */
