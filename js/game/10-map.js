/* Tales of Tsaragor — js/game/10-map.js
   The road map v2: roads worth choosing.
   Part 10 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 17278–17680 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-map-v2 — roads worth choosing
   ════════════════════════════════════════════════════════════════════
   Each act is split into three stretches. In every stretch the three lanes
   are three named roads with their own character:
     safe — patrolled battles that heal you afterwards, inns and merchants
     wild — encounters and the mercenary, some stops hidden in fog
     hard — ambushes (tougher, but a rare card), bounties (+20 gold), elites
   You may change lanes only at the crossroads between stretches, so each
   choice commits you for a few stops. Stops show what they offer on the map
   and the ledger lists the roads ahead. Runs already in progress keep their
   old map; a new map is drawn at the start of each act. */
(function () {
  const ROADS = [
    { safe: "The Caravan Road", wild: "The Pinewood Trails", hard: "Outlaw Country" },
    { safe: "The Pilgrim Way", wild: "The Ash Marsh", hard: "The Deserters' March" },
    { safe: "The Cloister Walk", wild: "The Catacombs", hard: "The Burning Nave" },
  ];
  const BLURB = {
    safe: "Patrolled fights that heal you, inns and merchants.",
    wild: "Encounters and strangers. Some stops lie in fog.",
    hard: "Ambushes, bounties and elites. Rich, and dangerous.",
  };
  // stops per stretch: [type, modifier]
  const STRETCH_START = [1, 4, 8]; // rows you enter from a crossroads
  const BOSS_ROW = 10;
  const stretchOf = (row) => (row >= 8 ? 2 : row >= 4 ? 1 : row >= 1 ? 0 : -1);

  /* ── roads v3: every road is generated, with a trait of its own ─────
     A road's kind (safe / wild / hard) sets what it tends to hold; its
     trait (drawn per stretch) gives it a twist; decision stops ("dstop")
     are small trade-offs. Side paths sometimes cross between neighbouring
     roads mid-stretch. */
  const NAMES = [
    { safe: ["The Caravan Road", "The Old Toll Way", "The Miller's Lane", "The Salt Road"], wild: ["The Pinewood Trails", "The Hollow Brook", "The Briar Path", "The Shepherd's Track"], hard: ["Outlaw Country", "The Gallows Pass", "Raider's Gulch", "The Red Ford"] },
    { safe: ["The Pilgrim Way", "The Ferryman's Road", "The Cinder Causeway", "The Penitents' Lane"], wild: ["The Ash Marsh", "The Sunken Fields", "The Charcoal Wood", "The Grey Reeds"], hard: ["The Deserters' March", "The Broken Bridges", "The Burning Farms", "The Oathbreaker Ridge"] },
    { safe: ["The Cloister Walk", "The Candle Road", "The Bell Steps", "The Almoner's Way"], wild: ["The Catacombs", "The Wax Gardens", "The Ossuary Halls", "The Drowned Crypt"], hard: ["The Burning Nave", "The Flagellants' Stair", "The Choir Breach", "The Relic Vaults"] },
  ];
  const TRAITS = {
    patrolled: { kind: "safe", name: "Patrolled", text: "Battles here heal 6 afterwards." },
    market: { kind: "safe", name: "Market road", text: "An extra merchant, and merchants here charge 15% less." },
    pilgrim: { kind: "safe", name: "Pilgrim road", text: "A wayside shrine, and Inns here heal 6 more when you rest." },
    recruiting: { kind: "any", name: "Recruiting ground", text: "Battle rewards here offer 4 cards instead of 3." },
    fogbound: { kind: "wild", name: "Fogbound", text: "Most stops are hidden in fog until you reach them." },
    strangers: { kind: "wild", name: "Strangers' road", text: "Two strangers with a bargain wait along the way." },
    hunting: { kind: "wild", name: "Hunting grounds", text: "Battles here pay 12 extra gold." },
    ambush: { kind: "hard", name: "Ambush country", text: "Battles are ambushes: a stronger enemy captain, a rare card if you win." },
    bounty: { kind: "hard", name: "Bounty land", text: "Battles here pay a 20 gold bounty." },
    toll: { kind: "hard", name: "Toll road", text: "A toll bridge blocks the way. Battles pay 10 extra gold." },
    burned: { kind: "hard", name: "Burned villages", text: "A wrecked wagon and a black market: rich pickings, if you dare." },
  };
  const TRAIT_POOL = {
    safe: ["patrolled", "market", "pilgrim", "recruiting"],
    wild: ["fogbound", "strangers", "hunting", "recruiting"],
    hard: ["ambush", "bounty", "toll", "burned"],
  };
  const DSTOP_POOL = {
    safe: ["shrine", "messenger", "drill"],
    wild: ["shrine", "gamble", "messenger", "wagon", "market", "drill"],
    hard: ["toll", "gamble", "wagon", "drill", "market"],
  };
  const LEN = [3, 4, 2];
  const pickW = (w) => {
    const t = Object.values(w).reduce((a, b) => a + b, 0);
    let x = Math.random() * t;
    for (const [k, v] of Object.entries(w)) if ((x -= v) < 0) return k;
    return Object.keys(w)[0];
  };
  function buildRoad(kind, s, trait) {
    const len = LEN[s];
    let need = [], fill;
    if (s === 2) {
      // the last stretch: one stop, then the inn before the finale
      const first = kind === "wild" ? (Math.random() < 0.5 ? "event" : "dstop") : kind === "hard" && trait === "burned" ? "dstop" : "battle";
      const pool = trait === "burned" ? ["wagon", "market"] : DSTOP_POOL[kind];
      return [first === "dstop" ? { type: "event", dstop: shuffle(pool)[0] } : { type: first }, { type: "camp" }];
    }
    if (kind === "safe") {
      need = ["shop", "battle"];
      if (s === 1) need.push("camp");
      if (trait === "market") need.push("shop");
      if (trait === "pilgrim") need.push("dstop:shrine");
      fill = { battle: 4, camp: 1, dstop: 1, event: 1 };
    } else if (kind === "wild") {
      need = ["event", "battle"];
      if (trait === "strangers") need.push("dstop", "dstop");
      fill = { event: 3, dstop: 2, battle: 3 };
    } else {
      need = ["elite", "battle"];
      if (trait === "toll") need.push("dstop:toll");
      if (trait === "burned") need.push("dstop:wagon", "dstop:market");
      fill = { battle: 4, dstop: 1, event: 1 };
    }
    while (need.length < len) need.push(pickW(fill));
    need = need.slice(0, len);
    let order = shuffle(need);
    // an elite never opens the first stretch of an act, and two merchants are never back to back
    for (let tries = 0; tries < 12; tries++) {
      const bad = (s === 0 && order[0] === "elite") || order.some((t, i) => i && t === "shop" && order[i - 1] === "shop");
      if (!bad) break;
      order = shuffle(need);
    }
    return order.map((t) => (t.startsWith("dstop") ? { type: "event", dstop: t.split(":")[1] || pickW(Object.fromEntries(DSTOP_POOL[kind].map((k) => [k, 1]))) } : { type: t }));
  }
  makeRoute = function (act) {
    const rows = [];
    rows.push([0, 1, 2].map((lane) => ({ id: act + "-0-" + lane, row: 0, lane, type: "battle", done: false, from: [], randomizedRoute: true })));
    const usedNames = new Set();
    for (let s = 0; s < 3; s++) {
      const kinds = shuffle(["safe", "wild", "hard"]);
      const roads = kinds.map((kind) => {
        const trait = shuffle(TRAIT_POOL[kind])[0];
        const pool = (NAMES[act] || NAMES[0])[kind].filter((n) => !usedNames.has(n));
        const roadName = shuffle(pool.length ? pool : NAMES[0][kind])[0];
        usedNames.add(roadName);
        return { kind, trait, roadName, stops: buildRoad(kind, s, trait) };
      });
      const start = STRETCH_START[s];
      for (let k = 0; k < LEN[s]; k++) {
        const row = start + k;
        rows.push(
          roads.map((rd, lane) => {
            const st = rd.stops[k];
            const n = {
              id: act + "-" + row + "-" + lane, row, lane, type: st.type, done: false,
              from: k === 0 ? [0, 1, 2] : [lane],
              road: rd.kind, roadName: rd.roadName, trait: rd.trait, stretch: s, mod: null, fog: false,
            };
            if (st.dstop) n.dstop = st.dstop;
            if (n.type === "battle") n.mod = { patrolled: "mend", ambush: "ambush", bounty: "bounty" }[rd.trait] || null;
            return n;
          }),
        );
      }
      // fog: thick on fogbound roads, a patch on other wild roads
      roads.forEach((rd, lane) => {
        const nodes = Array.from({ length: LEN[s] }, (_, k) => rows[start + k][lane]).filter((n) => n.type !== "camp");
        const count = rd.trait === "fogbound" ? nodes.length : rd.kind === "wild" && Math.random() < 0.6 ? 1 : 0;
        shuffle(nodes).slice(0, count).forEach((n) => (n.fog = true));
      });
      // side paths: now and then a track crosses to a neighbouring road mid-stretch
      for (let k = 1; k < LEN[s]; k++) {
        if (s === 2) break;
        const row = rows[start + k];
        for (const lane of [0, 1]) {
          if (Math.random() >= 0.3) continue;
          const ltr = Math.random() < 0.5;
          const to = row[ltr ? lane + 1 : lane];
          const fromLane = ltr ? lane : lane + 1;
          if (!to.from.includes(fromLane)) to.from.push(fromLane);
        }
      }
    }
    rows.push([{ id: act + "-" + BOSS_ROW + "-0", row: BOSS_ROW, lane: 0, type: "boss", done: false, from: [0, 1, 2] }]);
    // the named mercenary waits at an encounter, on a wild road if there is one
    const plain = (n) => n.type === "event" && !n.dstop;
    const wild = rows.slice(2, 8).flat().filter((n) => plain(n) && n.road === "wild");
    const pickFrom = wild.length ? wild : rows.slice(2, 8).flat().filter(plain);
    if (pickFrom.length) shuffle(pickFrom)[0].mercenary = true;
    return rows;
  };
  window.tsRoadTraits = TRAITS;

  const roadName = (n) => (n?.roadName || (n?.road ? ROADS[R.act]?.[n.road] || n.road : ""));
  const DSTOP = {
    shrine: ["✝", "Wayside Shrine", "Blood, gold or prayer"],
    gamble: ["⚄", "Dice at the Fire", "A wager"],
    toll: ["⚖", "Toll Bridge", "Pay, fight or wade"],
    wagon: ["▣", "Wrecked Wagon", "Scavenge"],
    messenger: ["✉", "Wounded Messenger", "Help him, or rob him"],
    drill: ["⚔", "Drill Yard", "Train at a price"],
    market: ["⚱", "Black Market", "Rare goods, no questions"],
  };
  window.tsDStopInfo = DSTOP;
  const traitGold = (n) => (n?.type === "battle" ? { hunting: 12, toll: 10 }[n.trait] || 0 : 0);
  const isV2 = () => !!R?.route?.flat().some((n) => n.road);
  const nodeById = (id) => R?.route?.flat().find((n) => n.id === id);
  const bossName = (id) => TS_BOSSES.name(id);
  function stakes(n) {
    if (n && n.type === "boss") return n.tsBossId ? bossName(n.tsBossId) + " waits" : "";
    if (n && n.monster && !n.done) return "Hunt: " + (window.tsMonsters?.[n.monster]?.name || "a monster");
    if (n && n.safehouse && !n.done) return "Safe House · full heal";
    if (n && n.cache && !n.cacheTaken) return (stakesBase(n) ? stakesBase(n) + " · " : "") + "+ a trinket";
    return stakesBase(n);
  }
  function stakesBase(n) {
    if (!n || n.type === "boss") return "";
    if (n.fog && !n.done) return "Hidden in fog";
    if (n.type === "elite") return "Rare card · trinket";
    if (n.dstop && DSTOP[n.dstop]) return DSTOP[n.dstop][2];
    if (n.mod === "bounty") return "+20 gold";
    if (n.mod === "ambush") return "Ambush · rare card";
    if (n.mod === "mend") return "Heals 6 after";
    if (traitGold(n)) return "+" + traitGold(n) + " gold";
    if (n.type === "battle" && n.trait === "recruiting") return "4 cards to choose";
    if (n.mercenary && canMeetMercenary()) return "A stranger waits";
    return "";
  }

  /* ── modifiers in battle and after it ─────────────────────────────── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin.apply(this, arguments);
    const mod = R?.active?.mod;
    if (B && mod === "ambush" && !B.tsAmbush && R.active.type === "battle") {
      B.tsAmbush = true;
      B.enemyMax = Math.round(B.enemyMax * 1.35);
      B.enemy = B.enemyMax;
      addLog("AMBUSH: the enemy is stronger than it looked. Win for a rare card.");
      renderBattle();
    }
    return r;
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const mod = R?.active?.mod;
    const act = R?.active;
    const result = priorVictory.apply(this, arguments);
    if (R && act && act.type === "battle") {
      const g = traitGold(act);
      if (g) {
        R.gold += g;
        if (R.reward) R.reward.gold = (R.reward.gold || 0) + g;
        R.journal.push("The road paid " + g + " extra gold.");
      }
      if (act.trait === "recruiting" && R.reward?.stage === "card" && R.reward.ids?.length === 3) {
        const more = cardChoices(mod === "ambush").filter((id) => !R.reward.ids.includes(id));
        if (more[0]) R.reward.ids.push(more[0]);
      }
      if (g || act.trait === "recruiting") {
        save();
        if (R.reward && !mod) rewards();
      }
    }
    if (!R || !mod) return result;
    if (mod === "bounty") {
      R.gold += 20;
      if (R.reward) R.reward.gold = (R.reward.gold || 0) + 20;
      R.journal.push("Collected a 20 gold bounty.");
    }
    if (mod === "mend") {
      R.hp = Math.min(R.max, R.hp + 6);
      R.journal.push("The patrol's surgeon patched the company up (+6 health).");
    }
    if (mod === "ambush" && R.reward && !R.reward.tsBoss && R.reward.stage === "card") {
      const rare = cardChoices(true);
      if (rare.length) R.reward.ids = rare;
    }
    save();
    if (R.reward && (mod === "ambush" || mod === "bounty")) rewards();
    return result;
  };

  /* ── map: fog, stakes, road names, the roads ahead ────────────────── */
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    try { decorate(); } catch (e) { console.warn("ts-map-v2", e); }
    return r;
  };
  function decorate() {
    if (!isV2() || screen !== "map") return;
    const parch = document.querySelector(".campaign-parchment");
    if (!parch) return;
    parch.closest(".ts-campaign-map")?.classList.add("tsm-v2");
    parch.querySelectorAll(".campaign-node").forEach((btn) => {
      const id = (btn.getAttribute("onclick") || "").match(/travel\('([^']+)'\)/)?.[1];
      const n = nodeById(id);
      if (!n) return;
      if (n.monster && !n.done) {
        const m = btn.querySelector(".campaign-marker");
        const nm = btn.querySelector(".campaign-node-name");
        if (m) m.textContent = "☠";
        if (nm) nm.textContent = "Lair";
        btn.classList.add("tsm-lair");
      }
      if (n.dstop && DSTOP[n.dstop] && !n.done && !n.tsRite && !n.monster) {
        const m = btn.querySelector(".campaign-marker");
        const nm = btn.querySelector(".campaign-node-name");
        if (m) m.textContent = DSTOP[n.dstop][0];
        if (nm) nm.textContent = DSTOP[n.dstop][1];
        btn.title = DSTOP[n.dstop][1] + " — " + roadName(n);
        btn.classList.add("tsm-dstop");
      }
      if (n.fog && !n.done) {
        const m = btn.querySelector(".campaign-marker");
        const nm = btn.querySelector(".campaign-node-name");
        if (m) m.textContent = "?";
        if (nm) nm.textContent = "Fog";
        btn.title = "Hidden in fog — " + roadName(n);
        btn.classList.add("tsm-fog");
      }
      const st = stakes(n);
      if (st && !btn.querySelector(".tsm-stake")) {
        const s = document.createElement("span");
        s.className = "tsm-stake tsm-" + (n.mod || n.type);
        s.textContent = st;
        btn.appendChild(s);
      }
      if (n.road) btn.classList.add("tsm-road-" + n.road);
      if (STRETCH_START.includes(n.row) && !parch.querySelector('[data-tsm-road="' + n.id + '"]')) {
        const lab = document.createElement("div");
        lab.className = "tsm-road-label tsm-road-" + n.road;
        lab.dataset.tsmRoad = n.id;
        lab.style.setProperty("--nx", btn.style.getPropertyValue("--nx"));
        lab.style.setProperty("--ny", btn.style.getPropertyValue("--ny"));
        lab.textContent = roadName(n);
        parch.appendChild(lab);
      }
    });
    // crossroads markers
    STRETCH_START.forEach((row) => {
      const sample = R.route[row]?.[1];
      const btn = sample && parch.querySelector(`.campaign-node[onclick*="'${sample.id}'"]`);
      if (!btn || parch.querySelector('[data-tsm-cross="' + row + '"]')) return;
      const c = document.createElement("div");
      c.className = "tsm-cross";
      c.dataset.tsmCross = row;
      const ny = parseFloat(btn.style.getPropertyValue("--ny")) || 50;
      c.style.setProperty("--ny", ny + 4 + "%");
      c.textContent = "Crossroads";
      parch.appendChild(c);
    });
    // the roads ahead, in the ledger
    const side = document.querySelector(".campaign-sidebar");
    if (side && !side.querySelector(".tsm-ahead")) {
      const box = document.createElement("div");
      box.className = "tsm-ahead";
      box.innerHTML = aheadHTML();
      const firstRule = side.querySelector(".rule");
      side.insertBefore(box, firstRule || side.firstChild);
    }
  }
  function stopLabel(n) {
    if (n.fog && !n.done) return "Fog";
    if (n.safehouse) return "Safe House";
    if (n.monster && !n.done) return "Monster lair";
    const base = n.dstop && DSTOP[n.dstop] && !n.tsRite ? DSTOP[n.dstop][1] : n.type === "event" ? (n.mercenary && canMeetMercenary() ? "Mercenary" : "Encounter") : TYPES[n.type][1];
    const st = (n.mod === "bounty" ? " (+20 gold)" : n.mod === "ambush" ? " (ambush)" : n.mod === "mend" ? " (heals)" : traitGold(n) ? " (+" + traitGold(n) + " gold)" : "") + (n.cache && !n.cacheTaken ? " (+ trinket)" : "");
    return base + st;
  }
  function aheadHTML() {
    const next = R.row + 1;
    const bossNode = R.route[BOSS_ROW]?.[0];
    const known = bossNode?.tsBossId ? '<p class="tsm-note">Your informant reports: <b>' + esc(bossName(bossNode.tsBossId)) + "</b> waits at the finale.</p>" : "";
    if (next >= BOSS_ROW) return "<small>THE ROAD AHEAD</small><p class=\"tsm-final\">Only the finale remains: " + esc(ACTS[R.act].name) + "’s last stand.</p>" + known;
    const s = stretchOf(next);
    if (s < 0) return "<small>THE ROAD AHEAD</small><p>Choose your first battle. The crossroads beyond it opens three roads.</p>" + known;
    const start = STRETCH_START[s];
    const len = (STRETCH_START[s + 1] || BOSS_ROW) - start;
    const atCross = next === start;
    const lanes = atCross ? [0, 1, 2] : [R.lane];
    const rows = (lane) => Array.from({ length: len }, (_, k) => R.route[start + k][lane]).filter((n) => n.row >= next);
    return (
      "<small>" + (atCross ? "CROSSROADS · CHOOSE A ROAD" : "YOUR ROAD") + "</small>" +
      lanes
        .map((lane) => {
          const first = R.route[start][lane];
          return (
            '<div class="tsm-roadcard tsm-road-' + first.road + '"><b>' + esc(roadName(first)) + "</b>" +
            (first.trait && window.tsRoadTraits?.[first.trait] ? '<em class="tsm-trait">' + esc(window.tsRoadTraits[first.trait].name) + "</em><i>" + esc(window.tsRoadTraits[first.trait].text) + "</i>" : "<i>" + BLURB[first.road] + "</i>") +
            "<span>" + rows(lane).map(stopLabel).map(esc).join(" · ") + "</span>" + sideNote(lane, start, len, next) + "</div>"
          );
        })
        .join("") +
      (atCross ? "" : '<p class="tsm-note">The next crossroads lets you change roads.</p>') + known
    );
  }
  function sideNote(lane, start, len, next) {
    const out = [];
    for (let k = 1; k < len; k++) {
      const row = start + k;
      if (row < next) continue;
      for (const n of R.route[row] || []) if (n.lane !== lane && n.from?.includes(lane)) out.push(roadName(n));
    }
    return out.length ? '<span class="tsm-side">A side path crosses to ' + esc([...new Set(out)].join(" and ")) + ".</span>" : "";
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }
})();
/* ── end ts-map-v2 ── */

