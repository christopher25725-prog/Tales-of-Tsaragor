/* Tales of Tsaragor — js/game/98c-helion.js
   Helion, Under the Bells: the last fight in three parts (2026-12-22). Loads after 98b, before 55-ui-scale.js.
   (69-tolls builds the fight, 82-act-four decides whether he can fall at all. This replaces what he does.)

     I   The Purse        He buys your strongest unit every third turn. With every elite free nobody takes
                          his coin, so he hires strangers instead: a golden man every second turn.
     II  The Receipts     Below two thirds. The strongest units you lost in this fight come back on his side.
                          From now on the bells toll every second enemy turn and hurt all your units (harder
                          the more Tolls you carry).
     III Under the Bells  Below one third. The bosses you beat on this road owed him: every enemy turn he
                          calls in one of their tricks, in order, and every second one his Attack grows by 1.

   He can't be skipped through: each part ends exactly at its line, however hard you hit.
   The freed answer: once a turn you may call one of two freed elites. Each comes once per fight and does
   what their style does. (Before, two of them hit him for 4 every turn on their own.) */
(function () {
  const H = window.tsMonsters?.ts_helion_final;
  if (!H || !C.ts_helion_final) return;
  const ID = "ts_helion_final";
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const temp = (u, n) => { if (u) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const say = (q) => { if (!window.__autoKeep) window.tsStorySay?.(q); };
  const pop = (u, mine, t) => window.tsKw?.pop?.(u, mine, t);
  const nm = (id) => String(C[id]?.name || id).split(",")[0];
  const here = () => B?.tsMonster?.id === ID;
  const mon = () => (here() ? B.foes.find((f) => f.id === ID) : null);
  const S = () => (B.tsHel ??= {});
  const toll = () => Number(R?.toll) || 0;
  const freed = () => Object.keys(window.tsFreed?.() || {}).filter((c) => window.tsKeepsakes?.[c]);
  const allFree = () => window.__tsAllFree || freed().length >= Object.keys(window.tsKeepsakes || {}).length;
  const strongest = (n = 1) => live().sort((a, b) => effectiveAttack(b) - effectiveAttack(a)).slice(0, n);
  const weakest = (n = 1) => live().sort((a, b) => a.hp - b.hp).slice(0, n);
  const bellDmg = () => 2 + (toll() >= 4 ? 1 : 0);
  const HP = () => 120 + 5 * toll();

  Object.assign(C[ID], {
    hp: 120,
    text: "Three parts, and none can be skipped. He buys your strongest unit every third turn. Below two thirds, the units you lost come back on his side and the bells begin to toll. Below one third, he calls in what your road's bosses owed him.",
  });
  H.rule = "Defeat Helion to win. With nobody across from him he strikes your captain.";

  function arrive(id, more = {}) {
    if (!C[id] || B.foes.length >= 6) return null;
    const u = unit(id), used = new Set(B.foes.map((x) => x.slot));
    u.slot = [1, 3, 0, 4, 5, 2].find((x) => !used.has(x));
    Object.assign(u, more);
    B.foes.push(u);
    return u;
  }

  /* ── the bosses of this road ── */
  TS_EVENTS.on("battle:won", (p = {}) => {
    const id = p.bossId;
    if (R && id && p.kind === "boss" && !(R.tsBeaten ||= []).includes(id)) R.tsBeaten.push(id);
  });
  const TRICK = {
    castellan: ["The Castellan's gate", "gains 8 Armor", (m) => armor(m, 8)],
    matriarch: ["The Matriarch's hounds", "calls two war hounds", () => { arrive("warhound"); arrive("warhound"); }],
    abbess: ["The Abbess's absolution", "takes your weakest unit", () => weakest().forEach((u) => { pop(u, true, "Erased"); u.hp = 0; })],
    collector: ["The Collector's ledger", "takes 3 health, and 1 more for each unit you've lost (up to 8)", () => { B.hp -= Math.min(8, 3 + (S().lost || []).length); }],
    marshal: ["The Marshal's volley", "deals 4 to your two weakest units", () => weakest(2).forEach((u) => tsDamageUnit(u, 4))],
    pitchmaster: ["The Pitchmaster's fire", "deals 6 to your strongest unit and 2 beside it", () => strongest().forEach((t) => { const near = live().filter((u) => Math.abs(u.slot - t.slot) === 1); tsDamageUnit(t, 6); near.forEach((u) => tsDamageUnit(u, 2)); })],
    saint: ["The Saint's hymn", "deals 2 to all your units", () => live().forEach((u) => tsDamageUnit(u, 2))],
    warden: ["The Warden's dead", "raises a Reliquary Guard", () => arrive("ts_rel_guard")],
    abbot: ["The Abbot's silence", "takes 3 Attack from your strongest unit", () => strongest().forEach((u) => { u.atk = Math.max(0, u.atk - 3); pop(u, true, "−3 Attack"); })],
  };
  const owed = () => { const l = (R?.tsBeaten || []).filter((id) => TRICK[id]); return l.length ? l : ["collector", "marshal", "saint"]; };
  const nextTrick = () => { const l = owed(); return TRICK[l[(S().trick || 0) % l.length]]; };

  /* ── the parts, and the line between them ── */
  const PART = ["The Purse", "The Receipts", "Under the Bells"];
  const lineOf = (m, p) => Math.ceil(m.max * (p === 0 ? 2 / 3 : 1 / 3));
  // he stops exactly at the line; whatever else you had left this moment is wasted on him
  function gate(m) {
    if (!m || !here()) return;
    const s = S(), p = s.part || 0;
    if (p >= 2 || m.hp > lineOf(m, p)) return;
    m.hp = lineOf(m, p);
    s.part = p + 1;
    s.partTurn = B.turn;
    m.armor = 0;
    (s.pending ||= []).push(s.part);
    if (B.tsMonster) B.tsMonster.last = undefined; // the bar follows his health again
  }
  function enterPart() {
    const s = S();
    if (!s.pending?.length) return;
    const p = s.pending.shift();
    if (p === 1) {
      const back = (s.lost || []).slice().sort((a, b) => b.atk + b.max - a.atk - a.max).slice(0, toll() >= 4 ? 3 : 2);
      const names = back.map((x) => arrive(x.id, { atk: x.atk, hp: Math.max(1, Math.ceil(x.max / 2)), max: x.max, tsBought: true })).filter(Boolean).map((u) => cd(u).name);
      if (!names.length) arrive("ts_pro_blade");
      addLog("THE RECEIPTS: " + (names.length ? names.join(", ") + " stand" + (names.length === 1 ? "s" : "") + " on his side now." : "Helion pays for another blade."));
      say([["helion", names.length ? "You lost these. I didn't. I keep everything I pay for." : "You haven't lost anyone yet. You will. I'll wait."], ["narrator", "Above you, very slowly, the bells begin to move."]]);
    } else {
      addLog("UNDER THE BELLS: Helion takes the glove off.");
      say([["helion", "Enough. *he takes the golden glove off and drops it* Everyone you beat on the way up here owed me. I'm calling it in."]]);
    }
  }
  const priorDamage = window.tsDamageUnit;
  window.tsDamageUnit = tsDamageUnit = function (u) {
    const r = priorDamage.apply(this, arguments);
    if (u?.id === ID) gate(u);
    return r;
  };
  const priorClean = cleanup;
  window.cleanup = cleanup = function () {
    if (!here()) return priorClean.apply(this, arguments);
    gate(mon());
    const r = priorClean.apply(this, arguments);
    while (B && here() && S().pending?.length) enterPart();
    return r;
  };
  TS_EVENTS.on("unit:died", ({ unit: u, side }) => {
    if (!here() || side !== "ally" || !u || u.id === "free_recruit" || !C[K(u)]) return;
    (S().lost ||= []).push({ id: K(u), atk: Math.max(1, u.atk || 0), max: Math.max(1, u.max || 1) });
  });
  TS_EVENTS.on("battle:start", () => {
    const m = mon();
    if (!m || S().ready) return;
    S().ready = true;
    C[ID].text = (allFree() ? "Three parts, and none can be skipped. Nobody here takes his coin, so he hires strangers." : "Three parts, and none can be skipped. He buys your strongest unit every third turn.") + " Below two thirds, the units you lost come back on his side and the bells begin to toll. Below one third, he calls in what your road's bosses owed him.";
    m.hp = m.max = HP();
    B.enemy = B.enemyMax = B.tsMonster.last = m.hp;
    deal();
    renderBattle();
  });

  /* ── his turn ── */
  const buys = () => (allFree() ? 2 : 3);
  H.pre = function (m) {
    const s = S(), p = s.part || 0;
    if (B.tsDraghul) m.hp = m.max; // 82: while anyone is still in the loop, he can't fall
    if (s.skip === B.turn) { addLog("Helion is held. He does nothing this turn."); return; }
    if (B.turn % buys() === 0) {
      if (allFree()) {
        const u = arrive(rnd(["ts_gold_lancer", "ts_gold_exec", "ts_pro_blade", "ts_pro_shield"]));
        if (u) addLog("Nobody here takes his coin. Helion hires a stranger: " + cd(u).name + ".");
      } else {
        const n = window.tsHelionBuy?.();
        if (n) { addLog("Helion buys " + n + "."); say([["helion", rnd(["Everyone has a price. I've already paid yours.", "Come here. You're mine now. You always were.", "I buy what I need. Today I need that one."])]]); }
      }
    }
    if (p >= 1 && (B.turn - (s.partOne ??= B.turn)) % 2 === 1) {
      const n = bellDmg();
      live().forEach((u) => tsDamageUnit(u, n));
      B.hp -= 1;
      addLog("THE BELLS TOLL: " + n + " damage to all your units, 1 to your captain.");
    }
    if (p >= 2) {
      const t = nextTrick();
      t[2](m);
      s.trick = (s.trick || 0) + 1;
      const up = s.trick % 2 === 0;
      if (up) m.atk += 1;
      addLog(t[0].toUpperCase() + ": Helion " + t[1] + "." + (up ? " (+1 Attack)" : ""));
    }
  };
  H.danger = () => {
    const s = B?.tsHel || {}, p = s.part || 0, out = [];
    if (s.skip === B.turn) return "Held: he does nothing this enemy turn";
    if (B.turn % buys() === 0) out.push(allFree() ? "Hires a golden man" : "Buys your strongest unit");
    if (p >= 1 && s.partOne !== undefined && (B.turn - s.partOne) % 2 === 1) out.push("Bells: " + bellDmg() + " to all your units");
    if (p >= 2) out.push(nextTrick()[0] + ": " + nextTrick()[1]);
    if (B.tsDraghul) out.push("Draghul pays for him: he can't fall");
    return PART[p] + " · " + (out.join(" · ") || (allFree() ? "nobody takes his coin" : "he counts his money"));
  };

  /* ── the freed ── */
  const CALL = [
    [["readies your two strongest units", () => strongest(2).forEach((u) => (u.ready = true))],
      ["brings two Recruits", () => { for (let i = 0; i < 2 && live().length < 6; i++) summon("recruit"); }],
      ["gives all your units 3 Armor", () => live().forEach((u) => armor(u, 3))]],
    [["hits Helion for 9", (m) => tsDamageUnit(m, 9)],
      ["gives you 1 energy and a card", () => { B.energy++; draw(1); }],
      ["puts Rot 2 on every enemy", () => liveFoes().forEach((f) => window.tsAddRot?.(f, 2))]],
    [["gives your weakest unit 6 Armor and Guard", () => weakest().forEach((u) => { armor(u, 6); u.guard = true; })],
      ["gives your strongest unit +4 Attack this turn", () => strongest().forEach((u) => temp(u, 4))],
      ["heals your captain for 5 and your units for 3", () => { B.hp = Math.min(R.max, B.hp + 5); live().forEach((u) => (u.hp = Math.min(u.max, u.hp + 3))); }]],
    [["sends a March Wolf, ready to bite", () => { const had = new Set(B.allies); if (live().length < 6) summon("wolf"); B.allies.filter((u) => !had.has(u)).forEach((u) => (u.ready = true)); }],
      ["holds Helion down: he does nothing this enemy turn", () => { S().skip = B.turn; const m = mon(); if (m) window.tsKw?.snare?.(m); }],
      ["gives all your units +1 Attack this turn", () => live().forEach((u) => temp(u, 1))]],
  ];
  const callOf = (id) => { for (let co = 0; co < 4; co++) { const st = window.tsEliteStyleOf ? window.tsEliteStyleOf(co, id) : -1; if (st >= 0) return CALL[co][st]; } return ["hits Helion for 6", (m) => tsDamageUnit(m, 6)]; };
  function deal() {
    const s = S();
    const left = freed().filter((id) => !(s.came || []).includes(id));
    s.offer = shuffle(left).slice(0, 2);
    s.calledTurn = undefined;
  }
  TS_EVENTS.on("turn:start", () => { if (here()) { deal(); if (window.__autoKeep && S().offer?.length) window.tsHelionCall(S().offer[0]); } });
  window.tsHelionCall = function (id) {
    if (!here() || !S().offer?.includes(id) || S().calledTurn === B.turn) return;
    const s = S(), c = callOf(id), m = mon();
    s.calledTurn = B.turn;
    (s.came ||= []).push(id);
    addLog(nm(id) + " " + c[0] + ".");
    c[1](m);
    cleanup();
    if (B && !checkEnd()) renderBattle();
  };
  TS_RENDER.battle.step("ts-helion-freed", {
    after() {
      const sec = document.querySelector("#app section.battle");
      if (!sec) return;
      let el = sec.querySelector(".tshe-call");
      const s = here() ? S() : null;
      if (!s || !s.offer?.length || s.calledTurn === B.turn) { el?.remove(); return; }
      if (!el) { el = document.createElement("div"); el.className = "tshe-call"; sec.appendChild(el); }
      const h = `<small>The freed · call one</small>` + s.offer.map((id) => `<button type="button" onclick="tsHelionCall('${id}')" title="${esc(nm(id))} comes once this fight"><img src="${esc(CARD_ART[id] || "")}" alt=""><span><b>${esc(nm(id))}</b>${esc(callOf(id)[0])}</span></button>`).join("");
      if (el.innerHTML !== h) el.innerHTML = h;
    },
  });
  window.TS_HELION = { PART, TRICK, callOf, gate };
})();
/* ── end ts-helion ── */
