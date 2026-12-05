/* Tales of Tsaragor — game events.
   Features that only need to *react* to what happened (story, captions, records, achievements,
   the Horned Boar) listen to these events instead of wrapping the game's functions.
   Loaded before the game. The emitters live in js/game/23-events-emitters.js ("ts-events-emitters"),
   wrapped around the outermost version of each function, so events fire once the whole
   chain has run.

   Usage:
     const off = TS_EVENTS.on("battle:won", (e) => { … });   // returns an unsubscribe function
     TS_EVENTS.once("dialogue:closed", fn);
     TS_EVENTS.waitFor(() => screen === "map", ["map:shown", "modal:closed"], fn);

   Events (payload fields in brackets):
     run:start       a run began                           { company, captain }
     run:ending      finishRun is about to run; R intact   { win, ending, wasOver, dev, company, captain, act }
     run:end         finishRun has run                     same payload as run:ending
     act:intro       an act's opening modal was shown      { act }
     map:shown       the road map was drawn
     modal:closed    a modal was closed
     stop:shown      a road stop screen was drawn          { type, node }
     battle:start    a battle began                        { kind, act, bossId, monster, node }
     battle:rendered the battle screen was redrawn
     turn:start      the player's turn began               { turn }
     unit:deployed   a unit entered your formation         { unit }
     unit:died       a unit died in cleanup                { unit, side: "ally" | "foe", sacrificed }
     cleanup:done    cleanup finished                      { died: [{ unit, side, sacrificed }] }
     battle:ending   victory is about to run; B intact     { kind, act, bossId, monster, node, turn, hp, hpStart, minHp, name, goldBefore }
     battle:won      victory has run                       same payload as battle:ending
     final:choice    the final choice screen was shown
     menu:shown      the main menu was drawn
     boar:open       the Horned Boar was opened
     dialogue:closed a dialogue (tsStorySay) finished and its box closed
     pact:chosen     a Draghul pact was answered           { choice }
     road:choice     a road-stop option was chosen         { kind, opt }
     shop:removed    a card was removed at the merchant

   A listener that throws is reported in the console and in window.__tsEventErrors;
   it never stops the other listeners or the game. */
window.TS_EVENTS = (function () {
  const map = new Map();
  const errors = (window.__tsEventErrors = window.__tsEventErrors || []);
  function on(name, fn) {
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(fn);
    return () => off(name, fn);
  }
  function off(name, fn) {
    const list = map.get(name);
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }
  function once(name, fn) {
    const stop = on(name, (p) => {
      stop();
      fn(p);
    });
    return stop;
  }
  function emit(name, payload) {
    const list = map.get(name);
    if (!list || !list.length) return;
    for (const fn of list.slice()) {
      try {
        fn(payload || {});
      } catch (e) {
        errors.push({ event: name, message: String(e && e.message), at: Date.now() });
        console.error("[TS_EVENTS] listener for " + name + " failed:", e);
      }
    }
  }
  // Run fn once test() is true. Checks now, then after each of the named events.
  // Gives up quietly after maxMs.
  function waitFor(test, names, fn, maxMs = 120000) {
    let done = false;
    const finish = () => {
      done = true;
      stops.forEach((s) => s());
      clearTimeout(timer);
    };
    const check = () => {
      if (done) return;
      let ok = false;
      try { ok = !!test(); } catch (e) { ok = false; }
      if (ok) {
        finish();
        fn();
      }
    };
    const stops = names.map((n) => on(n, () => setTimeout(check, 0)));
    const timer = setTimeout(finish, maxMs);
    check();
    return finish;
  }
  return { on, off, once, emit, waitFor, count: (n) => (map.get(n) || []).length, names: () => [...map.keys()] };
})();
