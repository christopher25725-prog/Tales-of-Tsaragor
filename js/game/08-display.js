/* Tales of Tsaragor — js/game/08-display.js
   Display only: upgrade art, card frames v2, battle effects, battle layout, rarities v2, the woodcut menus.
   Part 8 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 14770–16051 of js/game.js. */
/* ── ts-upgrade-art: images made for upgrade paths ── */
(function () {
  const ART = {
    "ts_cap_1-captain": "assets/a9ba96d58d53.webp",
    "ts_cap_1-signal": "assets/0c3dbc93de60.webp",
    "ts_cap_2-brace": "assets/5e13536a6d16.webp",
    "ts_cap_2-shieldwall": "assets/acc00b0392ed.webp",
    "ts_cap_3-muster": "assets/0bb0ce6734c6.webp",
    "ts_cap_3-sergeant": "assets/5b38b762d355.webp",
    "ts_cap_4-cook": "assets/d582b7e9d196.webp",
    "ts_cap_4-runner": "assets/a1dd82a363ab.webp",
    "ts_cap_5-arm": "assets/523adecde582.webp",
    "ts_cap_5-harden": "assets/b1a47406dab9.webp",
    "ts_cap_7-drilled": "assets/b6ab59c55320.webp",
    "ts_cap_7-spearcaptain": "assets/2733b415864e.webp",
    "follower-devout": "assets/15193ba7fd40.webp",
    "follower-fanatic": "assets/ad1d2acdff74.webp",
    "ts_cap_8-perfect": "assets/b10222aa424b.webp",
    "ts_cap_8-quick": "assets/8aadbef89246.webp",
    "acolyte-priest": "assets/43f287829788.webp",
    "acolyte-sanguine": "assets/5c3376a902d1.webp",
    "horror-endless": "assets/8eddb1a9a3bc.webp",
    "horror-hungering": "assets/ce3fc4b885d6.webp",
    "heretic-burning": "assets/9c32d1205e58.webp",
    "heretic-unrepentant": "assets/5333422e21c2.webp",
    "vessel-brimming": "assets/759913ab5639.webp",
    "vessel-hollow": "assets/33c2b36cb4e6.webp",
    "apostle-saint": "assets/072721a39a55.webp",
    "apostle-thirst": "assets/562d6cde5a85.webp",
    "prophet-ash": "assets/3787fed9ab88.webp",
    "prophet-false": "assets/73892a5c39f1.webp",
    "blight-miasma": "assets/0f574470f1d9.webp",
    "blight-tempest": "assets/7b63e24d9669.webp",
    "bloodprice-knowledge": "assets/9889fd6da80a.webp",
    "bloodprice-power": "assets/91f149b0f520.webp",
    "drain-exsanguinate": "assets/f890d02b70b0.webp",
    "drain-swarm": "assets/89351a4213c1.webp",
    "gather-congregation": "assets/d2cf50cd71a0.webp",
    "gather-zealous": "assets/31f1b8511ebf.webp",
    "nova-cataclysm": "assets/5ed37382172f.webp",
    "nova-controlled": "assets/a46196a17184.webp",
    "offering-tithe": "assets/3b3bf95308ba.webp",
    "offering-willing": "assets/57074872e05d.webp",
    "return-again": "assets/e5248f6b4ea5.webp",
    "return-unholy": "assets/80f1ab12a293.webp",
    "rite-lore": "assets/961daae23b9e.webp",
    "rite-quiet": "assets/577bf0da2ef9.webp",
    "ts_cap_10-bursting": "assets/db8c9d26f4af.webp",
    "ts_cap_10-font": "assets/db9a4c2eb5eb.webp",
    "ts_cap_11-flood": "assets/80d13b408a29.webp",
    "ts_cap_11-lance": "assets/a2ee1216dd6a.webp",
    "ts_cap_12-choir": "assets/889bc474dc3d.webp",
    "ts_cap_12-novice": "assets/0baaa600b9ab.webp",
    "ts_cap_9-scribe": "assets/97170b402af6.webp",
    "ts_cap_9-thorns": "assets/8f31f3ed08a2.webp",
    "ts_cap_13-ember": "assets/771d8544734a.webp",
    "ts_cap_13-saint": "assets/f7c353624229.webp",
    "ts_cap_14-gift": "assets/e65df80ff921.webp",
    "ts_cap_14-price": "assets/2e469bb394ca.webp",
    "ts_cap_15-crier": "assets/e06645cad212.webp",
    "ts_cap_15-thrall": "assets/7950c7d5ee8f.webp",
    "ts_cap_16-brute": "assets/1b2180b162da.webp",
    "ts_cap_16-ravager": "assets/6a5eb91f9116.webp",
    "duelist-champion": "assets/d5b4a600a2e9.webp",
    "duelist-swift": "assets/77a49a64a4ee.webp",
    "sentinel-unmoving": "assets/a3fea59b72fe.webp",
    "sentinel-watchful": "assets/db747edd929e.webp",
    "ts_cap_17-mass": "assets/3332fd829c62.webp",
    "ts_cap_17-quiet": "assets/51298255a3d5.webp",
    "veteran-grizzled": "assets/f1ac340f07e5.webp",
    "veteran-scarred": "assets/5780d137dc9f.webp",
    "avenger-graverider": "assets/4463815f1463.webp",
    "avenger-vengeful": "assets/67b73d3e055a.webp",
    "champion-captain": "assets/9bf4718b69cd.webp",
    "champion-last": "assets/79ab68eb44f3.webp",
    "medic-combat": "assets/f4ac8581c6b7.webp",
    "medic-surgeon": "assets/b5ac6f37f416.webp",
    "warder-ironwarder": "assets/c789c3cd5fc9.webp",
    "warder-shieldwarden": "assets/bb010660715a.webp",
    "bastion-bulwark": "assets/0eb69c571701.webp",
    "bastion-light": "assets/ee4429d4509a.webp",
    "blade-balanced": "assets/66ffeac90cb4.webp",
    "blade-masterwork": "assets/c0490c8287a4.webp",
    "plate-heavy": "assets/1e0d5511ede0.webp",
    "plate-repairs": "assets/79d324570ad4.webp",
    "resolve-second": "assets/d08092c4aec9.webp",
    "resolve-unyielding": "assets/a258174921d5.webp",
    "duel-honour": "assets/f8345ad9ef01.webp",
    "duel-trial": "assets/1ee7a3c8ba4c.webp",
    "findveteran-familiar": "assets/c3c3f17c24f8.webp",
    "findveteran-friends": "assets/88fc1c92b4b9.webp",
    "tend-arm": "assets/71fa043fb4e5.webp",
    "tend-triage": "assets/b139e3e1c1de.webp",
    "ts_cap_18-champion": "assets/ff93d06dc849.webp",
    "ts_cap_18-gate": "assets/6e83262e6aa1.webp",
    "ts_cap_19-fallen": "assets/c9a0cd4b3218.webp",
    "ts_cap_19-ironclad": "assets/177fc5007f87.webp",
    "ts_cap_20-quick": "assets/b26080289dd8.webp",
    "ts_cap_20-steel": "assets/6049e1b86026.webp",
    "ts_cap_21-champion": "assets/4a22e84114e4.webp",
    "ts_cap_21-wanderer": "assets/debe6b56072b.webp",
    "ts_cap_22-captain": "assets/0c59f60e3637.webp",
    "ts_cap_22-raider": "assets/258b4cc13686.webp",
    "ts_cap_23-trial": "assets/ca09f4fd3c52.webp",
    "ts_cap_23-vigil": "assets/edf715ae9574.webp",
    "ts_cap_24-grim": "assets/e1adb2094687.webp",
    "ts_cap_24-standing": "assets/5478ba0b2fa4.webp",
    "ts_cap_25-herald": "assets/b4a58c9e1ccb.webp",
    "ts_cap_25-warden": "assets/cc9e32e0e944.webp",
    "ts_cap_26-defy": "assets/c3a9c0e80779.webp",
    "ts_cap_26-stubborn": "assets/d810f16a1cba.webp",
    "bear-cave": "assets/8ea85f994b22.webp",
    "bear-raging": "assets/f10f60d6e4ee.webp",
    "handler-kennel": "assets/ea27c8e754fe.webp",
    "handler-trainer": "assets/a6ee864bd63a.webp",
    "raven-flock": "assets/996811db8d3e.webp",
    "raven-scout": "assets/1302145600c0.webp",
    "wolf-hunting": "assets/b7489956a20a.webp",
    "wolf-swift": "assets/0df57c374e01.webp",
    "falconer-hawk": "assets/9a735de537f2.webp",
    "falconer-master": "assets/0a8079670d64.webp",
    "matriarch-mother": "assets/5e315cb3fad2.webp",
    "matriarch-protective": "assets/823f754a3d9f.webp",
    "oldbear-elder": "assets/0b5cb704fce2.webp",
    "oldbear-titan": "assets/85d86aa0098e.webp",
    "pup-growing": "assets/14b67d2099f9.webp",
    "pup-litter": "assets/c9e502aff7d7.webp",
    "bond-instinct": "assets/1e0273c51c9f.webp",
    "bond-unbreakable": "assets/5efab40f4397.webp",
    "command-kill": "assets/e6dc4dade369.webp",
    "command-loose": "assets/739fc8e03ee1.webp",
    "tracking-fresh": "assets/ba44716ff89f.webp",
    "tracking-quick": "assets/815b72370d5e.webp",
    "whistle-horn": "assets/be358013660b.webp",
    "whistle-rallying": "assets/fa92235843ee.webp",
    "beastcall-herd": "assets/4fc38aa408ba.webp",
    "beastcall-woods": "assets/028dfee70a39.webp",
    "feralchant-instinct": "assets/4b61620bb35f.webp",
    "feralchant-roar": "assets/7be6c72429b9.webp",
    "ts_cap_27-hunt": "assets/5043ae590403.webp",
    "ts_cap_27-old": "assets/aa0edff0d9ae.webp",
    "ts_cap_28-killer": "assets/a744722df16c.webp",
    "ts_cap_28-shadow": "assets/0e3b81f512b5.webp",
    "ts_cap_29-howl": "assets/16837d0e4f5f.webp",
    "ts_cap_29-lone": "assets/66f190fe39d9.webp",
    "ts_cap_30-den": "assets/76609364bd1a.webp",
    "ts_cap_30-grove": "assets/5c8e7f8f42ef.webp",
    "ts_cap_31-elder": "assets/cac990328178.webp",
    "ts_cap_31-young": "assets/4fb796115529.webp",
    "ts_cap_32-comforts": "assets/3797e90ee162.webp",
    "ts_cap_32-fortress": "assets/4b1e6248135a.webp",
    "recon-report": "assets/a63daa93ee04.webp",
    "recon-survey": "assets/4403cfdfacc5.webp",
    "supplies-full": "assets/21dbe6a4c35f.webp",
    "supplies-light": "assets/32c0ae593dd1.webp",
    "ts_cap_33-pack": "assets/2fa1b8c85b40.webp",
    "ts_cap_33-striker": "assets/0f6d86155c32.webp",
    "ts_cap_34-great": "assets/c2e1a17f6e2e.webp",
    "ts_cap_34-runner": "assets/0c789bffe0dc.webp",
    "ts_cap_35-frenzy": "assets/01d183f36412.webp",
    "ts_cap_35-surge": "assets/dc8e320bd89e.webp"
  };
  for (const [k, src] of Object.entries(ART)) {
    const cut = k.lastIndexOf("-"), base = k.slice(0, cut), key = k.slice(cut + 1);
    const p = cardUpgradePaths[base]?.[key];
    if (!p) continue;
    p.art = src;
    CARD_ART["trained:" + base + ":" + key] = src;
  }
})();
/* ── end ts-upgrade-art ── */

