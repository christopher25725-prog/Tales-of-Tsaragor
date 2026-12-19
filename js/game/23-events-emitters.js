/* Tales of Tsaragor — js/game/23-events-emitters.js
   Event emitters. MUST load after every feature file: wraps the outermost version of each core function.
   (24-prologue.js comes after it on purpose: it must be outermost to stop a prologue battle reaching rewards, records or history.)
   Part 23 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 23658–23798 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-events-emitters — keep this the LAST section of the file.
   ════════════════════════════════════════════════════════════════════
   Wraps the outermost version of each core function once and emits the
   events described in js/events.js, so listeners see the finished result
   of the whole wrapper chain. New features that only react to the game
   should listen to these events instead of wrapping functions. */
(function () {
  const E = TS_EVENTS;
  // Script-level function names must be reassigned directly as well as on window,
  // because the game's own code calls them by bare name.
  const SET = {
    beginRun: (w) => (beginRun = w), finishRun: (w) => (finishRun = w), actIntro: (w) => (actIntro = w),
    map: (w) => (map = w), closeModal: (w) => (closeModal = w), showStop: (w) => (showStop = w),
    beginBattle: (w) => (beginBattle = w), renderBattle: (w) => (renderBattle = w), newTurn: (w) => (newTurn = w),
    summon: (w) => (summon = w), cleanup: (w) => (cleanup = w), victory: (w) => (victory = w),
    finalChoice: (w) => (finalChoice = w), menu: (w) => (menu = w),
  };
  const wrap = (name, make) => {
    const prior = window[name];
    if (typeof prior !== "function") return console.warn("[TS_EVENTS] cannot wrap missing function " + name);
    const w = make(prior);
    window[name] = w;
    if (SET[name]) SET[name](w);
  };
  const alive = (list) => (list || []).filter((u) => u && u.hp > 0);
  const nodeOf = () => (R?.active ? { ...R.active } : null);
  const battleInfo = () => ({
    kind: R?.active?.type, act: R?.act, node: nodeOf(),
    bossId: B?.tsBoss?.id || B?.encounter?.tsBossId || R?.active?.tsBossId || null,
    monster: B?.tsMonster?.id || R?.active?.monster || null,
    turn: B?.turn, hp: B?.hp, hpStart: B?.tsHpStart ?? B?.hp, minHp: B?.tsMinHp ?? B?.hp, name: B?.name, goldBefore: R?.gold,
    recordBoss: B?.encounter?.tsBossId || R?.active?.tsBossId || null, // the ids the records have always used
    recordMonster: B?.tsMonster?.id || null,
  });

  wrap("beginRun", (prior) => function () {
    const before = R;
    const r = prior.apply(this, arguments);
    if (R && R !== before && !R.over) E.emit("run:start", { company: R.company, captain: R.captain });
    return r;
  });
  wrap("finishRun", (prior) => function (win, ending) {
    const p = { win: !!win, ending: ending || "", wasOver: !!R?.over, dev: document.body.classList.contains("ts-dev-active"), company: R?.company, captain: R?.captain, act: R?.act };
    E.emit("run:ending", p);
    const r = prior.apply(this, arguments);
    E.emit("run:end", p);
    return r;
  });
  wrap("actIntro", (prior) => function () {
    const r = prior.apply(this, arguments);
    E.emit("act:intro", { act: R?.act });
    return r;
  });
  wrap("map", (prior) => function () {
    const r = prior.apply(this, arguments);
    E.emit("map:shown");
    return r;
  });
  wrap("closeModal", (prior) => function () {
    const r = prior.apply(this, arguments);
    E.emit("modal:closed");
    return r;
  });
  wrap("showStop", (prior) => function () {
    const r = prior.apply(this, arguments);
    if (R?.active) E.emit("stop:shown", { type: R.active.type, node: R.active });
    return r;
  });
  wrap("beginBattle", (prior) => function () {
    const before = B;
    const r = prior.apply(this, arguments);
    if (B && B !== before) E.emit("battle:start", battleInfo());
    return r;
  });
  wrap("renderBattle", (prior) => function () {
    const r = prior.apply(this, arguments);
    if (B) E.emit("battle:rendered");
    return r;
  });
  wrap("newTurn", (prior) => function () {
    const r = prior.apply(this, arguments);
    if (B) E.emit("turn:start", { turn: B.turn });
    return r;
  });
  wrap("summon", (prior) => function () {
    const before = B ? B.allies.slice() : [];
    const r = prior.apply(this, arguments);
    if (B) for (const u of B.allies) if (!before.includes(u)) E.emit("unit:deployed", { unit: u });
    return r;
  });
  // Damage lands before cleanup, so a fresh casualty is already at 0 health when cleanup
  // starts; cleanup then removes it (or saves it, e.g. the Bell That Waits). A unit died
  // if it was on the field when cleanup began and is at 0 health afterwards. Each unit
  // is reported once (__tsDead).
  wrap("cleanup", (prior) => function () {
    const before = B ? [...B.allies.map((u) => [u, "ally"]), ...B.foes.map((u) => [u, "foe"])].filter(([u]) => u && !u.__tsDead) : [];
    const r = prior.apply(this, arguments);
    if (B) {
      const died = before.filter(([u]) => u.hp <= 0).map(([unit, side]) => ({ unit, side, sacrificed: !!(unit.tsSacrificed || unit.sacrificed) }));
      died.forEach((d) => (d.unit.__tsDead = true));
      for (const d of died) E.emit("unit:died", d);
      E.emit("cleanup:done", { died });
    }
    return r;
  });
  wrap("victory", (prior) => function () {
    const p = B && R ? battleInfo() : null;
    // victory() clears B; listeners of battle:won get the finished battle here
    if (p) p.battle = B;
    if (p) E.emit("battle:ending", p);
    const r = prior.apply(this, arguments);
    if (p) E.emit("battle:won", p);
    return r;
  });
  wrap("finalChoice", (prior) => function () {
    const r = prior.apply(this, arguments);
    // only when the choice is really on screen (Ring the Bells ends the run here instead)
    if (screen === "final") E.emit("final:choice");
    return r;
  });
  wrap("menu", (prior) => function () {
    const r = prior.apply(this, arguments);
    if (document.querySelector("#app .main-menu")) E.emit("menu:shown");
    return r;
  });
  wrap("tsBoar", (prior) => function () {
    const r = prior.apply(this, arguments);
    E.emit("boar:open");
    return r;
  });
  wrap("tsPact", (prior) => function (choice) {
    const r = prior.apply(this, arguments);
    E.emit("pact:chosen", { choice });
    return r;
  });
  wrap("tsRoad", (prior) => function (kind, opt) {
    const r = prior.apply(this, arguments);
    E.emit("road:choice", { kind, opt });
    return r;
  });
  wrap("tsShopRemove", (prior) => function () {
    const r = prior.apply(this, arguments);
    E.emit("shop:removed");
    return r;
  });
})();
/* ── end ts-events-emitters ── */
