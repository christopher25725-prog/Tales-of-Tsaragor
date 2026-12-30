/* ════════════════════════════════════════════════════════════════════
   ts-playtest-2026-12-17 — a friend's first session
   1. The Ashen Abbess's final form says what Erase does (her card had no text).
   2. Blood Paid: every health your own cards cost counts (they used to "lose" it),
      and the keyword says where to see it.
   3. Damage boosts show on the hand cards: with the Ritualist's Blood Rites (or anything
      else that adds to your next ritual) a damaging ritual shows the boosted number.
   4. Keeping cards at the end of the turn:
        · right-click a hand card during your turn to mark it to keep (a pin shows);
          with marks, End Turn keeps them and ends in one click;
        · without marks, the keep step opens with a suggestion already ticked
          (the cards you kept last turn, else your most expensive ones): one more click.
   5. Arrows: picking a tactic or ritual that needs a target draws an arrow from it to your
      mouse (attacking units already had their own).
   (The bigger hand and numbers are in 08-display.js and css/15-story-codex.css; fewer,
   shorter loot mules in 59; Siphon Swarm in 07.)
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof C === "undefined") return;

  /* ════════ 1. the Abbess ════════ */
  if (C.ts_ash_abbess_unit)
    C.ts_ash_abbess_unit.text = "Erase: any unit she damages dies at once. If she erases six of your units, the run is lost. Kill her to win.";

  /* ════════ 2. Blood Paid ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  X.xPayX ??= (ctx, n) => window.tsPlaguePay?.(n, ctx);
  const toPay = (c) => {
    const ops = c?.rw?.ops;
    if (Array.isArray(ops) && ops.some((o) => o[0] === "loseHp")) c.rw = { ...c.rw, ops: ops.map((o) => (o[0] === "loseHp" ? ["custom", "xPayX", o[1]] : o)) };
  };
  for (const id of Object.keys(C)) toPay(C[id]);
  for (const b of Object.keys(window.cardUpgradePaths || {})) for (const p of Object.keys(cardUpgradePaths[b] || {})) { toPay(cardUpgradePaths[b][p]); toPay(C["trained:" + b + ":" + p]); }
  try {
    const G = window.tsEliteKeywords;
    if (G) G["Blood Paid"] = "The health your own cards have cost your captain this battle. The count is shown under your captain, next to Fallen.";
  } catch (e) {}
  if (C.apostle) C.apostle.text = C.apostle.text.replace("+1 for every 3 Blood Paid this battle", "+1 for every 3 health you've paid this battle (Blood Paid)");

  /* ════════ 3. boosted damage on the hand cards ════════ */
  const LEGACY_DMG = new Set(["damage", "drain", "aoe", "volley", "nova", "blight"]);
  const boosted = (id) => {
    const c = C[id];
    if (!B || !c || c.type === "unit") return 0;
    if (!(c.damaging || LEGACY_DMG.has(c.effect))) return 0;
    const n = Number(B.ritualBonus);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  if (typeof battleHandCard === "function") {
    const priorHand = battleHandCard;
    battleHandCard = function (id) {
      const html = priorHand.apply(this, arguments);
      const n = boosted(id);
      if (!n) return html;
      return html.replace(/(Deal|deal) (\d+) damage/g, (m, d, x) => `${d} <b class="tsp-boost" title="Boosted by +${n}">${Number(x) + n}</b> damage`);
    };
    window.battleHandCard = battleHandCard;
  }

  /* ════════ 4. keeping cards ════════ */
  const retained = (id) => (window.tsRetained ? window.tsRetained(id) : !!C[id]?.retain);
  const lim = () => (window.tsKeepLimit ? window.tsKeepLimit() : 2);
  // pins are kept as card ids (the hand's order changes as you play)
  function indicesFor(ids) {
    const used = new Set(), out = [];
    for (const id of ids) {
      const i = B.hand.findIndex((h, j) => h === id && !used.has(j) && !retained(h));
      if (i >= 0) { used.add(i); out.push(i); }
    }
    return out.slice(0, lim());
  }
  // a right-click mark sticks to the exact card you clicked: we remember its place in the hand,
  // and follow it as cards are played (removed) or drawn (added at the end)
  function pinned() {
    const old = B.tsPinHand || [], idx = B.tsPinIdx || [];
    if (!idx.length) return [];
    const map = new Map();
    let j = 0;
    for (let i = 0; i < old.length && j < B.hand.length; i++) {
      if (old[i] === B.hand[j]) { map.set(i, j); j++; }
    }
    const now = idx.map((i) => map.get(i)).filter((x) => x !== undefined && !retained(B.hand[x]));
    B.tsPinIdx = now;
    B.tsPinHand = B.hand.slice();
    return now.slice(0, lim());
  }
  function suggestion() {
    const last = indicesFor(B.tsLastKept || []);
    if (last.length) return last;
    return B.hand.map((id, i) => [i, typeof battleCardCost === "function" ? battleCardCost(id) : C[id]?.cost || 0])
      .filter(([i]) => !retained(B.hand[i])).sort((a, b) => b[1] - a[1]).slice(0, lim()).map((x) => x[0]);
  }
  const priorEnd = endTurn;
  window.endTurn = endTurn = function () {
    try {
      const busy = !B || targeting || (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) || B.tsPicks?.length || B.tsKeepDone === B.turn || window.__autoKeep;
      const over = B && B.hand.filter((id) => !retained(id)).length > lim();
      if (!busy && over && !B.tsKeepMode) {
        const pins = pinned();
        B.tsKeepMode = true;
        if (pins.length) {
          B.tsKeepSel = pins;
          B.tsLastKept = pins.map((i) => B.hand[i]);
          B.tsPinIdx = [];
          return priorEnd.apply(this, arguments);
        }
        B.tsKeepSel = suggestion();
        return renderBattle();
      }
      if (B?.tsKeepMode) { B.tsLastKept = (B.tsKeepSel || []).map((i) => B.hand[i]); B.tsPinIdx = []; }
    } catch (e) { console.warn("ts-playtest keep", e); }
    return priorEnd.apply(this, arguments);
  };
  window.tsTogglePin = function (i) {
    if (!B || !B.hand[i]) return;
    if (B.tsKeepMode) return play(i); // after End Turn: right-click picks a card to keep, like a left-click
    const id = B.hand[i];
    if (retained(id)) return toast("Retain: this card stays in your hand anyway.");
    const pins = pinned();
    const at = pins.indexOf(i);
    if (at >= 0) pins.splice(at, 1);
    else if (pins.length >= lim()) return toast("You can keep " + lim() + " cards. Right-click a marked card to unmark it.");
    else pins.push(i);
    B.tsPinIdx = pins;
    B.tsPinHand = B.hand.slice();
    renderBattle();
  };
  // the hovered card's big preview sits on top of it, so remember which hand card the mouse is on
  let hovered = -1;
  document.addEventListener("mouseover", (e) => {
    const h = e.target.closest?.("#app section.battle .hand .hand-card");
    if (h) hovered = [...document.querySelectorAll("#app section.battle .hand .hand-card")].indexOf(h);
    else if (!e.target.closest?.("#art-preview, .art-preview, .tsx-preview")) hovered = -1;
  }, true);
  document.addEventListener("contextmenu", (e) => {
    if (!B || !document.querySelector("#app section.battle")) return;
    const h = e.target.closest?.("#app section.battle .hand .hand-card");
    let i = h ? [...document.querySelectorAll("#app section.battle .hand .hand-card")].indexOf(h) : -1;
    if (i < 0 && e.target.closest?.("#art-preview, .art-preview, .tsx-preview")) i = hovered;
    // no browser menu ("Save image…") anywhere in a battle
    e.preventDefault();
    if (i >= 0) window.tsTogglePin(i);
  }, true);
  TS_RENDER.battle.step("ts-playtest-keep", {
    after() {
      if (!B) return;
      const cards = document.querySelectorAll("#app section.battle .hand .hand-card");
      if (!B.tsKeepMode) {
        const pins = new Set(pinned());
        cards.forEach((el, i) => el.classList.toggle("tsp-pinned", pins.has(i)));
      }
      const bar = document.querySelector("#app .tsr-keep-bar span");
      if (bar && !bar.dataset.tsp) {
        bar.dataset.tsp = "1";
        bar.insertAdjacentHTML("beforeend", " <em class=\"tsp-tip\">Tip: right-click cards during your turn to mark them; End Turn then keeps them at once.</em>");
      }
    },
  });

  /* ════════ 5. targeting arrows ════════ */
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "tsp-arrow");
  svg.innerHTML = `<defs><marker id="tsp-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs><path class="tsp-glow"/><path class="tsp-shaft" marker-end="url(#tsp-head)"/>`;
  const add = () => document.body && !svg.isConnected && document.body.appendChild(svg);
  add(); document.addEventListener("DOMContentLoaded", add);
  let mouse = null;
  function source() {
    if (!B || R?.over) return null;
    try {
      if (targeting && Number.isInteger(targeting.i)) {
        const el = document.querySelectorAll("#app section.battle .hand .hand-card")[targeting.i];
        const c = C[B.hand[targeting.i]];
        return el ? { el: el.querySelector(".card") || el, unitsOnly: !!(c && (c.unitOnly || c.target === "foeUnit" || ["targetShot", "decisiveStrike", "wideSwing"].includes(c.effect))), ally: c && (c.target === "ally" || c.target === "beast" || (typeof isAllyEffect === "function" && isAllyEffect(c))) } : null;
      }
      // units attacking already draw their own arrow (08-display), so only tactics get this one
    } catch (e) {}
    return null;
  }
  function draw() {
    const s = source();
    if (!s || !mouse) { svg.classList.remove("on"); return; }
    const r = s.el.getBoundingClientRect();
    const x1 = r.left + r.width / 2, y1 = r.top + Math.min(40, r.height / 4);
    let [x2, y2] = mouse;
    // snap to the card under the mouse
    const hit = document.elementFromPoint(x2, y2)?.closest?.(s.unitsOnly ? ".formation-slot .card" : ".formation-slot .card, .tsx-enemy-commander, .enemy-commander, .commander");
    if (hit) { const h = hit.getBoundingClientRect(); x2 = h.left + h.width / 2; y2 = h.top + h.height / 2; }
    const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.max(60, Math.abs(x2 - x1) * 0.25);
    const d = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
    svg.querySelector(".tsp-shaft").setAttribute("d", d);
    svg.querySelector(".tsp-glow").setAttribute("d", d);
    svg.classList.toggle("ally", !!s.ally);
    svg.classList.toggle("snap", !!hit);
    svg.classList.add("on");
  }
  let raf = 0;
  document.addEventListener("mousemove", (e) => {
    mouse = [e.clientX, e.clientY];
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); });
  });
  TS_RENDER.battle.step("ts-playtest-arrow", { after() { add(); draw(); } });
  window.addEventListener("tsz:change", draw);
  // leaving the battle hides it
  const priorRender = window.render;
  if (typeof priorRender === "function") window.render = function () { const r = priorRender.apply(this, arguments); try { if (!B) svg.classList.remove("on"); } catch (e) {} return r; };
})();
