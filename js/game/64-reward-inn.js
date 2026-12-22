/* Tales of Tsaragor — js/game/64-reward-inn.js
   ════════════════════════════════════════════════════════════════════
   ts-reward-inn — the reward after a fight and the inn, reworked (mockup "Reward screen and
   inn", version A; burning left out on purpose).
   Reward after a fight:
     · No neutral filler (Strike, Field Medicine …) among the cards: all three come from your
       company. Two lean to the style your deck plays most, one comes from another style, and at
       least one is uncommon or better. About one time in four a card comes already trained
       ("Seasoned").
     · Or train a card instead, for free: the screen suggests three cards from your deck.
     · Taking nothing gives +10 gold.
     · A meter in the deck panel shows how the company leans across the captain's three styles.
   The inn:
     · The story stays as it is (chapter scenes and elite beats).
     · Every card that has done its deed trains tonight. Since 2026-12-18 everything at the inn ends the
       night (one thing a night), except talking around the fire.
     · Resting is always part of the night: "Sleep and march on" rests and ends the visit.
     · One thing for the evening: drill a green card (train one that hasn't done its deed),
       hire a blade (a Seasoned card for 30 gold), a long feast (+5 maximum health) or a quiet
       room (retire two cards). Each one ends with the night's rest. */
(function () {
  if (typeof C === "undefined" || typeof REWARDS === "undefined") return;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const base = (k) => (typeof baseCardId === "function" ? baseCardId(k) : String(k).split(":")[1] || k);
  const shuffleA = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || CARD_ART[base(k)])) || "";
  const owned = (id) => typeof tsNamedOwned === "function" && tsNamedOwned(id);
  const NEUTRAL = ["mend", "brace", "strike", "supplies", "rethink", "recon", "fielddressing", "rations"];

  /* ════════ 1. the three styles of every company (index = captain) ════════ */
  const STYLE_NAMES = [
    ["Combined Arms", "The Levy", "The Drill"],
    ["Blood Rites", "Martyrdom", "Rot"],
    ["Iron Wall", "Lone Blades", "Undying"],
    ["The Pack", "Bear Tamer", "Untamed"],
  ];
  const STYLE_CARDS = [
    [
      "archer rider scout standard bannerknight volley orders ts_cap_1 quartermaster field_orders hornblower combined_assault field_marshal",
      "recruit reinforce mobilise ts_cap_3 ts_cap_4 ts_cap_5 field_kitchen alarm_bell pitchfork_mob strength_numbers levy_banner",
      "guard pike sergeant laststand ts_cap_0 ts_cap_2 ts_cap_6 ts_cap_7 ts_cap_8 hold_position line_veteran spear_wall unbroken_line",
    ],
    [
      "acolyte drain rite bloodprice apostle ts_cap_9 ts_cap_11 cantor_wounds sanguine_font blood_altar red_debt",
      "follower offering heretic vessel prophet return gather nova horror ts_cap_10 ts_cap_12 ts_cap_13 ts_cap_14 last_rites bone_choir rise_faithful martyr_reliquary",
      "blight ts_cap_15 ts_cap_16 ts_cap_17 rat_swarm plague_doctor contagion mother_rot pestilence",
    ],
    [
      "veteran sentinel plate warder champion bastion findveteran ts_cap_18 ts_cap_19 ts_cap_20 spiked_pavise forsaken_armourer iron_bastion shatterplate iron_reckoning",
      "duelist blade resolve duel ts_cap_21 ts_cap_22 ts_cap_23 step_aside trophy_belt headtaker hang_trophies nameless_champion",
      "medic avenger tend ts_cap_24 ts_cap_25 ts_cap_26 scarred_recruit pain_wrath stitcher grave_wrappings the_unkillable",
    ],
    [
      "wolf pup matriarch ts_cap_27 ts_cap_28 ts_cap_29 ts_cap_33 litter_mother pack_hunter packmaster great_hunt",
      "handler bear command bond falconer oldbear whistle ts_cap_30 ts_cap_31 ts_cap_32 cave_mother cmd_maul cmd_rest cmd_stand bear_fury",
      "raven feralchant beastcall ts_cap_34 ts_cap_35 shadow_lynx tusked_boar raven_swarm white_stag stampede",
    ],
  ].map((co) => co.map((s) => new Set(s.split(" "))));
  function styleOf(co, k) {
    const b = base(k);
    const s = STYLE_CARDS[co] || [];
    for (let i = 0; i < s.length; i++) if (s[i].has(b)) return i;
    // elites lean into one style (71-elite-rework)
    return window.tsEliteStyleOf ? window.tsEliteStyleOf(co, b) : -1;
  }
  function styleCounts() {
    const n = [0, 0, 0];
    if (!R) return n;
    for (const k of R.deck || []) { const s = styleOf(R.company, k); if (s >= 0) n[s]++; }
    return n;
  }
  function strongest() {
    const n = styleCounts();
    const top = Math.max(...n);
    return n[R.captain] === top ? R.captain : n.indexOf(top);
  }
  window.tsStyleOf = styleOf;
  window.tsAddStyleCard = (co, st, id) => STYLE_CARDS[co]?.[st]?.add(id); // 97-broken-rares
  window.tsStyleNames = STYLE_NAMES;
  window.tsStyleLean = () => ({ names: STYLE_NAMES[R?.company] || [], counts: styleCounts(), top: R ? strongest() : -1 });

  /* ════════ 2. which cards are offered ════════ */
  const isUp = (id) => !!(C[id]?.uncommon || C[id]?.rare || C[id]?.rarity === "uncommon" || C[id]?.rarity === "rare");
  const seasoned = (id) => {
    if (typeof hasUpgradePaths !== "function" || !hasUpgradePaths(id)) return null;
    const path = rnd(Object.keys(cardUpgradePaths[id]));
    try { return registerTrainedCard(id, path) || null; } catch (e) { return null; }
  };
  const priorChoices = cardChoices;
  window.cardChoices = cardChoices = function (rare = false) {
    const out = priorChoices.apply(this, arguments);
    if (rare || !R || R.tsPrologue) return out;
    try {
      const co = R.company;
      const pool = (REWARDS[co] || []).filter((id) => C[id] && !C[id].eventOnly && !owned(id) && !NEUTRAL.includes(id));
      if (pool.length < 3) return out;
      const roll = (id) => (C[id].rare ? Math.random() < 0.18 : true);
      const top = strongest();
      const mine = shuffleA(pool.filter((id) => styleOf(co, id) === top || styleOf(co, id) < 0)).filter(roll);
      const other = shuffleA(pool.filter((id) => styleOf(co, id) >= 0 && styleOf(co, id) !== top)).filter(roll);
      let pick = [...mine.slice(0, 2), ...other.slice(0, 1)];
      for (const id of shuffleA(pool)) if (pick.length < 3 && !pick.includes(id)) pick.push(id);
      if (!pick.some(isUp)) {
        const up = shuffleA(pool.filter((id) => isUp(id) && !C[id].rare && !pick.includes(id)));
        const same = up.find((id) => styleOf(co, id) === top) || up[0];
        if (same) pick[styleOf(co, same) === top ? 1 : 2] = same;
      }
      // a road card from the Keeper's regulars (30-keeper) keeps its place
      const special = out.find((id) => !(REWARDS[co] || []).includes(id) && !NEUTRAL.includes(id));
      if (special && !pick.includes(special)) pick[2] = special;
      if (R.act >= 1 && Math.random() < 0.25) { // Seasoned cards only from Act II on (2026-12-18)
        const at = shuffleA([0, 1, 2]).find((i) => pick[i] !== special && (REWARDS[co] || []).includes(pick[i]) && seasoned(pick[i]));
        if (at !== undefined) pick[at] = seasoned(pick[at]) || pick[at];
      }
      return pick.slice(0, 3);
    } catch (e) {
      console.warn("ts-reward-inn choices", e);
      return out;
    }
  };

  /* ════════ 3. training a card: shared by the reward screen and the inn ════════ */
  const trainable = (k) => typeof canTrainCard === "function" && canTrainCard(k) && !String(k).startsWith("trained:");
  // after a fight only a card that has done its deed can train (2026-12-18): training is earned
  const deedReady = (i) => { try { return !!window.TS_DEEDS?.recAt?.(i)?.ready; } catch (e) { return false; } };
  function suggestions(n = 3) {
    const co = R.company, top = strongest();
    const D = window.TS_DEEDS;
    const seen = new Set();
    return R.deck
      .map((k, i) => ({ k, i }))
      .filter(({ k, i }) => trainable(k) && deedReady(i) && !seen.has(k) && seen.add(k))
      .map((x) => {
        let p = 0;
        try { const r = D?.recAt?.(x.i); const need = D?.need?.(x.k) || 1; p = r ? Math.min(1, (r.p || 0) / need) : 0; } catch (e) {}
        return { ...x, score: (styleOf(co, x.k) === top ? 10 : 0) + p * 3 + (C[x.k].cost || 0) * 0.3 + (C[x.k].type === "unit" ? 0.5 : 0) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, n);
  }
  function chooseCardModal(ctx, title, sub) {
    const seen = new Set();
    const list = R.deck
      .map((k, i) => (trainable(k) && (ctx !== "reward" || deedReady(i)) && !seen.has(k) && seen.add(k) ? `<button type="button" class="unit-button tsri-pickcard" onclick="tsTrainPaths(${i},'${ctx}')">${card(k)}</button>` : ""))
      .join("");
    modal(`<h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="grid">${list || "<p>No card can be trained.</p>"}</div>`, true);
  }
  window.tsTrainPaths = function (i, ctx) {
    const id = R?.deck?.[i];
    if (!id || !trainable(id)) return;
    const paths = hasUpgradePaths(id) ? Object.keys(cardUpgradePaths[id]) : [null];
    const opts = paths
      .map((p) => {
        let key = null;
        try { key = registerTrainedCard(id, p || undefined); } catch (e) {}
        if (!key || !C[key]) return "";
        return `<div class="tsri-path">${card(key)}<button type="button" class="primary" onclick="tsTrainDo(${i},'${p || ""}','${ctx}')">Train as ${esc(C[key].name)}</button></div>`;
      })
      .join("");
    const back = ctx === "reward" ? "tsRewardTrainAny()" : "tsInnDrill()";
    modal(`<h2>Train ${esc(C[id].name)}</h2><p>As it is now:</p><div class="tsri-now">${card(id)}</div><div class="tsri-paths">${opts}</div><div class="actions"><button type="button" onclick="${back}">← Another card</button></div>`, true);
  };
  window.tsTrainDo = function (i, path, ctx) {
    const id = R?.deck?.[i];
    if (!id || !trainable(id)) return;
    const key = registerTrainedCard(id, path || undefined);
    if (!key) return;
    R.deck[i] = key;
    R.journal.push("Trained " + C[id].name + " as " + C[key].name + (ctx === "reward" ? " after the fight." : " at the inn."));
    save();
    closeModal();
    if (ctx === "reward") return chooseReward(null);
    return camp("rest");
  };

  /* ════════ 4. the reward screen ════════ */
  const plainFight = (rw) => rw && rw.stage === "card" && !rw.elite && !rw.boss;
  window.tsRewardTrainAny = () => chooseCardModal("reward", "Train a card instead", "Only a card that has done its deed can train after a fight. Free of charge; you take no new card.");
  function meterHTML() {
    const L = window.tsStyleLean();
    if (!L.names.length) return "";
    const mx = Math.max(1, ...L.counts);
    const rows = L.names
      .map((nm, i) => `<div class="tsri-mrow${i === L.top ? " top" : ""}"><span>${esc(nm)}</span><s><u style="width:${Math.round((100 * L.counts[i]) / mx)}%"></u></s><b>${L.counts[i]}</b></div>`)
      .join("");
    return `<div class="tsri-meter"><div class="tssp-k small">Your company leans to</div>${rows}<p>Two of the cards on offer follow your strongest style.</p></div>`;
  }
  function decorate() {
    const rw = R?.reward;
    const sec = document.querySelector("#app > section.tssp");
    if (!rw || !sec || rw.stage !== "card" || sec.querySelector(".tsri-train")) return;
    const sug = suggestions(3);
    const tiles = sug
      .map(({ k, i }) => {
        const a = art(k);
        return `<button type="button" class="tsri-sug" onclick="tsTrainPaths(${i},'reward')">${a ? `<img src="${esc(a)}" alt="">` : ""}<b>${esc(C[k].name)}</b><small>${hasUpgradePaths(k) ? Object.keys(cardUpgradePaths[k]).length + " ways to train" : "+1 / +1"}</small></button>`;
      })
      .join("");
    const ready = R.deck.filter((k, i) => trainable(k) && deedReady(i)).length;
    const panel = ready
      ? `<div class="tsri-train"><div class="tsri-th"><span class="tssp-k">Or train a card instead</span><small>its deed is done · free · you take no new card</small></div><div class="tsri-sugs">${tiles}${ready > sug.length ? `<button type="button" class="tsri-sug any" onclick="tsRewardTrainAny()"><b>Another card…</b><small>${ready} deeds done</small></button>` : ""}</div></div>`
      : `<div class="tsri-train tsri-none"><div class="tsri-th"><span class="tssp-k">No card can train yet</span><small>a card trains here once it has done its deed</small></div></div>`;
    const cards = sec.querySelector(".tssp-cards");
    if (cards) cards.insertAdjacentHTML("afterend", panel);
    const deck = sec.querySelector(".tssp-deck");
    if (deck && !deck.querySelector(".tsri-meter")) deck.insertAdjacentHTML("afterbegin", meterHTML());
    if (plainFight(rw)) {
      const skip = sec.querySelector(".tssp-skip");
      if (skip) skip.textContent = "Take nothing · +10 gold";
      const subl = sec.querySelector(".tssp-sub");
      if (subl) subl.textContent = ready ? "Pick one card for your deck, train one whose deed is done, or march on with 10 gold." : "Pick one card for your deck, or march on with 10 gold.";
    }
  }
  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    try { decorate(); } catch (e) { console.warn("ts-reward-inn reward", e); }
    return r;
  };
  const priorPick = window.tsSpoilsPick;
  if (priorPick) window.tsSpoilsPick = function () {
    const r = priorPick.apply(this, arguments);
    try { decorate(); } catch (e) {}
    return r;
  };
  const priorSkip = window.tsSpoilsSkip;
  if (priorSkip) window.tsSpoilsSkip = function () {
    const rw = R?.reward;
    if (plainFight(rw)) {
      R.gold += 10;
      R.journal.push("Took no spoils and marched on with 10 gold.");
    }
    return priorSkip.apply(this, arguments);
  };

  /* ════════ 5. the inn ════════ */
  const innProper = () => R?.active?.type === "camp" && !R.active.tsDrillCost && !R.active.tsShopTrain && !R.active.dstop;
  // training the cards whose deeds are done no longer ends the evening
  const priorClose = closeModal;
  window.closeModal = closeModal = function () {
    const a = R?.active;
    if (innProper() && a.tsxTrained) {
      a.tsxTrained = false;
      const r = priorClose.apply(this, arguments);
      save();
      // one thing a night (2026-12-18): training your deeds ends the evening too
      if (screen === "stop" && R.active === a) camp("rest");
      return r;
    }
    return priorClose.apply(this, arguments);
  };
  const priorShowTraining = showInnTraining;
  window.showInnTraining = showInnTraining = function () {
    const r = priorShowTraining.apply(this, arguments);
    if (innProper())
      document.querySelectorAll("#modal button").forEach((b) => { if (/Back to the inn/.test(b.textContent)) b.textContent = "Done for the night"; });
    return r;
  };
  window.tsInnDrill = () => innProper() && chooseCardModal("inn", "Drill a green card", "Train one card that hasn't done its deed yet. Then the company sleeps.");
  const HIRE = 30;
  window.tsInnHire = function () {
    if (!innProper()) return;
    if (R.gold < HIRE) return toast("Hiring a blade costs " + HIRE + " gold.");
    const a = R.active;
    if (!a.tsHire) {
      const co = R.company, top = strongest();
      const pool = (REWARDS[co] || []).filter((id) => C[id] && !C[id].eventOnly && !owned(id) && hasUpgradePaths(id) && !C[id].rare);
      const mine = shuffleA(pool.filter((id) => styleOf(co, id) === top));
      const rest = shuffleA(pool.filter((id) => !mine.includes(id)));
      a.tsHire = [...mine.slice(0, 2), ...rest].slice(0, 3).map((id) => seasoned(id) || id);
      save();
    }
    const list = a.tsHire.map((k) => (C[k] ? `<button type="button" class="unit-button" onclick="tsInnHirePick('${esc(k)}')">${card(k)}</button>` : "")).join("");
    modal(`<h2>Hire a blade</h2><p>A seasoned hand for ${HIRE} gold: already trained. Then the company sleeps.</p><div class="grid">${list}</div>`, true);
  };
  window.tsInnHirePick = function (k) {
    const a = R?.active;
    if (!innProper() || !a.tsHire?.includes(k) || R.gold < HIRE || !C[k]) return;
    R.gold -= HIRE;
    R.deck.push(k);
    R.journal.push("Hired " + C[k].name + " at the inn for " + HIRE + " gold.");
    save();
    closeModal();
    camp("rest");
  };
  window.tsInnFeast = function () {
    if (!innProper()) return;
    R.max += 5;
    R.hp = Math.min(R.max, R.hp + 5);
    R.journal.push("A long feast at the inn: +5 maximum health.");
    save();
    camp("rest");
  };
  window.tsInnQuiet = function () {
    if (!innProper()) return;
    if (R.deck.length <= 8) return toast("Your deck is already as small as it can get.");
    R.active.tsQuiet = 2;
    camp("trim");
  };
  const priorTrim = trimCard;
  window.trimCard = trimCard = function (i) {
    const a = R?.active;
    if (!a?.tsQuiet || !innProper()) return priorTrim.apply(this, arguments);
    if (R.deck.length > 8 && R.deck[i]) {
      const id = R.deck.splice(i, 1)[0];
      R.journal.push("Retired " + (C[id]?.name || id) + " at the inn.");
      a.tsQuiet--;
      save();
    }
    if (a.tsQuiet > 0 && R.deck.length > 8) {
      closeModal();
      return campBase("trim");
    }
    delete a.tsQuiet;
    closeModal();
    return camp("rest");
  };
  const priorStop = showStop;
  window.showStop = showStop = function () {
    const r = priorStop.apply(this, arguments);
    if (!innProper()) return r;
    try {
      const q = (s) => document.querySelector(`#app .journey-stop button[onclick="camp('${s}')"]`);
      const rest = q("rest"), train = q("train"), trim = q("trim");
      if (!rest || document.querySelector("#app .tsri-inn")) return r;
      const box = rest.parentNode;
      if (train) {
        const n = window.tsDeedsReady?.() || 0;
        train.textContent = n ? `Deeds done · train ${n} card${n === 1 ? "" : "s"}` : "Deeds · none done yet";
      }
      const note = document.createElement("p");
      note.className = "tsri-inn";
      note.textContent = "The company always rests here. Train every card whose deed is done, then pick one thing for the evening, or just sleep.";
      box.prepend(note);
      if (train) note.after(train);
      const ev = [
        ["tsInnDrill()", "Drill a green card · train one card that hasn't done its deed"],
        ["tsInnHire()", `Hire a blade · a Seasoned card for ${HIRE} gold`],
        ["tsInnFeast()", "A long feast · +5 maximum health"],
      ];
      let after = train || note;
      for (const [fn, label] of ev) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tsri-ev";
        b.setAttribute("onclick", fn);
        b.textContent = label;
        if (fn === "tsInnHire()" && R.gold < HIRE) b.disabled = true;
        after.after(b);
        after = b;
      }
      if (trim) {
        trim.textContent = "A quiet room · retire two cards";
        trim.setAttribute("onclick", "tsInnQuiet()");
        trim.classList.add("tsri-ev");
        trim.disabled = R.deck.length <= 8;
        after.after(trim);
        after = trim;
      }
      rest.textContent = "Sleep and march on · +8 health";
      rest.classList.add("tsri-sleep");
      box.append(rest);
    } catch (e) {
      console.warn("ts-reward-inn inn", e);
    }
    return r;
  };
})();
/* ── end ts-reward-inn ── */
