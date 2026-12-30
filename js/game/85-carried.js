/* Tales of Tsaragor — js/game/85-carried.js
   What you carried out of the camp matters (2026-12-18). Part 85, loads after 84-card-text.js.

   In the prologue you choose what you carried out of the burning camp (story.origin.carried).
   Each one ties you to a power that knows you:
     coin  Helion notices you sooner: his Golden Guard comes for you in every run (his banners on
           the road from Act I), and each of his fights you win pays 10 gold more.
     bell  the Keeper drops hints: at the start of each run he tells you how one hidden elite
           path is earned (the same secret a road stop voice can reveal).
     nail  Draghul comes sooner: he offers once your captain is at half health
           (not at 30%). Once per act, like for everyone else. */
(function () {
  const story = () => TS_STORE.get("story");
  const carried = () => story().origin?.carried || null;
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const later = (fn, ms = 900) => setTimeout(() => (window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(fn) : fn()), ms);
  const off = () => window.__autoKeep || !R || R.tsPrologue;

  /* ── the coin: Helion notices you ── */
  TS_EVENTS.on("run:start", () => {
    if (off() || carried() !== "coin") return;
    if (!R.tsHelion) {
      R.tsHelion = { placed: 0, won: 0 };
      const pool = R.route.slice(3, 9).flat().filter((x) => x.type === "battle" && !x.dstop && !x.monster && !x.tsGold && !x.tsRed && !x.tsGreyCloaks);
      const x = rnd(pool);
      if (x) { x.tsGold = "banner"; R.tsHelion.placed++; }
      try { save(); } catch (e) {}
    }
    later(() => say([["helion", rnd([
      "That coin in your pocket. My face, worn off. I'd know it anywhere, captain. I'll be seeing you.",
      "You still carry it. Good. Something of mine should travel with you.",
      "Spend it, or keep it. Either way, I always know where my coin is.",
    ])]]), 1400);
  });
  TS_EVENTS.on("battle:won", ({ battle } = {}) => {
    if (off() || carried() !== "coin") return;
    const n = R.active;
    if (n?.tsGold || (battle || B)?.encounter?.tsGold) { R.gold += 10; try { addLog("THE COIN: Helion's men carry more gold than they should. +10 gold."); } catch (e) {} }
  });

  /* ── the bell: the Keeper drops hints ── */
  TS_EVENTS.on("run:start", () => {
    if (off() || carried() !== "bell") return;
    const E = window.tsEliteV2 || {};
    const known = story().riteKnown || {};
    const seen = (b, p) => known[b + ":" + p] || (M.seen || []).includes("trained:" + b + ":" + p);
    const open = [];
    for (const b of Object.keys(E)) for (const p of Object.keys(E[b].paths || {})) if (E[b].rite?.[p] && !seen(b, p)) open.push([b, p]);
    if (!open.length) return;
    const [b, p] = rnd(open);
    TS_STORE.update("story", (s) => { s.riteKnown = { ...(s.riteKnown || {}), [b + ":" + p]: true }; });
    const who = String(C[b]?.name || b).split(",")[0];
    const how = String(E[b].rite[p]).replace(/^(Rite|Road)\s*·\s*/i, "");
    R.journal?.push(`The Keeper's hint: ${who} earns ${E[b].paths[p]} by this: ${how}`);
    later(() => say([
      ["keeper", "*the little bell in your pocket doesn't ring. I hear it anyway.* Here's something for the road, since you carry that."],
      ["keeper", `${who} can become ${E[b].paths[p]}. ${how} Don't ask me how I know.`],
    ]), 1600);
  });

  /* ── the nail: Draghul comes sooner ── */
  TS_EVENTS.on("turn:start", () => {
    if (off() || carried() !== "nail" || !B || B.tsPactOffered || (R.tsPactActs || []).includes(R.act || 0) || B.turn < 2) return;
    if (B.hp > 0 && B.hp <= R.max * 0.5 && (R.tsPacts || 0) < 5) {
      B.tsPactOffered = true;
      setTimeout(() => window.tsOfferPact?.(), 700);
    }
  });

  window.tsCarried = carried;
})();
/* ── end ts-carried ── */
