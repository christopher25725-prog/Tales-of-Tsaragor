/* Tales of Tsaragor — js/game/28-iron.js
   Lifetime Iron (2026-12-12). Part 28, loads after 27-contracts.js.

   Orsound turns the night back every loop, but Draghul is the god of iron, and iron doesn't
   forget. The Corruption you END a run with is added to a lifetime Iron total,
   story.iron = { total, reinerSeen, … }. Tiers:
     5  Iron-touched:  every run starts at Corruption 1; Draghul's pact gets a fourth option.
     12 Iron-sworn:    temper a card in iron at an inn (+2 Attack, +1 Health, Corruption +1);
                       Wren and the buyers pay a quarter more; the Watch won't start work for
                       a captain already corrupted this run.
     25 Draghul's own: a new finale choice, "Draghul's Own": Helion kneels to you.
   The Keeper (Orsound) weakens at the Horned Boar as the tiers rise (and looks better when they fall).
   Losing it: in a run, story choices wash Corruption out (window.tsCleanse); across loops,
   ringing the bells burns 12 Iron away and burying the Gravedigger 6. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const IR = () => story().iron || {};
  const setIron = (o) => TS_STORE.update("story", (s) => { s.iron = { ...(s.iron || {}), ...o }; });
  const TIERS = [[5, "Iron-touched"], [12, "Iron-sworn"], [25, "Draghul's own"]];
  const tierOf = (t) => TIERS.filter(([n]) => t >= n).length;
  const total = () => IR().total || 0;
  const tier = () => tierOf(total());
  const tierName = (t) => (t ? TIERS[t - 1][1] : "Untouched");
  window.tsIron = () => ({ total: total(), tier: tier(), name: tierName(tier()), next: TIERS[tier()]?.[0] || null });
  const dev = () => document.body.classList.contains("ts-dev-active");
  const corr = () => R?.tsCorruption || 0;

  /* ── losing Corruption in a run ── */
  window.tsCleanse = function (n, why) {
    if (!R || !n || corr() <= 0) return;
    const was = corr();
    R.tsCorruption = Math.max(0, was - n);
    R.journal.push(`${why || "Something washed the iron out of you"}: Corruption ${was} → ${R.tsCorruption}.`);
    // dropping back below 3 loosens Iron-blooded, and gives the captain's health back
    if (R.tsIronBlooded && R.tsCorruption < 3) {
      R.tsIronBlooded = false;
      R.max += 5;
      R.hp = Math.min(R.max, R.hp + 5);
      R.journal.push("The iron loosens: no longer Iron-blooded. Your captain's maximum health returns.");
    }
    if (R.tsDraghulOwn && R.tsCorruption < 5) R.tsDraghulOwn = false;
    window.toast?.(`Corruption ${was} → ${R.tsCorruption}`);
    try { header(); } catch (e) {}
  };

  /* ── the carry-over: what you end a run with ── */
  TS_EVENTS.on("run:ending", ({ win, ending, dev: d } = {}) => {
    if (d || dev() || !R || R.tsIronCounted) return;
    R.tsIronCounted = true;
    const before = total(), add = corr();
    let t = before + add;
    if (win && ending === "bells") t = Math.max(0, t - 12);
    setIron({ total: t, last: add, runs: (IR().runs || 0) + 1 });
    R.tsIronNote = { before, add, after: t, bells: win && ending === "bells" };
  });
  TS_EVENTS.on("run:end", () => {
    const n = R?.tsIronNote;
    if (!n || (!n.add && !n.bells && !n.before)) return;
    const box = document.querySelector("#app .journey-stop article");
    if (!box || box.querySelector(".tsi-note")) return;
    const tb = tierOf(n.before), ta = tierOf(n.after);
    const line = (n.add ? `The iron remembers: +${n.add}. ` : "") + (n.bells ? "The bells rang, and burned some of it away. " : "") +
      `Lifetime Iron ${n.after}${ta ? ` · ${tierName(ta)}` : ""}.` + (ta > tb ? ` You are ${tierName(ta)} now.` : ta < tb ? " The iron's grip on you loosens." : "");
    box.insertAdjacentHTML("beforeend", `<p class="tsi-note">✠ ${esc(line)}</p>`);
  });

  /* ── tier 1, Iron-touched: start corrupted, and a fourth pact ── */
  TS_EVENTS.on("run:start", () => {
    if (!R || dev() || tier() < 1 || R.tsIronStart) return;
    R.tsIronStart = true;
    window.tsCorrupt?.(1);
    R.journal.push(`The iron remembers you (${tierName(tier())}, lifetime Iron ${total()}): Corruption 1.`);
  });
  new MutationObserver(() => {
    if (tier() < 1) return;
    const box = document.querySelector("#modal .tsd-choices");
    if (!box || box.querySelector(".tsi-pact")) return;
    const refuse = box.querySelector(".tsd-refuse");
    const btn = `<button class="tsi-pact" onclick="tsPactIron()">Make me his. <i>Heal your captain to full, and every ally gains +2 Attack this battle · Corruption +2</i></button>`;
    if (refuse) refuse.insertAdjacentHTML("beforebegin", btn); else box.insertAdjacentHTML("beforeend", btn);
  }).observe(document.getElementById("modal") || document.body, { childList: true, subtree: true });
  window.tsPactIron = function () {
    closeModal();
    if (!B || !R) return;
    B.hp = R.max;
    (B.allies || []).filter((u) => u.hp > 0).forEach((u) => (u.atk += 2));
    R.tsPacts = (R.tsPacts || 0) + 1;
    window.tsCorrupt?.(2);
    R.journal.push("Took Draghul's pact: made his.");
    addLog("DRAGHUL: \"Mine, then.\" Your captain is whole, and your company's arms grow heavier with iron.");
    renderBattle();
  };

  /* ── tier 2, Iron-sworn: tempering cards in iron at an inn ── */
  const isIron = (id) => /^trained:[^:]+:iron$/.test(String(id));
  function registerIron(base) {
    const key = "trained:" + base + ":iron";
    if (C[key]) return key;
    const b = C[base];
    if (!b || b.type !== "unit") return null;
    const w = { ...b, atk: (b.atk || 0) + 2, hp: (b.hp || 0) + 1, name: "Iron " + b.name, tsIron: true };
    w.text = (b.text ? b.text + " " : "") + "Tempered in Draghul's iron.";
    Object.defineProperty(C, key, { value: w, configurable: true });
    CARD_ART[key] = CARD_ART[base] || (typeof EMBEDDED_ASSETS !== "undefined" ? EMBEDDED_ASSETS[b.img] : "");
    CARD_LORE[key] = "The iron went in warm. It hasn't cooled since.";
    return key;
  }
  window.tsTemperCard = (id) => registerIron(baseCardId(id));
  const restoreIron = () => { for (const id of R?.deck || []) if (isIron(id) && !C[id]) registerIron(id.split(":")[1]); };
  restoreIron();
  TS_EVENTS.on("run:start", restoreIron);
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (isIron(id) ? false : priorCanTrain(id));
  TS_EVENTS.on("stop:shown", () => {
    const a = R?.active;
    if (!a || a.type !== "camp" || tier() < 2 || a.tsTempered) return;
    setTimeout(() => {
      const box = document.querySelector("#app .journey-stop .actions");
      if (!box || box.querySelector(".tsi-temper")) return;
      box.insertAdjacentHTML("beforeend", `<button class="tsi-temper" onclick="tsTemper()">Temper a card in iron · +2 Attack, +1 Health; Corruption +1</button>`);
    }, 60);
  });
  window.tsTemper = function () {
    const a = R?.active;
    if (!a || a.type !== "camp" || a.tsTempered || tier() < 2) return;
    const pool = R.deck.map((id, i) => [id, i]).filter(([id]) => C[id]?.type === "unit" && id === baseCardId(id) && !C[id].token);
    window.__tsTemperPick = pool.map((p) => p[1]);
    modal(`<h2>Temper a card in iron</h2><p>Draghul's iron makes it stronger. It won't take any other training after this.</p><div class="grid">${pool.map(([id, i]) => `<button type="button" class="unit-button" onclick="tsTemperPick(${i})">${card(id)}</button>`).join("")}</div>`, true);
  };
  window.tsTemperPick = function (i) {
    const a = R?.active, ok = window.__tsTemperPick;
    window.__tsTemperPick = null;
    closeModal();
    if (!a || a.tsTempered || !ok?.includes(i) || !R.deck[i]) return;
    const base = R.deck[i], k = registerIron(base);
    if (!k) return;
    R.deck[i] = k;
    a.tsTempered = true;
    window.tsCorrupt?.(1);
    R.journal.push(`Tempered ${C[base].name} in iron.`);
    window.toast?.(`${C[k].name} · Corruption +1`);
    document.querySelector("#app .tsi-temper")?.remove();
    save();
  };
  // iron cards in the hand get the iron look too (they aren't tagged with their id there)
  TS_EVENTS.on("battle:rendered", () => {
    for (const hc of document.querySelectorAll("#app .hand .hand-card")) {
      const m = /play\((\d+)\)/.exec(hc.querySelector(".unit-button")?.getAttribute("onclick") || "");
      const el = hc.querySelector(".card");
      if (el) el.classList.toggle("tsi-iron-card", isIron(m && B?.hand?.[+m[1]]));
    }
  });
  // patrons: Wren and the buyers pay more; the Watch won't start work for a corrupted captain
  window.tsIronPay = (n) => (tier() >= 2 ? n + Math.round(n / 4) : n);
  const watch1 = window.tsJobs?.watch1;
  if (watch1) { const prior = watch1.ok; watch1.ok = () => !(tier() >= 2 && corr() >= 2) && (!prior || prior()); }

  /* ── tier 3, Draghul's own: a new ending ── */
  const ART = { ending: "assets/6260ce305a3b.webp" };
  window.tsIronArt = ART;
  TS_EVENTS.on("final:choice", () => {
    if (tier() < 3) return;
    setTimeout(() => {
      const box = document.querySelector("#app .journey-stop .actions");
      if (box && !box.querySelector(".tsi-ending")) box.insertAdjacentHTML("beforeend", `<button class="tsi-ending" onclick="finishRun(true,'iron')">Claim the iron. Make Helion kneel, and take Draghul's throne yourself.</button>`);
    }, 50);
  });
  TS_EVENTS.on("run:end", ({ win, ending }) => {
    if (!(win && ending === "iron")) return;
    const sec = document.querySelector("#app .journey-stop");
    const h = sec?.querySelector("h1"), p = sec?.querySelector("article > p"), ep = sec?.querySelector(".tsb-epitaph");
    if (h) h.textContent = "Draghul's Own.";
    if (p) p.textContent = "The Saint falls, and Helion turns to you with his hand out, the way he always does. This time you don't take it. The iron in your blood has been waiting for this for a hundred loops, and it answers you now, not him. The abbey floor splits, iron comes up through the stone like roots, and Helion, the Golden Captain, goes down on one knee. He looks almost relieved. Your company walks out of the abbey and doesn't stop walking. Nobody in Tsáragor will ever sell them again, and nobody in Tsáragor will ever be safe from them.";
    if (ep) ep.textContent = "\"I kept your stool for you. You won't need it now.\" — the keeper";
    if (sec) { sec.classList.add("tse-ending-art", "tse-ending-iron"); sec.style.setProperty("--tse-art", `url("${new URL(ART.ending, location.href).href}")`); }
    setIron({ crowned: (IR().crowned || 0) + 1 });
  });
  TS_EVENTS.on("final:choice", () => {
    if (tier() < 3) return;
    setTimeout(() => say([["helion", "There's more iron in you than in me now, captain. I can feel it from here."], ["helion", "Draghul's own. I wanted that name for a hundred loops, and he gives it to you."]]), 2600);
  });

  /* ── the Keeper weakens at the Horned Boar (he is the one turning the night back) ── */
  const REINER = [
    null,
    [["narrator", "I cough when you come in, a dry cough, like a knife on a whetstone. Reiner looks at me as if I'd grown a second head."], ["reiner", "You smell like a forge, boy. Sit over there. Even the keeper's coughing, and nothing ever happens to him."]],
    [["narrator", "My hands shake round the glass I'm polishing, and there's grey at my temples that wasn't there last loop. I drop a cup. I never drop cups."], ["keeper", "Every loop you bring a little more of him back with you. I can't turn the night back as far as I used to."]],
    [["narrator", "I'm leaning on the bar when you come in, because standing is harder than it was. In the glass behind me my eyes are the colour of old bronze."], ["keeper", "He's in you now, all the way down. I can still turn the night back, but I don't know how many more times."]],
  ];
  const priorBoar = window.tsBoar;
  if (priorBoar) window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    const t = tier(), seen = IR().reinerSeen || 0;
    if (t !== seen) {
      setIron({ reinerSeen: t });
      const lines = t > seen ? REINER[t] : [["narrator", "My hands are steady tonight, and there's some colour back in my face. I pour a full measure without thinking about it. Reiner notices. Reiner always notices free ale."], ["keeper", "Whatever you did out there, captain, do it again."]];
      if (lines && !window.tsAfterMorning?.()) (window.tsWhenDialogueIdle || ((f) => setTimeout(f, 1500)))(() => say(lines));
    }
    return r;
  };

  /* ── losing lifetime Iron: burying the Gravedigger ── */
  const priorGrave = window.tsYourGrave;
  if (priorGrave) window.tsYourGrave = function (k) {
    const before = !!story().gravedigger?.buried;
    const r = priorGrave.apply(this, arguments);
    if (k === "bury" && !before && story().gravedigger?.buried && !dev()) {
      setIron({ total: Math.max(0, total() - 6) });
      R?.journal?.push("You buried the Gravedigger, and something of the iron went into the ground with him: lifetime Iron −6.");
    }
    return r;
  };

  /* ── the header shows both ── */
  const priorHeader = header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    const el = document.querySelector("#stats .tsd-corr");
    if (el && total()) el.title = `Corruption this run: ${corr()}. Lifetime Iron: ${total()} (${tierName(tier())}${TIERS[tier()] ? `; ${TIERS[tier()][1]} at ${TIERS[tier()][0]}` : ""}).`;
    return r;
  };
})();
/* ── end ts-iron ── */
