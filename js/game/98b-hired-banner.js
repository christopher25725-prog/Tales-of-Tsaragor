/* Tales of Tsaragor — js/game/98b-hired-banner.js
   A second company under your banner (2026-12-22). Loads after 98-black-wagon.js, before 55-ui-scale.js.

   When Act II's map first opens, three beaten banners wait at the crossroads: one style from each of
   the other companies. Hire one and take a first card. From then on that style's cards turn up in your
   rewards (about every second one, always in the third place), so two companies' tricks can meet.
   Or walk on alone: +6 maximum health.
     R.tsBanner = { co, st } | { none: true }; R.tsBannerOffer = the three on offer.
   Six bridge cards, one per pair of companies, are offered with the first card and stay in the pool. */
(function () {
  if (typeof C === "undefined" || !window.tsStyleNames) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const X = (window.TS_RW_CUSTOM ??= {});
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const isBeast = (u) => !!(cd(u).beast || C[u?.id]?.beast);
  const log = (t) => typeof addLog === "function" && addLog(t);

  /* ── bridge cards: one for each pair of companies ── */
  // the pictures (ChatGPT, 2026-12-22)
  const ART = {
    br_volunteers: "assets/b3e17882f163.webp", br_oldnew: "assets/b8811287b311.webp",
    br_kennel: "assets/b3a30c8ddc6b.webp", br_bloodiron: "assets/005b5a5eeb6f.webp",
    br_feast: "assets/1b444d12b337.webp", br_collar: "assets/db5f0a1cf3fe.webp",
  };
  const def = (pair, id, name, cost, text, art, lore, extra) => {
    if (extra.type === "unit") troop(id, name, cost, extra.atk, extra.hp, "soldier", extra.role, { ...extra, text });
    else spell(id, name, cost, text, "rwSpell", "rites", extra);
    Object.assign(C[id], { eventOnly: true, uncommon: true, rare: false, rarity: "uncommon", tsBridge: pair });
    CARD_ART[id] = ART[id] || CARD_ART[art] || CARD_ART.veteran;
    CARD_LORE[id] = lore;
  };
  def("01", "br_volunteers", "Volunteers", 1, "Sacrifice an ally. Deploy two Recruits with +1/+1.", "gather", "The priest asked who'd go first. The sergeant said that was no way to run an army. They worked something out.",
    { target: "ally", rw: { ops: [["custom", "brVolunteers"]] } });
  def("02", "br_oldnew", "Old Guard, New Boys", 2, "Turn start: every ally that held its field gains 1 Armor for each turn it held (up to 3).", "ts_cap_0", "He doesn't teach them anything. He just stands there. After a week they're all standing like that.",
    { type: "unit", atk: 2, hp: 5, role: "veteran", rw: { turn: [["custom", "brOldNew"]] } });
  def("03", "br_kennel", "The Kennel Sergeant", 3, "Handler. Beasts beside it have +1 Attack. Deploy: summon a Recruit and a Young March Wolf.", "handler", "Treats the dogs like soldiers and the soldiers like dogs. Nobody's complained. The food's the same.",
    { type: "unit", atk: 2, hp: 5, role: "handler", handler: true, tsAdjAtk: 1, rw: { deploy: [["summonEach", ["recruit", "pup"]]] } });
  def("12", "br_bloodiron", "Blood for Iron", 1, "Pay 3 health. An ally gains 6 Armor and Scarred.", "rite", "Cool the blade in water and it holds. Cool it in blood and it remembers.",
    { target: "ally", rw: { ops: [["custom", "brBloodIron"]] } });
  def("13", "br_feast", "The Red Feast", 1, "Sacrifice an ally. Your beasts gain +2/+2 and every enemy unit gains Rot 1.", "offering", "They stopped hunting after that. Why would they hunt? They'd been fed.",
    { target: "ally", rw: { ops: [["custom", "brFeast"]] } });
  def("23", "br_collar", "The Spiked Collar", 1, "Equipment. Give an ally 3 Armor and Spiked. A beast also gains +2 Attack.", "spiked_pavise", "The smith measured the neck twice. Then he measured his own hand, to check it was all still there.",
    { target: "ally", rw: { ops: [["custom", "brCollar"]] } });
  X.brVolunteers = (ctx) => {
    const t = ctx.target; if (!t || t === "commander") return;
    sacrifice(t);
    const had = new Set(B.allies);
    for (let i = 0; i < 2 && live().length < 6; i++) summon("recruit");
    B.allies.filter((u) => !had.has(u)).forEach((u) => grow(u, 1, 1));
  };
  X.brOldNew = () => live().forEach((u) => armor(u, Math.min(3, Number(u.tsHeld) || 0)));
  X.brBloodIron = (ctx) => { const t = ctx.target; window.tsPlaguePay?.(3); if (t && t !== "commander") { armor(t, 6); t.tsScarred = true; } };
  X.brFeast = (ctx) => { const t = ctx.target; if (t && t !== "commander") sacrifice(t); live().filter(isBeast).forEach((u) => grow(u, 2, 2)); liveFoes().forEach((f) => window.tsAddRot?.(f, 1)); };
  X.brCollar = (ctx) => { const t = ctx.target; if (!t || t === "commander") return; armor(t, 3); X.fEquip?.(ctx, { spiked: true }); if (isBeast(t)) grow(t, 2); };
  const bridge = (a, b) => Object.keys(C).find((id) => C[id].tsBridge === [a, b].sort().join(""));

  /* ── what a style brings ── */
  const SAYS = [
    ["Many kinds of soldier, each making the next one better.", "Cheap Civilians. They die, and the others fight harder.", "They hold their ground, and get stronger every turn they do."],
    ["Pay in health, hit with it.", "Units that are worth more dead.", "Rot. It eats, it stays, it adds up."],
    ["Armor, spikes, and nobody getting past.", "One fighter alone, taking Trophies.", "Wounded units that hit harder and won't stay down."],
    ["Wolves. One bites, then they all bite.", "Bears, and the people brave enough to stand next to them.", "Wild beasts that strike the moment they arrive."],
  ];
  const pool = (co, st) => (REWARDS[co] || []).filter((id) => C[id] && window.tsStyleOf(co, id) === st && !C[id].eventOnly && !C[id].unique);
  function pick(co, st, not = [], rare = null) {
    const p = pool(co, st).filter((id) => !not.includes(id) && (rare === null ? C[id].rare ? Math.random() < 0.25 : true : !!C[id].rare === rare));
    return p.length ? rnd(p) : null;
  }
  window.tsBannerPool = pool;

  function offer() {
    const others = [0, 1, 2, 3].filter((c) => c !== R.company);
    return (R.tsBannerOffer ||= others.map((co) => {
      const st = Math.floor(Math.random() * 3), cards = [];
      for (let i = 0; i < 2; i++) { const id = pick(co, st, cards, false); if (id) cards.push(id); }
      const r = pick(co, st, cards, null); if (r) cards.push(r);
      const b = bridge(R.company, co); if (b) cards.push(b);
      return { co, st, cards };
    }));
  }
  let looking = null;
  function open() {
    if (!R || R.tsBanner || R.over) return;
    const list = offer();
    const banners = list.map((o, i) => `<button type="button" class="tshb-flag${looking === i ? " on" : ""}" style="--co:${CO[o.co].color}" onclick="tsBannerLook(${i})"><i>${CO[o.co].icon}</i><b>${esc(window.tsStyleNames[o.co][o.st])}</b><small>${esc(CO[o.co].name)}</small><p>${esc(SAYS[o.co][o.st])}</p></button>`).join("");
    const o = looking === null ? null : list[looking];
    const cards = o ? `<h3>They bring one of these with them</h3><div class="grid tshb-cards">${o.cards.map((id) => `<button type="button" class="unit-button" onclick="tsBannerHire(${looking},'${id}')">${card(id)}</button>`).join("")}</div>` : "";
    modal(`<div class="tshb"><small>THE CROSSROADS · A SECOND BANNER</small><h2>Three banners, and nobody left to carry them home.</h2><p>Hire one. Their cards will turn up in your rewards for the rest of the run.</p><div class="tshb-flags">${banners}</div>${cards}<div class="actions"><button type="button" onclick="tsBannerAlone()">Walk on alone (+6 maximum health)</button></div></div>`, true);
  }
  window.tsBannerOpen = open;
  window.tsBannerLook = (i) => { looking = i; open(); };
  window.tsBannerHire = function (i, id) {
    const o = R?.tsBannerOffer?.[i];
    if (!o || R.tsBanner || !o.cards.includes(id)) return;
    R.tsBanner = { co: o.co, st: o.st };
    R.deck.push(id);
    try { discover(id); } catch (e) {}
    R.journal?.push(`Hired a second banner at the crossroads: ${CO[o.co].name}, ${window.tsStyleNames[o.co][o.st]}. They brought ${C[id].name}.`);
    save(); closeModal(); header();
    toast(`${window.tsStyleNames[o.co][o.st]} marches with you.`);
  };
  window.tsBannerAlone = function () {
    if (!R || R.tsBanner) return;
    R.tsBanner = { none: true };
    R.max += 6; R.hp += 6;
    R.journal?.push("Left three banners standing at the crossroads and walked on alone. +6 maximum health.");
    save(); closeModal(); header();
  };

  /* ── when: Act II's map, once everything else has been said ── */
  const quiet = () => screen === "map" && document.getElementById("modal")?.classList.contains("hidden") && !document.querySelector(".tsb-talk");
  let waiting = false;
  TS_EVENTS.on("map:shown", () => {
    if (!R || R.tsPrologue || R.act !== 1 || R.tsBanner || R.over || waiting || screen !== "map") return;
    if (window.__autoKeep && !window.__bannerAsk) { const i = Math.floor(Math.random() * 3), o = offer()[i]; window.tsBannerHire(i, o.cards[o.cards.length - 1]); return; }
    waiting = true;
    looking = null;
    let tries = 0;
    (function wait() {
      if (!R || R.tsBanner || R.act !== 1 || screen !== "map" || tries++ > 200) { waiting = false; return; }
      if (!quiet()) return setTimeout(wait, 300);
      waiting = false;
      const go = () => open();
      if (R.tsBannerTold || !window.tsStorySay) return go();
      R.tsBannerTold = true;
      window.tsStorySay([
        ["narrator", "A crossroads, the morning after. Three banners stuck in the mud. Somebody won here, and it wasn't them."],
        ["narrator", "The ones who are left sit underneath. They look up when they see your colours. Not hopeful. Just cold."],
      ], go);
    })();
  });

  /* ── rewards ── */
  const priorChoices = cardChoices;
  window.cardChoices = cardChoices = function (rare = false) {
    const out = priorChoices.apply(this, arguments), b = R?.tsBanner;
    try {
      if (!b || b.none || !Array.isArray(out) || out.length < 3 || Math.random() > (rare ? 0.3 : 0.55)) return out;
      const last = out[out.length - 1];
      if (!(REWARDS[R.company] || []).includes(baseCardId(last))) return out; // the Keeper's regulars keep their place
      const br = bridge(R.company, b.co);
      const id = !rare && br && Math.random() < 0.15 ? br : pick(b.co, b.st, out, rare ? true : null);
      if (id && !out.includes(id)) return [...out.slice(0, -1), id];
    } catch (e) { console.warn("ts-hired-banner", e); }
    return out;
  };
})();
/* ── end ts-hired-banner ── */
