/* Tales of Tsaragor — js/game/22-deeds.js
   Card deeds, named veterans and scars.
   Part 22 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. */
/* ════════════════════════════════════════════════════════════════════
   ts-deeds — cards earn their upgrades
   ════════════════════════════════════════════════════════════════════
   Every trainable card has a deed set by its role and cost (Guards take
   damage, archers deal it, cavalry and beasts kill, supports hold the
   field, followers fall, tactics are played). A card that has done its
   deed is Ready, and an inn trains every Ready card for free (no cap;
   training takes the evening, like resting). A trained card then works on a
   second deed, which makes it a Veteran: +1/+1 for units, a free draw for
   tactics, and a gilded frame.
   A unit trained at the inn takes a name ("Old Tam, Recruit"). A unit
   that falls in battle may come back with a scar (1 in 5), good or bad.
   Elites and named mercenaries keep their own rites and have no deeds.
   The drill yard and the merchant still train any card, for their price.

   Data: R.tsVet[cardKey] is a list with one record per copy of that card
   in R.deck, in deck order: { p, ready, name, scar, vet, f }.
   A unit played from the hand claims a free copy for the battle
   (u.tsCopy = { k, i }); summoned tokens claim nothing. */
(function () {
  const W = window.tsKw || {};
  const pop = W.pop || (() => {});
  const log = (t) => (typeof addLog === "function" ? addLog(t) : null);

  /* ── 1. deeds ──────────────────────────────────────────────────────── */
  const DEED = {
    absorb: { need: (c) => 8 + 4 * c, text: (n) => `Take ${n} damage` },
    damage: { need: (c) => 6 + 3 * c, text: (n) => `Deal ${n} damage` },
    kills: { need: (c) => 2 + Math.floor(c / 3), text: (n) => `Defeat ${n} enemy units` },
    turns: { need: (c) => 3 + c, text: (n) => `Hold the field for ${n} turns` },
    fall: { need: (c) => 2 + Math.floor(c / 3), text: (n) => `Fall or be sacrificed ${n} times` },
    play: { need: (c) => 3 + Math.floor(c / 2), text: (n) => `Be played ${n} times` },
  };
  const base = (k) => baseCardId(k);
  const stage = (k) => (String(k).startsWith("trained:") ? 2 : 1);
  function eligible(k) {
    const c = C[k];
    return !!c && !c.token && !c.enemy && !c.tsGhost && canTrainCard(base(k));
  }
  function kind(k) {
    const c = C[k] || {};
    if (c.type !== "unit") return "play";
    if (c.guard) return "absorb";
    if (c.role === "follower") return "fall";
    if (c.role === "support" || c.role === "handler" || c.handler) return "turns";
    if (c.role === "cavalry" || c.entry === "ready" || c.beast) return "kills";
    return "damage";
  }
  function need(k) {
    const cost = Math.max(0, Number(C[base(k)]?.cost) || 0);
    // pacing (bots): a card in steady use does its first deed late in Act I or in Act II,
    // and becomes a Veteran in Act II or III
    return Math.round(DEED[kind(k)].need(cost) * (stage(k) === 2 ? 3 : 1.25));
  }
  const done = (k, r) => (stage(k) === 1 ? r.ready : r.vet);
  function deedLine(k, r) {
    if (!eligible(k) || !r) return "";
    const n = need(k);
    if (stage(k) === 1) return r.ready ? "Deed done · train it at an inn" : `Deed: ${DEED[kind(k)].text(n)} · ${Math.min(r.p, n)}/${n}`;
    return r.vet ? "Veteran" : `Veteran deed: ${DEED[kind(k)].text(n)} · ${Math.min(r.p, n)}/${n}`;
  }

  /* ── 2. records: one per copy, kept in deck order ──────────────────── */
  const fresh = () => ({ p: 0, ready: false, name: null, scar: null, vet: false, f: 0 });
  const occ = (deck, j) => {
    let n = 0;
    for (let x = 0; x < j; x++) if (deck[x] === deck[j]) n++;
    return n;
  };
  function hookDeck() {
    const d = R?.deck;
    if (!d || Object.hasOwn(d, "splice")) return;
    // removing a card by index also removes that copy's record (JSON never sees this property)
    Object.defineProperty(d, "splice", {
      configurable: true,
      value: function (start) {
        const len = this.length;
        const s = start < 0 ? Math.max(0, len + start) : Math.min(start, len);
        const n = arguments.length < 2 ? len - s : Math.max(0, Math.min(arguments[1], len - s));
        const gone = [];
        for (let j = s; j < s + n; j++) gone.push([this[j], occ(this, j)]);
        const r = Array.prototype.splice.apply(this, arguments);
        const V = R?.tsVet;
        if (V) gone.sort((a, b) => b[1] - a[1]).forEach(([k, i]) => V[k]?.splice(i, 1));
        return r;
      },
    });
  }
  function sync() {
    if (!R?.deck) return {};
    hookDeck();
    const V = (R.tsVet ??= {});
    const count = {};
    for (const k of R.deck) count[k] = (count[k] || 0) + 1;
    for (const k of Object.keys(V)) if (!count[k]) delete V[k];
    for (const [k, n] of Object.entries(count)) {
      if (!eligible(k)) {
        delete V[k];
        continue;
      }
      const a = (V[k] ??= []);
      while (a.length < n) a.push(fresh());
      if (a.length > n) a.length = n;
    }
    return V;
  }
  const recAt = (index) => {
    const k = R.deck[index];
    return sync()[k]?.[occ(R.deck, index)] || null;
  };
  const recOf = (u) => (u?.tsCopy ? R?.tsVet?.[u.tsCopy.k]?.[u.tsCopy.i] || null : null);

  /* ── 3. names ──────────────────────────────────────────────────────── */
  const NAMES = [
    ["Old Tam", "Bren", "Pell", "Garrick", "Jory", "Marten", "Rook", "Edda", "Sim the Younger", "Wil Corrow", "Holt", "Long Ada", "Kester", "Nim", "Osric"],
    ["Brother Silt", "Sister Grael", "Penitent Yorr", "Deacon Lume", "Brother Ashby", "Sister Morrin", "Sister Ennet", "Brother Quill", "Sister Vey", "Penitent Cobb"],
    ["Nine-Fingers", "Grave Annick", "Halfhang", "the Quiet One", "Burnt Oswin", "Lucky Ned", "Three-Oaths", "Coffin Moll", "Ironjaw", "Saltblood"],
    ["Bracken", "Sorrel", "Hollin", "Rowan", "Moss", "Greyback", "Tansy", "Brindle", "Kestle", "Wych"],
  ];
  function newName() {
    const pool = NAMES[R.company] || NAMES[0];
    const used = new Set(Object.values(R.tsVet || {}).flat().map((r) => r.name).filter(Boolean));
    const free = pool.filter((n) => !used.has(n));
    if (free.length) return free[Math.floor(Math.random() * free.length)];
    return pool[Math.floor(Math.random() * pool.length)] + " the " + ["Second", "Third", "Younger"][Math.floor(Math.random() * 3)];
  }
  const titled = (k, r) => (r?.name ? r.name + ", " + C[k].name : C[k]?.name || "");

  /* ── 4. scars ──────────────────────────────────────────────────────── */
  const SCARS = {
    hardened: { name: "Hardened", good: true, text: "+1 Health." },
    steady: { name: "Steady", good: true, text: "Enters the field with 2 Armor." },
    vengeful: { name: "Vengeful", good: true, text: "+1 Attack each time an ally falls (up to +2)." },
    shaken: { name: "Shaken", good: false, text: "−1 Attack on the turn it enters." },
    limping: { name: "Limping", good: false, text: "Cannot attack on the turn it enters." },
  };
  const SCAR_CHANCE = 1 / 5;
  const GOOD = ["hardened", "steady", "vengeful"],
    BAD = ["shaken", "limping"];
  const rollScar = () => {
    const from = Math.random() < 2 / 3 ? GOOD : BAD; // two good scars for every bad one
    return from[Math.floor(Math.random() * from.length)];
  };

  /* ── 5. battle: claim a copy, count deeds ──────────────────────────── */
  function credit(u, what, n = 1) {
    const r = recOf(u);
    if (!r || !B || n <= 0) return;
    const k = u.tsCopy.k;
    if (kind(k) !== what || done(k, r)) return;
    r.p += n;
    if (r.p < need(k)) return;
    if (stage(k) === 1) {
      r.ready = true;
      log(titled(k, r) + " has done its deed: it can be trained at an inn.");
      pop(u, true, "Deed done");
    } else {
      r.vet = true;
      grow(u, 1, 1);
      log(titled(k, r) + " is a Veteran now (+1/+1).");
      pop(u, true, "Veteran");
    }
    (B.tsxDone ??= []).push(titled(k, r) + (stage(k) === 1 ? " · ready to train" : " · Veteran"));
  }
  function grow(u, a, h) {
    u.atk += a;
    u.hp += h;
    u.max += h;
  }
  function claim(u, k) {
    const recs = sync()[k];
    if (!recs?.length) return;
    const busy = new Set((B.allies || []).filter((x) => x !== u && x.hp > 0 && x.tsCopy?.k === k).map((x) => x.tsCopy.i));
    const i = recs.findIndex((r, j) => !busy.has(j));
    if (i < 0) return;
    u.tsCopy = { k, i };
    const r = recs[i];
    if (r.vet && C[k].type === "unit") grow(u, 1, 1);
    if (r.scar === "hardened") grow(u, 0, 1);
    if (r.scar === "steady") u.armor = Math.min(20, (u.armor || 0) + 2);
    if (r.scar === "shaken") {
      u.atk -= 1;
      u.rwTemp = (u.rwTemp || 0) - 1; // given back at the end of the turn, like any "this turn" change
    }
    if (r.scar === "limping") u.ready = false;
  }
  // which unit came from the hand
  const priorPay = pay;
  pay = function (i) {
    const k = B?.hand?.[i];
    const r = priorPay.apply(this, arguments);
    if (!B || !k || !C[k]) return r;
    if (C[k].type === "unit") B.tsxHand = k;
    else tacticPlayed(k);
    return r;
  };
  window.pay = pay;
  function tacticPlayed(k) {
    const recs = sync()[k];
    if (!recs?.length) return;
    // a Veteran tactic draws a card; with several copies, as many times per battle as there are Veterans
    const vets = recs.filter((r) => r.vet).length;
    const used = ((B.tsxVetDraw ??= {})[k] ??= 0);
    if (vets > used) {
      B.tsxVetDraw[k]++;
      draw(1);
      log("Veteran " + C[k].name + ": draw a card.");
    }
    const j = recs.findIndex((r) => !done(k, r));
    if (j < 0) return;
    credit({ tsCopy: { k, i: j }, atk: 0, hp: 0, max: 0 }, "play", 1);
  }
  const priorSummon = summon;
  summon = function (id) {
    if (!B) return priorSummon.apply(this, arguments);
    const before = new Set(B.allies);
    const want = B.tsxHand;
    const r = priorSummon.apply(this, arguments);
    if (want) {
      const u = B.allies.find((x) => !before.has(x) && (x.cardId || x.id) === want);
      if (u) {
        B.tsxHand = null;
        claim(u, want);
      }
    }
    return r;
  };
  window.summon = summon;
  // taking damage (Guards)
  const priorDmg = tsDamageUnit;
  tsDamageUnit = function (u, n) {
    if (B && u?.tsCopy && n > 0 && B.allies.includes(u)) credit(u, "absorb", Math.round(n));
    return priorDmg.apply(this, arguments);
  };
  window.tsDamageUnit = tsDamageUnit;
  // dealing damage and kills
  const priorHit = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const old = enemy?.hp;
    const r = priorHit.apply(this, arguments);
    if (B && attacker?.tsCopy && enemy && old > 0) {
      credit(attacker, "damage", Math.max(0, old - Math.max(0, enemy.hp)));
      if (enemy.hp <= 0) credit(attacker, "kills", 1);
    }
    return r;
  };
  window.hitEnemyWithDevour = hitEnemyWithDevour;
  // attacks on the enemy captain
  const captainHit = (a) => {
    if (a?.tsxE0 == null || !B) return;
    credit(a, "damage", Math.max(0, a.tsxE0 - B.enemy));
    delete a.tsxE0;
  };
  const priorTarget = enemyTarget;
  enemyTarget = function (i) {
    const a = B && !targeting && attack !== null && i < 0 ? B.allies[attack] : null;
    if (a?.tsCopy && a.ready) a.tsxE0 = B.enemy;
    const r = priorTarget.apply(this, arguments);
    if (a && !a.ready) captainHit(a); // no strike animation: it has landed already
    return r;
  };
  window.enemyTarget = enemyTarget;
  const priorAfter = window.tsAfterAllyAttack;
  window.tsAfterAllyAttack = function (a) {
    captainHit(a);
    return priorAfter?.apply(this, arguments);
  };
  // holding the field
  const priorTurn = newTurn;
  newTurn = function () {
    const r = priorTurn.apply(this, arguments);
    if (B) for (const u of B.allies) if (u.hp > 0) credit(u, "turns", 1);
    return r;
  };
  window.newTurn = newTurn;
  // falling: deeds, scars, Vengeful
  const priorCleanup = cleanup;
  cleanup = function () {
    if (!B) return priorCleanup.apply(this, arguments);
    const before = B.allies.slice();
    const r = priorCleanup.apply(this, arguments);
    if (!B) return r;
    const gone = before.filter((u) => !B.allies.includes(u) && u.hp <= 0);
    for (const u of gone) {
      for (const v of B.allies)
        if (v.hp > 0 && recOf(v)?.scar === "vengeful" && (v.tsxVeng || 0) < 2) {
          v.tsxVeng = (v.tsxVeng || 0) + 1;
          v.atk++;
        }
      const rec = recOf(u);
      if (!rec) continue;
      credit(u, "fall", 1);
      rec.f = (rec.f || 0) + 1;
      if (u.sacrificed || u.tsSacrificed) continue;
      if (rec.name) log(rec.name + " falls. The company will carry them back.");
      if (Math.random() < SCAR_CHANCE) {
        const s = rollScar();
        rec.scar = s;
        log(titled(u.tsCopy.k, rec) + " will carry a scar: " + SCARS[s].name + ".");
        (B.tsxDone ??= []).push(titled(u.tsCopy.k, rec) + " · scar: " + SCARS[s].name);
      }
    }
    return r;
  };
  window.cleanup = cleanup;
  // after the battle: say what changed
  TS_EVENTS.on("battle:won", () => {
    const list = B?.tsxDone;
    if (!list?.length) return;
    setTimeout(() => toast(list.slice(0, 4).join(" · ") + (list.length > 4 ? " …" : "")), 600);
  });

  /* ── 6. the inn: train every card that has done its deed, for free ──── */
  const innProper = () => R?.active?.type === "camp" && !R.active.tsDrillCost && !R.active.tsShopTrain;
  const readyIdx = () => {
    sync();
    return R.deck.map((k, i) => (stage(k) === 1 && recAt(i)?.ready && canTrainCard(k) ? i : -1)).filter((i) => i >= 0);
  };
  window.tsDeedsReady = () => (R ? readyIdx().length : 0);
  function moveRecord(oldKey, k, newIndex) {
    const V = sync();
    const r = V[oldKey]?.splice(k, 1)[0] || fresh();
    const newKey = R.deck[newIndex];
    const isUnit = C[newKey]?.type === "unit";
    const rec = { ...fresh(), name: r.name || (isUnit ? newName() : null), scar: r.scar, f: r.f || 0 };
    if (eligible(newKey)) (V[newKey] ??= []).splice(occ(R.deck, newIndex), 0, rec);
    sync();
    return rec;
  }
  const priorShowTraining = showInnTraining;
  showInnTraining = function () {
    if (!innProper()) return priorShowTraining.apply(this, arguments);
    const ready = readyIdx();
    const opts = ready
      .map((i) => {
        const k = R.deck[i];
        return `<button type="button" class="unit-button" onclick="trainInnCard(${i})" aria-label="Train ${C[k].name}">${card(k)}<span>${hasUpgradePaths(k) ? "Deed done · choose a path" : C[k].type === "unit" ? "Deed done · +1 Attack · +1 Health" : "Deed done · −1 energy cost"}</span></button>`;
      })
      .join("");
    const working = R.deck
      .map((k, i) => (stage(k) === 1 && eligible(k) && !recAt(i)?.ready ? `<li><b>${C[k].name}</b> · ${deedLine(k, recAt(i)).replace(/^Deed: /, "")}</li>` : ""))
      .filter(Boolean);
    modal(
      `<h2>Train your company</h2><p>${ready.length ? "Every card that has done its deed can be trained tonight, free of charge. Training takes the evening: there's no rest after it." : "No card has done its deed yet."}</p><div class="grid">${opts}</div>` +
        (R.active.tsxTrained ? `<button type="button" onclick="closeModal()">Done for the night</button>` : "") +
        (working.length ? `<details class="tsx-working"><summary>Still proving themselves (${working.length})</summary><ul>${working.join("")}</ul></details>` : ""),
      true,
    );
  };
  window.showInnTraining = showInnTraining;
  const priorTrain = trainInnCard;
  trainInnCard = function (index, path) {
    const id = R?.deck?.[index];
    if (!id) return;
    const k = occ(R.deck, index);
    if (innProper()) {
      if (!recAt(index)?.ready || !canTrainCard(id)) return toast("This card hasn't done its deed yet.");
      if (hasUpgradePaths(id) && !path) return chooseInnUpgrade(index, id);
      const trained = registerTrainedCard(id, path);
      if (!trained) return;
      R.deck[index] = trained;
      const rec = moveRecord(id, k, index);
      R.journal.push("Trained " + C[id].name + " as " + titled(trained, rec) + " at the inn.");
      R.active.tsxTrained = true;
      save();
      if (readyIdx().length) return showInnTraining();
      return closeModal(); // ends the evening (below)
    }
    // the drill yard and the merchant: their own price, any card
    const r = priorTrain.apply(this, arguments);
    if (R?.deck?.[index] && R.deck[index] !== id) moveRecord(id, k, index);
    return r;
  };
  window.trainInnCard = trainInnCard;
  // training takes the evening: once a card is trained, closing the list ends the visit
  const priorClose = closeModal;
  closeModal = function () {
    const r = priorClose.apply(this, arguments);
    if (innProper() && R.active.tsxTrained) completeStop();
    return r;
  };
  window.closeModal = closeModal;
  // the inn's buttons: free training and the surgeon
  const priorStop = showStop;
  showStop = function () {
    const r = priorStop.apply(this, arguments);
    if (!innProper() || R.active.dstop) return r;
    const btn = document.querySelector(`#app .journey-stop button[onclick="camp('train')"]`);
    if (btn) {
      const n = readyIdx().length;
      btn.textContent = n ? `Train · ${n} ready` : "Train · no deeds done yet";
      btn.disabled = false; // even with none ready it shows who is close
      btn.classList.toggle("tsx-has-ready", n > 0);
      // Rest first, Train right below it
      const rest = document.querySelector(`#app .journey-stop button[onclick="camp('rest')"]`);
      if (rest && rest.parentNode === btn.parentNode) {
        btn.parentNode.prepend(rest);
        rest.after(btn);
      }
    }
    const bad = scarred().length;
    if (btn && bad && !document.querySelector("#app .tsx-surgeon"))
      btn.insertAdjacentHTML("afterend", `<button class="tsx-surgeon" onclick="tsTendScars()">See the surgeon · ${SURGEON} gold a scar</button>`);
    return r;
  };
  window.showStop = showStop;
  const SURGEON = 10;
  const scarred = () => R.deck.map((k, i) => (C[k]?.type === "unit" && recAt(i)?.scar && !SCARS[recAt(i).scar]?.good ? i : -1)).filter((i) => i >= 0);
  window.tsTendScars = function () {
    if (!innProper()) return;
    const list = scarred()
      .map((i) => {
        const k = R.deck[i],
          s = SCARS[recAt(i).scar];
        return `<button type="button" class="unit-button" onclick="tsTendScar(${i})" ${R.gold < SURGEON ? "disabled" : ""}>${card(k)}<span>${esc(titled(k, recAt(i)))} · ${s.name}: ${s.text}</span></button>`;
      })
      .join("");
    modal(`<h2>The surgeon</h2><p>${SURGEON} gold to set a bone or still a shaking hand. You have ${R.gold} gold.</p><div class="grid">${list || "<p>No scars that need tending.</p>"}</div>`, true);
  };
  window.tsTendScar = function (i) {
    const rec = recAt(i);
    if (!innProper() || !rec?.scar || SCARS[rec.scar].good || R.gold < SURGEON) return;
    R.gold -= SURGEON;
    R.journal.push("The surgeon tended " + titled(R.deck[i], rec) + " (" + SCARS[rec.scar].name + ").");
    rec.scar = null;
    save();
    if (scarred().length) return window.tsTendScars();
    closeModal();
    showStop();
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* ── 7. how a card shows its record ────────────────────────────────── */
  function dress(html, k, r) {
    if (!r) return html;
    if (r.name) html = html.replace(/<h3>([^<]*)<\/h3>/, (m, t) => `<h3>${esc(r.name)}<small class="tsx-of">${t}</small></h3>`);
    if (r.vet) html = html.replace(/(<div\b[^>]*\bclass="card)\b/, "$1 tsx-vet");
    const s = r.scar && SCARS[r.scar];
    if (s) html = html.replace(/<\/div>\s*$/, `<span class="tsx-scar ${s.good ? "good" : "bad"}" title="${esc(s.text)}">${s.name}</span></div>`);
    return html;
  }
  // a unit on the field
  const priorCard = window.card;
  window.card = card = function (id, extra = "", u = null) {
    const html = priorCard.apply(this, arguments);
    return u?.tsCopy && B?.allies?.includes(u) ? dress(html, u.tsCopy.k, recOf(u)) : html;
  };
  // the deck: every copy with its name, scar and deed
  const priorDeck = showDeck;
  showDeck = function () {
    const r = priorDeck.apply(this, arguments);
    if (!R?.deck) return r;
    sync();
    const els = document.querySelectorAll("#modal .grid > .card");
    if (els.length !== R.deck.length) return r;
    els.forEach((el, i) => {
      const k = R.deck[i],
        rec = recAt(i);
      if (!rec) return;
      el.outerHTML = `<div class="tsx-deckcard${done(k, rec) ? " tsx-done" : ""}">${dress(el.outerHTML, k, rec)}<small class="tsx-deed">${esc(deedLine(k, rec))}</small></div>`;
    });
    return r;
  };
  window.showDeck = showDeck;

  /* ── 8. for the Chronicles ─────────────────────────────────────────── */
  window.tsVeteransOfRun = function () {
    const V = sync();
    const out = [];
    for (const [k, recs] of Object.entries(V))
      for (const r of recs)
        if (r.name) out.push({ name: r.name, card: C[k]?.name || k, vet: !!r.vet, scar: r.scar ? SCARS[r.scar]?.name : null, falls: r.f || 0 });
    return out;
  };
  window.TS_DEEDS = { DEED, SCARS, kind, need, deedLine, sync, recAt, eligible };
})();
/* ── end ts-deeds ── */
