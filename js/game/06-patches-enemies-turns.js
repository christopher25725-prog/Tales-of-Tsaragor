/* Tales of Tsaragor — js/game/06-patches-enemies-turns.js
   Enemy formation AI, unique enemy art, enemy codex rosters, keyword repairs, turn cinematics, tactic effects, the Recruiter rework, captain ability UI, elite company decks, Matriarch fixes, Wings targeting, Combined Arms, the Abbess formation boss, Orric's guard target.
   Part 6 of 20. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 10539–12553 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-enemy-formation-ai
   ════════════════════════════════════════════════════════════════════ */
(function () {
  // Enemy slots are persistent, just like the player's chosen positions.
  function assignEnemySlots() {
    if (typeof B === "undefined" || !B || !Array.isArray(B.foes)) return;
    const used = new Set(
      B.foes.filter((u) => Number.isInteger(u.slot) && u.slot >= 0 && u.slot < 6).map((u) => u.slot),
    );
    B.foes.forEach((u) => {
      if (Number.isInteger(u.slot) && u.slot >= 0 && u.slot < 6) return;
      const preferred = C[u.id].guard
        ? [1, 4, 0, 3, 2, 5]
        : C[u.id].enemyAura || C[u.id].choir
          ? [5, 2, 3, 0, 4, 1]
          : C[u.id].role === "archer" || u.id === "slinger" || u.id === "asharcher"
            ? [2, 5, 0, 3, 1, 4]
            : [0, 3, 1, 4, 2, 5];
      const slot = preferred.find((i) => !used.has(i));
      if (slot !== undefined) {
        u.slot = slot;
        used.add(slot);
      }
    });
  }
  function position(u, idx) {
    return Number.isInteger(u.slot) ? u.slot : idx;
  }
  function tsThreat(u) {
    const c = C[u.id] || {};
    const atk = Math.max(0, Number(u.atk) || 0);
    const hp = Math.max(0, Number(u.hp) || 0);
    return (
      atk * 1.6 + (c.enemyAura || c.aura || c.handler || c.ritual || c.guard ? 2 : 0) + (hp <= 2 ? 1.2 : 0)
    );
  }
  function tsCaptainPressure(f) {
    const allies = B.allies.filter((u) => u.hp > 0);
    if (!allies.length) return true;
    if (allies.some((u) => unitGuard(u))) return false;
    const danger = allies.reduce((n, u) => n + Math.max(0, Number(u.atk) || 0), 0);
    const strongest = Math.max(0, ...allies.map((u) => Math.max(0, Number(u.atk) || 0)));
    // The captain is vulnerable when the board cannot mount a serious counterattack.
    const pressure = danger <= Math.max(3, allies.length * 1.5) && strongest <= 3;
    return pressure && (f.id === "arbalest" || (Number(f.atk) || 0) >= 2);
  }
  function targetFor(f) {
    const allies = B.allies.filter((u) => u.hp > 0);
    // HUNT: the Matriarch ignores Guard and captain-pressure targeting.
    // Prefer the lowest-health surviving unit, with Vulnerable as a tiebreaker.
    if (f.id === "ts_black_maw_matriarch_unit") {
      if (!allies.length) return null;
      return allies
        .slice()
        .sort((a, b) => a.hp - b.hp || Number(!!b.tsBloodtrail) - Number(!!a.tsBloodtrail))[0];
    }
    if (!allies.length || (f.id !== "ts_ash_abbess_unit" && tsCaptainPressure(f))) return null;
    const guards = allies.filter((u) => unitGuard(u));
    const pool = guards.length ? guards : allies;
    const pos = position(f, B.foes.indexOf(f));
    const damage = f.id === "arbalest" ? 6 : Math.max(0, enemyAttack(f));
    return pool.slice().sort((a, b) => {
      const score = (u) => {
        const dist = Math.abs(position(u, B.allies.indexOf(u)) - pos);
        const lethal = u.hp <= damage;
        return tsThreat(u) * 1.6 + (lethal ? 8 : 0) - dist * 1.15 - Math.max(0, u.hp - damage) * 0.13;
      };
      return score(b) - score(a);
    })[0];
  }
  // Share the exact combat targeting function with the cinematic preview.
  window.tsEnemyCombatTargetFor = targetFor;
  function tsChooseEnemySlot(u) {
    const used = new Set(
      B.foes.filter((f) => Number.isInteger(f.slot) && f.slot >= 0 && f.slot < 6).map((f) => f.slot),
    );
    const open = [0, 1, 2, 3, 4, 5].filter((i) => !used.has(i));
    if (!open.length) return null;
    const allies = B.allies.filter((a) => a.hp > 0);
    const guards = allies.filter((a) => unitGuard(a));
    const pool = guards.length ? guards : allies;
    const score = (slot) => {
      const opposite = allies.find((a) => position(a, B.allies.indexOf(a)) === slot);
      const nearest = pool
        .slice()
        .sort(
          (a, b) =>
            Math.abs(position(a, B.allies.indexOf(a)) - slot) -
            Math.abs(position(b, B.allies.indexOf(b)) - slot),
        )[0];
      let v = 0;
      if (u.id === "road_trapper") v = opposite ? 8 + tsThreat(opposite) + (opposite.hp <= 2 ? 9 : 0) : -8;
      else if (u.id === "knife_runner")
        v = nearest
          ? tsThreat(nearest) +
            (nearest.hp <= u.atk ? 10 : 0) -
            Math.abs(position(nearest, B.allies.indexOf(nearest)) - slot) * 1.5
          : 2;
      else if (C[u.id]?.guard)
        v =
          2 +
          B.foes.filter(
            (f) => f.hp > 0 && !C[f.id]?.guard && Math.abs(position(f, B.foes.indexOf(f)) - slot) <= 1,
          ).length *
            3;
      else if (C[u.id]?.enemyAura || C[u.id]?.choir)
        v =
          2 +
          B.foes.filter((f) => f.hp > 0 && Math.abs(position(f, B.foes.indexOf(f)) - slot) <= 1).length * 2;
      else
        v = nearest
          ? tsThreat(nearest) * 0.4 - Math.abs(position(nearest, B.allies.indexOf(nearest)) - slot)
          : 0;
      return v;
    };
    return open.sort((a, b) => score(b) - score(a) || a - b)[0];
  }
  const previousBegin = window.beginBattle;
  window.beginBattle = function () {
    const result = previousBegin.apply(this, arguments);
    if (B) {
      assignEnemySlots();
    }
    return result;
  };
  const previousRender = window.renderBattle;
  window.renderBattle = function () {
    if (B) assignEnemySlots();
    return previousRender.apply(this, arguments);
  };
  window.endTurn = function () {
    if (!B) return;
    tsDeployChoice = null;
    attack = null;
    targeting = null;

    const e = B.encounter.kind;
    if (e === "embers" && B.turn % 3 === 0) B.hp -= 2;
    if (e === "warcry" && B.turn % 3 === 0) B.foes.forEach((u) => u.atk++);
    if (e === "collector" && B.turn % 3 === 0) {
      B.hp -= 2;
      B.enemy = Math.min(B.enemyMax, B.enemy + 2);
    }
    if (e === "procession" && B.turn % 3 === 0) B.hp -= B.foes.filter((u) => C[u.id].choir).length;
    B.enemy = Math.min(B.enemyMax, B.enemy + B.foes.filter((u) => C[u.id].choir).length * 2);
    if (checkEnd()) return;
    const abbess = B.tsBoss?.id === "abbess";
    if (abbess) {
      refreshAbbess(window.tsBossActOneDefinitions.find((d) => d.id === "abbess"));
      const offering = abbessOffering();
      if (offering) {
        offering.follower.hp = 0;
        if (offering.target) offering.target.hp = 0;
        addLog(
          offering.target
            ? "Censer Ritual: the Abbess sacrifices a Plague Follower to destroy " +
                C[offering.target.id].name +
                "."
            : "Censer Ritual: the Abbess sacrifices a Plague Follower.",
        );
        cleanup();
        if (checkEnd()) return;
      }
    }
    if (B.tsBoss?.id === "matriarch") {
      const phase = B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0;
      if (B.tsBoss.phase !== phase) {
        B.tsBoss.phase = phase;
        B.encounter.plan = window.tsBossActOneDefinitions
          .find((x) => x.id === "matriarch")
          .waves[phase].map((w) => w.slice());
        addLog(
          "The Matriarch enters " + ["The Hunt Begins", "Blood on the Snow", "The Last Hunt"][phase] + ".",
        );
      }
      if (B.turn % 2 === 0) {
        B.foes.filter((u) => C[u.id]?.wolf || u.id === "ts_black_maw_matriarch_unit").forEach((u) => u.atk++);
        addLog("PACK FRENZY: surviving Wolves gain +1 Attack.");
      }
      if (phase === 2 && !B.tsMatriarchSummoned) {
        B.tsMatriarchSummoned = true;
        if (B.foes.length >= 6) {
          const weakest = B.foes
            .filter((u) => u.id !== "ts_black_maw_matriarch_unit")
            .sort((a, b) => a.hp - b.hp)[0];
          if (weakest) B.foes.splice(B.foes.indexOf(weakest), 1);
        }
        if (B.foes.length < 6) {
          const alpha = unit("ts_black_maw_matriarch_unit");
          B.foes.push(alpha);
          addLog(
            "LAST HUNT: The Black-Maw Matriarch CHARGES into the formation (5/20), hunting the weakest unit through Guard.",
          );
        }
      }
    }
    assignEnemySlots();
    // Each enemy acts from its actual slot; formations persist as troops fall.
    for (const f of [...B.foes]) {
      if (f.hp <= 0 || abbessWaiting(f)) continue;
      if (f.id === "arbalest") {
        // Individual charge/fire cycle begins after this unit enters the formation.
        // On its first eligible enemy turn it charges; on the next it fires.
        f.tsSiegePhase = Number.isInteger(f.tsSiegePhase) ? f.tsSiegePhase : 0;
        if (f.tsSiegePhase === 0) {
          f.tsSiegePhase = 1;
          addLog("Siege Arbalest loads a Heavy Shot (fires next enemy turn).");
        } else {
          f.tsSiegePhase = 0;
          const t = targetFor(f);
          if (t) {
            tsDamageUnit(t, 6);
            addLog(
              "Siege Arbalest fires a Heavy Shot at " + C[t.id].name + " for 6 damage (no retaliation).",
            );
            cleanup();
          } else {
            B.hp -= 6;
            addLog("Siege Arbalest fires a Heavy Shot at your captain for 6 damage.");
          }
        }
      } else {
        const a = enemyAttack(f),
          t = targetFor(f);
        if (t) {
          const retaliate = effectiveAttack(t);
          const maw = B.tsBoss?.id === "matriarch";
          const wolf = maw && (C[f.id]?.wolf || f.id === "ts_black_maw_matriarch_unit");
          const dmg = wolf && t.tsBloodtrail ? 2 * a : a;
          hitAllyFromEnemy(f, t, dmg);
          if (t.hp <= 0) {
            const definition = C[f.id] || {};
            const amount =
              Number(definition.devour) ||
              Number(
                (definition.keywords || []).map((k) => /^Devour\s*\((\d+)\)$/i.exec(k)?.[1]).find(Boolean),
              ) ||
              0;
            if (amount > 0) {
              const before = B.enemy;
              B.enemy = Math.min(B.enemyMax, B.enemy + amount);
              addLog(
                "DEVOUR (" +
                  amount +
                  "): " +
                  definition.name +
                  " kills " +
                  C[t.id].name +
                  "; enemy commander heals " +
                  (B.enemy - before) +
                  " Health.",
              );
            }
          }
          hitEnemyWithDevour(t, f, retaliate);
          addLog(C[f.id].name + " strikes " + C[t.id].name + " from position " + (f.slot + 1) + ".");
          cleanup();
        } else {
          B.hp -= a;
        }
      }
      if (checkEnd()) return;
    }
    if (B.tsBoss?.id === "matriarch") {
      const unmarked = B.allies.filter((u) => u.hp > 0 && !u.tsBloodtrail);
      if (B.tsBloodtrailPending && unmarked.length) {
        const prey = unmarked[Math.floor(Math.random() * unmarked.length)];
        B.allies.forEach((u) => delete u.tsBloodtrail);
        prey.tsBloodtrail = true;
        B.tsBloodtrailPending = false;
        addLog("BLOODTRAIL: " + C[prey.id].name + " is Vulnerable — Wolves deal double damage to it.");
      }
    }
    // Encounter-specific waves, with roles determining their preferred deployment slots.
    let wave =
      Array.isArray(B.encounter?.plan) && B.encounter.plan.length
        ? B.encounter.plan[(B.turn - 1) % B.encounter.plan.length]
        : intent();
    // Elite reinforcement safety: a missing/invalid wave must not silently
    // turn into a skipped deployment while the enemy has free formation slots.
    if (B.encounter?.champion && B.foes.length < 6) {
      const roster = window.tsEliteRoster || [];
      const elite = roster.find((e) => e.id === B.encounter.champion);
      const candidates = (elite?.deck || elite?.plan || B.encounter.plan || [])
        .flat(Infinity)
        .filter((id) => typeof id === "string" && C[id]);
      const proposed = (Array.isArray(wave) ? wave : [wave]).filter((id) => C[id]);
      if (!proposed.length && candidates.length) {
        const index = Math.max(0, B.turn - 1) % candidates.length;
        wave = [candidates[index]];
        addLog("Enemy reserves advance to reinforce the formation.");
      }
    }
    if (B.tsBoss?.id === "matriarch" && B.enemy < B.enemyMax * 0.5 && B.turn % 3 === 1) {
      const howl = ["ts_maw_cub", "ts_maw_stalker", "wolf"].filter((id) => C[id]);
      if (howl.length) {
        wave = [...(Array.isArray(wave) ? wave : [wave]), howl[Math.floor(Math.random() * howl.length)]];
        addLog("DESPERATE HOWL: another Wolf answers the call!");
      }
    }
    if (abbess)
      wave = B.tsBoss.transformed
        ? abbessFinalFormAlive()
          ? ["follower"]
          : []
        : ["follower", ...wave.filter((id) => id !== "follower")];
    for (const id of Array.isArray(wave) ? wave : [wave]) {
      if (B.foes.length >= 6) break;
      if (!id || !C[id]) continue;
      const u = unit(id);
      const tacticalSlot = tsChooseEnemySlot(u);
      if (tacticalSlot !== null) u.slot = tacticalSlot;
      if (id === "arbalest") u.tsSiegePhase = 0;
      if (R.act === 2) u.atk++;
      B.foes.push(u);
      assignEnemySlots();
      addLog(C[id].name + " joins the enemy formation.");
      // Resolve on-deploy abilities here, in the current formation-based enemy turn.
      // The previous deployment wrapper was superseded by this endTurn implementation.
      if (B.foes.some((f) => f !== u && f.hp > 0 && f.id === "war_drummer")) {
        u.atk++;
        addLog(C[id].name + " is rallied by the War Drummer.");
      }
      if (id === "road_trapper") {
        const victim = B.allies.find((a) => a.hp > 0 && a.slot === u.slot);
        if (victim) {
          tsDamageUnit(victim, 2);
          addLog("Road Trapper traps " + C[victim.id].name + " for 2 damage.");
          cleanup();
        }
      }
      if (id === "knife_runner") {
        const victim =
          B.allies.find((a) => a.hp > 0 && a.slot === u.slot) ||
          B.allies.find((a) => a.hp > 0 && unitGuard(a)) ||
          B.allies.find((a) => a.hp > 0);
        if (victim) {
          tsDamageUnit(victim, u.atk);
          addLog("Knife Runner charges " + C[victim.id].name + " for " + u.atk + " damage.");
          cleanup();
        } else {
          B.hp -= u.atk;
          addLog("Knife Runner charges your captain for " + u.atk + " damage.");
        }
      }
      if (id === "sapper") {
        tsStripArmor(2);
        addLog("Deserter Sapper sabotages your defenses.");
      }
      if (checkEnd()) return;
    }
    newTurn();
  };
  // Retain stable formation when boss-phase reinforcements appear or other effects add enemies.
  const priorCheck = window.checkEnd;
  window.checkEnd = function () {
    const result = priorCheck.apply(this, arguments);
    if (B) assignEnemySlots();
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-unique-enemy-art
   ════════════════════════════════════════════════════════════════════ */
CARD_ART["knife_runner"] = "assets/b6fc5a72fe1f.jpg";
CARD_ART["poacher"] = "assets/48fce59536f1.jpg";
CARD_ART["road_trapper"] = "assets/5d3c0ac1608f.jpg";
CARD_ART["surgeon"] = "assets/65e3aeaaf1d8.jpg";
CARD_ART["cutthroat_captain"] = "assets/238fa7d9b14b.jpg";
CARD_ART["shieldwall"] = "assets/ee4c4a143476.jpg";
CARD_ART["war_drummer"] = "assets/57b96e4dff0c.jpg";
CARD_ART["arbalest"] = "assets/09b65b55732e.jpg";
CARD_ART["field_medic"] = "assets/409dfa95807c.jpg";
CARD_ART["ashen_sergeant"] = "assets/fa4aa0023c77.jpg";
CARD_ART["sapper"] = "assets/2229e76d0be1.jpg";
CARD_ART["wax_martyr"] = "assets/53c1053a2bdb.jpg";
CARD_ART["confessor"] = "assets/f650532c3252.jpg";
CARD_ART["flesh_stitcher"] = "assets/9fffca3a1086.jpg";
CARD_ART["reliquary_keeper"] = "assets/742de5fa0921.jpg";
CARD_ART["hollow_novice"] = "assets/3ed76bf77600.jpg";
CARD_ART["silent_executioner"] = "assets/92a765cf25c4.jpg";

/* ════════════════════════════════════════════════════════════════════
   ts-enemy-codex-expanded-rosters
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previousCodex = codex;
  const rosters = TS_DATA.acts.map((a) => [a.name, a.tagline, a.units]);
  const esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  function tags(c) {
    const t = [];
    if (c.guard) t.push("Guard");
    if (c.charge) t.push("Charge");
    for (const word of ["Deploy", "Deathrattle", "Formation", "Ritual"])
      if (new RegExp("\\b" + word + "\\s*:", "i").test(c.text || "")) t.push(word);
    return t.map((x) => '<span class="ts-enemy-codex-tag ' + x.toLowerCase() + '">' + x + "</span>").join("");
  }
  function entry(id) {
    const c = C[id];
    if (!c) return "";
    const description = c.text || "No special ability. Relies on its basic attack and battlefield position.";
    return (
      '<article class="ts-enemy-codex-entry">' +
      (CARD_ART[id] ? '<img class="ts-enemy-codex-portrait" src="' + CARD_ART[id] + '" alt="">' : "") +
      "<h4>" +
      esc(c.name) +
      '</h4><div class="ts-enemy-codex-stats"><span>⚔ ' +
      esc(c.atk) +
      "</span><span>♥ " +
      esc(c.hp) +
      "</span></div>" +
      tags(c) +
      "<p>" +
      esc(description) +
      "</p></article>"
    );
  }
  function encounters(i) {
    const all = [
      ...(ENCOUNTERS[i] || []),
      ...(ELITES[i] ? [ELITES[i]] : []),
      ...(BOSSES[i] ? [BOSSES[i]] : []),
    ];
    return (
      '<div class="ts-enemy-codex-encounters"><h4>Encounters & commanders</h4>' +
      all
        .map(
          (e) =>
            "<details><summary>" +
            esc(e.name) +
            "</summary><p>" +
            esc(e.rule || "") +
            "</p><p><strong>Reinforcements:</strong> " +
            (e.plan || [])
              .map((w) => (Array.isArray(w) ? w : [w]).map((id) => C[id]?.name || id).join(" + "))
              .join(" → ") +
            "</p></details>",
        )
        .join("") +
      "</div>"
    );
  }
  codex = function (tab = "cards") {
    if (tab !== "enemies") return previousCodex.apply(this, arguments);
    const nav =
      '<div class="ts-codex-main"><div class="codex-tabs">' +
      [
        ["cards", "Cards"],
        ["companies", "Companies & Captains"],
        ["heroes", "Heroes & Villains"],
        ["trinkets", "Trinkets"],
        ["enemies", "Enemies"],
      ]
        .map(
          ([id, label]) =>
            '<button class="' +
            (id === tab ? "active" : "") +
            '" onclick="codex(\'' +
            id +
            "')\">" +
            label +
            "</button>",
        )
        .join("") +
      "</div></div>";
    const body = rosters
      .map(
        ([name, subtitle, ids], i) =>
          '<section class="ts-enemy-codex-section"><h3>Act ' +
          (i + 1) +
          " · " +
          esc(name) +
          "</h3><p>" +
          esc(subtitle) +
          '</p><div class="ts-enemy-codex-grid">' +
          ids.map(entry).join("") +
          "</div>" +
          encounters(i) +
          "</section>",
      )
      .join("");
    modal(
      "<small>TALES OF TSARAGOR</small><h2>Codex · Enemies</h2>" +
        nav +
        '<p class="ts-enemy-codex-intro">Enemy field guide · 29 regular units across three acts. Combat stats and abilities are shown below; encounters list their reinforcement patterns.</p>' +
        body,
      true,
    );
    const dialog = document.querySelector("#modal .dialog");
    if (dialog) dialog.classList.add("ts-codex-dialog");
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-final-keyword-render-repair
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previous = tsKeywordBadges;
  const definitions = [
    ["Deploy", /^\s*Deploy\s*:/i],
    ["Deathrattle", /^\s*Deathrattle\s*:/i],
    ["Formation", /\bFormation\s*:/i],
    ["Ritual", /\bRitual\s*:/i],
    ["Sacrifice", /\bSacrifice\s*:/i],
  ];
  tsKeywordBadges = function (c) {
    let html = previous(c);
    if (!c || c.type !== "unit") return html;
    const text = String(c.text || "");
    const existing = new Set([...html.matchAll(/ts-keyword-([a-z-]+)/g)].map((m) => m[1]));
    const additional = [];
    for (const [label, re] of definitions) {
      const key = label.toLowerCase();
      // A deploy or deathrattle already rendered by tsCardInfo should not be repeated.
      if (
        re.test(text) &&
        !existing.has(key) &&
        !(key === "deploy" && c.entry && c.entry !== "ready") &&
        !(key === "deathrattle" && c.death)
      ) {
        additional.push('<span class="ts-keyword ts-keyword-' + key + '">' + label + "</span>");
        existing.add(key);
      }
    }
    if (!additional.length) return html;
    return html.includes("</div>")
      ? html.replace("</div>", additional.join("") + "</div>")
      : '<div class="ts-keywords">' + additional.join("") + "</div>";
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-turn-cinematics-v2
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldEndTurn = window.endTurn;
  let busy = false;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const center = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const slotCenter = (kind, slot) => {
    const board = document.querySelector(kind === "enemy" ? ".enemy-formation" : ".allied-formation");
    const slots = board?.querySelectorAll(".formation-slot");
    return (
      center(slots?.[slot]) || {
        x: innerWidth * (0.24 + slot * 0.1),
        y: innerHeight * (kind === "enemy" ? 0.23 : 0.62),
      }
    );
  };
  function unitArt(id) {
    return (typeof CARD_ART !== "undefined" && CARD_ART[id]) || "";
  }
  function capture() {
    if (!B) return [];
    if (typeof assignEnemySlots === "function") assignEnemySlots();
    // Forecast the full enemy attack sequence, not each attack against the same
    // frozen board. Never mutate the real battle while preparing animations.
    const realAllies = B.allies;
    const offering = abbessOffering();
    const simulated = realAllies.filter((u) => u !== offering?.target).map((u) => ({ ...u }));
    const actions = [];
    try {
      B.allies = simulated;
      for (const f of B.foes.filter((f) => f.hp > 0 && f !== offering?.follower && !abbessWaiting(f))) {
        const charging = f.id === "arbalest" && f.tsSiegePhase !== 1;
        const attack = f.id === "arbalest" ? 6 : typeof enemyAttack === "function" ? enemyAttack(f) : f.atk;
        const target = charging
          ? null
          : typeof window.tsEnemyCombatTargetFor === "function"
            ? window.tsEnemyCombatTargetFor(f)
            : null;
        const fslot = Number.isInteger(f.slot) ? f.slot : B.foes.indexOf(f);
        const tslot = target ? (Number.isInteger(target.slot) ? target.slot : simulated.indexOf(target)) : -1;
        const commander = document.querySelector(
          ".player-panel .commander-portrait, .player-panel img, .player-panel .card",
        );
        actions.push({
          id: f.id,
          name: C[f.id]?.name || f.id,
          from: slotCenter("enemy", fslot),
          to: target ? slotCenter("ally", tslot) : center(commander) || { x: 120, y: 180 },
          targetName: target ? C[target.id]?.name || target.id : "your commander",
          attack,
          action: f.id === "arbalest" ? (charging ? "charge" : "fire") : "attack",
        });
        if (target) {
          // Predict damage and deaths before choosing the NEXT enemy's target.
          // Armor absorbs damage first, as in the actual unit-damage resolver.
          let remaining = Math.max(0, attack);
          const armor = Math.max(0, Number(target.armor) || 0);
          const blocked = Math.min(remaining, armor);
          target.armor = armor - blocked;
          remaining -= blocked;
          target.hp -= remaining;
          if (remaining > 0 && C[f.id]?.erase) target.hp = 0;
          if (target.hp <= 0) actions[actions.length - 1].fatal = true;
        }
      }
    } finally {
      B.allies = realAllies;
    }
    return actions;
  }
  async function cinematic(actions, arrivals) {
    if (!actions.length && !arrivals.length) return;
    const stage = document.createElement("div");
    stage.id = "ts-cinematic-stage";
    stage.setAttribute("role", "status");
    stage.setAttribute("aria-label", "Enemy attack animations");
    const banner = document.createElement("div");
    banner.className = "ts-action-banner";
    stage.appendChild(banner);
    const footer = document.createElement("div");
    footer.className = "ts-action-footer";
    footer.textContent = "Enemy actions resolve after the animation · Toggle in Options";
    stage.appendChild(footer);
    document.body.appendChild(stage);
    try {
      for (let i = 0; i < actions.length; i++) {
        const a = actions[i];
        const loading = a.action === "charge",
          heavy = a.action === "fire";
        banner.innerHTML =
          '<span class="ts-action-counter">ENEMY TURN · ' +
          (i + 1) +
          " / " +
          actions.length +
          "</span>" +
          a.name +
          (loading
            ? " loads its Heavy Shot"
            : heavy
              ? " fires a Heavy Shot at " + a.targetName
              : " attacks " + a.targetName);
        const target = document.createElement("div");
        target.className = "ts-cinematic-target";
        if (!loading) {
          target.style.left = a.to.x + "px";
          target.style.top = a.to.y + "px";
          stage.appendChild(target);
        }
        const actor = document.createElement("div");
        actor.className = "ts-cinematic-actor";
        actor.style.left = a.from.x + "px";
        actor.style.top = a.from.y + "px";
        const img = unitArt(a.id);
        if (img) {
          const picture = document.createElement("img");
          picture.src = img;
          actor.appendChild(picture);
        }
        const name = document.createElement("div");
        name.className = "ts-actor-name";
        name.textContent = a.name;
        actor.appendChild(name);
        stage.appendChild(actor);
        if (loading) {
          // A charging Arbalest does not attack or move toward the player.
          actor.classList.add("ts-siege-loading");
          const charge = document.createElement("div");
          charge.className = "ts-siege-load-label";
          charge.textContent = "LOADING";
          charge.style.left = a.from.x + "px";
          charge.style.top = a.from.y - 125 + "px";
          stage.appendChild(charge);
          await wait(220);
          actor.classList.add("ts-siege-loaded");
          charge.textContent = "HEAVY SHOT READY";
          await wait(750);
          actor.remove();
          charge.remove();
        } else {
          await wait(270);
          actor.style.left = a.to.x + "px";
          actor.style.top = a.to.y - 30 + "px";
          actor.style.transform = "translate(-50%,-50%) scale(1.18) rotate(-5deg)";
          await wait(470);
          const hit = document.createElement("div");
          hit.className = "ts-cinematic-hit";
          hit.style.left = a.to.x + "px";
          hit.style.top = a.to.y + "px";
          hit.textContent = (heavy ? "💥 " : "⚔ ") + a.attack;
          stage.appendChild(hit);
          target.style.background = "rgba(220,67,40,.4)";
          if (a.fatal) {
            target.classList.add("ts-fatal-target");
            hit.textContent = "✕ FALLEN";
            hit.classList.add("ts-fatal-hit");
          }
          await wait(540);
          actor.remove();
          target.remove();
          hit.remove();
        }
        await wait(160);
      }
      if (arrivals.length) {
        banner.innerHTML =
          '<span class="ts-action-counter">ENEMY DEPLOYMENT</span>Reinforcements enter the battlefield';
        const row = document.createElement("div");
        row.className = "ts-enemy-arrival-row";
        stage.appendChild(row);
        for (let i = 0; i < arrivals.length; i++) {
          const id = arrivals[i],
            c = C[id];
          if (!c) continue;
          const tile = document.createElement("div");
          tile.className = "ts-enemy-arrival-card";
          const pic = document.createElement("img");
          pic.src = unitArt(id) || EMBEDDED_ASSETS[c.img] || "";
          pic.alt = "";
          const title = document.createElement("strong");
          title.textContent = c.name;
          const tag = document.createElement("small");
          tag.textContent = "DEPLOYED";
          tile.append(pic, title, tag);
          row.appendChild(tile);
          await wait(160);
          tile.classList.add("ts-arrival-visible");
          // Charge is a deployment-time attack: give it a separate readable beat.
          // This is a visual replay only; the real combat has already resolved.
          const chargeText = [c.keywords, c.keyword, c.text, c.effect, c.ability, c.desc]
            .filter(Boolean)
            .join(" ");
          const charges = /(^|[^a-z])charge([^a-z]|$)/i.test(chargeText);
          if (charges) {
            tag.textContent = "CHARGE";
            tag.classList.add("ts-arrival-charge-label");
            await wait(350);
            tile.classList.add("ts-arrival-charge");
            const impact = document.createElement("div");
            impact.className = "ts-arrival-charge-impact";
            impact.textContent = "⚔ CHARGE";
            stage.appendChild(impact);
            await wait(520);
            tile.classList.remove("ts-arrival-charge");
            impact.remove();
          }
        }
        await wait(850);
        row.classList.add("ts-arrival-out");
        await wait(270);
        row.remove();
      }
      banner.innerHTML =
        '<span class="ts-action-counter">ENEMY TURN COMPLETE</span>Resolving combat and deployment…';
      await wait(220);
    } finally {
      stage.remove();
    }
  }
  window.endTurn = async function () {
    if (busy || !B) return;
    const enabled =
      O.turnAnimations !== false &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !O.motion;
    if (!enabled) return oldEndTurn.apply(this, arguments);
    busy = true;
    const oldButton = document.querySelector('.player-panel button[onclick*="endTurn"]');
    let resolved = false;
    try {
      const actions = capture();
      await cinematic(actions, []);
      const before = new Set(B.foes.map((u) => u));
      // Earlier animation implementations replay after resolving combat. Suppress that
      // queue, because this version displays enemy actions before state changes.
      const priorPlay = window.playQueue;
      if (typeof priorPlay === "function") window.playQueue = function () {};
      try {
        oldEndTurn.call(this);
        resolved = true;
      } finally {
        if (typeof priorPlay === "function") window.playQueue = priorPlay;
        if (typeof queue !== "undefined" && Array.isArray(queue)) queue.length = 0;
      }
      // Compare actual battlefield objects after the real enemy turn. The old
      // intent forecast missed charge units, scripted spawns, and phase changes.
      const arrivals =
        B && Array.isArray(B.foes) ? B.foes.filter((u) => !before.has(u) && u.hp > 0).map((u) => u.id) : [];
      if (arrivals.length) await cinematic([], arrivals);
    } catch (err) {
      console.error("Enemy cinematic failed:", err);
      if (!resolved)
        try {
          oldEndTurn.call(this);
        } catch (e) {
          console.error(e);
        }
    } finally {
      busy = false;
    }
  };
  const previousOptions = window.options;
  window.options = function () {
    const result = previousOptions.apply(this, arguments);
    const dialog = document.querySelector(".dialog");
    if (!dialog) return result;
    if (!dialog.querySelector("#ts-turn-animation-option")) {
      const section = document.createElement("div");
      section.id = "ts-turn-animation-option";
      section.className = "option-row";
      section.innerHTML =
        '<b>Turn animations</b><button type="button" id="ts-turn-animation-toggle"></button>';
      const button = section.querySelector("button");
      button.textContent = O.turnAnimations === false ? "Off" : "On";
      button.onclick = function () {
        O.turnAnimations = O.turnAnimations === false;
        persist(OPT_KEY, O);
        button.textContent = O.turnAnimations ? "On" : "Off";
      };
      dialog.appendChild(section);
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-scarlet-plague-deathrattle-only-keyword-fix
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previous = tsKeywordBadges;
  tsKeywordBadges = function (card) {
    let html = previous.apply(this, arguments);
    if (card && card.type === "unit" && !!card.death) {
      // Sacrifice is a way to trigger Deathrattle, not a second keyword on these units.
      html = html.replace(
        /<span\b[^>]*class=["'][^"']*\bts-keyword-sacrifice\b[^"']*["'][^>]*>\s*Sacrifice\s*<\/span>/gi,
        "",
      );
    }
    return html;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-tactic-cast-fx
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof pay !== "function" || typeof renderBattle !== "function") return;
  let pending = [];
  let targetHint = null;
  if (typeof enemyTarget === "function") {
    const originalEnemyTarget = enemyTarget;
    enemyTarget = function (i) {
      targetHint = { side: "enemy", index: i };
      try {
        return originalEnemyTarget.apply(this, arguments);
      } finally {
        targetHint = null;
      }
    };
  }
  if (typeof allyTarget === "function") {
    const originalAllyTarget = allyTarget;
    allyTarget = function (i) {
      targetHint = { side: "ally", index: i };
      try {
        return originalAllyTarget.apply(this, arguments);
      } finally {
        targetHint = null;
      }
    };
  }
  const originalPay = pay;
  pay = function (i) {
    const c = typeof B !== "undefined" && B && B.hand[i] ? C[B.hand[i]] : null;
    const result = originalPay.apply(this, arguments);
    if (c && c.type !== "unit")
      pending.push({ effect: c.effect || "", name: c.name || "", target: targetHint });
    return result;
  };
  const originalRender = renderBattle;
  renderBattle = function () {
    const result = originalRender.apply(this, arguments);
    if (!pending.length || !document.querySelector(".battle")) return result;
    const effects = pending.splice(0);
    const friendly = document.querySelectorAll(".allied-formation .unit-button:not(.ts-empty-slot)");
    const enemies = document.querySelectorAll(".battle .board:not(.allied-formation) .unit-button");
    const captain = document.querySelector(".battlebar strong");
    const enemyCaptain = document.querySelector(".battle .portrait button");
    function show(el, type, symbol) {
      if (!el) return;
      el.classList.remove("ts-tactic-hit", "ts-fx-heal", "ts-fx-damage", "ts-fx-buff", "ts-fx-draw");
      void el.offsetWidth;
      el.classList.add("ts-tactic-hit", "ts-fx-" + type);
      const glyph = document.createElement("span");
      glyph.className = "ts-tactic-symbol";
      glyph.textContent = symbol;
      glyph.setAttribute("aria-hidden", "true");
      el.appendChild(glyph);
      setTimeout(() => {
        glyph.remove();
        el.classList.remove("ts-tactic-hit", "ts-fx-" + type);
      }, 950);
    }
    for (const fx of effects) {
      const effect = fx.effect;
      if (effect === "heal" || effect === "mend") {
        show(captain, "heal", "✚");
      } else if (effect === "damage" || effect === "drain") {
        if (fx.target?.side === "enemy") {
          show(fx.target.index < 0 ? enemyCaptain : enemies[fx.target.index], "damage", "✦");
        } else {
          show(enemyCaptain, "damage", "✦");
        }
        if (effect === "drain") show(captain, "heal", "✚");
      } else if (effect === "aoe") {
        for (const el of enemies) show(el, "damage", "✦");
        show(enemyCaptain, "damage", "✦");
      } else if (["buff", "command", "bond", "rally", "armor", "sacrifice"].includes(effect)) {
        if (fx.target?.side === "ally") show(friendly[fx.target.index], "buff", "✧");
        else for (const el of friendly) show(el, "buff", "✧");
      } else if (["draw", "supplies"].includes(effect)) {
        show(captain, "draw", "✧");
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-strike-damage-safety
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previous = enemyTarget;
  enemyTarget = function (i) {
    const battle = B;
    const strike = !!(battle && targeting && battle.hand[targeting.i] === "strike");
    if (!strike) return previous.apply(this, arguments);
    const foe = i >= 0 ? battle.foes[i] : null;
    if (i >= 0 && !foe) return previous.apply(this, arguments);
    const hp = i < 0 ? battle.enemy : foe.hp,
      armor = foe ? Number(foe.armor) || 0 : 0;
    const result = previous.apply(this, arguments);
    // A strike that has been spent must have reduced either HP or armor.
    if (
      B === battle &&
      !targeting &&
      (i < 0 ? battle.enemy === hp : foe.hp === hp && (Number(foe.armor) || 0) === armor)
    ) {
      if (i < 0) battle.enemy -= 4;
      else tsDamageUnit(foe, 4);
      cleanup();
      if (!checkEnd()) renderBattle();
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-recruiter-endless-company-rework
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const isRecruiter = () => !!(B && R && R.company === 0 && R.captain === 1);
  const previousPlay = play;
  play = function (i) {
    if (B?.tsRecruitRallyPending) {
      toast("Finish choosing rally positions first.");
      return;
    }
    return previousPlay(i);
  };
  const previousCleanup = cleanup;
  cleanup = function () {
    if (isRecruiter() && B.tsRecruitDeathTurn !== B.turn && B.allies.some((u) => u.hp <= 0)) {
      B.tsRecruitDeathTurn = B.turn;
      if (B.hand.length < HAND_MAX) {
        B.hand.push("recruit");
        addLog("Fresh Blood: a Recruit joins your hand.");
      } else addLog("Fresh Blood: your hand is full.");
    }
    return previousCleanup.apply(this, arguments);
  };
  const previousCaptainPower = window.tsCaptainPower;
  const recruiterCaptainPower = function () {
    if (!isRecruiter()) return previousCaptainPower();
    if (B.tsRecruitRallyPending) return;
    if (B.tsCaptainUsed || B.energy < 2) return;
    const empty = [0, 1, 2, 3, 4, 5].filter((slot) => !B.allies.some((u) => u.slot === slot));
    if (!empty.length) return toast("No empty formation positions.");
    B.tsRecruitRallyPending = true;
    B.tsRecruitRallySlots = [];
    attack = null;
    targeting = null;
    tsDeployChoice = null;
    renderBattle();
  };
  window.tsCaptainPower = recruiterCaptainPower;
  window.tsRecruitRallyChoose = function (slot) {
    if (!isRecruiter() || !B.tsRecruitRallyPending) return;
    if (!Number.isInteger(slot) || slot < 0 || slot > 5 || B.allies.some((u) => u.slot === slot)) return;
    if (B.tsRecruitRallySlots.includes(slot)) return;
    B.tsRecruitRallySlots.push(slot);
    const remaining = [0, 1, 2, 3, 4, 5].filter(
      (n) => !B.allies.some((u) => u.slot === n) && !B.tsRecruitRallySlots.includes(n),
    );
    if (B.tsRecruitRallySlots.length >= 3 || !remaining.length) return window.tsRecruitRallyFinish();
    renderBattle();
  };
  window.tsRecruitRallyCancel = function () {
    if (!B) return;
    B.tsRecruitRallyPending = false;
    B.tsRecruitRallySlots = [];
    renderBattle();
  };
  window.tsRecruitRallyFinish = function () {
    if (!isRecruiter() || !B.tsRecruitRallyPending) return;
    const slots = B.tsRecruitRallySlots.slice(0, 3);
    if (!slots.length) return window.tsRecruitRallyCancel();
    B.tsRecruitRallyPending = false;
    B.tsRecruitRallySlots = [];
    B.energy -= 2;
    B.tsCaptainUsed = true;
    for (const slot of slots) {
      if (B.allies.some((u) => u.slot === slot)) continue;
      tsRequestedSlot = slot;
      try {
        summon("recruit");
      } finally {
        tsRequestedSlot = null;
      }
    }
    addLog(
      "Rally the Desperate: " +
        slots.length +
        " Recruit" +
        (slots.length === 1 ? "" : "s") +
        " answer the call.",
    );
    cleanup();
    if (!checkEnd()) renderBattle();
  };
  const previousRender = renderBattle;
  renderBattle = function () {
    previousRender();
    if (!isRecruiter() || !B.tsRecruitRallyPending) return;
    const panel = document.querySelector(".ts-cap-panel");
    if (panel) {
      const button = panel.querySelector("button");
      if (button) {
        button.disabled = true;
        button.textContent = "Choose positions (" + B.tsRecruitRallySlots.length + "/3)";
      }
      const actions = document.createElement("div");
      actions.className = "ts-recruiter-rally-actions";
      actions.innerHTML =
        '<span>Select empty formation positions</span><button type="button" onclick="tsRecruitRallyFinish()" ' +
        (B.tsRecruitRallySlots.length ? "" : "disabled") +
        '>Summon selected</button><button type="button" onclick="tsRecruitRallyCancel()">Cancel</button>';
      panel.appendChild(actions);
    }
    document.querySelectorAll(".formation-slot .ts-empty-slot").forEach((btn) => {
      const label = btn.getAttribute("aria-label") || "";
      const match = label.match(/position\s+(\d+)/i);
      if (!match) return;
      const slot = Number(match[1]) - 1;
      if (B.tsRecruitRallySlots.includes(slot)) {
        btn.disabled = true;
        btn.classList.add("ts-rally-chosen");
        const span = btn.querySelector("span");
        if (span) span.textContent = "Recruit queued";
      } else {
        btn.disabled = false;
        btn.classList.add("ts-rally-available");
        btn.setAttribute("onclick", "tsRecruitRallyChoose(" + slot + ")");
        const span = btn.querySelector("span");
        if (span) span.textContent = "Rally here";
      }
    });
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-unified-captain-ability-ui-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previousRender = renderBattle;
  renderBattle = function () {
    const result = previousRender.apply(this, arguments);
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (!panel || panel.classList.contains("ts-unified-captain-panel")) return result;
    const title = panel.querySelector(":scope > strong");
    const descriptions = Array.from(panel.querySelectorAll(":scope > p"));
    const button = panel.querySelector(':scope > button[onclick*="tsCaptainPower"]');
    if (!title || descriptions.length < 2 || !button) return result;
    panel.classList.add("ts-unified-captain-panel");
    title.classList.add("ts-cap-heading");
    descriptions.slice(0, 2).forEach((p, i) => {
      p.classList.add("ts-cap-ability-line");
      const label = document.createElement("span");
      label.className = "ts-cap-ability-label";
      label.textContent = i === 0 ? "Passive" : "Active";
      p.prepend(label);
    });
    const actions = document.createElement("div");
    actions.className = "ts-cap-actions";
    button.before(actions);
    actions.append(button);
    // Preserve special targeting instructions from the Drillmaster and Recruiter.
    for (const note of Array.from(panel.children)) {
      if (note.classList.contains("ts-breakthrough-note") || note.classList.contains("ts-recruit-rally-note"))
        actions.append(note);
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-company-decks-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const roster = window.tsEliteRoster;
  if (!Array.isArray(roster)) return;
  // Elite decks: exactly two representatives of each company per act.
  const designs = [
    {
      faction: "Murrow’s Wings",
      waves: [
        ["guard", "standard"],
        ["rider", "recruit"],
        ["tollguard", "standard"],
      ],
    },
    {
      faction: "Beastmasters",
      waves: [
        ["wolf", "handler"],
        ["raven", "road_trapper"],
        ["bear", "wolf"],
      ],
    },
    {
      faction: "Murrow’s Wings",
      waves: [
        ["guard", "sentinel"],
        ["tollguard", "guard"],
        ["veteran", "surgeon"],
      ],
    },
    {
      faction: "The Scarlet Plague",
      waves: [
        ["recruit", "follower"],
        ["acolyte", "recruit"],
        ["marauder", "follower"],
      ],
    },
    {
      faction: "Beastmasters",
      waves: [
        ["raven", "wolf"],
        ["handler", "poacher"],
        ["bear", "road_trapper"],
      ],
    },
    {
      faction: "The Forsaken",
      waves: [
        ["duelist", "veteran"],
        ["cutpurse", "duelist"],
        ["sentinel", "knife_runner"],
      ],
    },
    {
      faction: "The Forsaken",
      waves: [
        ["veteran", "sentinel"],
        ["duelist", "marauder"],
        ["rider", "veteran"],
      ],
    },
    {
      faction: "The Scarlet Plague",
      waves: [
        ["follower", "acolyte"],
        ["recruit", "marauder"],
        ["horror", "follower"],
      ],
    },
    {
      faction: "The Scarlet Plague",
      waves: [
        ["acolyte", "follower"],
        ["war_drummer", "acolyte"],
        ["horror", "ashpike"],
      ],
    },
    {
      faction: "Murrow’s Wings",
      waves: [
        ["sentinel", "guard"],
        ["shieldwall", "ashpike"],
        ["veteran", "bannerman"],
      ],
    },
    {
      faction: "The Forsaken",
      waves: [
        ["duelist", "veteran"],
        ["sapper", "duelist"],
        ["sentinel", "arbalest"],
      ],
    },
    {
      faction: "The Forsaken",
      waves: [
        ["veteran", "rider"],
        ["bannerman", "veteran"],
        ["duelist", "war_drummer"],
      ],
    },
    {
      faction: "Beastmasters",
      waves: [
        ["wolf", "handler"],
        ["warhound", "raven"],
        ["bear", "wolf"],
      ],
    },
    {
      faction: "The Scarlet Plague",
      waves: [
        ["follower", "acolyte"],
        ["recruit", "war_drummer"],
        ["horror", "ashen_sergeant"],
      ],
    },
    {
      faction: "Beastmasters",
      waves: [
        ["handler", "raven"],
        ["bear", "warhound"],
        ["wolf", "asharcher"],
      ],
    },
    {
      faction: "Murrow’s Wings",
      waves: [
        ["guard", "sentinel"],
        ["ashpike", "shieldwall"],
        ["veteran", "bannerman"],
      ],
    },
    {
      faction: "Beastmasters",
      waves: [
        ["handler", "wolf"],
        ["raven", "shade"],
        ["bear", "wolf"],
      ],
    },
    {
      faction: "The Scarlet Plague",
      waves: [
        ["acolyte", "follower"],
        ["wax_martyr", "choir"],
        ["horror", "reliquary_keeper"],
      ],
    },
    {
      faction: "The Forsaken",
      waves: [
        ["horror", "sentinel"],
        ["flesh_stitcher", "veteran"],
        ["abomination", "horror"],
      ],
    },
    {
      faction: "The Scarlet Plague",
      waves: [
        ["follower", "acolyte"],
        ["choir", "wax_martyr"],
        ["horror", "confessor"],
      ],
    },
    {
      faction: "The Forsaken",
      waves: [
        ["duelist", "sentinel"],
        ["confessor", "duelist"],
        ["horror", "silent_executioner"],
      ],
    },
    {
      faction: "Murrow’s Wings",
      waves: [
        ["guard", "veteran"],
        ["sentinel", "reliquary_keeper"],
        ["rider", "silent_executioner"],
      ],
    },
    {
      faction: "Murrow’s Wings",
      waves: [
        ["sentinel", "guard"],
        ["veteran", "reliquary_keeper"],
        ["duelist", "shieldwall"],
      ],
    },
    {
      faction: "Beastmasters",
      waves: [
        ["wolf", "handler"],
        ["bear", "penitent"],
        ["raven", "wolf"],
      ],
    },
  ];
  const eliteUnits = {
    ts_wing_banner: ["Wing Standard-Bearer", 2, 1, 5, "standard", "infantry", { guard: true }],
    ts_wing_vanguard: ["Wing Vanguard", 3, 3, 4, "veteran", "infantry", {}],
    ts_plague_zealot: ["Plague Zealot", 2, 2, 3, "acolyte", "infantry", {}],
    ts_plague_revenant: ["Scarlet Revenant", 4, 4, 5, "horror", "infantry", {}],
    ts_forsaken_oathguard: ["Oathguard", 3, 2, 6, "sentinel", "infantry", { guard: true }],
    ts_forsaken_blade: ["Oathbound Blade", 3, 4, 3, "duelist", "infantry", {}],
    ts_beast_alpha: ["Scarred Alpha Wolf", 3, 3, 4, "wolf", "beast", { wolf: true }],
    ts_beast_tamer: ["Wilds Tamer", 2, 2, 4, "handler", "infantry", { handler: true }],
  };
  for (const [id, args] of Object.entries(eliteUnits)) {
    if (!C[id]) troop(id, ...args);
    if (typeof CARD_ART !== "undefined" && !CARD_ART[id]) {
      const base = id.includes("wing")
        ? "veteran"
        : id.includes("plague")
          ? "acolyte"
          : id.includes("forsaken")
            ? "sentinel"
            : id.includes("alpha")
              ? "wolf"
              : "handler";
      CARD_ART[id] = CARD_ART[base];
    }
  }
  // Flavor belongs in the existing card inspection / Codex lore field, never the rules description.
  Object.assign(CARD_LORE, {
    ts_wing_banner: "Their standard is patched with the colors of companies that no longer exist.",
    ts_wing_vanguard: "A trained spearhead of Murrow’s Wings, first through the breach and last to retreat.",
    ts_plague_zealot: "The Covenant teaches its faithful that even death is a form of service.",
    ts_plague_revenant: "A dreadful survivor of the Covenant, returned from a grave that refused to hold it.",
    ts_forsaken_oathguard: "An elite sworn defender of the Forsaken, bound by promises older than the war.",
    ts_forsaken_blade: "A duelist fighting for a broken oath, carrying the names of the fallen on the blade.",
    ts_beast_alpha: "A hardened wolf leading the pack, its muzzle scarred by countless winters.",
    ts_beast_tamer: "A Beastmaster handler who trusts the wild more than any mercenary captain.",
  });
  const signatures = {
    "Murrow’s Wings": ["ts_wing_banner", "ts_wing_vanguard"],
    "The Scarlet Plague": ["ts_plague_zealot", "ts_plague_revenant"],
    "The Forsaken": ["ts_forsaken_oathguard", "ts_forsaken_blade"],
    Beastmasters: ["ts_beast_tamer", "ts_beast_alpha"],
  };
  roster.forEach((e, i) => {
    const d = designs[i];
    if (!d) return;
    e.faction = d.faction;
    e.deck = d.waves.map((wave, j) => {
      const result = wave.filter((id) => C[id]);
      // A signature company card appears in every wave.
      result.push(signatures[e.faction][(i + j) % 2]);
      return result.slice(0, 3);
    });
    e.plan = e.deck;
    e.rule =
      e.kind === "warcry"
        ? "Every third enemy turn, surviving enemies gain +1 Attack."
        : e.kind === "procession"
          ? "Choristers heal the commander for 2 each enemy turn. Every third enemy turn they also deal 1 damage each to your captain."
          : "The commander deploys waves from " + e.faction + ".";
  });
  // Use the full customized wave sequence when selecting a new elite.

  // Some game versions select an elite in a wrapper rather than via a named function.
  // Hook the actual battle initialization so the active elite always gets the new deck.
  const previousBegin = window.beginBattle;
  window.beginBattle = function () {
    if (R?.active?.type === "elite") {
      const id = R.active.encounter?.champion;
      const elite = roster.find((e) => e.id === id);
      if (elite && R.active.encounter) {
        R.active.encounter.plan = elite.deck.map((w) => w.slice());
        R.active.encounter.rule = elite.rule;
        R.active.encounter.faction = elite.faction;
      }
    }
    return previousBegin.apply(this, arguments);
  };
  // Enrich the existing Heroes & Villains cards without replacing their fate information.
  const previousCodex = window.codex;
  window.codex = function (tab) {
    const result = previousCodex.apply(this, arguments);
    if (tab === "heroes") {
      const cards = document.querySelectorAll(".ts-roster-grid article");
      cards.forEach((card, i) => {
        const e = roster[i];
        if (!e || card.querySelector(".ts-elite-company")) return;
        const el = document.createElement("div");
        el.className = "ts-elite-company";
        const label = document.createElement("strong");
        label.textContent = e.faction + " · Enemy deck";
        el.appendChild(label);
        e.deck.forEach((wave, n) => {
          const p = document.createElement("p");
          p.textContent = "Wave " + (n + 1) + ": " + wave.map((id) => C[id]?.name || id).join(" · ");
          el.appendChild(p);
        });
        const heading = card.querySelector("h4");
        if (heading) heading.insertAdjacentElement("afterend", el);
        else card.appendChild(el);
      });
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-route-and-deck-correction-v2
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const roster = window.tsEliteRoster;
  if (!Array.isArray(roster) || !roster.length) return;
  const pool = (act) => roster.filter((e) => e.act === act);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function assign() {
    if (!R || !Array.isArray(R.route)) return;
    const used = new Set();
    for (const row of R.route)
      for (const node of row) {
        if (node.type !== "elite") continue;
        const options = pool(R.act);
        if (!options.length) continue;
        const prior = options.find((e) => e.id === node.tsEliteId);
        const e =
          prior ||
          pick(
            options.filter((e) => !used.has(e.id)).length ? options.filter((e) => !used.has(e.id)) : options,
          );
        node.tsEliteId = e.id;
        used.add(e.id);
      }
  }
  function plan(e) {
    const waves = (e.deck || e.plan || []).map((w) => w.filter((id) => C[id]));
    const a = waves[0] || [],
      b = waves[1] || a,
      c = waves[2] || b;
    const weak = (ids) => ids.filter((id) => (C[id].cost || 2) <= 2);
    const start = weak(a).slice(0, 2);
    if (!start.length && a.length) start.push(a[0]);
    const middle = b.slice(0, 2),
      strong = c.slice(0, 2);
    // Keep a steady trickle of reinforcements; recovery means fewer
    // deployments, not an enemy turn with no deployment at all.
    const one = (ids) =>
      ids.find((id) => C[id]) || a.find((id) => C[id]) || b.find((id) => C[id]) || c.find((id) => C[id]);
    const single = (ids) => {
      const id = one(ids);
      return id ? [id] : [];
    };
    return [
      start.length ? start : single(a),
      single(a),
      middle.length ? middle : single(b),
      single(a),
      single(b),
      strong.length ? strong : single(c),
      single(b),
      single(c),
      middle.length ? middle : single(a),
      single(a),
      strong.length ? strong : single(c),
      single(a),
    ];
  }
  function encounter(e) {
    return {
      name: e.name,
      hp: e.hp,
      plan: plan(e),
      rule: e.rule,
      kind: e.kind,
      champion: e.id,
      tsEliteFate: true,
      faction: e.faction,
      tsPacedElite: true,
    };
  }
  const oldMap = window.map;
  window.map = function () {
    assign();
    return oldMap.apply(this, arguments);
  };
  const oldTravel = window.travel;
  window.travel = function (id) {
    assign();
    const n = R?.route?.flat().find((x) => x.id === id);
    if (n?.type === "elite" && !n.done) {
      const e = pool(R.act).find((x) => x.id === n.tsEliteId);
      if (e) n.encounter = encounter(e);
    }
    return oldTravel.apply(this, arguments);
  };
  const oldChoose = window.chooseEncounter;
  window.chooseEncounter = function () {
    if (R?.active?.type !== "elite") return oldChoose.apply(this, arguments);
    assign();
    const node = R.route?.flat().find((n) => n.id === R.active.id);
    const e = pool(R.act).find((e) => e.id === (node?.tsEliteId || R.active.tsEliteId)) || pick(pool(R.act));
    if (!e) return oldChoose.apply(this, arguments);
    if (R.active.encounter?.champion === e.id && R.active.encounter.tsPacedElite) return R.active.encounter;
    R.active.encounter = encounter(e);
    R.tsEliteSeen = R.tsEliteSeen || [];
    if (!R.tsEliteSeen.includes(e.id)) R.tsEliteSeen.push(e.id);
    save();
    return R.active.encounter;
  };
  // Must run after the older company-deck wrapper: it previously overwrote
  // the paced waves and caused every elite to receive the wrong units.
  const oldBegin = window.beginBattle;
  window.beginBattle = function () {
    if (R?.active?.type === "elite") window.chooseEncounter();
    const result = oldBegin.apply(this, arguments);
    if (B && R?.active?.type === "elite") {
      const e = pool(R.act).find((x) => x.id === B.encounter?.champion);
      if (e) {
        B.encounter.plan = plan(e);
        B.encounter.faction = e.faction;
        B.encounter.rule = e.rule;
        B.encounter.tsPacedElite = true;
        B.name = e.name;
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-matriarch-kill-and-vulnerable-final-fix
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const mat = "ts_black_maw_matriarch_unit";
  if (C[mat]) {
    C[mat].rarity = "legendary";
    C[mat].charge = true;
    C[mat].hunt = true;
    C[mat].devour = 5;
    C[mat].keywords = ["Charge", "Hunt", "Devour (5)"];
    C[mat].text =
      "Hunt: Ignores Guard and attacks the weakest enemy unit. Charge: Attacks immediately when deployed. Devour (5): On a kill, heal its commander for 5 Health.";
  }
  // Hook the final active cleanup, not an earlier definition which may be replaced.
  const priorCleanup = window.cleanup;
  window.cleanup = function () {
    if (B?.tsBoss?.id === "matriarch") {
      const casualties = B.allies.filter((u) => u.hp <= 0);
      if (casualties.length) {
        B.tsBloodtrailPending = true;
        for (const u of casualties) delete u.tsBloodtrail;
      }
    }
    return priorCleanup.apply(this, arguments);
  };
  const priorRender = window.renderBattle;
  window.renderBattle = function () {
    const result = priorRender.apply(this, arguments);
    if (B?.tsBoss?.id !== "matriarch") return result;
    const units = Array.from(document.querySelectorAll(".allied-formation .formation-slot"));
    for (const u of B.allies) {
      if (!u.tsBloodtrail) continue;
      const slot = units[u.slot];
      if (slot) {
        slot.classList.add("ts-bloodtrail-vulnerable");
        slot.title = "Vulnerable: Wolves deal double damage to this unit";
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-matriarch-direct-native-badges-v6
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const mat = "ts_black_maw_matriarch_unit";
  const prior = window.card;
  window.card = function (id, extra = "", u = null) {
    if (id !== mat) return prior.apply(this, arguments);
    const c = C[mat];
    Object.assign(c, { rarity: "legendary", charge: true, hunt: true, devour: 5, entry: "ready", text: "" });
    const html = prior.apply(this, arguments);
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    const el = t.content.querySelector(".card");
    if (!el) return html;
    el.classList.add("legendary-card");
    let info = el.querySelector(".ts-card-info");
    if (!info) {
      info = document.createElement("div");
      info.className = "ts-card-info";
      el.querySelector(".power")?.before(info);
    }
    // Exact native markup used by ordinary cards, not the legacy symbol badges.
    info.innerHTML =
      '<div class="ts-keywords"><span class="ts-keyword ts-keyword-charge">Charge</span><span class="ts-keyword ts-keyword-hunt">Hunt</span><span class="ts-keyword ts-keyword-devour">Devour (5)</span></div>';
    return el.outerHTML;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-wings-card-targeting
   ════════════════════════════════════════════════════════════════════ */
function archerDeployPrompt() {
  const id = B?.archerDeployQueue?.[0] || "archer";
  return C[id].name + ": choose an enemy unit";
}
(function () {
  const isArcherTargeting = () => B?.archerShots > 0 && B.foes.some((u) => u.hp > 0);
  const priorPlay = play;
  play = function (i) {
    if (isArcherTargeting()) return toast(archerDeployPrompt() + ".");
    const id = B?.hand[i];
    if (!["fieldVolley", "rainshower"].includes(C[id]?.effect) && baseCardId(id) !== "ts_crossroads") {
      if (B) delete B.fieldVolley;
      return priorPlay.apply(this, arguments);
    }
    if (B.energy < C[id].cost) return toast("Not enough energy.");
    if (B.fieldVolley?.index === i) delete B.fieldVolley;
    else B.fieldVolley = { id, index: i, fields: [] };
    tsDeployChoice = null;
    attack = null;
    targeting = null;
    renderBattle();
  };
  window.chooseVolleyField = function (slot) {
    const order = B?.fieldVolley;
    if (!order || !Number.isInteger(slot) || slot < 0 || slot >= 6) return;
    if (isArcherTargeting()) return toast(archerDeployPrompt() + ".");
    if (baseCardId(order.id) === "ts_crossroads") {
      delete B.fieldVolley;
      if (B.hand[order.index] !== order.id || B.energy < C[order.id].cost) return renderBattle();
      spend(order.index);
      const fields = [slot - 1, slot, slot + 1].filter((field) => field >= 0 && field < 6);
      B.crossroadsFields = [...new Set([...(B.crossroadsFields || []), ...fields])];
      addLog(
        "Crossroads Stratagem exposes enemy fields " + fields.map((field) => field + 1).join(", ") + ".",
      );
      afterRitual();
      cleanup();
      if (!checkEnd()) renderBattle();
      return;
    }
    const fields = (order.fields ??= order.first == null ? [] : [order.first]);
    if (fields.includes(slot)) {
      fields.splice(fields.indexOf(slot), 1);
      return renderBattle();
    }
    fields.push(slot);
    if (fields.length < (C[order.id].effect === "rainshower" ? 3 : 2)) return renderBattle();
    delete B.fieldVolley;
    if (B.hand[order.index] !== order.id || B.energy < C[order.id].cost) return renderBattle();
    spend(order.index);
    for (const field of fields) {
      const enemy = B.foes.find((u) => u.slot === field && u.hp > 0);
      if (enemy) tsDamageUnit(enemy, 3);
    }
    addLog(C[order.id].name + " hits enemy fields " + fields.map((field) => field + 1).join(", ") + ".");
    afterRitual();
    cleanup();
    if (!checkEnd()) renderBattle();
  };
  const priorEnemyTarget = enemyTarget;
  enemyTarget = function (index) {
    if (isArcherTargeting()) {
      const enemy = B.foes[index];
      if (!enemy || enemy.hp <= 0) return toast(archerDeployPrompt() + ".");
      B.archerShots--;
      const id = B.archerDeployQueue?.shift() || "archer";
      if (id === "trained:mara_vesk:heartless") {
        enemy.maraVulnerable = true;
        addLog(C[id].name + " marks " + C[enemy.id].name + " as Vulnerable this turn.");
      } else if (id === "trained:archer:strider") {
        enemy.striderVulnerable = true;
        addLog("Strider marks " + C[enemy.id].name + " as Vulnerable for the battle.");
      } else {
        const amount = id === "trained:archer:headhunter" ? (enemy.hp < enemy.max ? 4 : 2) : 1;
        tsDamageUnit(enemy, amount);
        addLog(C[id].name + " shoots " + C[enemy.id].name + ".");
      }
      cleanup();
      if (!B.foes.some((u) => u.hp > 0)) {
        B.archerShots = 0;
        B.archerDeployQueue = [];
      }
      if (!checkEnd()) renderBattle();
      return;
    }
    if (B?.fieldVolley) {
      const enemy = B.foes[index];
      return enemy ? chooseVolleyField(enemy.slot) : toast("Choose an enemy field to continue.");
    }
    if (!targeting && attack !== null && unitHunts(B?.allies[attack]))
      return toast("Hunt attacks automatically at the end of your turn.");
    return priorEnemyTarget.apply(this, arguments);
  };
  const priorAllyTarget = allyTarget;
  allyTarget = function (i) {
    if (isArcherTargeting()) return toast(archerDeployPrompt() + ".");
    if (B) delete B.fieldVolley;
    if (!targeting && unitHunts(B?.allies[i]))
      return toast("Hunt attacks automatically at the end of your turn.");
    return priorAllyTarget.apply(this, arguments);
  };
  const priorCycle = cycleCard;
  cycleCard = function (i) {
    if (isArcherTargeting()) return toast(archerDeployPrompt() + ".");
    if (B) delete B.fieldVolley;
    return priorCycle.apply(this, arguments);
  };
  const priorEnd = endTurn;
  endTurn = function () {
    if (isArcherTargeting()) return toast(archerDeployPrompt() + ".");
    if (B) {
      delete B.fieldVolley;
      B.archerShots = 0;
      B.archerDeployQueue = [];
      for (const u of [...B.allies].sort((a, b) => a.slot - b.slot)) {
        if (!unitHunts(u) || !u.ready || u.hp <= 0) continue;
        const foe = B.foes.filter((f) => f.hp > 0).sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0];
        const amount = effectiveAttack(u);
        u.ready = false;
        if (foe) {
          hitAllyFromEnemy(foe, u, enemyAttack(foe));
          hitEnemyWithDevour(u, foe, amount);
          addLog(C[u.cardId || u.id].name + " hunts " + C[foe.id].name + ".");
        } else {
          B.enemy -= amount;
          addLog(C[u.cardId || u.id].name + " hunts the enemy captain for " + amount + " damage.");
        }
        cleanup();
        if (checkEnd()) return;
      }
      const lastStand = B.allies.filter((u) => u.hp > 0 && u.rallyLastStand);
      if (lastStand.length) {
        for (const u of lastStand) {
          u.hp = 0;
          addLog(C[u.cardId || u.id].name + " falls after their Last Stand.");
        }
        cleanup();
        if (checkEnd()) return;
      }
      delete B.crossroadsFields;
      B.foes.forEach((u) => delete u.maraVulnerable);
    }
    return priorEnd.apply(this, arguments);
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-commander-combined-arms
   ════════════════════════════════════════════════════════════════════ */
function isWingsCommander() {
  return !!(B && R.company === 0 && R.captain === 0);
}
function commanderRoles() {
  return new Set(
    (B?.allies || [])
      .filter((u) => u.hp > 0)
      .map((u) => C[u.id]?.role)
      .filter(Boolean),
  );
}
function drawForCombinedArms() {
  if (!isWingsCommander() || B.combinedArmsDrawTurn === B.turn || commanderRoles().size < 3) return;
  if (draw(1) > 0) {
    B.combinedArmsDrawTurn = B.turn;
    addLog("Combined Arms: drew a card for a mixed formation.");
  }
}
function commanderRedeployTo(slot) {
  if (!isWingsCommander() || B.tsCaptainUsed || B.energy < 1 || !B.commanderRedeploy) return;
  const index = B.allies.findIndex((u) => u.uid === B.commanderRedeploy.uid && u.hp > 0);
  if (index < 0 || !Number.isInteger(slot) || slot < 0 || slot >= 6 || B.allies.some((u) => u.slot === slot))
    return;
  const [u] = B.allies.splice(index, 1);
  delete B.commanderRedeploy;
  B.energy -= 1;
  B.tsCaptainUsed = true;
  tsRequestedSlot = slot;
  redeployingUnit = u;
  try {
    summon(u.id);
  } finally {
    tsRequestedSlot = null;
    redeployingUnit = null;
  }
  onAllyMoved(u);
  addLog("Redeploy: " + C[u.cardId || u.id].name + " enters field " + (slot + 1) + ".");
  cleanup();
  if (!checkEnd()) renderBattle();
}
(function () {
  const passive =
    "Combined Arms: Once per turn, draw a card after playing a unit if you have at least three distinct allied unit roles on the battlefield.";
  const active =
    "Redeploy: Move an ally to an empty field and repeat its Deploy effect (1 energy, once per battle).";
  CO[0].caps[0][1] = passive + " " + active;
  const priorPower = window.tsCaptainPower;
  window.tsCaptainPower = function () {
    if (!isWingsCommander()) return priorPower.apply(this, arguments);
    if (B.commanderRedeploy) {
      delete B.commanderRedeploy;
      return renderBattle();
    }
    if (B.tsCaptainUsed || B.energy < 1 || !B.allies.length || B.allies.length >= 6) return;
    if (B.archerShots > 0 && B.foes.some((u) => u.hp > 0)) return toast(archerDeployPrompt() + ".");
    B.commanderRedeploy = { uid: null };
    tsDeployChoice = null;
    targeting = null;
    attack = null;
    delete B.fieldVolley;
    renderBattle();
  };
  const priorAlly = allyTarget;
  allyTarget = function (i) {
    if (isWingsCommander() && B.commanderRedeploy) {
      const u = B.allies[i];
      if (u?.hp > 0) {
        B.commanderRedeploy.uid = u.uid;
        renderBattle();
      }
      return;
    }
    return priorAlly.apply(this, arguments);
  };
  const priorPlay = play;
  play = function (i) {
    if (B) delete B.commanderRedeploy;
    return priorPlay.apply(this, arguments);
  };
  const priorEnd = endTurn;
  endTurn = function () {
    if (B) delete B.commanderRedeploy;
    return priorEnd.apply(this, arguments);
  };
  const priorRender = renderBattle;
  renderBattle = function () {
    const result = priorRender.apply(this, arguments);
    if (!isWingsCommander()) return result;
    const btn = document.querySelector('.ts-cap-panel button[onclick*="tsCaptainPower"]');
    if (btn) {
      const moving = B.commanderRedeploy;
      btn.textContent = moving
        ? "Cancel Redeploy"
        : B.tsCaptainUsed
          ? "Redeploy used"
          : "Redeploy · 1 energy";
      btn.disabled = !moving && (B.tsCaptainUsed || B.energy < 1 || !B.allies.length || B.allies.length >= 6);
      if (moving) {
        const note = document.createElement("span");
        note.textContent = moving.uid == null ? "Select an allied unit." : "Select an empty field.";
        btn.after(note);
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-abbess-formation-boss
   ════════════════════════════════════════════════════════════════════ */
CARD_ART.ts_ash_abbess_unit = EMBEDDED_ASSETS.ts_abbess_unit_portrait = "assets/d685b5ecc91f.jpg";
CARD_ART.ts_abb_wither_devotee = CARD_ART.ts_abb_devotee;
CARD_ART.ts_abb_wither_martyr = CARD_ART.ts_abb_martyr;
CARD_LORE.ts_ash_abbess_unit =
  "When the last ember guttered, the Abbess stepped through the smoke and the congregation fell silent.";
const abbessKeywordBase = tsKeywordBadges;
tsKeywordBadges = function (c) {
  const html = abbessKeywordBase(c);
  const badge = c?.erase
    ? '<span class="ts-keyword ts-keyword-erase">Erase</span>'
    : c?.wither
      ? '<span class="ts-keyword ts-keyword-wither">Wither</span>'
      : "";
  return badge
    ? html
      ? html.replace("</div>", badge + "</div>")
      : '<div class="ts-keywords">' + badge + "</div>"
    : html;
};
function refreshAbbess(definition) {
  const boss = B.tsBoss;
  if (boss.transformed) return;
  if (B.enemy > 0 && B.enemy < 20) {
    boss.phase = 2;
    boss.transformed = true;
    boss.arrivalTurn = B.turn;
    boss.eraseKills = 0;
    B.encounter.plan = [[]];
    for (const u of [...B.allies, ...B.foes]) u.hp = 0;
    cleanup();
    const abbess = unit("ts_ash_abbess_unit");
    abbess.slot = 2;
    B.foes.push(abbess);
    addLog("The Final Offering destroys both formations. The Ashen Abbess enters the field.");
  } else if (B.enemy <= 29 && boss.phase !== 1) {
    boss.phase = 1;
    B.encounter.plan = definition.waves[2].map((wave) => wave.slice());
    addLog("The Censer Burns: the Abbess calls her strongest units.");
  }
}
function abbessFinalFormAlive() {
  return B.foes.some((unit) => unit.id === "ts_ash_abbess_unit" && unit.hp > 0);
}
function abbessWaiting(unit) {
  return B.tsBoss?.id === "abbess" && unit.id === "ts_ash_abbess_unit" && B.turn === B.tsBoss.arrivalTurn;
}
function abbessOffering() {
  if (B?.tsBoss?.id !== "abbess" || B.tsBoss.transformed || B.turn % 3 !== 0) return null;
  const follower = B.foes.find((u) => u.id === "follower" && u.hp > 0);
  if (!follower) return null;
  const target = B.allies
    .filter((u) => u.hp > 0)
    .sort((a, b) => effectiveAttack(b) - effectiveAttack(a) || a.slot - b.slot)[0];
  return { follower, target };
}
function abbessWarning() {
  if (B.tsBoss.transformed) {
    const count = "Erase kills: " + B.tsBoss.eraseKills + "/6";
    const onset =
      B.turn === B.tsBoss.arrivalTurn ? "The Abbess attacks next enemy turn." : "Six kills end the run.";
    return (
      count +
      " · " +
      onset +
      " Defeat her final form to win. A Plague Follower joins each enemy turn while she lives."
    );
  }
  const remaining = 3 - (B.turn % 3 || 3);
  return remaining === 0
    ? "Censer Ritual this enemy turn · Clear all Plague Followers."
    : "Censer Ritual in " + remaining + " enemy turn" + (remaining === 1 ? "" : "s") + ".";
}
function hitAllyFromEnemy(attacker, target, damage) {
  const oldHp = target.hp;
  tsDamageUnit(target, damage);
  if (target.hp >= oldHp) return;
  const card = C[attacker.id];
  if (card.wither && target.hp > 0) {
    target.atk = Math.max(0, target.atk - 1);
    addLog("Wither: " + C[target.id].name + " loses 1 Attack.");
  }
  if (card.erase) {
    target.hp = 0;
    if (B.tsBoss?.id === "abbess" && B.tsBoss.transformed && attacker.id === "ts_ash_abbess_unit") {
      B.tsBoss.eraseKills++;
      addLog("Erase: the Abbess kills " + C[target.id].name + " (" + B.tsBoss.eraseKills + "/6).");
    }
  }
}

/* ════════════════════════════════════════════════════════════════════
   ts-orric-guard-target
   ════════════════════════════════════════════════════════════════════ */
(function () {
  function pendingOrric() {
    while (B?.orricDeployQueue?.length) {
      const source = B.allies.find((u) => u.uid === B.orricDeployQueue[0] && u.hp > 0);
      if (source && B.allies.some((u) => u !== source && u.hp > 0)) return source;
      B.orricDeployQueue.shift();
    }
    return null;
  }
  const beforeAlly = allyTarget;
  allyTarget = function (i) {
    const orric = pendingOrric();
    if (!orric) return beforeAlly.apply(this, arguments);
    const target = B.allies[i];
    if (!target || target === orric || target.hp <= 0) return toast("Choose another ally for Orric.");
    B.orricDeployQueue.shift();
    target.guard = true;
    tsGrantArmor(2, target);
    addLog("Orric Ironhand grants Guard and 2 Armor to " + C[target.id].name + ".");
    renderBattle();
  };
  const message = "Orric: choose another ally to gain Guard and 2 Armor.";
  function blockWhileChoosing(action) {
    return function () {
      if (pendingOrric()) return toast(message);
      return action.apply(this, arguments);
    };
  }
  play = blockWhileChoosing(play);
  endTurn = blockWhileChoosing(endTurn);
  enemyTarget = blockWhileChoosing(enemyTarget);
  window.tsCaptainPower = blockWhileChoosing(window.tsCaptainPower);
  const beforeRender = renderBattle;
  renderBattle = function () {
    const result = beforeRender.apply(this, arguments);
    if (pendingOrric()) {
      const label = document.querySelector(".allied-formation-label span");
      if (label) label.textContent = message;
    }
    return result;
  };
})();