/* ════════════════════════════════════════════════════════════════════
   ts-card-frames-v2 — richer card frames (display only)
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const SIGILS = ["⚑", "✣", "♜", "❧"];
  const factionOf = (id, extra) => {
    const base = baseCardId(id);
    const c = C[base] || {};
    if (c.enemy || /enemy-card/.test(extra || "")) return "enemy";
    if (Number.isInteger(c.tsCap)) return Math.floor(c.tsCap / 9);
    for (let i = 0; i < REWARDS.length; i++) if (REWARDS[i].includes(base)) return i;
    for (let i = 0; i < DECKS.length; i++) if (DECKS[i].includes(base) && !["strike", "mend", "brace", "supplies"].includes(base)) return i;
    return "neutral";
  };
  const priorCard = window.card;
  window.card = function (id, extra = "", u = null) {
    let html = priorCard.apply(this, arguments);
    const c = C[id];
    if (!c || typeof html !== "string") return html;
    const f = factionOf(id, extra);
    const len = String(c.name || "").length;
    const cls = ["tsf", "tsf-f" + f, c.type === "unit" ? "tsf-unit" : "tsf-tactic", len > 22 ? "tsf-xlong" : len > 14 ? "tsf-long" : ""].join(" ");
    html = html.replace(/class="card(\s|")/, 'class="card ' + cls + "$1");
    html = html.replace(/<div class="power">⚔ ([^<·]+?) · ♥ ([^<]+?)<\/div>/, '<div class="power"><span class="tsf-atk"><i>⚔</i>$1</span><span class="tsf-sep"> · </span><span class="tsf-hp"><i>♥</i>$2</span></div>');
    const sig = SIGILS[f] || (f === "enemy" ? "☠" : "✦");
    html = html.replace(/<div class="power">/, '<i class="tsf-sigil" aria-hidden="true">' + sig + '</i><div class="power">');
    return html;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-battle-fx — animations for keywords, elites and bosses
   ════════════════════════════════════════════════════════════════════
   Purely decorative. It never changes game state or the game's own markup:
   after every battle render it compares the new board with the previous one
   (units that arrived, fell, healed, withered, were marked…, plus new battle-log
   lines and boss state) and plays effects on its own overlay layer.
   Respects "Effects off", the in-battle "Animations off" toggle and the
   device's reduced-motion setting. */