/* ── marked stops ──
   Happenings, contracts and story strangers put a flag on a map stop (n.tsCrimsonCart,
   n.tsJob, n.tsBrakkus…). Each one registers here how its stops look on the map and which
   scene they open, instead of wrapping map() and showStop() itself:
     tsMapMark({ when(n), cls, glyph, name, title, unfog })
       when: is this stop one of mine. cls: class(es) for the button. glyph, name, title: text
       for the marker, the name label and the tooltip, or functions of (node, current name).
       null or undefined leaves the stop's own. unfog: true, or a test, keeps the stop out of
       fog. Marks apply in the order they were registered (load order).
     tsStopScene({ when(a), show(a) })
       when the active stop matches, show() draws its scene. The last registered is asked first.
   The map chart (36-map-chart.js) lifts fog before drawing and applies the marks just before
   it builds the chart. */
(function () {
  const MARKS = [], SCENES = [];
  window.tsMapMark = (m) => MARKS.push(m);
  window.tsStopScene = (s) => SCENES.push(s);
  window.tsUnfogMarked = function () {
    for (const n of (R?.route || []).flat())
      if (n.fog && !n.done && MARKS.some((m) => (typeof m.unfog === "function" ? m.unfog(n) : m.unfog && m.when(n)))) n.fog = false;
  };
  window.tsApplyMapMarks = function () {
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog) continue;
      const mine = MARKS.filter((m) => m.when(n));
      if (!mine.length) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      const marker = btn.querySelector(".campaign-marker"), label = btn.querySelector(".campaign-node-name");
      for (const m of mine) {
        const val = (v) => (typeof v === "function" ? v(n, label ? label.textContent : "") : v);
        const cls = val(m.cls), glyph = val(m.glyph), name = val(m.name), title = val(m.title);
        if (cls) btn.classList.add(...[].concat(cls));
        if (marker && glyph != null) marker.textContent = glyph;
        if (label && name != null) label.textContent = name;
        if (title != null) btn.title = title;
      }
    }
  };
  const priorShow = window.showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a) for (let i = SCENES.length - 1; i >= 0; i--) if (SCENES[i].when(a)) return SCENES[i].show(a);
    return priorShow.apply(this, arguments);
  };
})();
