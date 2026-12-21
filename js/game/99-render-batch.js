/* Tales of Tsaragor — js/game/99-render-batch.js
   One redraw per action (2026-12-21). Part 99, loads before 55-ui-scale.js.

   Many features wrap the same game actions, and each wrapper ends with renderBattle().
   So starting a turn redrew the whole battle screen 7 times in a row (about 100 ms, a
   visible hitch), playing a card twice, deploying a unit three times. Only the last
   redraw is ever seen.

   While one of these actions runs, renderBattle() now only notes that a redraw is due;
   when the outermost action returns, the battle screen is drawn once. Timers that run
   later (the enemy turn, animations) draw as before. Nothing changes if the battle has
   ended in the meantime (B gone or another screen up). The "battle:rendered" event still fires
   for every redraw asked for, so rules that check the board after each change work as before.

   window.tsRenderBatch.stats() shows how many redraws were saved;
   window.tsRenderBatch.off() switches it off for testing. */
(function () {
  let depth = 0, pending = false, saved = 0, drawn = 0, enabled = true;
  const real = window.renderBattle;
  if (typeof real !== "function") return;

  const onBattle = () => typeof B !== "undefined" && B && (typeof screen === "undefined" || screen === "battle") && document.querySelector("#app section.battle");

  function batched() {
    if (enabled && depth > 0) {
      if (pending) saved++;
      pending = true;
      // the game rules that listen for a redraw (Draghul, the Watch's Warrant, pacts, records…)
      // still hear about every one, at the same moment as before; only the drawing waits
      if (typeof B !== "undefined" && B && window.TS_EVENTS) TS_EVENTS.emit("battle:rendered");
      return;
    }
    drawn++;
    return real.apply(this, arguments);
  }
  window.renderBattle = renderBattle = batched;

  function flush() {
    if (!pending) return;
    pending = false;
    if (onBattle()) { drawn++; real(); }
  }

  // wrap an action so that the redraws inside it collapse into one at the end
  function batch(name) {
    const inner = window[name];
    if (typeof inner !== "function" || inner.tsBatched) return;
    const wrapped = function () {
      depth++;
      try { return inner.apply(this, arguments); }
      finally {
        depth--;
        if (depth === 0) flush();
      }
    };
    wrapped.tsBatched = true;
    window[name] = wrapped;
    // classic scripts declare these as global functions; rebind the global name too
    try { (0, eval)(name + " = window." + name); } catch (e) {}
  }

  const ACTIONS = ["newTurn", "play", "endTurn", "allyTarget", "enemyTarget", "tsSelectDeployment", "resolveSpell", "useCaptainAbility", "relicCycle", "attack"];
  // wrap last, after every feature has added its own wrappers (some do so on load)
  function install() { ACTIONS.forEach(batch); }
  if (document.readyState === "complete") setTimeout(install, 0);
  else window.addEventListener("load", () => setTimeout(install, 0), { once: true });

  window.tsRenderBatch = {
    stats: () => ({ drawn, saved }),
    stale: () => enabled && depth > 0 && pending,
    off: () => { enabled = false; },
    on: () => { enabled = true; },
  };
})();
/* ── end ts-render-batch ── */