(function () {
  const enabled = () =>
    !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) &&
    !(typeof O !== "undefined" && (O.motion || O.turnAnimations === false));

  let layer = null;
  function getLayer() {
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "ts-fx-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }
    return layer;
  }
  function el(cls, parent, css) {
    const e = document.createElement("div");
    e.className = cls;
    if (css) e.style.cssText = css;
    (parent || getLayer()).appendChild(e);
    return e;
  }
  const later = (fn, ms) => setTimeout(fn, ms);
  const drop = (e, ms) => later(() => e.remove(), ms);
  const box = (r) => `left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px`;
  // Effects use their own random numbers so they never touch the game's dice rolls.
  let seed = 0x2f6b9a1d;
  const rand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const rnd = (a, b) => a + rand() * (b - a);

  // ── building blocks ─────────────────────────────────────────────────
  function label(r, text, kind, delay = 0) {
    const n = el("ts-fx-label " + (kind || ""), null, `left:${r.l + r.w / 2}px;top:${r.t + r.h * 0.18}px;animation-delay:${delay}ms`);
    n.textContent = text;
    drop(n, 1700 + delay);
  }
  function particles(r, kind, count, spread = 1, delay = 0) {
    const wrap = el("ts-fx-particles " + kind, null, box(r));
    for (let i = 0; i < count; i++) {
      const p = el("ts-fx-p", wrap);
      p.style.setProperty("--x", rnd(8, 92) + "%");
      p.style.setProperty("--y", rnd(25, 90) + "%");
      p.style.setProperty("--dx", rnd(-40, 40) * spread + "px");
      p.style.setProperty("--dy", -rnd(40, 110) * spread + "px");
      p.style.setProperty("--s", rnd(0.6, 1.4));
      p.style.animationDelay = delay + rnd(0, 260) + "ms";
    }
    drop(wrap, 1900 + delay);
  }
  function ghost(u, kind, delay = 0) {
    if (!u.rect) return null;
    const g = el("ts-fx-ghost " + kind, null, box(u.rect) + `;animation-delay:${delay}ms`);
    if (u.art) {
      const img = document.createElement("img");
      img.src = u.art;
      img.alt = "";
      g.appendChild(img);
    }
    drop(g, 1800 + delay);
    return g;
  }
  function ring(r, kind, delay = 0) {
    const s = Math.max(r.w, r.h) * 1.15;
    const e = el("ts-fx-ring " + kind, null, `left:${r.l + r.w / 2 - s / 2}px;top:${r.t + r.h / 2 - s / 2}px;width:${s}px;height:${s}px;animation-delay:${delay}ms`);
    drop(e, 1400 + delay);
  }
  function overlay(r, kind, ms = 1400, delay = 0) {
    const e = el("ts-fx-overlay " + kind, null, box(r) + `;animation-delay:${delay}ms`);
    drop(e, ms + delay);
    return e;
  }
  function banner(kind, title, sub, ms = 2600, art) {
    getLayer().querySelectorAll(".ts-fx-banner").forEach((b) => b.remove());
    const b = el("ts-fx-banner " + kind);
    b.style.setProperty("--ms", ms + "ms");
    if (art) {
      const img = document.createElement("img");
      img.src = art;
      img.alt = "";
      img.className = "ts-fx-banner-art";
      b.appendChild(img);
    }
    const t = el("ts-fx-banner-text", b);
    if (sub) {
      const s = document.createElement("small");
      s.textContent = sub.kicker || "";
      if (sub.kicker) t.appendChild(s);
    }
    const h = document.createElement("strong");
    h.textContent = title;
    t.appendChild(h);
    if (sub && sub.line) {
      const p = document.createElement("span");
      p.textContent = sub.line;
      t.appendChild(p);
    }
    drop(b, ms + 100);
  }
  function callout(kind, title, line, ms = 2200) {
    banner("callout " + kind, title, { kicker: (typeof B !== "undefined" && B && B.name) || "", line }, ms);
  }
  function screenWash(kind, ms = 1600, delay = 0) {
    const e = el("ts-fx-wash " + kind, null, `animation-delay:${delay}ms`);
    e.style.setProperty("--ms", ms + "ms");
    drop(e, ms + delay + 50);
  }
  function slashes(r, n = 3, delay = 0) {
    for (let i = 0; i < n; i++) {
      const s = el("ts-fx-slash", null, `left:${r.l + r.w * (0.22 + i * 0.22)}px;top:${r.t + r.h * 0.12}px;height:${r.h * 0.76}px;animation-delay:${delay + i * 70}ms`);
      drop(s, 900 + delay + i * 70);
    }
  }

  // ── reading the board ───────────────────────────────────────────────
  function unitElements(fn) {
    const m = new Map();
    document.querySelectorAll(`#app button.unit-button[onclick^="${fn}("]`).forEach((b) => {
      const k = /\((\d+)\)/.exec(b.getAttribute("onclick") || "");
      if (k) m.set(+k[1], b.closest(".formation-slot") || b);
    });
    return m;
  }
  function rectOf(e) {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return r.width > 2 && r.height > 2 ? { l: r.left, t: r.top, w: r.width, h: r.height } : null;
  }
  function readUnits(list, side, els) {
    return (list || []).map((u, i) => {
      const slot = els.get(i);
      const e = (slot && slot.querySelector(".card")) || slot;
      const img = e && e.querySelector("img");
      return {
        uid: u.uid,
        ref: u,
        id: u.id,
        card: C[u.cardId || u.id] || C[u.id] || {},
        side,
        hp: u.hp,
        max: u.max,
        atk: u.atk,
        hunt: !!u.hunt,
        vulnerable: !!(u.striderVulnerable || u.maraVulnerable),
        sneak: u.sneakTurn != null && u.sneakTurn === B.turn,
        rect: rectOf(e),
        art: img ? img.currentSrc || img.src : "",
      };
    });
  }
  function portraitRect(selector) {
    return rectOf(document.querySelector(selector));
  }
  function snapshot() {
    if (typeof screen === "undefined" || screen !== "battle" || typeof B === "undefined" || !B || !B.allies) return null;
    const allies = readUnits(B.allies, "ally", unitElements("allyTarget"));
    const foes = readUnits(B.foes, "foe", unitElements("enemyTarget"));
    const phaseEl = document.querySelector("#app .ts-boss-phase");
    const portrait = document.querySelector(".enemy-plan .portrait img");
    return {
      B,
      turn: B.turn,
      units: allies.concat(foes),
      log: B.log ? B.log.slice(0, 40) : [],
      sacrifices: B.sacrifices || 0,
      playerHp: B.hp,
      boss: B.tsBoss ? { id: B.tsBoss.id, phase: B.tsBoss.phase, transformed: !!B.tsBoss.transformed, erase: B.tsBoss.eraseKills || 0 } : null,
      phaseText: phaseEl ? (phaseEl.querySelector("b")?.textContent || "").split("·").pop().trim() : "",
      phaseNote: phaseEl ? phaseEl.querySelector("span")?.textContent || "" : "",
      enemyArt: portrait ? portrait.currentSrc || portrait.src : "",
      enemyRect: portraitRect(".enemy-plan .portrait") || portraitRect(".enemy-plan"),
      playerRect: portraitRect("#stats") || portraitRect("header"),
      boardRect: portraitRect("#app .battle") || portraitRect("#app"),
    };
  }
  function newLogLines(prev, cur) {
    // B.log is newest-first; find how many entries were added since the last look.
    if (!prev.log.length) return cur.log.slice();
    const anchor = prev.log[0];
    for (let k = 0; k < cur.log.length; k++) {
      if (cur.log[k] === anchor && cur.log.slice(k, k + 3).join("\n") === prev.log.slice(0, 3).join("\n")) return cur.log.slice(0, k);
    }
    return [];
  }

  // ── effects per event ───────────────────────────────────────────────
  const BOSS_THEME = { castellan: "iron", matriarch: "blood", abbess: "ash" };
  function bossTheme(s) {
    if (s.boss && BOSS_THEME[s.boss.id]) return BOSS_THEME[s.boss.id];
    const act = typeof R !== "undefined" && R ? R.act : 0;
    return ["iron", "blood", "ash"][act] || "iron";
  }

  function unitFell(u, how, delay = 0) {
    if (!u.rect) return;
    if (how === "erase") {
      ghost(u, "ts-fx-erased", delay);
      overlay(u.rect, "ts-fx-erase-flash", 900, delay);
      particles(u.rect, "ash", 16, 1.2, delay + 150);
      label(u.rect, "Erased", "erase", delay);
    } else if (how === "sacrifice") {
      ghost(u, "ts-fx-sacrificed", delay);
      ring(u.rect, "blood", delay);
      particles(u.rect, "blood", 12, 0.8, delay + 120);
      label(u.rect, "Sacrificed", "blood", delay);
    } else if (how === "wipe") {
      ghost(u, "ts-fx-wiped", delay);
      particles(u.rect, "ember", 14, 1.1, delay + 200);
    } else if (u.card.death) {
      ghost(u, "ts-fx-fallen", delay);
      const soul = ghost(u, "ts-fx-soul", delay + 180);
      if (soul) soul.style.setProperty("--h", -u.rect.h * 0.55 + "px");
      ring(u.rect, "rattle", delay + 240);
      label(u.rect, "Deathrattle", "rattle", delay + 120);
    } else {
      ghost(u, "ts-fx-fallen", delay);
      particles(u.rect, u.side === "foe" ? "dust" : "dust ally", 9, 0.7, delay + 120);
    }
  }
  function unitArrived(u, s, delay = 0) {
    if (!u.rect) return;
    const c = u.card;
    if (u.side === "foe") {
      overlay(u.rect, "ts-fx-smoke", 1300, delay);
      particles(u.rect, "smoke", 8, 0.6, delay);
      if (c.guard) {
        overlay(u.rect, "ts-fx-guard", 1300, delay + 200);
        label(u.rect, "Guard", "guard", delay + 200);
      }
      return;
    }
    if (c.entry === "ready" || /^\s*Charge\.?\s*$/i.test(c.text || "")) {
      overlay(u.rect, "ts-fx-charge", 1100, delay);
      label(u.rect, "Charge", "charge", delay);
    } else if (c.entry) {
      ring(u.rect, "deploy", delay);
      overlay(u.rect, "ts-fx-deploy", 1300, delay);
      label(u.rect, "Deploy", "deploy", delay);
    } else {
      ring(u.rect, "arrive", delay);
    }
    if (c.guard) {
      overlay(u.rect, "ts-fx-guard", 1300, delay + 180);
      if (!c.entry) label(u.rect, "Guard", "guard", delay + 180);
    }
  }

  function bossIntro(s) {
    const theme = bossTheme(s);
    screenWash(theme, 2400);
    const rule = (B.encounter && (B.encounter.subtitle || B.encounter.rule)) || "";
    banner("boss " + theme, B.name || "Boss", { kicker: "Boss", line: s.phaseText ? s.phaseText + (s.phaseNote ? " — " + s.phaseNote : "") : rule }, 3000, s.enemyArt);
    if (s.enemyRect) {
      ring(s.enemyRect, theme, 300);
      if (theme === "blood") slashes(s.enemyRect, 3, 500);
      else particles(s.enemyRect, theme === "ash" ? "ember" : "spark", 14, 1.2, 400);
    }
  }
  function bossPhase(s) {
    const theme = bossTheme(s);
    screenWash(theme, 1700);
    banner("phase " + theme, s.phaseText || "A new phase", { kicker: B.name || "Boss", line: s.phaseNote }, 2400);
    if (s.enemyRect) {
      if (theme === "blood") slashes(s.enemyRect, 3, 150);
      else particles(s.enemyRect, theme === "ash" ? "ember" : "spark", 16, 1.3, 150);
    }
  }
  function finalOffering(prev, s) {
    // The Ashen Abbess wipes both formations and enters the field.
    screenWash("offering", 3200);
    if (s.enemyRect) {
      ring(s.enemyRect, "toll", 0);
      ring(s.enemyRect, "toll", 380);
      ring(s.enemyRect, "toll", 760);
    }
    banner("boss ash offering", "The Final Offering", { kicker: B.name || "The Ashen Abbess", line: "Both formations burn. The Abbess enters the field." }, 3400, s.enemyArt);
    const fallen = prev.units.filter((u) => u.rect).sort((a, b) => a.rect.l - b.rect.l);
    const left = fallen.length ? fallen[0].rect.l : 0;
    fallen.forEach((u) => unitFell(u, "wipe", 450 + Math.round((u.rect.l - left) * 0.9)));
    const abbess = s.units.find((u) => u.side === "foe" && u.id === "ts_ash_abbess_unit");
    if (abbess && abbess.rect) {
      overlay(abbess.rect, "ts-fx-abbess-rise", 2600, 1500);
      particles(abbess.rect, "ember", 22, 1.5, 1700);
      ring(abbess.rect, "ash", 1700);
    }
  }
  function eliteIntro(s) {
    const enc = B.encounter || {};
    let art = s.enemyArt;
    try {
      if (enc.champion && window.tsElitePortraitFor) art = window.tsElitePortraitFor(enc.champion) || art;
    } catch (e) {}
    screenWash("elite", 1900);
    banner("elite", B.name || enc.name || "Elite", { kicker: "Elite", line: enc.rule || "" }, 2600, art);
    if (s.enemyRect) {
      ring(s.enemyRect, "elite", 250);
      particles(s.enemyRect, "gold", 14, 1.1, 300);
    }
  }

  // ── the diff ────────────────────────────────────────────────────────
  function compare(prev, s) {
    if (!enabled()) return;
    const lines = newLogLines(prev, s);
    const text = lines.join("\n");
    const before = new Map(prev.units.map((u) => [u.side + ":" + u.uid, u]));
    const now = new Map(s.units.map((u) => [u.side + ":" + u.uid, u]));

    if (s.boss && prev.boss && !prev.boss.transformed && s.boss.transformed) {
      finalOffering(prev, s);
      return;
    }
    if (s.boss && prev.boss && s.boss.phase > prev.boss.phase)
      later(() => {
        // The Abbess's last phase is announced by the Final Offering itself.
        if (typeof B !== "undefined" && B && B.tsBoss && B.tsBoss.transformed) return;
        bossPhase(snapshot() || s);
      }, 250);

    // Units that left the board.
    const sacrificed = s.sacrifices > prev.sacrifices;
    const erased = /Erase:/.test(text) || (s.boss && prev.boss && s.boss.erase > prev.boss.erase);
    const ritual = /Censer Ritual:/.test(text);
    let stagger = 0;
    for (const [key, u] of before) {
      if (now.has(key)) continue;
      if (u.hp <= 0 && !u.rect) continue;
      // Withdrawn units (moved back to hand) are not deaths.
      if (/withdraws/.test(text) && text.includes(u.card.name || "\u0000")) continue;
      // Hit and Run and the like: it left the board alive, so it slips away instead of dying.
      if (u.side === "ally" && u.ref?.hp > 0 && !ritual && !erased && !sacrificed) {
        ghost(u, "ts-fx-slip", stagger);
        continue;
      }
      const how = ritual
        ? u.side === "foe" ? "sacrifice" : "wipe"
        : erased && u.side === "ally" ? "erase" : sacrificed && u.side === "ally" ? "sacrifice" : "fall";
      unitFell(u, how, stagger);
      stagger += 90;
    }
    // Units that arrived.
    let arrive = 0;
    for (const [key, u] of now) {
      if (before.has(key)) continue;
      unitArrived(u, s, arrive);
      arrive += 110;
    }
    // Changes on units that stayed.
    for (const [key, u] of now) {
      const p = before.get(key);
      if (!p || !u.rect) continue;
      if (u.hp > p.hp && u.hp > 0) {
        particles(u.rect, "heal", 10, 0.7);
        label(u.rect, "+" + (u.hp - p.hp), "heal");
      }
      if (u.atk < p.atk && u.hp > 0 && /Wither:/.test(text) && text.includes(u.card.name || "\u0000")) {
        overlay(u.rect, "ts-fx-wither", 1400);
        particles(u.rect, "wither", 9, 0.5);
        label(u.rect, "Wither −" + (p.atk - u.atk), "wither");
      }
      if (u.hunt && !p.hunt) {
        const d = Math.min(u.rect.w, u.rect.h) * 0.9;
        overlay({ l: u.rect.l + u.rect.w / 2 - d / 2, t: u.rect.t + u.rect.h / 2 - d / 2, w: d, h: d }, "ts-fx-hunt", 1500);
        label(u.rect, "Hunt", "hunt");
      }
      if (u.vulnerable && !p.vulnerable) {
        overlay(u.rect, "ts-fx-vulnerable", 1500);
        label(u.rect, "Vulnerable", "vulnerable");
      }
      if (u.sneak && !p.sneak) {
        overlay(u.rect, "ts-fx-sneak", 1300);
        label(u.rect, "Sneak", "sneak");
      }
    }
    // Boss events announced in the battle log.
    if (ritual) {
      const line = lines.find((l) => /Censer Ritual:/.test(l)) || "";
      screenWash("ash", 1500);
      callout("ash", "Censer Ritual", line.replace(/^Censer Ritual:\s*/, ""));
    }
    if (/PACK FRENZY:/.test(text)) {
      screenWash("blood", 1400);
      callout("blood", "Pack Frenzy", "Surviving wolves gain +1 Attack.");
      for (const u of s.units) {
        const p = before.get(u.side + ":" + u.uid);
        if (u.side !== "foe" || !u.rect || !p || u.atk <= p.atk) continue;
        slashes(u.rect, 3, 120);
        label(u.rect, "Frenzy +" + (u.atk - p.atk), "blood", 120);
      }
    }
    if (/BLOODTRAIL:/.test(text)) {
      const line = lines.find((l) => /BLOODTRAIL:/.test(l)) || "";
      const prey = s.units.find((u) => u.side === "ally" && u.rect && line.includes(u.card.name || "\u0000"));
      if (prey) {
        overlay(prey.rect, "ts-fx-vulnerable", 1600);
        particles(prey.rect, "blood", 10, 0.6);
        label(prey.rect, "Bloodtrail", "blood");
      }
    }
    // Devour: the captain feeds on a kill.
    if (/Devour/i.test(text) && s.playerHp > prev.playerHp && s.playerRect) {
      label(s.playerRect, "Devour +" + (s.playerHp - prev.playerHp), "blood");
    }
  }

  // ── outside battle: elite fates and big victories ───────────────────
  let fates = null;
  let lastBattle = null;
  function watchRun() {
    if (typeof R === "undefined" || !R) {
      fates = null;
      return;
    }
    const f = R.tsEliteFates || {};
    const keys = Object.keys(f);
    if (fates && enabled()) {
      for (const k of keys) {
        if (fates[k] || !f[k]) continue;
        const kind = f[k];
        const title = kind === "recruit" ? "Recruited" : kind === "spare" ? "Spared" : "Slain";
        const line = kind === "recruit" ? "They ride with the company now." : kind === "spare" ? "Their contacts will remember this." : "Their war token is yours.";
        screenWash("fate-" + kind, 1500);
        banner("fate " + kind, title, { kicker: "Elite fate", line }, 2300);
      }
    }
    fates = Object.assign({}, f);
  }
  function victoryCheck(prev) {
    if (!prev || !enabled() || typeof R === "undefined" || !R || typeof screen === "undefined") return;
    if (screen === "battle" || !R.reward || R.reward === lastBattle) return;
    lastBattle = R.reward;
    const boss = !!prev.boss;
    const elite = !!(prev.B && prev.B.encounter && prev.B.encounter.tsEliteFate);
    if (!boss && !elite) return;
    screenWash(boss ? "victory boss" : "victory", 2000);
    banner("victory", boss ? "The Boss Has Fallen" : "Elite Defeated", { kicker: "Victory", line: prev.B.name || "" }, 2600);
  }

  // ── wiring ──────────────────────────────────────────────────────────
  let prev = null;
  let queued = false;
  function tick() {
    queued = false;
    watchRun();
    const s = snapshot();
    if (!s) {
      if (prev) victoryCheck(prev);
      prev = null;
      return;
    }
    if (!prev || prev.B !== s.B) {
      prev = s;
      if (!enabled()) return;
      const type = typeof R !== "undefined" && R && R.active ? R.active.type : "";
      if (s.boss || type === "boss") later(() => bossIntro(snapshot() || s), 350);
      else if (type === "elite" || (B.encounter && B.encounter.tsEliteFate)) later(() => eliteIntro(snapshot() || s), 350);
      return;
    }
    try {
      compare(prev, s);
    } finally {
      prev = s;
    }
  }
  function schedule() {
    // Measure on the next frame, after every other layout script has finished moving the board.
    if (queued) return;
    queued = true;
    requestAnimationFrame(tick);
  }
  function start() {
    const app = document.getElementById("app");
    if (!app) return;
    new MutationObserver(schedule).observe(app, { childList: true, subtree: true });
    schedule();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-battle-layout-c — battle screen layout (duel header, open board,
   fanned hand, intents, fold-away log and menu)
   ════════════════════════════════════════════════════════════════════
   Display only: after each battle render this adds a few read-only pieces
   (health bars, energy gems, enemy intent chips, the header's centre) and
   the Log/Menu tabs. It never moves the game's own elements, so every
   feature that looks them up keeps working; the stylesheet section of the
   same name does the re-layout. */
(function () {
  let open = null; // "log" | "menu" | null — survives re-renders
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (s, re) => {
    const m = re.exec(s || "");
    return m ? [Number(m[1]), Number(m[2])] : null;
  };
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function put(parent, cls, make) {
    let e = parent.querySelector(":scope > ." + cls);
    if (!e) {
      e = make();
      parent.appendChild(e);
    }
    return e;
  }
  const last = new WeakMap();
  const denseSeen = new Map();
  function setHTML(e, html) {
    // Compare with what we last wrote (the browser may serialise the same markup differently).
    if (last.get(e) === html) return;
    last.set(e, html);
    e.innerHTML = html;
  }

  function intentFor(f) {
    if (!f || f.hp <= 0) return null;
    try {
      if (typeof abbessWaiting === "function" && abbessWaiting(f)) return { cls: "wait", text: "Waits this turn" };
    } catch (e) {}
    const card = C[f.cardId || f.id] || {};
    const own = window.tsIntentHook?.(f);
    if (own) return own;
    if (f.id === "arbalest") {
      if (!(f.tsSiegePhase === 1)) return { cls: "load", text: "Loads a Heavy Shot" };
      const t = window.tsEnemyCombatTargetFor ? window.tsEnemyCombatTargetFor(f) : null;
      return t ? { cls: "", text: "Heavy Shot · " + (C[t.id]?.name || "your unit") + " for 6" } : { cls: "captain", text: "Heavy Shot · your captain for 6" };
    }
    let dmg = 0;
    try {
      dmg = Math.max(0, Number(enemyAttack(f)) || 0);
    } catch (e) {
      dmg = Math.max(0, Number(f.atk) || 0);
    }
    if (!dmg) return { cls: "wait", text: "Rests" };
    let t = null;
    try {
      t = window.tsEnemyCombatTargetFor ? window.tsEnemyCombatTargetFor(f) : null;
    } catch (e) {}
    const extra = card.erase ? " · Erase" : card.wither ? " · Wither" : "";
    if (!t) return { cls: "captain", text: "Hits your captain for " + dmg + extra };
    return { cls: "", text: "Hits " + (C[t.cardId || t.id]?.name || "a unit") + " for " + (dmg + (window.tsHitBonus?.(f, t) || 0)) + extra };
  }

  // layout sizes that only change when the window (or the zoom) does
  const sizes = new Map();
  const geo = new Map(), lastGeo = {};
  const geoSet = (k, v) => { if (geo.size > 40) geo.clear(); geo.set(k, v); };
  // the redraw is first built in a hidden copy of the screen (99-render-batch); nothing can be
  // measured there, so the copy gets the last values measured on the real screen
  const hidden = (el) => !!(window.tsRenderHidden && window.tsRenderHidden(el));
  const lastSize = {};
  function sizeOf(k, node, prop) {
    const key = k + "|" + window.innerWidth + "x" + window.innerHeight + "|" + document.body.className + "|" + (node.closest("section")?.className.replace(/\btsx[\w-]*\b/g, "") || "") + "|" + (typeof B !== "undefined" && B ? (B.allies || []).length : 0);
    if (!sizes.has(key)) {
      if (hidden(node)) return lastSize[k] ?? null;
      if (sizes.size > 40) sizes.clear();
      sizes.set(key, node[prop]);
    }
    return (lastSize[k] = sizes.get(key));
  }
  function apply() {
    const sec = document.querySelector("#app section.battle.act-battle");
    if (!sec || typeof B === "undefined" || !B) return;
    if (!sec.classList.contains("tsx")) sec.classList.add("tsx");
    sec.classList.toggle("tsx-open-log", open === "log");
    sec.classList.toggle("tsx-open-menu", open === "menu");
    document.body.classList.toggle("tsx-menu-open", open === "menu");

    // ── your side of the duel header
    const vitals = sec.querySelector(".player-vitals");
    if (vitals) {
      const strong = vitals.querySelector(":scope > strong");
      const hp = num(strong && strong.textContent, /(\d+)\s*\/\s*(\d+)/);
      const capHead = sec.querySelector(".ts-cap-heading");
      const capName = capHead ? capHead.textContent.split("·")[0].trim() : "";
      const name = put(vitals, "tsx-name", () => el("div", "tsx-name"));
      if (name.textContent !== capName) name.textContent = capName;
      const bar = put(vitals, "tsx-bar", () => el("div", "tsx-bar", "<i></i>"));
      if (hp) bar.firstChild.style.width = Math.max(0, Math.min(100, (hp[0] / Math.max(1, hp[1])) * 100)) + "%";
      const passive = sec.querySelector(".ts-cap-panel .ts-cap-ability-line");
      const ptext = passive ? passive.textContent.replace(/^\s*Passive\s*/, "") : "";
      const p = put(vitals, "tsx-passive", () => el("div", "tsx-passive"));
      setHTML(p, ptext ? "<b>Passive</b> · " + esc(ptext) : "");
      p.title = ptext;
    }

    // ── the enemy side of the duel header
    const ev = sec.querySelector(".enemy-vitals");
    if (ev) {
      const small = ev.querySelector(":scope > small");
      if (small && B.name && small.textContent !== B.name) small.textContent = B.name;
      const bar = put(ev, "tsx-bar", () => el("div", "tsx-bar foe", "<i></i>"));
      const max = Number(B.enemyMax) || 0, cur = Number(B.enemy) || 0;
      if (max) bar.firstChild.style.width = Math.max(0, Math.min(100, (cur / max) * 100)) + "%";
      const rule = ev.querySelector(":scope > p");
      if (rule && !rule.title) rule.title = rule.textContent;
    }

    // ── the centre of the duel header
    const phaseBox = sec.querySelector(".ts-boss-phase");
    const spans = phaseBox ? [...phaseBox.querySelectorAll("span")].map((s) => s.textContent.trim()) : [];
    const phaseName = phaseBox ? (phaseBox.querySelector("b")?.textContent || "").split("·").pop().trim() : "";
    const danger = (spans.find((s) => /^Next danger:/i.test(s)) || "").replace(/^Next danger:\s*/i, "") || window.tsOrderDanger?.() || "";
    const act = typeof R !== "undefined" && R && typeof ACTS !== "undefined" && ACTS[R.act] ? ACTS[R.act].name : "";
    const kind = typeof R !== "undefined" && R && R.active ? R.active.type : "";
    const phaseIx = B.tsBoss ? Number(B.tsBoss.phase) || 0 : -1;
    const mid = put(sec, "tsx-mid", () => el("div", "tsx-mid"));
    // the last two moves, under "versus" (click for the whole log)
    const plain = (h) => { const d = document.createElement("div"); d.innerHTML = String(h == null ? "" : h); return d.textContent.replace(/\s+/g, " ").trim(); };
    // spoken lines are left out: they already stand on the board as a caption
    const recent = (B.log || []).slice(0, 8).map(plain).filter((t) => t && !/^([^:]{1,30}: )?“/.test(t)).slice(0, 2);
    setHTML(
      mid,
      // with the ticker below, a boss's phase name moves up into the first line to keep the header short
      `<small>${esc(act)}${act ? " · " : ""}Turn ${esc(B.turn)}${phaseName && recent.length ? " · " + esc(phaseName) : kind === "boss" ? " · Boss" : kind === "elite" ? " · Elite" : ""}${typeof R !== "undefined" && R ? " · " + esc(R.gold) + " gold" : ""}</small>` +
        `<strong>versus</strong>` +
        (phaseIx >= 0 ? `<span class="tsx-pips" title="${esc(phaseName)}">${[0, 1, 2].map((i) => `<i class="${i <= phaseIx ? "on" : ""}"></i>`).join("")}</span>` : "") +
        (phaseName && !recent.length ? `<span class="tsx-phase">${esc(phaseName)}</span>` : "") +
        (danger ? `<span class="tsx-danger">${esc(danger)}</span>` : "") +
        (recent.length ? `<button type="button" class="tsx-ticker" title="Open the battle log">${recent.map((t, i) => `<span class="${i ? "older" : ""}">${esc(t)}</span>`).join("")}</button>` : ""),
    );

    // ── energy gems
    const strong = sec.querySelector(".player-vitals > strong");
    const en = num(strong && strong.textContent, /(\d+)\s*\/\s*(\d+)\s*energy/i) || [Number(B.energy) || 0, Number(B.energy) || 0];
    const energy = put(sec, "tsx-energy", () => el("div", "tsx-energy"));
    const shown = Math.min(Math.max(en[1], en[0]), 10);
    setHTML(
      energy,
      `<span class="tsx-gems">${Array.from({ length: shown }, (_, i) => `<i class="${i < en[0] ? "" : "spent"}"></i>`).join("")}</span><b>${en[0]} / ${en[1]} <small>energy</small></b>`,
    );

    // ── enemy intents
    const foeSlots = new Map();
    sec.querySelectorAll('.enemy-formation button.unit-button[onclick^="enemyTarget("]').forEach((b) => {
      const k = /\((\d+)\)/.exec(b.getAttribute("onclick") || "");
      if (k) foeSlots.set(+k[1], b.closest(".formation-slot"));
    });
    foeSlots.forEach((slot, i) => {
      if (!slot) return;
      const it = intentFor(B.foes[i]);
      let chip = slot.querySelector(":scope > .tsx-intent");
      if (!it) {
        if (chip) chip.remove();
        return;
      }
      if (!chip) {
        chip = el("div", "tsx-intent");
        slot.appendChild(chip);
      }
      const cls = "tsx-intent" + (it.cls ? " " + it.cls : "");
      if (chip.className !== cls) chip.className = cls;
      if (chip.textContent !== it.text) chip.textContent = it.text;
    });

    // ── fan the hand
    const cards = [...sec.querySelectorAll(":scope > .hand > .hand-card")];
    const n = cards.length;
    cards.forEach((c, i) => {
      const k = (i - (n - 1) / 2).toFixed(2);
      if (c.style.getPropertyValue("--k") !== k) {
        c.style.setProperty("--k", k);
        c.style.setProperty("--kz", i); // left to right, so every card's cost (top left) stays visible
      }
    });

    // ── cards whose rules still do not fit get a slightly smaller font
    // perf: measuring forces a layout, so remember the answer per card and hand size
    const zkey = (sec.querySelector(":scope > .hand")?.style.getPropertyValue("--tsx-hand-zoom") || "") + "|" + (document.body.classList.contains("ts-small-cards") ? "s" : "b");
    // read every card first, then mark them: a mark between two reads would force a new layout each time
    const denseCards = [];
    cards.forEach((c, i) => {
      const card = c.querySelector(".card"), info = card && card.querySelector(".ts-card-info");
      if (!info || card.classList.contains("tsx-dense")) return;
      const key = (B.hand[i] || "") + "|" + zkey + "|" + info.textContent.length;
      let dense = denseSeen.get(key);
      if (dense === undefined) {
        if (hidden(info)) return; // measured on the real screen right after
        dense = info.scrollHeight > info.clientHeight + 2;
        // a unit's attack and health sit on top of the text box, and a pushed-up name slides under the cost
        if (!dense) {
          const power = card.querySelector(":scope > .power"), last = info.lastElementChild;
          const name = card.querySelector(":scope > h3"), cost = card.querySelector(":scope > .cost");
          if (power && last && power.offsetHeight) {
            // only a real overlap counts: the middle of the bottom row, between the two numbers, is free
            const t = document.createRange();
            t.selectNodeContents(last);
            const nums = [...power.querySelectorAll(".tsf-atk, .tsf-hp")].map((x) => x.getBoundingClientRect());
            dense = [...t.getClientRects()].some((l) => nums.some((q) => l.bottom > q.top + 3 && l.right > q.left + 1 && l.left < q.right - 1))
              || t.getBoundingClientRect().bottom > power.getBoundingClientRect().bottom - 4;
          }
          if (!dense && name && cost && name.offsetHeight) {
            const r = document.createRange();
            r.selectNodeContents(name);
            const nb = r.getBoundingClientRect(), cb = cost.getBoundingClientRect();
            dense = nb.top < cb.bottom - 4 && nb.left < cb.right - 2;
          }
        }
        denseSeen.set(key, dense);
      }
      if (dense) denseCards.push(card);
    });
    denseCards.forEach((card) => card.classList.add("tsx-dense"));
    // still under the cost after that: the name moves over beside it
    const tight = denseCards.filter((card) => {
      const key = "name|" + card.dataset.entry + "|" + zkey;
      let t = denseSeen.get(key);
      if (t === undefined) {
        const name = card.querySelector(":scope > h3"), cost = card.querySelector(":scope > .cost");
        if (!name || !cost || hidden(card)) return false;
        const r = document.createRange();
        r.selectNodeContents(name);
        const cb = cost.getBoundingClientRect();
        t = [...r.getClientRects()].some((l) => l.top < cb.bottom - 4 && l.left < cb.right - 2);
        denseSeen.set(key, t);
      }
      return t;
    });
    tight.forEach((card) => card.classList.add("tsx-tight"));

    // ── hand size: shrink the fan to fit narrow or short windows
    const handBox = sec.querySelector(":scope > .hand");
    if (handBox && window.innerWidth > 900 && n) {
      const need = n * 104 + 70;
      // playtest 2026-12-17: the hand is what you read most on your turn, so it gets more room
      const big = typeof O !== "undefined" && !!O.bigCards; // Options › Large hand cards (off by default)
      // perf 2026-12-19: the box only changes size with the window, so measure it once per size
      const hw = sizeOf("hand", handBox, "clientWidth");
      if (hw != null) {
      const hz = Math.max(0.6, Math.min(big ? 1.5 : 1.25, hw / need, window.innerHeight / (window.tsZoomOf?.(handBox) || 1) / (big ? 760 : 960))).toFixed(3);
      // set on the hand itself: a value set on the whole battle section restyled every element on it
      if (handBox.style.getPropertyValue("--tsx-hand-zoom") !== hz) handBox.style.setProperty("--tsx-hand-zoom", hz);
      // spread the cards over the room there is, and overlap them only when there isn't enough
      const gap = Math.max(-26, Math.min(4, (hw / hz - 24 - n * 136) / (2 * n))).toFixed(1) + "px";
      if (handBox.style.getPropertyValue("--tsx-hand-gap") !== gap) handBox.style.setProperty("--tsx-hand-gap", gap);
      }
    }

    // ── unit size: scale cards to the height the board rows actually have
    const slot = sec.querySelector(".formation-slot");
    if (slot && window.innerWidth > 900) {
      const sh = sizeOf("slotH", slot, "clientHeight"), sw = sizeOf("slotW", slot, "clientWidth");
      if (sh != null && sw != null) {
        const z = Math.max(0.55, Math.min(1.25, (sh - 6) / 256, (sw - 4) / 152)).toFixed(3);
        if (sec.style.getPropertyValue("--tsx-unit-zoom") !== z) sec.style.setProperty("--tsx-unit-zoom", z);
      }
    }

    // ── pile counts as badges
    sec.querySelectorAll(".ts-pile-dock .ts-pile-count").forEach((c) => {
      const n = (c.textContent.match(/\d+/) || ["0"])[0];
      if (c.dataset.n !== n) c.dataset.n = n;
    });

    // ── Log and Menu tabs
    let tabs = document.querySelector("body > .tsx-tabs");
    if (!tabs) {
      tabs = el("div", "tsx-tabs", '<button type="button" data-tsx="log">Battle log</button><button type="button" data-tsx="menu">Menu</button>');
      tabs.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-tsx]");
        if (!b) return;
        open = open === b.dataset.tsx ? null : b.dataset.tsx;
        apply();
      });
      document.body.appendChild(tabs);
    }
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(open === b.dataset.tsx)));
    let drawer = document.querySelector("body > .tsx-drawer");
    const drawn = open === "log" || open === "menu";
    if (drawn && !drawer) {
      drawer = el("div", "tsx-drawer");
      drawer.addEventListener("click", (e) => {
        if (e.target.closest("[data-tsx-close]")) { open = null; apply(); }
      });
      document.body.appendChild(drawer);
    }
    if (drawer) {
      if (!drawn) drawer.remove();
      else if (open === "menu") setHTML(drawer, `<h3>Menu</h3>`);
      else {
        const all = (B.log || []).map(plain).filter(Boolean);
        const hint = plain(sec.querySelector(":scope > p.hint")?.textContent || "");
        setHTML(drawer,
          `<div class="tsx-logbook"><div class="tsx-loghead"><h3>Battle log</h3><button type="button" data-tsx-close>Close</button></div>` +
          `<p class="tsx-lognote">Newest first.${hint ? " " + esc(hint.split("·").slice(0, 2).join("·").trim()) + "." : ""}</p>` +
          `<ol class="tsx-loglist">${all.map((t, i) => `<li class="${i ? "" : "new"}">${esc(t)}</li>`).join("") || "<li>Nothing has happened yet.</li>"}</ol></div>`);
      }
    }

    // the ticker fits between the two captains' names and bars
    // perf 2026-12-21: these positions only change with the window, the zoom or the foe, so
    // they are measured once per such state (each measurement forced a full layout, and this
    // runs after every change on the battle screen)
    const geoKey = window.innerWidth + "x" + window.innerHeight + "|" + document.body.className + "|" + (B.name || "") + "|" + (open || "");
    const tick = mid.querySelector(".tsx-ticker");
    const you = sec.querySelector(".player-vitals"), foeBox = sec.querySelector(".enemy-commander");
    if (tick && you && foeBox) {
      let g = geo.get("tick|" + geoKey) || (hidden(tick) ? lastGeo.tick : null);
      if (!g && !hidden(tick)) {
        g = { skip: !tick.offsetParent };
        if (!g.skip) {
          const z = (window.tsZoomOf && window.tsZoomOf(sec)) || 1;
          const m = mid.getBoundingClientRect(), c = (m.left + m.right) / 2;
          const room = Math.min(c - you.getBoundingClientRect().right, foeBox.getBoundingClientRect().left - c) - 12;
          g.w = Math.max(160, Math.min(420, Math.floor((2 * room) / z))) + "px";
          g.ml = Math.round((m.width / z - parseFloat(g.w)) / 2) + "px"; // centred under "versus", even when wider
        }
        geoSet("tick|" + geoKey, g);
      }
      if (g) lastGeo.tick = g;
      if (g && !g.skip) {
        if (tick.style.width !== g.w) tick.style.setProperty("width", g.w, "important");
        if (tick.style.marginLeft !== g.ml) tick.style.marginLeft = g.ml;
      }
    }

    // ── C: three round icons in the top bar's free corner (wide screens)
    const icons = put(sec, "tsx-icons", () => {
      return el("div", "tsx-icons",
        `<button type="button" data-tsx="journal" aria-label="Journal" title="Journal">${ICON.journal}</button>` +
        `<button type="button" data-tsx="guide" aria-label="How to Play" title="How to Play">${ICON.guide}</button>` +
        `<button type="button" data-tsx="pause" aria-label="Pause menu" title="Pause menu (Esc)">${ICON.gear}</button>`);
    });
    // sits beside the enemy captain, centred on his portrait
    const face = sec.querySelector(".enemy-leader-portrait");
    if (face) {
      let g = geo.get("icons|" + geoKey) || (hidden(icons) ? lastGeo.icons : null);
      if (!g && !hidden(icons)) {
        g = { skip: !icons.offsetParent };
        if (!g.skip) {
          const z = (window.tsZoomOf && window.tsZoomOf(sec)) || 1;
          const s = sec.getBoundingClientRect(), f = face.getBoundingClientRect();
          g.top = Math.round((f.top + f.height / 2 - s.top) / z - 19) + "px";
        }
        geoSet("icons|" + geoKey, g);
      }
      if (g) lastGeo.icons = g;
      if (g && !g.skip && icons.style.top !== g.top) icons.style.top = g.top;
    }

    // ── the pause board
    let pause = document.querySelector("body > .tsx-pause");
    if (open === "pause") {
      if (!pause) {
        pause = el("div", "tsx-pause");
        pause.addEventListener("click", (e) => {
          const b = e.target.closest("[data-act]");
          if (!b) { if (!e.target.closest(".tsx-board")) { open = null; apply(); } return; }
          const act = b.dataset.act;
          if (act === "music") { if (typeof toggleMusic === "function") toggleMusic(); return apply(); }
          if (act === "anim") {
            O.turnAnimations = O.turnAnimations === false;
            try { persist(OPT_KEY, O); prefs(); } catch (err) {}
            return apply();
          }
          open = null;
          apply();
          const go = { deck: () => showDeck(), journal: () => journal(), trinkets: () => showTrinkets(), guide: () => help(), options: () => options(), menu: () => requestMenu(), abandon: () => abandon() }[act];
          if (go) try { go(); } catch (err) { console.error("Pause menu:", err); }
        });
        document.body.appendChild(pause);
      }
      const t = (R && R.trinkets) ? R.trinkets.length : 0;
      const sw = (on) => `<i class="tsx-sw${on ? " on" : ""}" aria-hidden="true"></i>`;
      const btn = (act, ic, label, extra, cls) => `<button type="button" class="tsx-pb${cls ? " " + cls : ""}" data-act="${act}"><span class="ic">${ICON[ic]}</span><span class="tx">${label}</span>${extra ? `<em>${extra}</em>` : ""}</button>`;
      setHTML(pause,
        `<div class="tsx-board" role="dialog" aria-label="Paused">` +
        `<small>${esc(typeof R !== "undefined" && R && ACTS?.[R.act] ? ACTS[R.act].name : "The road")} · Turn ${esc(B.turn)}</small><h2>Paused</h2>` +
        `<div class="tsx-pbs">` +
        btn("resume", "play", "Back to the battle", "Esc", "primary") +
        btn("deck", "deck", "Your deck", (R && R.deck ? R.deck.length : 0) + " cards") +
        btn("journal", "journal", "Journal") +
        btn("trinkets", "trinket", "Trinkets", t ? String(t) : "") +
        btn("guide", "guide", "How to Play") +
        btn("options", "gear", "Options") + `</div>` +
        `<div class="tsx-levers">` +
        `<button type="button" data-act="music" role="switch" aria-checked="${!!O.music}">Music ${sw(!!O.music)}</button>` +
        `<button type="button" data-act="anim" role="switch" aria-checked="${O.turnAnimations !== false}">Battle animations ${sw(O.turnAnimations !== false)}</button></div>` +
        `<div class="tsx-outs"><button type="button" data-act="menu">Main menu</button><button type="button" data-act="abandon" class="bad">Abandon the run…</button></div>` +
        `</div>`);
    } else if (pause) pause.remove();
  }
  const SV = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  const ICON = {
    journal: `<svg width="20" height="20" viewBox="0 0 24 24" ${SV}><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>`,
    guide: `<svg width="20" height="20" viewBox="0 0 24 24" ${SV}><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/></svg>`,
    gear: `<svg width="20" height="20" viewBox="0 0 24 24" ${SV}><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>`,
    deck: `<svg width="20" height="20" viewBox="0 0 24 24" ${SV}><rect x="7" y="4" width="11" height="15" rx="1.5"/><path d="M5 7v12a2 2 0 0 0 2 2h9"/></svg>`,
    trinket: `<svg width="20" height="20" viewBox="0 0 24 24" ${SV}><circle cx="12" cy="14" r="6"/><path d="M9 4h6l-1 4h-4z"/></svg>`,
    play: `<svg width="20" height="20" viewBox="0 0 24 24" ${SV}><path d="M8 5v14l11-7z"/></svg>`,
  };

  function clear() {
    // Leaving battle: remove the battle-only pieces that live outside the board.
    document.querySelectorAll("body > .tsx-tabs, body > .tsx-drawer, body > .tsx-pause").forEach((e) => e.remove());
    document.body.classList.remove("tsx-menu-open");
    open = null;
  }
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    Promise.resolve().then(() => {
      queued = false;
      if (document.querySelector("#app section.battle.act-battle")) apply();
      else clear();
    });
  }
  window.addEventListener("resize", schedule);
  // The icons and the battle log line are built in a hidden copy of the screen and merged into the real one
  // (99-render-batch), so a listener on the element itself gets lost. The page listens for them instead.
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#app .tsx-icons button[data-tsx], #app .tsx-ticker");
    if (!b) return;
    const what = b.dataset.tsx;
    if (what === "journal") return void (typeof journal === "function" && journal());
    if (what === "guide") return void (typeof help === "function" && help());
    const next = what === "pause" ? "pause" : "log";
    open = open === next ? null : next;
    apply();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (open) {
      open = null;
      schedule();
      return;
    }
    // Escape in a quiet moment of the battle opens the pause board (wide screens)
    const sec = document.querySelector("#app section.battle.act-battle");
    const modalOpen = !document.getElementById("modal")?.classList.contains("hidden");
    const busy = typeof B !== "undefined" && B && ((typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) || (typeof targeting !== "undefined" && targeting) || (typeof attack !== "undefined" && attack !== null) || B.tsKeepMode);
    if (!sec || modalOpen || busy || document.querySelector(".tsb-talk, #art-preview:not([hidden])") || !window.matchMedia("(min-width: 901px)").matches) return;
    open = "pause";
    schedule();
  });
  const app = document.getElementById("app");
  if (app) new MutationObserver(schedule).observe(app, { childList: true, subtree: true });
  schedule();
  // also decorate a redraw before it reaches the screen (99-render-batch), so the screen changes once
  (window.tsPostRender ||= []).push(() => { if (document.querySelector("#app section.battle.act-battle")) apply(); });
})();

