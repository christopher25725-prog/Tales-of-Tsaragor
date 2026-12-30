/* ════════════════════════════════════════════════════════════════════
   ts-summon-placement — you choose where your summoned units stand
   When something you do (a card, a Deploy effect, a Command, your captain's
   power) summons units of yours, each one is first put in a free field as
   before, then you get to move it: click an empty field of yours, or keep it
   where it is. Nothing else can be done until every summoned unit is placed.
   Not asked when:
     - the card says where they go (left and right, beside it, every empty
       field, takes its field…);
     - there is no other empty field to move to;
     - the summon happens during the enemy's turn;
     - the test bot is playing (window.__autoKeep).
   Moving the unit counts as a move (Formation coaches react), and a field with
   "Charge on entry" readies it like a normal deploy there.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const POSITIONAL = /\b(left|right|beside|next to|neighbou?r|adjacent|every empty|each empty|its field|their field|in its place|across from)\b/i;
  // only the sentence that summons decides: "Beasts next to it have +1 Attack. Deploy: summon a Wolf." lets you place the Wolf
  const SUMMON = /\b(summon|call|raise|bring|put|place|return|create|add)\w*\b/i;
  const positional = (text) => String(text).split(/(?<=[.!?])\s+/).filter((s) => SUMMON.test(s)).some((s) => POSITIONAL.test(s));
  let depth = 0;

  const placing = () => {
    if (!B?.tsPlace?.length) return null;
    while (B.tsPlace.length) {
      const u = B.allies.find((x) => x.uid === B.tsPlace[0] && x.hp > 0);
      if (u && freeFields().length) return u;
      B.tsPlace.shift();
    }
    return null;
  };
  window.tsPlacingUnit = placing;
  const freeFields = () => [0, 1, 2, 3, 4, 5].filter((s) => !B.allies.some((u) => u.hp > 0 && u.slot === s));

  // runs fn; any ally that appears during it (other than `keep`) is queued for placing
  function watch(fn, sourceId, keep) {
    return function () {
      if (!B || depth || window.__autoKeep) return fn.apply(this, arguments);
      const src = typeof sourceId === "function" ? sourceId.apply(this, arguments) : null;
      const kept = typeof keep === "function" ? keep.apply(this, arguments) : null;
      const before = new Set(B.allies.map((u) => u.uid));
      depth++;
      let r;
      try { r = fn.apply(this, arguments); } finally { depth--; }
      if (!B || R?.over) return r;
      if (src && C[src] && positional(C[src].text || "")) return r;
      const fresh = B.allies.filter((u) => u.hp > 0 && !before.has(u.uid) && !u.tsFixedSlot && !(kept != null && u.slot === kept));
      if (fresh.length && freeFields().length) {
        (B.tsPlace ??= []).push(...fresh.map((u) => u.uid));
        renderBattle();
      }
      return r;
    };
  }
  const handId = (i) => (B && Number.isInteger(i) ? B.hand[i] : null);
  const targetCard = () => (typeof targeting !== "undefined" && targeting && Number.isInteger(targeting.i) ? B.hand[targeting.i]
    : B && !targeting && attack !== null && B.allies[attack] ? B.allies[attack].cardId || B.allies[attack].id : null);

  // a unit its effect puts into a certain field stays there
  const priorSummon = summon;
  window.summon = summon = function () {
    const at = tsRequestedSlot, had = B ? new Set(B.allies) : null;
    const r = priorSummon.apply(this, arguments);
    // only the unit itself: what its own Deploy summons is still yours to place
    if (at != null && B && had) for (const u of B.allies) if (!had.has(u) && u.slot === at) u.tsFixedSlot = true;
    return r;
  };

  // what you do in a battle
  play = watch(play, (i) => handId(i));
  tsSelectDeployment = watch(tsSelectDeployment, () => handId(tsDeployChoice), (slot) => slot);
  allyTarget = watch(allyTarget, targetCard);
  enemyTarget = watch(enemyTarget, targetCard);
  if (typeof window.tsCaptainPower === "function") window.tsCaptainPower = watch(window.tsCaptainPower);
  Object.assign(window, { play, tsSelectDeployment, allyTarget, enemyTarget });

  // for blows that land after the click is over (the strike animation, Hunt at the end of the turn)
  window.tsWatchSummons = watch;

  // actions defined in later files, or answered with a button of their own
  window.addEventListener("load", () => {
    newTurn = window.newTurn = watch(newTurn); // later files (71, 72, 74) wrap it once more
    for (const f of ["tsHelionCall", "tsChooseCard", "withdraw", "cycleCard"])
      if (typeof window[f] === "function") window[f] = watch(window[f]);
  });

  // moving it
  window.tsPlaceSummon = function (slot) {
    const u = placing();
    if (!u || !freeFields().includes(slot)) return;
    u.slot = slot;
    if (!u.ready && typeof wingChargeAt === "function" && wingChargeAt(slot)) u.ready = true;
    if (typeof onAllyMoved === "function") onAllyMoved(u);
    addLog(C[u.cardId || u.id].name + " takes field " + (slot + 1) + ".");
    B.tsPlace.shift();
    renderBattle();
  };
  window.tsKeepSummon = function () {
    if (!placing()) return;
    B.tsPlace.shift();
    renderBattle();
  };

  // nothing else until they stand where you want them
  const block = (fn) => function () {
    if (placing()) return toast("Place the summoned unit first, or keep it where it stands.");
    return fn.apply(this, arguments);
  };
  play = block(play);
  endTurn = block(endTurn);
  withdraw = block(withdraw);
  if (typeof cycleCard === "function") cycleCard = block(cycleCard);
  if (typeof window.tsCaptainPower === "function") window.tsCaptainPower = block(window.tsCaptainPower);
  const priorEnemy = enemyTarget, priorAlly = allyTarget;
  enemyTarget = block(priorEnemy);
  // clicking the unit you're placing keeps it there
  allyTarget = function (i) {
    const u = placing();
    if (u) return B.allies[i] === u ? tsKeepSummon() : toast("Place the summoned unit first, or keep it where it stands.");
    return priorAlly.apply(this, arguments);
  };
  Object.assign(window, { play, endTurn, withdraw, enemyTarget, allyTarget });
  if (typeof cycleCard === "function") window.cycleCard = cycleCard;

  window.TS_EVENTS?.on?.("battle:end", () => { if (B) B.tsPlace = []; });

  TS_RENDER.battle.step("ts-summon-placement", {
    after() {
      const u = placing();
      if (!u) return;
      const name = C[u.cardId || u.id].name;
      const label = document.querySelector(".allied-formation-label span");
      label?.classList.add("tsp-label");
      if (label) label.innerHTML = `Place ${name}: choose an empty field. <button type="button" onclick="tsKeepSummon()">Keep it here</button>`;
      const free = freeFields();
      document.querySelectorAll(".allied-formation .formation-slot").forEach((el, i) => {
        if (free.includes(i) && el.classList.contains("vacant")) {
          el.classList.add("ts-deploy-open", "tsp-open");
          el.setAttribute("role", "button");
          el.tabIndex = 0;
          // as attributes: a handler set as a property was lost when the redraw was merged into the
          // page (99), so the field glowed but couldn't be clicked (2026-12-30)
          el.setAttribute("onclick", `tsPlaceSummon(${i})`);
          el.setAttribute("onkeydown", `if(event.key==='Enter'||event.key===' '){event.preventDefault();tsPlaceSummon(${i})}`);
        }
        if (i === u.slot) el.classList.add("tsp-placing");
      });
    },
  });
})();