/* ════════════════════════════════════════════════════════════════════
   ts-rarity-v2 — card rarities: common, uncommon, rare, legendary
   ════════════════════════════════════════════════════════════════════
   One table decides every player card's rarity. Starter cards are common;
   strong or build-defining cards are rare. Legendary is reserved for the
   act-finale boss cards and for elite commanders after they are trained.
   c.rare stays in step (rare and legendary count as rare) so elite rewards,
   reward odds and shop prices keep working; uncommon now matters too:
   it shows up in normal rewards a little less often and costs 23 gold. */
(function () {
  const T = {
    common: [
      // neutral
      "strike", "mend", "brace", "supplies", "recon", "fielddressing", "free_recruit", "ts_ration_book",
      // Murrows Wings
      "recruit", "guard", "archer", "rider", "rally", "reinforce", "scout", "pike",
      "ts_cap_1", "ts_cap_3", "ts_cap_4", "ts_cap_7", "ts_wing_banner",
      // Scarlet Plague
      "follower", "acolyte", "offering", "drain", "blight", "rite", "heretic", "vessel", "gather",
      "ts_cap_9", "ts_cap_12", "ts_plague_zealot",
      // Forsaken
      "veteran", "sentinel", "duelist", "blade", "plate", "warder", "tend", "findveteran",
      "ts_cap_19", "ts_cap_22", "ts_cap_25", "ts_forsaken_oathguard",
      // Beastmasters
      "wolf", "bear", "handler", "raven", "command", "bond", "whistle", "tracking", "pup", "falconer",
      "ts_cap_28", "ts_cap_32", "ts_beast_tamer",
    ],
    uncommon: [
      "rethink", "rations", "ts_broken_shield",
      "mobilise", "volley", "orders", "ts_cap_0", "ts_cap_2", "ts_cap_5", "ts_cap_6", "ts_wing_vanguard",
      "return", "bloodprice", "ts_cap_10", "ts_cap_13", "ts_cap_14", "ts_cap_15", "ts_cap_16",
      "ts_plague_revenant", "ts_cinder_witness", "ts_blood_ledger",
      "resolve", "medic", "ts_cap_20", "ts_cap_21", "ts_cap_23", "ts_cap_24", "ts_cap_26",
      "ts_forsaken_blade", "ts_iron_remnant", "ts_final_resolve",
      "ts_cap_29", "ts_cap_30", "ts_cap_31", "ts_cap_33", "ts_cap_34", "ts_beast_alpha",
      "ts_moon_hound", "ts_wild_covenant",
    ],
    rare: [
      "ts_crossroads", "ts_ashen_salve",
      "standard", "sergeant", "bannerknight", "laststand", "ts_cap_8", "ts_oath_standard", "ts_last_volley",
      "horror", "prophet", "apostle", "nova", "ts_cap_11", "ts_cap_17",
      "champion", "avenger", "bastion", "duel", "ts_cap_18",
      "matriarch", "oldbear", "feralchant", "beastcall", "ts_cap_27", "ts_cap_35",
      // named mercenaries
      "mara_vesk", "isel_ash", "torren_grey", "nara_fen",
    ],
    legendary: [
      // act-finale boss cards
      "ts_cast_bulwark", "ts_cast_standard", "ts_cast_halberd", "ts_cast_hold",
      "ts_maw_stalker", "ts_maw_cub", "ts_maw_hunter", "ts_maw_howl",
      "ts_abb_devotee", "ts_abb_censer", "ts_abb_martyr", "ts_abb_offering",
      "ts_ash_abbess_unit", "ts_black_maw_matriarch_unit",
    ],
  };
  const ELITES = new Set(["garran_vale", "sereth_cinder", "veska_thorn"]);
  const isElite = (id) => /^ts_elite_/.test(id) || ELITES.has(id);
  const tierOf = {};
  for (const [tier, ids] of Object.entries(T)) for (const id of ids) tierOf[id] = tier;
  for (const id of Object.keys(C)) if (isElite(id)) tierOf[id] = "rare";

  function setTier(c, tier) {
    c.rarity = tier;
    c.rare = tier === "rare" || tier === "legendary";
    c.uncommon = tier === "uncommon";
  }
  for (const id of Object.keys(C)) {
    const c = C[id];
    if (!c || /^trained:/.test(id)) continue;
    if (tierOf[id]) setTier(c, tierOf[id]);
    else if (c.enemy) setTier(c, "common"); // enemy formation units carry no rarity
    else setTier(c, c.rare ? "rare" : "common");
  }

  // Trained cards keep their card's rarity; a trained elite becomes legendary.
  function fixTrained(key) {
    const t = C[key];
    if (!t) return;
    const base = baseCardId(key);
    const b = C[base] || {};
    setTier(t, isElite(base) ? "legendary" : b.rarity || (b.rare ? "rare" : "common"));
  }
  const priorRegister = registerTrainedCard;
  registerTrainedCard = function () {
    const key = priorRegister.apply(this, arguments);
    if (key) fixTrained(key);
    return key;
  };
  window.registerTrainedCard = registerTrainedCard;
  for (const id of Object.getOwnPropertyNames(C)) if (/^trained:/.test(id)) fixTrained(id);

  window.tsRarityOf = (id) => C[id]?.rarity || "common";
  window.tsTierLabel = { common: "", uncommon: "Uncommon", rare: "Rare", legendary: "Legendary" };
  window.tsRarityTable = T;
})();
/* ── end ts-rarity-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-ui-woodcut-v1 — "Woodcut & Ink" menus and screens (display only)
   ════════════════════════════════════════════════════════════════════
   Reshapes labels after each render: the top bar, the main menu, road
   encounter choices (costs in red, gains in green), the captain detail
   panel and the card reward wording. Every button keeps its own onclick;
   no game state is read for anything but labels. Styles: the
   ts-ui-woodcut-v1 block in css/13-woodcut-ui.css (classes tsu-). */
(function () {
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ICON = {
    hp: '<svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M6 11 C2 8 1 6 1 4.2 C1 2.5 2.4 1.5 3.7 1.5 C4.8 1.5 5.6 2.2 6 3 C6.4 2.2 7.2 1.5 8.3 1.5 C9.6 1.5 11 2.5 11 4.2 C11 6 10 8 6 11 Z" fill="#a3322a"/></svg>',
    gold: '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" fill="none" stroke="#c39a45" stroke-width="1.4"/><circle cx="7" cy="7" r="2" fill="#c39a45"/></svg>',
    mark: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1 L15 8 L8 15 L1 8 Z M8 5 L11 8 L8 11 L5 8 Z" fill="none" stroke="#c9b48a" stroke-width="1.2"/></svg>',
    diamond: '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 0 L12 6 L6 12 L0 6 Z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    arrow: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M4 9 H14 M10 5 L14 9 L10 13" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  };
  const run = () => (typeof R !== "undefined" && R && !R.over ? R : null);

  function headerBar() {
    const h = document.querySelector("body > header");
    if (!h) return;
    const brand = h.querySelector(".brand");
    if (brand && !brand.querySelector(".tsu-title"))
      brand.innerHTML = '<span class="tsu-mark">' + ICON.mark + '</span><span class="tsu-title">Tales of Tsaragor</span>';
    const st = h.querySelector("#stats");
    const r = run();
    if (st && r) {
      const sig = [r.company, r.captain, r.hp, r.max, r.gold, r.act].join("/");
      if (st.dataset.tsu !== sig || !st.querySelector(".tsu-who")) {
        st.dataset.tsu = sig;
        st.innerHTML =
          '<span class="tsu-who">' + esc(CO[r.company].name) + " · " + esc(CO[r.company].caps[r.captain][0]) + "</span>" +
          '<span class="tsu-stats"><span class="tsu-stat" title="Health">' + ICON.hp + r.hp + "<i>/" + r.max + "</i></span>" +
          '<span class="tsu-stat" title="Gold">' + ICON.gold + r.gold + "</span>" +
          '<span class="tsu-stat tsu-act">Act ' + ROMAN[r.act] + "</span></span>";
      }
    } else if (st && st.dataset.tsu) {
      delete st.dataset.tsu;
    }
    const nav = h.querySelector("nav");
    if (nav) {
      const names = { requestMenu: "Menu", showDeck: "Deck", journal: "Journal", help: "Guide" };
      nav.querySelectorAll("button").forEach((b) => {
        const fn = (b.getAttribute("onclick") || "").replace(/\(.*$/, "");
        if (names[fn] && b.textContent !== names[fn]) b.textContent = names[fn];
        if (fn) b.dataset.tsuNav = fn;
      });
      let t = nav.querySelector(".tsu-trinkets");
      if (!t) {
        t = document.createElement("button");
        t.className = "tsu-trinkets";
        t.type = "button";
        t.dataset.tsuNav = "showTrinkets";
        t.onclick = () => typeof showTrinkets === "function" && showTrinkets();
        nav.insertBefore(t, nav.querySelector('[data-tsu-nav="help"]') || null);
      }
      const label = r ? "Trinkets · " + (r.trinkets || []).length : "Trinkets";
      if (t.textContent !== label) t.textContent = label;
      t.hidden = !r;
    }
  }

  // "Burn the ledger · gain 20 gold, lose 4 health" -> title + inked costs and gains
  function parseChoice(text) {
    const t = text.replace(/\s+/g, " ").replace(/\s*→\s*$/, "").trim();
    const cut = t.indexOf(" · ");
    const title = cut > 0 ? t.slice(0, cut) : t;
    const rest = cut > 0 ? t.slice(cut + 3) : "";
    const tags = rest
      ? rest.split(/,\s*(?![^()]*\))|\s+and\s+(?=(?:gain|lose|pay|heal|draw|add)\b)|\s·\s/i).map((x) => x.trim()).filter(Boolean)
      : [];
    return {
      title,
      tags: tags.map((x) => {
        const bareGold = /^\d+\s*gold$/i.test(x);
        const cost = /^(lose|pay|spend|costs?|sacrifice|give up|−|-)\b/i.test(x) || (bareGold && /^(buy|pay|hire|bribe|purchase|donate|tithe|ransom|bid)\b/i.test(title));
        const shown = cost && bareGold ? "− " + x : x.replace(/^gain\s+/i, "+ ").replace(/^(lose|pay|spend)\s+/i, "− ");
        return { cost, text: shown };
      }),
    };
  }
  function choices() {
    document.querySelectorAll("#app .journey-stop .actions").forEach((box) => {
      const art = box.closest("article");
      if (art && !art.querySelector(".tsu-divider")) {
        const d = document.createElement("div");
        d.className = "tsu-divider";
        d.setAttribute("aria-hidden", "true");
        d.innerHTML = "<i></i><span>Choose one</span><i></i>";
        box.before(d);
      }
      [...box.querySelectorAll(":scope > button")].forEach((b, i) => {
        if (b.dataset.tsu) return;
        b.dataset.tsu = "1";
        const { title, tags } = parseChoice(b.textContent);
        b.classList.add("tsu-choice");
        b.setAttribute("aria-label", b.textContent.trim());
        b.innerHTML =
          '<span class="tsu-ring">' + (ROMAN[i] || i + 1) + '</span><span class="tsu-ct">' + esc(title) + "</span>" +
          (tags.length ? '<span class="tsu-tags">' + tags.map((g) => '<span class="' + (g.cost ? "tsu-cost" : "tsu-gain") + '">' + esc(g.text) + "</span>").join("") + "</span>" : "<span></span>");
      });
    });
  }

  function captainPanel() {
    const panel = document.querySelector("#app .captain-panel");
    if (!panel || panel.dataset.tsu) return;
    panel.dataset.tsu = "1";
    const sel = panel.querySelector(".captain-tile.selected-company") || panel.querySelector(".captain-tile");
    const left = document.createElement("div");
    left.className = "tsu-cap-left";
    const aside = document.createElement("aside");
    aside.className = "tsu-cap-detail";
    const kids = [...panel.children];
    const deckHead = kids.find((k) => k.tagName === "H3" && /starting deck/i.test(k.textContent));
    const deckIdx = deckHead ? kids.indexOf(deckHead) : kids.length;
    kids.slice(0, deckIdx).forEach((k) => left.appendChild(k));
    if (sel) {
      const name = sel.querySelector("h3")?.textContent || "";
      const text = sel.querySelector("p:not(.captain-lore)")?.textContent || "";
      const lore = sel.querySelector(".captain-lore")?.textContent || "";
      const paras = text
        .split(/\s+(?=Active:)|(?<=[.)])\s+(?=[A-Z][\w’' ]{2,24}:)/)
        .map((p) => esc(p).replace(/^((?:Active:\s*)?[A-Z][\w’' ]{2,24}:)/, '<span class="tsu-ab">$1</span>'));
      aside.innerHTML = "<h2>" + esc(name) + "</h2>" + paras.map((p) => "<p>" + p + "</p>").join("") + (lore ? '<p class="tsu-lore">' + esc(lore) + "</p>" : "");
    }
    const deckP = deckHead?.nextElementSibling?.tagName === "P" ? deckHead.nextElementSibling : null;
    if (deckP) {
      const counts = new Map();
      deckP.textContent.split("·").map((x) => x.trim()).filter(Boolean).forEach((n) => counts.set(n, (counts.get(n) || 0) + 1));
      const total = [...counts.values()].reduce((a, b) => a + b, 0);
      const lbl = document.createElement("span");
      lbl.className = "tsu-lbl";
      lbl.textContent = "Starting deck · " + total + " cards";
      const grid = document.createElement("div");
      grid.className = "tsu-deck";
      grid.innerHTML = [...counts].map(([n, c]) => "<span><b>" + c + "×</b>" + esc(n) + "</span>").join("");
      aside.append(lbl, grid);
      deckHead.remove();
      deckP.remove();
    }
    const actions = panel.querySelector(".actions");
    if (actions) {
      const go = actions.querySelector(".primary");
      if (go && !go.querySelector(".tsu-seal")) go.innerHTML = '<span>Accept the contract</span><span class="tsu-seal">' + ICON.arrow + "</span>";
      const back = [...actions.querySelectorAll("button")].find((b) => /menu\(\)/.test(b.getAttribute("onclick") || ""));
      if (back) back.textContent = "‹ Back";
      aside.appendChild(actions);
    }
    panel.append(left, aside);
  }

  function rewards() {
    document.querySelectorAll("#app section.selection").forEach((sec) => {
      if (sec.dataset.tsu) return;
      const skip = [...sec.querySelectorAll(".actions button")].find((b) => /chooseReward\(null\)/.test(b.getAttribute("onclick") || ""));
      const bossClaim = /BOSS DEFEATED/i.test(sec.querySelector(":scope > small")?.textContent || "") && sec.querySelector('[onclick*="tsClaimBossCard"]');
      if (bossClaim) {
        sec.dataset.tsu = "1";
        sec.classList.add("tsu-spoils");
        return;
      }
      if (!skip) return;
      sec.dataset.tsu = "1";
      sec.classList.add("tsu-spoils");
      const h1 = sec.querySelector("h1");
      if (h1 && /strengthen your company/i.test(h1.textContent)) h1.textContent = "Spoils of the road";
      if (/skip card/i.test(skip.textContent)) skip.innerHTML = "<span>Leave them and march on</span>" + ICON.arrow;
    });
  }

  let pending = false;
  function apply() {
    pending = false;
    try {
      headerBar();
      choices();
      captainPanel();
      rewards();
    } catch (e) {
      console.warn("ts-ui-woodcut", e);
    }
  }
  const schedule = () => {
    if (!pending) {
      pending = true;
      Promise.resolve().then(apply);
    }
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  apply();
  (window.tsPostRender ||= []).push(apply);
})();
/* ── end ts-ui-woodcut-v1 ── */
