/* Tales of Tsaragor — js/game/01-core.js
   The core game: cards, companies, the run, the road, battles, rewards, rendering. Everything after this file extends it.
   Part 1 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 1–3746 of js/game.js. */
/* ═══════════════════════════════════════════════════════════════════════════
   TALES OF TSARAGOR — game script
   Consolidated 2026-12-01 from 78 separate <script> blocks (CSS: 112 blocks → 1).

   Layout
   • "core game" section: data, state, screens, battle engine. Every core function is
     declared exactly once (the core's own internal layers are named functions that
     call down the chain, e.g. renderBattle → relicRender → the base render).
   • The sections after it are the feature modules, still in their original load
     order, each headed with its original block id. Many of them extend core
     functions by wrapping them (`const old = F; F = function () { … old() … }`),
     so for a given function the LAST section that wraps it runs first.
     A code map listing every remaining wrapper chain lives in the claude.ai project
     ("Tales of Tsaragor — code map").
   • Images and music are embedded as data URIs (most of the file size).

   Removed during consolidation (verified behaviour-identical by automated play-
   throughs): superseded function versions that could never run (the core and ten
   patch versions of endTurn, eventStop, tsKeywordBadges, tsCardInfo, ~15 replaced
   core functions), helpers only those used, overwritten art assignments, and 482
   CSS declarations that later rules always overrode.
   ═══════════════════════════════════════════════════════════════════════════ */
/* ════════════════════════════════════════════════════════════════════
   core game
   ════════════════════════════════════════════════════════════════════ */
const EMBEDDED_ASSETS = {
  vow: "assets/83c147cf2d54.webp",
  flesh: "assets/375c43bd2691.webp",
  hound: "assets/bedffe6c7436.webp",
  world: "assets/788017654222.jpg",
  rites: "assets/afd545c17d63.webp",
  soldier: "assets/4366ed7ae3fd.webp",
};
("use strict");
const $ = (s) => document.querySelector(s),
  RUN_KEY = "tsaragor-run-v2",
  META_KEY = "tsaragor-record-v2",
  OPT_KEY = "tsaragor-options-v1";
// Saves go through TS_STORE (js/storage.js); these keep the old key-based calls working.
const storeName = (k) => TS_STORE.names().find((n) => TS_STORE.key(n) === k);
function read(k, f) {
  const n = storeName(k);
  return (n && TS_STORE.get(n)) || f;
}
function persist(k, v) {
  return TS_STORE.set(storeName(k), v);
}
TS_STORE.onError = () => toast("Browser storage is unavailable. Keep this page open to retain progress.");
let R = read(RUN_KEY, null),
  M = read(META_KEY, { unlocks: [1, 1, 1, 1], seen: [], history: [] }),
  O = read(OPT_KEY, { sound: false, motion: false, largeText: false }),
  B = null,
  choice = { company: 0, captain: 0 },
  attack = null,
  targeting = null,
  screen = "menu",
  audio = null;
const CO = [
  {
    name: "Murrow's Wings",
    icon: "⚑",
    color: "#c6aa72",
    pitch: "Raise the standard. Fill the ranks.",
    desc: "Inexpensive soldiers, reinforcements, and coordinated troop roles.",
    caps: [
      [
        "The Commander",
        "Adjacent soldiers gain +1 armor at turn start. Active: Fortify: Give adjacent allies 2 armor. (2 energy, once per battle).",
      ],
      [
        "The Recruiter",
        "Fresh Blood: The first Civilian you play each turn costs 0 energy. When an ally dies, add a Recruit to your hand (once per turn). Active: Rally the Desperate: Summon up to 3 Recruits into chosen empty positions. (2 energy, once per battle).",
      ],
      [
        "The Drillmaster",
        "At turn start, train positions 1 through 6 in order (+1 attack to an occupied position; empty positions are skipped). Active: Breakthrough: Mark a formation position. Its unit ignores Guard when attacking but takes double damage from all sources. (2 energy, once per battle).",
      ],
    ],
  },
  {
    name: "The Scarlet Plague",
    icon: "✣",
    color: "#c77e79",
    pitch: "Every life is an offering.",
    desc: "Followers fuel damaging rituals, stolen vitality, and forbidden summons.",
    caps: [
      [
        "The Ritualist",
        "Your first damaging ritual each turn deals +2 damage. Active: Blood Rite: Lose 2 health; deal 4 damage to enemy commander. (2 energy, once per battle).",
      ],
      [
        "The Martyr",
        "Friendly Deathrattles also give another ally +1 armor. Active: Last Offering: Sacrifice your weakest ally; draw 2 cards. (2 energy, once per battle).",
      ],
      [
        "The Herald",
        "Damaging an enemy unit reduces its attack by 1. Active: Withering Word: Reduce the strongest enemy attack by 2. (2 energy, once per battle).",
      ],
    ],
  },
  {
    name: "The Forsaken",
    icon: "♜",
    color: "#76a5e8",
    pitch: "Few remain. None will yield.",
    desc: "Veteran fighters, lasting equipment, and strength earned under pressure.",
    caps: [
      [
        "The Veteran",
        "Your first armored unit each turn gains +1 armor. Active: Brace: Give an ally 3 armor. (2 energy, once per battle).",
      ],
      [
        "The Exile",
        "Isolated allies deal +1 attack damage. Active: Challenge: Give an isolated ally +2 attack. (2 energy, once per battle).",
      ],
      [
        "The Undying",
        "Wounded allies gain +1 attack. Active: Endure: Heal your most wounded ally by 3. (2 energy, once per battle).",
      ],
    ],
  },
  {
    name: "Beastmasters",
    icon: "❧",
    color: "#a8bb87",
    pitch: "Fang and hand. One company.",
    desc: "Beasts and handlers fight together; commands awaken their instincts.",
    caps: [
      [
        "The Packleader",
        "Your first Wolf each battle summons a second Wolf. Active: Howl: Give all Wolves +1 attack this turn. (2 energy, once per battle).",
      ],
      [
        "The Keeper",
        "Your first Bear each battle gains +2 armor. Active: Tend: Heal a Beast by 3 and give it 1 armor. (2 energy, once per battle).",
      ],
      [
        "The Wildcaller",
        "Your first Beast deployed each turn gains Charge. Active: Stampede: Give a Beast Charge and +1 attack. (2 energy, once per battle).",
      ],
    ],
  },
];
// Captain titles are provisional; story characters retain their independent narratives.
const C = {};
function troop(id, name, cost, atk, hp, img, role, extra = {}) {
  C[id] = { name, cost, atk, hp, img, role, type: "unit", ...extra };
}
function spell(id, name, cost, text, effect, img = "rites", extra = {}) {
  C[id] = { name, cost, text, effect, img, type: "ritual", ...extra };
}
troop("recruit", "Recruit", 1, 1, 2, "soldier", "civilian");
troop("free_recruit", "Reinforcement", 0, 1, 2, "soldier", "infantry");
troop("guard", "Shieldbearer", 2, 2, 4, "soldier", "infantry", { guard: true });
troop("archer", "Company Archer", 2, 3, 2, "soldier", "archer", {
  entry: "archerShot",
  text: "Deal 1 damage to an enemy unit of your choice.",
});
troop("rider", "Outrider", 3, 4, 3, "soldier", "cavalry");
troop("standard", "Standard Bearer", 3, 1, 5, "vow", "support", {
  infantryAttackAura: 1,
  text: "Living allied Infantry have +1 Attack.",
});
troop("follower", "Plague Follower", 1, 1, 3, "rites", "follower");
troop("acolyte", "Blood Acolyte", 2, 2, 4, "rites", "follower");
troop("horror", "Awakened Horror", 6, 7, 8, "flesh", "horror", { guard: true });
troop("veteran", "Forsaken Veteran", 2, 3, 5, "vow", "veteran");
troop("sentinel", "Forsaken Sentinel", 3, 2, 8, "soldier", "veteran", { guard: true });
troop("duelist", "Exiled Duelist", 3, 5, 3, "vow", "veteran");
troop("wolf", "March Wolf", 2, 3, 3, "hound", "beast", { beast: true, wolf: true, subtype: "Wolf" });
troop("bear", "Great Bear", 4, 4, 8, "hound", "beast", { beast: true, guard: true, subtype: "Bear" });
troop("handler", "Beast Handler", 1, 1, 3, "soldier", "handler", { handler: true });
troop("raven", "Carrion Raven", 1, 2, 2, "hound", "beast", { beast: true, subtype: "Raven" });
spell("strike", "Measured Strike", 1, "Deal 4 damage to an enemy.", "damage");
spell("rally", "Rally the Ranks", 1, "Give every ally +1 attack this battle.", "rally", "vow");
spell(
  "reinforce",
  "Call Reinforcements",
  2,
  "Deploy two Recruits. Requires two open spaces.",
  "reinforce",
  "soldier",
);
spell("offering", "Blood Offering", 0, "Sacrifice an ally. Gain 2 energy.", "sacrifice");
spell(
  "drain",
  "Siphon Life",
  2,
  "Deal 4 damage to an enemy. Heal your captain for damage dealt.",
  "drain",
  "flesh",
);
spell("blight", "Plague Wind", 2, "Deal 2 damage to all enemies, including their captain.", "aoe");
spell("rite", "Forbidden Insight", 1, "Lose 2 health. Draw 3 cards.", "draw");
spell(
  "blade",
  "Tempered Blade",
  1,
  "Give an ally +2 attack this battle. Equipment persists until that unit falls.",
  "buff",
  "vow",
  { power: 2 },
);
spell("plate", "Fitted Armour", 1, "Give an ally +4 current and maximum health this battle.", "buff", "vow", {
  health: 4,
});
spell(
  "resolve",
  "Unbroken Resolve",
  1,
  "Give an ally +1 attack and +2 health. Ready it to attack again.",
  "buff",
  "vow",
  { power: 1, health: 2, ready: true },
);
spell(
  "command",
  "Sic Them",
  1,
  "Ready a beast and give it +1 attack this battle. Requires a living handler.",
  "command",
  "hound",
);
spell(
  "bond",
  "Strengthen the Bond",
  1,
  "Give a beast +1 attack and +3 health. Requires a living handler.",
  "bond",
  "hound",
);
spell("mend", "Field Medicine", 1, "Heal your captain for 2.", "heal", "flesh", { amount: 2 });
spell("brace", "Hold Fast", 1, "Give an allied unit 2 Armor.", "armor", "vow", { amount: 2 });
spell("supplies", "Fresh Supplies", 0, "Draw 2 cards.", "supplies", "soldier");
const DECKS = [
  [
    "recruit",
    "recruit",
    "recruit",
    "guard",
    "archer",
    "rider",
    "strike",
    "strike",
    "rally",
    "reinforce",
    "brace",
    "mend",
  ],
  [
    "follower",
    "follower",
    "follower",
    "acolyte",
    "guard",
    "offering",
    "offering",
    "drain",
    "blight",
    "strike",
    "rite",
    "mend",
  ],
  [
    "veteran",
    "veteran",
    "sentinel",
    "duelist",
    "blade",
    "blade",
    "plate",
    "resolve",
    "strike",
    "brace",
    "supplies",
    "mend",
  ],
  [
    "handler",
    "handler",
    "wolf",
    "wolf",
    "bear",
    "raven",
    "command",
    "command",
    "bond",
    "strike",
    "brace",
    "mend",
  ],
];
const REWARDS = [
  ["recruit", "guard", "archer", "rider", "standard", "rally", "reinforce"],
  ["follower", "acolyte", "horror", "offering", "drain", "blight", "rite"],
  ["veteran", "sentinel", "duelist", "blade", "plate", "resolve"],
  ["handler", "wolf", "bear", "raven", "command", "bond"],
];
const ACTS = [
  {
    name: TS_DATA.acts[0].name,
    sub: "ACT I · A CONTRACT FROM FARADAY",
    boss: "The Toll Captain",
    story:
      "At the Horned Boar in Faraday, a caravan factor offers you a contract: reopen the road towards Riverside. Stravos’s account of a man with axes for hands has made hiring guards difficult.",
  },
  {
    name: TS_DATA.acts[1].name,
    sub: "ACT II · BEYOND THE TRADE ROAD",
    boss: "The Oath Collector",
    story:
      "Your employer’s missing escort carried a sealed account book. Its last route leads beyond the trade road, towards an abandoned abbey. Your company agrees to recover it for a second payment.",
  },
  {
    name: TS_DATA.acts[2].name,
    sub: "ACT III · THE LAST CONTRACT",
    boss: "The Saint Beneath the Bells",
    story:
      "The account book names people who were paid to enter the abbey and never returned. Recover the book’s missing pages, and decide what your employer deserves to receive.",
  },
];
const TYPES = {
  battle: ["⚔", "Battle"],
  event: ["?", "Encounter"],
  camp: ["♨", "Inn"],
  shop: ["◈", "Traveling Merchant"],
  elite: ["◆", "Elite"],
  boss: ["♜", "Finale"],
};
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").style.opacity = 1;
  // long enough to read: at least 4.5 seconds, more for longer messages
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($("#toast").style.opacity = 0), Math.min(9000, Math.max(4500, 1500 + String(t || "").split(/\s+/).length * 330)));
}
function tone(f = 160) {
  if (!O.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.25);
  } catch (e) {}
}
function prefs() {
  document.body.classList.toggle("reduced-motion", !!O.motion);
  document.body.classList.toggle("large-text", !!O.largeText);
  $("#sound").textContent =
    screen === "battle"
      ? "Animations " + (O.turnAnimations === false ? "off" : "on")
      : O.sound
        ? "Effects on"
        : "Effects off";
}
function toggleSound() {
  if (screen === "battle") {
    O.turnAnimations = O.turnAnimations === false;
    persist(OPT_KEY, O);
    prefs();
    return;
  }
  O.sound = !O.sound;
  persist(OPT_KEY, O);
  prefs();
  tone();
}
function save() {
  if (R) {
    // Keep the complete current encounter in the existing run save.
    if (B && screen === "battle") R.battleSnapshot = JSON.parse(JSON.stringify(B));
    else if (!R.active || !["battle", "elite", "boss"].includes(R.active.type)) delete R.battleSnapshot;
    persist(RUN_KEY, R);
  }
  persist(META_KEY, M);
}
function discover(id) {
  if (!M.seen.includes(id)) M.seen.push(id);
}
function modal(html, wide = false) {
  $("#modal").innerHTML =
    `<section class="dialog ${wide ? "wide" : ""}" role="dialog" aria-modal="true"><button class="close" onclick="closeModal()" aria-label="Close dialog">✕</button>${html}</section>`;
  $("#modal").classList.remove("hidden");
}
function closeModal() {
  $("#modal").classList.add("hidden");
  if (B && targeting) {
    targeting = null;
    renderBattle();
  }
}
function header() {
  document.body.classList.remove("menu-open");
  $("#stats").innerHTML = R
    ? `${CO[R.company].name} · ${CO[R.company].caps[R.captain][0]}<br>♥ ${R.hp}/${R.max} · ◈ ${R.gold} · Act ${R.act + 1}/3`
    : "";
}
function musicMenuBase() {
  screen = "menu";
  B = null;
  attack = null;
  targeting = null;
  closeModal();
  document.body.classList.add("menu-open");
  $("#app").innerHTML =
    `<section class="intro main-menu"><article><small>A DARK FANTASY MERCENARY ADVENTURE</small><h1><span>TALES OF</span>TSARAGOR</h1><p class="menu-caption">A company to lead. A contract to fulfil.<br>A road that asks what you can afford to lose.</p><div class="menu-buttons">${R && !R.over ? '<button class="primary" onclick="resume()">Continue <span>ACT ' + (R.act + 1) + " →</span></button>" : ""}<button class="primary" onclick="newGame()">Start Game <span>I →</span></button><button onclick="codex()">Codex <span>II →</span></button><button onclick="options()">Options <span>III →</span></button><button onclick="history()">Run History <span>IV →</span></button><button onclick="endGame()">End <span>V →</span></button></div><div class="menu-foot">FOUR COMPANIES · TWELVE CAPTAINS · THREE ACTS</div></article></section>`;
}
function requestMenu() {
  if (B)
    return modal(
      '<h2>Return to the main menu?</h2><p>The current duel will restart when you continue. Your route and earlier rewards are saved.</p><button class="primary" onclick="menu()">Return to menu</button>',
    );
  menu();
}
function newGame() {
  if (R && !R.over)
    return modal(
      '<h2>Begin a new contract?</h2><p>This replaces your active run. Unlocked captains and Codex discoveries are kept.</p><button class="primary" onclick="closeModal();selection()">Choose a company</button>',
    );
  selection();
}
function loreSelection() {
  screen = "selection";
  header();
  $("#stats").innerHTML = "";
  $("#app").innerHTML =
    `<section class="selection"><small>TAKE UP A STANDARD</small><h1>Choose your company.</h1><p>Each company begins with a distinct deck. Victories unlock alternative captains within that company.</p><div class="company-grid">${CO.map((c, i) => `<button class="company-tile ${i === choice.company ? "selected-company" : ""}" style="--company:${c.color}" onclick="pickCompany(${i})"><b class="company-sigil">${c.icon}</b><h3>${c.name}</h3><p>${c.desc}</p><small>${M.unlocks[i]} / 3 CAPTAINS</small></button>`).join("")}</div><div class="captain-panel"><small>${CO[choice.company].name}</small><h2>Choose your captain.</h2><p class="hint">Captain titles are provisional. Each is a different approach, rather than an upgrade.</p><div class="captain-grid">${CO[choice.company].caps.map((c, i) => `<button class="captain-tile ${i === choice.captain ? "selected-company" : ""}" ${i >= M.unlocks[choice.company] ? "disabled" : ""} onclick="pickCaptain(${i})">${captainPortrait(choice.company, i)}<small>CAPTAIN ${i + 1} · ${i < M.unlocks[choice.company] ? "AVAILABLE" : "LOCKED"}</small><h3>${c[0]}</h3><p>${c[1]}</p>${i >= M.unlocks[choice.company] ? `<p class="hint">Win a run with ${CO[choice.company].caps[i - 1][0]} to unlock.</p>` : ""}</button>`).join("")}</div><h3>Starting deck</h3><p>${startingDeck(
      choice.company,
      choice.captain,
    )
      .map((id) => C[id].name)
      .join(
        " · ",
      )}</p><div class="actions"><button class="primary" onclick="beginRun()">Accept the contract →</button><button onclick="menu()">Back</button></div></div></section>`;
}
function pickCompany(i) {
  choice = { company: i, captain: 0 };
  selection();
}
function pickCaptain(i) {
  if (i < M.unlocks[choice.company]) {
    choice.captain = i;
    selection();
  }
}
// Starter decks, one per captain (12 cards each). Every deck is built around its
// captain's passive and active and holds one of that captain's own cards.
const STARTER_DECKS = [
  [
    // The Commander: many roles on the field, Deploy effects worth repeating.
    ["recruit", "guard", "guard", "archer", "archer", "rider", "rider", "ts_cap_1", "volley", "rally", "strike", "strike"],
    // The Recruiter: free Civilians, Recruits from every fallen ally.
    ["recruit", "recruit", "recruit", "recruit", "guard", "archer", "ts_cap_3", "ts_cap_4", "reinforce", "reinforce", "rally", "strike"],
    // The Drillmaster: fill positions 1-6 and let the drill stack Attack.
    ["recruit", "guard", "pike", "archer", "rider", "rider", "ts_cap_7", "reinforce", "rally", "rally", "strike", "strike"],
  ],
  [
    // The Ritualist: few bodies, many damaging rituals.
    ["follower", "follower", "follower", "acolyte", "ts_cap_9", "drain", "drain", "blight", "strike", "strike", "offering", "rite"],
    // The Martyr: cheap allies that pay off when they die.
    ["follower", "follower", "follower", "acolyte", "heretic", "vessel", "ts_cap_12", "offering", "offering", "gather", "strike", "mend"],
    // The Herald: spread damage so Rot weakens many enemies.
    ["follower", "follower", "acolyte", "acolyte", "vessel", "ts_cap_15", "blight", "blight", "drain", "strike", "offering", "rite"],
  ],
  [
    // The Veteran: Veterans that stack Armor and hold the line.
    ["veteran", "veteran", "sentinel", "warder", "duelist", "duelist", "ts_cap_19", "blade", "plate", "brace", "strike", "strike"],
    // The Exile: fewer, stronger fighters standing alone.
    ["veteran", "veteran", "duelist", "duelist", "sentinel", "ts_cap_22", "blade", "blade", "resolve", "findveteran", "strike", "supplies"],
    // The Undying: wounded allies hit harder and refuse to fall.
    ["veteran", "veteran", "sentinel", "warder", "duelist", "ts_cap_25", "tend", "plate", "blade", "fielddressing", "strike", "mend"],
  ],
  [
    // The Packleader: as many Wolves as possible.
    ["handler", "handler", "wolf", "wolf", "wolf", "wolf", "ts_cap_28", "command", "command", "bond", "strike", "strike"],
    // The Keeper: big Beasts kept alive and armored.
    ["handler", "handler", "bear", "bear", "wolf", "wolf", "ts_cap_32", "bond", "bond", "tracking", "whistle", "strike"],
    // The Wildcaller: fast Beasts that strike the turn they arrive.
    ["handler", "handler", "raven", "raven", "wolf", "wolf", "ts_cap_33", "command", "command", "tracking", "whistle", "strike"],
  ],
];
function startingDeck(c, k) {
  return [...(STARTER_DECKS[c]?.[k] || DECKS[c])];
}
function makeRoute(act) {
  const stages = [
    ["battle", "battle", "battle"],
    ["event", "battle", "camp"],
    ["battle", "event", "shop"],
    ...shuffle([
      ["battle", "event", "elite"],
      ["battle", "camp", "elite"],
      ["battle", "event", "shop"],
      ["battle", "camp", "shop"],
      ["battle", "event", "camp"],
      ["battle", "event", "elite"],
    ]),
    ["camp", "battle", "camp"],
    ["boss"],
  ];
  const rows = stages.map((types, row) =>
    shuffle(types).map((type, lane) => ({
      id: act + "-" + row + "-" + lane,
      row,
      lane,
      type,
      done: false,
      from: row ? [lane] : [],
    })),
  );
  // Keep a continuous route in each lane and add occasional adjacent forks.
  for (let row = 1; row < rows.length - 1; row++) {
    for (let lane = 0; lane < rows[row].length - 1; lane++) {
      if (Math.random() >= 0.56) continue;
      const fromLeft = Math.random() < 0.5;
      rows[row][lane + (fromLeft ? 1 : 0)].from.push(lane + (fromLeft ? 0 : 1));
    }
  }
  rows[rows.length - 1][0].from = [0, 1, 2];
  const recruitStops = rows
    .slice(3, 8)
    .flat()
    .filter((n) => n.type === "event");
  shuffle(recruitStops)[0].mercenary = true;
  rows[0].forEach((n) => (n.randomizedRoute = true));
  return rows;
}
const NAMED = ["mara_vesk", "isel_ash", "torren_grey", "nara_fen"];
function canMeetMercenary() {
  return !R.namedEncounterDone && !tsNamedOwned(NAMED[R.company]);
}
function routeNodeLabel(n) {
  return n.mercenary && (n.done || canMeetMercenary()) ? "Mercenary" : TYPES[n.type][1];
}
function beginRunBase() {
  if (choice.captain >= M.unlocks[choice.company]) return;
  const deck = startingDeck(choice.company, choice.captain);
  R = {
    v: 2,
    company: choice.company,
    captain: choice.captain,
    hp: 36,
    max: 36,
    gold: 35,
    deck,
    act: 0,
    row: -1,
    lane: 1,
    route: makeRoute(0),
    active: null,
    reward: null,
    over: false,
    wins: 0,
    journal: ["Your company accepted a contract in Faraday."],
    started: Date.now(),
  };
  // The captain's own card is already part of the starter deck (STARTER_DECKS).
  deck.forEach(discover);
  B = null;
  save();
  actIntro();
}
function actIntro() {
  map();
  modal(
    `<small>${ACTS[R.act].sub}</small><h2>${ACTS[R.act].name}</h2><p>${ACTS[R.act].story}</p><button class="primary" onclick="closeModal()">Take the road</button>`,
  );
}
function isValidBattleSnapshot(b) {
  return !!(
    b &&
    typeof b === "object" &&
    Number.isFinite(b.hp) &&
    Number.isFinite(b.enemy) &&
    Number.isFinite(b.turn) &&
    Number.isFinite(b.energy) &&
    Array.isArray(b.hand) &&
    Array.isArray(b.pile) &&
    Array.isArray(b.discard) &&
    Array.isArray(b.allies) &&
    Array.isArray(b.foes) &&
    b.hand.every((id) => typeof id === "string" && !!C[id]) &&
    b.pile.every((id) => typeof id === "string" && !!C[id]) &&
    b.discard.every((id) => typeof id === "string" && !!C[id]) &&
    b.allies.every((u) => u && !!C[u.id]) &&
    b.foes.every((u) => u && !!C[u.id])
  );
}
function oldResume() {
  if (!R || R.over) return menu();
  if (R.reward) return rewards();
  if (R.active) {
    if (["battle", "elite", "boss"].includes(R.active.type)) {
      if (isValidBattleSnapshot(R.battleSnapshot)) {
        B = JSON.parse(JSON.stringify(R.battleSnapshot));
        screen = "battle";
        attack = null;
        targeting = null;
        renderBattle();
      } else beginBattle();
    } else showStop();
  } else map();
}
function routeConnected(from, to) {
  if (to.row === R.route.length - 1) return true;
  if (!Array.isArray(to.from)) return Math.abs(from - to.lane) <= 1;
  return to.from.includes(from);
}
function reachable(n) {
  return !R.active && !R.reward && n.row === R.row + 1 && (R.row === -1 || routeConnected(R.lane, n));
}

function mapBase() {
  screen = "map";
  B = null;
  header();
  const rows = [...R.route].reverse();
  const laneX = (l, r) => {
    if (r === R.route.length - 1) return 50;
    const shifts =
      [
        [0, 2, -1, -2, 1, 0, 1, -1, 2, -2],
        [0, -2, 1, 2, -1, 0, -2, 1, 0, 2],
        [0, 1, -2, 2, -1, 0, 1, 2, -2, 0],
      ][R.act] || [];
    return [17, 50, 83][l] + (shifts[r] || 0) + (r % 2 === 0 ? (l - 1) * 3 : (1 - l) * 2);
  };
  const nodeY = (r) => 90 - r * (80 / Math.max(1, R.route.length - 1));
  const roadPaths = [];
  for (let r = 0; r < R.route.length - 1; r++)
    for (const n of R.route[r]) {
      for (const next of R.route[r + 1])
        if (routeConnected(n.lane, next)) {
          const x1 = laneX(n.lane, r),
            x2 = laneX(next.lane, r + 1),
            y1 = nodeY(r),
            y2 = nodeY(r + 1);
          const taken = n.done && next.done,
            live = reachable(next) && n.done;
          roadPaths.push(
            `<path class="journey-road-outline" d="M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}"/><path class="journey-road ${taken ? "taken" : live ? "open" : "future"}" d="M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}"/>`,
          );
        }
    }
  const forests = Array.from({ length: 58 }, (_, i) => {
    const x = (i * 37 + 11) % 98,
      y = (i * 29 + 7) % 94;
    return `<path d="M${x} ${y + 2.4}l1.7 -3.7 1.7 3.7h-1.2v1.8h-1.1v-1.8z" fill="${i % 3 ? "#3c4934" : "#667051"}" opacity=".52"/>`;
  }).join("");
  const mountains = Array.from({ length: 21 }, (_, i) => {
    const x = 3 + i * 4.65,
      y = 7 + (i % 4) * 1.6;
    return `<path d="M${x - 3} ${y + 7}L${x} ${y - 2}L${x + 4} ${y + 7}Z" fill="${i % 2 ? "#6e6a56" : "#88816c"}" stroke="#3e4038" stroke-width=".35"/><path d="M${x - 1.2} ${y + 1.2}L${x} ${y - 2}L${x + 1.6} ${y + 1.2}L${x} ${y + 0.4}Z" fill="#d1c6a5" opacity=".8"/>`;
  }).join("");
  $("#app").innerHTML =
    `<section class="road-layout ts-campaign-layout"><div class="road ts-act-${R.act + 1} ts-campaign-map"><div class="campaign-map-heading"><div><small>THE MERCENARY'S CHART · ACT ${R.act + 1}</small><h2>${ACTS[R.act].name}</h2><p>${ACTS[R.act].sub}</p></div></div><div class="campaign-parchment"><svg class="campaign-terrain" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g class="campaign-road-network">${roadPaths.join("")}</g></svg>${rows.flatMap((row) => row.map((n) => `<button style="--nx:${laneX(n.lane, n.row)}%;--ny:${nodeY(n.row)}%" class="campaign-node ${n.done ? "visited" : ""} ${reachable(n) ? "available" : ""} ${n.type === "boss" ? "boss-node" : ""}" ${reachable(n) ? "" : "disabled"} onclick="travel('${n.id}')" title="${routeNodeLabel(n)} — Stage ${n.row + 1}"><span class="campaign-marker">${n.done ? "✓" : routeNodeLabel(n) === "Mercenary" ? "✦" : TYPES[n.type][0]}</span><span class="campaign-node-name">${routeNodeLabel(n)}</span><span class="campaign-node-stage">${n.row === R.route.length - 1 ? "FINALE" : "STAGE " + (n.row + 1)}</span></button>`)).join("")}<div class="campaign-compass">✥<small>N</small></div></div><div class="campaign-map-footer"><span>⚑ ${R.row < 0 ? "Your company musters at the road" : `Stage ${R.row + 1} completed`}</span><span>Follow the roads: only connected destinations can be reached</span></div></div><aside class="sidebar campaign-sidebar"><small>YOUR COMPANY</small><h2>${CO[R.company].name}</h2><h3>${CO[R.company].caps[R.captain][0]}</h3><p>${CO[R.company].caps[R.captain][1]}</p><div class="rule"></div><p>♥ ${R.hp}/${R.max} health<br>◈ ${R.gold} gold<br>▧ ${R.deck.length} cards<br>⚔ ${R.wins} victories</p><button onclick="showDeck()">Inspect deck</button><div class="rule"></div><small>THE CONTRACT</small><p>${ACTS[R.act].story}</p><p class="hint">Health carries between battles. Defeat ends the run. Fallen units return to your deck next battle.</p><div class="campaign-legend"><small>MAP KEY</small><p><strong>✦</strong> Glowing: available destination</p><p><strong>✓</strong> Completed: road travelled</p><p><strong>♜</strong> Finale: act boss</p><p>Choose a road at each crossroads; side paths sometimes let you switch mid-stretch. Plan for healing, elite fights and supplies before committing.</p></div></aside></section>`;
}
function travel(id) {
  const n = R.route.flat().find((n) => n.id === id);
  if (!n || !reachable(n)) return;
  R.active = { ...n };
  save();
  showStop();
}
function showStop() {
  if (!R.active) return map();
  header();
  const t = R.active.type;
  if (["battle", "elite", "boss"].includes(t)) return beginBattle();
  screen = "stop";
  if (t === "camp")
    $("#app").innerHTML = stopHTML(
      "INN",
      "An inn beside the road.",
      "The innkeeper offers a room and space to drill. Choose how to spend the evening.",
      `${R.deck.includes("mara_vesk") ? `<button onclick="showMaraUpgradeOffer('soldout')">Speak with Mara · 150 gold</button>` : ""}<button onclick="camp('rest')">Rest · heal 8</button><button onclick="camp('train')" ${R.deck.some(canTrainCard) ? "" : "disabled"}>Train · upgrade a card</button><button onclick="camp('trim')" ${R.deck.length <= 8 ? "disabled" : ""}>Retire · remove a card</button>`,
      "road-stop-scene road-stop-inn act-" + (R.act + 1),
    );
  if (t === "shop") shop();
  if (t === "event") eventStop();
}
function stopHTML(label, title, text, actions, classes = "") {
  return `<section class="journey-stop ${classes}"><article><small>${label}</small><h1>${title}</h1><p>${text}</p><div class="actions">${actions}</div></article></section>`;
}
function completeStop() {
  const n = R.active;
  if (!n) return;
  const visited = R.route[n.row][n.lane];
  visited.done = true;
  if (Number.isInteger(n.eventIndex)) visited.eventIndex = n.eventIndex;
  R.row = n.row;
  R.lane = n.lane;
  R.active = null;
  save();
  map();
}
function campBase(kind) {
  if (!R.active || R.active.type !== "camp") return;
  if (kind === "rest") R.hp = Math.min(R.max, R.hp + 8);
  if (kind === "train") return showInnTraining();
  if (kind === "trim") {
    if (R.deck.length <= 8) return;
    modal(
      '<h2>Retire a card</h2><div class="grid">' +
        R.deck.map((id, i) => `<button onclick="trimCard(${i})">${C[id].name}</button>`).join("") +
        "</div>",
    );
    return;
  }
  R.journal.push("The company stopped at an inn and prepared for the road ahead.");
  completeStop();
}
function trimCard(i) {
  if (!R.active || R.active.type !== "camp" || R.deck.length <= 8 || !R.deck[i]) return;
  R.deck.splice(i, 1);
  closeModal();
  completeStop();
}

var eventStop; // implemented in ts-expanded-road-encounters-v1
function resolveEvent(i) {
  if (!R.active || R.active.type !== "event") return;
  const kind = (R.act + R.active.lane) % 3;
  if (kind === 0) {
    if (i === 0) {
      R.hp = Math.max(1, R.hp - 4);
      R.gold += 22;
    } else {
      if (R.gold < 8) return toast("You need 8 gold.");
      R.gold -= 8;
      R.hp = Math.min(R.max, R.hp + 8);
    }
  }
  if (kind === 1) {
    if (i === 0) R.hp = Math.min(R.max, R.hp + 6);
    else {
      if (R.gold < 8) return toast("You need 8 gold.");
      R.gold -= 8;
      R.deck.push("supplies");
      discover("supplies");
    }
  }
  if (kind === 2) {
    if (i === 0) {
      R.deck.push("guard");
      discover("guard");
    } else {
      if (R.gold < 6) return toast("You need 6 gold.");
      R.gold -= 6;
      R.max += 3;
      R.hp += 3;
    }
  }
  R.journal.push("Your company resolved a roadside encounter in " + ACTS[R.act].name + ".");
  completeStop();
}
function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function baseCardId(id) {
  return typeof id === "string" && id.startsWith("trained:") ? id.slice(8).split(":")[0] : id;
}
let trainedUnitInProgress = null;
function unitMaxHealth(id) {
  return C[id].hp + (baseCardId(id) === "ts_elite_orric" ? R?.orricHealthBonus || 0 : 0);
}
function unit(id) {
  const cardId = trainedUnitInProgress?.base === id ? trainedUnitInProgress.id : id;
  if (cardId !== id) trainedUnitInProgress = null;
  const hp = unitMaxHealth(cardId);
  return { id, cardId, hp, max: hp, atk: C[cardId].atk, ready: false, uid: Math.random(), keeper: false };
}

function addLog(t) {
  B.log.unshift(t);
}
let redeployingUnit = null;
function summonBase(id) {
  if (B.allies.length >= 6) return false;
  const u = redeployingUnit?.id === id ? redeployingUnit : unit(id);
  if (u === redeployingUnit) {
    redeployingUnit = null;
    u.ready = false;
  }
  u.slot =
    Number.isInteger(tsRequestedSlot) && !B.allies.some((x) => x.slot === tsRequestedSlot)
      ? tsRequestedSlot
      : tsFreeSlot();
  tsRequestedSlot = null;
  if (wingChargeAt(u.slot) || C[u.cardId || id].entry === "ready") u.ready = true;
  B.allies.push(u);
  if (C[u.cardId || id].entry === "reliefMove") (B.reliefOrders ??= []).push({ source: u.uid });
  if (C[u.cardId || id].entry === "royalCharge") B.royalChargeUntil = B.turn + 3;
  addLog(C[id].name + " joins the field.");
  if (id === "archer" && B.foes.some((foe) => foe.hp > 0)) {
    B.archerDeployQueue ??= Array(B.archerShots || 0).fill("archer");
    B.archerDeployQueue.push(u.cardId || id);
    B.archerShots = (B.archerShots || 0) + 1;
  }
  const maraEntry = id === "mara_vesk" ? C[u.cardId || id].entry : null;
  if (maraEntry === "maraHeartless" && B.foes.some((foe) => foe.hp > 0)) {
    B.archerDeployQueue ??= Array(B.archerShots || 0).fill("archer");
    B.archerDeployQueue.push(u.cardId);
    B.archerShots = (B.archerShots || 0) + 1;
  }
  if (maraEntry === "maraSoldOut") for (const foe of B.foes) if (foe.hp > 0) foe.maraVulnerable = true;
  if (maraEntry === "maraExpose") {
    for (const foe of B.foes) {
      if (foe.hp > 0 && Math.abs(foe.slot - u.slot) <= 1) foe.maraVulnerable = true;
    }
  }
  return true;
}
function unitHunts(u) {
  return !!u && (u.hunt || C[u.id]?.hunt);
}
function hitEnemyWithDevour(attacker, enemy, amount) {
  const oldHp = enemy.hp;
  if (C[attacker.cardId || attacker.id]?.antiCavalry && C[enemy.cardId || enemy.id]?.role === "cavalry")
    amount *= 2;
  tsDamageUnit(enemy, amount);
  if (oldHp > enemy.hp && C[attacker.id]?.erase) enemy.hp = 0;
  const devour = Math.max(attacker.devour || 0, C[attacker.id]?.devour || 0);
  if (oldHp > 0 && enemy.hp <= 0 && attacker.id === "ts_elite_orric" && (R.orricHealthBonus || 0) < 5) {
    R.orricHealthBonus = (R.orricHealthBonus || 0) + 1;
    for (const ally of B.allies) if (ally.id === "ts_elite_orric") ally.max++;
    addLog("Orric Ironhand earns +1 maximum Health for himself (" + R.orricHealthBonus + "/5 this run).");
  }
  if (oldHp > 0 && enemy.hp <= 0 && devour > 0) {
    const before = B.hp;
    B.hp = Math.min(R.max, B.hp + devour);
    addLog(
      C[attacker.cardId || attacker.id].name + " devours " + C[enemy.id].name + "; your captain heals " + (B.hp - before) + ".",
    );
  }
}
function wingChargeAt(slot) {
  return (
    B.turn < (B.royalChargeUntil || 0) ||
    B.allies.some(
      (u) => C[u.cardId || u.id].entry === "wingCharge" && u.hp > 0 && Math.abs(u.slot - slot) === 1,
    )
  );
}
function effectiveBase(u, foe = false) {
  let a = u.atk;
  if (foe) return a;
  if (u.id === "ts_moon_hound") a += B.allies.filter((x) => x !== u && C[x.id]?.wolf).length;
  if (C[u.id].role === "infantry")
    a += B.allies.reduce(
      (bonus, source) => bonus + (source.hp > 0 ? C[source.cardId || source.id]?.infantryAttackAura || 0 : 0),
      0,
    );
  return a;
}

var tsKeywordBadges; // implemented in ts-deathrattle-and-company-gallery (extended by later keyword sections)
function tsCardDescription(c, id) {
  let t = c.text || "";
  if (id === "ts_black_maw_matriarch_unit")
    return "A relentless predator. On a kill, restore 5 Health to her commander.";
  if (c.type !== "unit") return t;
  // A unit's first-turn delay is the default rule; don't print it on every card.
  t = t
    .replace(/\bWaits one turn before attacking\.?/gi, "")
    .replace(/\bCan attack immediately on deployment\.?/gi, "")
    .replace(/^\s*Charge\.?\s*$/i, "");
  // Guard and Charge are conveyed by keyword badges, not repeated as prose.
  if (c.guard)
    t = t.replace(/\bGuards protect (?:all )?other targets\.?/gi, "").replace(/^\s*Guard\s*[.:—–-]\s*/i, "");
  if (c.entry && c.entry !== "ready") t = t.replace(/^\s*Deployment\s*:\s*/i, "");
  t = t
    .replace(/^\s*Beast\.\s*/i, "")
    .trim()
    .replace(/^\.\s*/, "")
    .trim();
  if (!t) {
    if (c.handler) t = "Enables beast commands.";
  }
  return t;
}
var tsCardInfo; // implemented in ts-deathrattle-and-company-gallery

function tsWarPrepare() {
  if (!B) return;
  if (B.warPreparedThisTurn) return toast("You can prepare only once per turn.");
  if ((B.warPreparations || 0) >= 3) return toast("Maximum energy is already 6.");
  if (B.energy < 2) return toast("War Preparations costs 2 energy.");
  B.energy -= 2;
  B.warPreparations = (B.warPreparations || 0) + 1;
  B.warPreparedThisTurn = true;
  tsDeployChoice = null;
  attack = null;
  targeting = null;
  addLog(
    "War Preparations: spent 2 energy. Next turn and onward: " + (3 + B.warPreparations) + " maximum energy.",
  );
  renderBattle();
}

function cancelTarget() {
  targeting = null;
  attack = null;
  renderBattle();
}
function freshBloodDiscount(id) {
  return (
    !!B && R.company === 0 && R.captain === 1 && C[id]?.role === "civilian" && B.tsRecruitFreeTurn !== B.turn
  );
}
function battleCardCost(id) {
  return freshBloodDiscount(id) ? 0 : C[id].cost;
}
function battleHandCard(id, index) {
  const cost = battleCardCost(id);
  const html = card(
    id,
    (cost <= B.energy ? "playable" : "exhausted") + (tsDeployChoice === index ? " chosen" : ""),
  );
  return cost === C[id].cost
    ? html
    : html.replace(/<span class="cost">[^<]*<\/span>/, '<span class="cost" title="Fresh Blood">0</span>');
}
function payBase(i) {
  const id = B.hand[i],
    c = C[id];
  B.energy -= battleCardCost(id);
  if (freshBloodDiscount(id)) B.tsRecruitFreeTurn = B.turn;
  B.hand.splice(i, 1);
  if (c.type !== "unit") B.discard.push(id);
  return id;
}
let tsDeployChoice = null;
let tsRequestedSlot = null;
function tsFreeSlot() {
  const used = new Set(B.allies.map((u) => u.slot).filter(Number.isInteger));
  for (let i = 0; i < 6; i++) if (!used.has(i)) return i;
  return -1;
}
function tsSelectDeployment(slot) {
  if (!B || tsDeployChoice === null) return;
  const i = tsDeployChoice;
  if (!B.hand[i] || C[B.hand[i]].type !== "unit") {
    tsDeployChoice = null;
    return renderBattle();
  }
  if (B.allies.some((u) => u.slot === slot) || slot < 0 || slot > 5)
    return toast("Choose an empty position.");
  if (battleCardCost(B.hand[i]) > B.energy) {
    tsDeployChoice = null;
    return toast("Not enough energy.");
  }
  tsDeployChoice = null;
  tsRequestedSlot = slot;
  try {
    const id = pay(i);
    const deployed = summon(id);
    cleanup();
    if (!checkEnd()) {
      if (deployed) drawForCombinedArms();
      renderBattle();
    }
  } finally {
    tsRequestedSlot = null;
  }
}
function tsCancelDeployment() {
  tsDeployChoice = null;
  renderBattle();
}

function sacrificeBase(u) {
  u.hp = 0;
  B.sacrifices++;
  cleanup();
  // a sacrifice gives no energy by itself: only cards and abilities that say so do
}

function abandon() {
  modal(
    '<h2>Abandon this contract?</h2><p>This ends the run. Captain unlocks require defeating the finale of Act III.</p><button onclick="finishRun(false)">End this run</button>',
  );
}

function finalChoice() {
  screen = "final";
  header();
  $("#app").innerHTML = stopHTML(
    "THE CONTRACT IS COMPLETE",
    "The pages beneath the altar.",
    "You have recovered the names of the missing. Your employer’s signature appears beside every payment. The company waits for your decision.",
    '<button class="primary" onclick="finishRun(true,\'expose\')">Expose the contract. Carry the evidence to Faraday.</button><button onclick="finishRun(true,\'sell\')">Demand payment. Sell your silence.</button>',
  );
}
function finishRun(win, ending = "") {
  closeModal();
  let unlocked = "";
  if (win && R.captain < 2 && M.unlocks[R.company] < R.captain + 2) {
    M.unlocks[R.company] = R.captain + 2;
    unlocked = CO[R.company].caps[R.captain + 1][0];
  }
  R.over = true;
  R.won = win;
  R.ending = ending;
  M.history.unshift({
    company: R.company,
    captain: R.captain,
    win,
    act: R.act + 1,
    wins: R.wins,
    date: Date.now(),
    ending,
  });
  M.history = M.history.slice(0, 30);
  B = null;
  save();
  screen = "result";
  header();
  $("#app").innerHTML = stopHTML(
    win ? "CONTRACT COMPLETE" : "THE ROAD ENDS HERE",
    win ? "Your company returns." : "No one wins every war.",
    `${win ? (ending === "expose" ? "You carry the evidence towards Faraday. Whatever follows, your company chose to make its employer answer." : "The employer pays. Your company leaves richer, carrying a secret that may cost more than gold.") : "The expedition has failed. Your next company will begin with a fresh deck and a new chance."} ${unlocked ? "Captain unlocked: " + unlocked + "." : ""}`,
    `<button class="primary" onclick="selection()">Choose another company</button><button onclick="menu()">Main menu</button>`,
  );
}
function showDeck() {
  const s = R;
  if (!s) return codex();
  modal(
    `<small>YOUR COMPANY DECK</small><h2>${s.deck.length} cards</h2><p>Cards are added through rewards and trade. Inns let you remove cards. Fallen units return next battle.</p><div class="grid">${s.deck.map((id) => card(id)).join("")}</div>`,
    true,
  );
}
function journal() {
  if (!R) return codex("world");
  modal(
    "<small>CONTRACT JOURNAL</small><h2>The road so far.</h2>" +
      R.journal.map((t) => "<p>" + t + "</p>").join(""),
  );
}
function codexBase(tab = "cards") {
  let html = "";
  if (tab === "cards")
    html = `<p>${M.seen.length} discovered cards · Full card catalogue. Discoveries persist across runs.</p><div class="grid">${Object.keys(
      C,
    )
      .filter((id) => id !== "free_recruit")
      .map((id) => card(id))
      .join("")}</div>`;
  if (tab === "companies")
    html = CO.map(
      (c, i) =>
        `<h3>${c.name}</h3><p>${c.desc}</p>${c.caps.map((cap, k) => `<div class="captain-codex">${captainPortrait(i, k)}<p><b>${cap[0]}</b> · ${k < M.unlocks[i] ? "Unlocked" : "Win with " + c.caps[k - 1][0]}<br>${cap[1]}</p></div>`).join("")}`,
    ).join("");
  if (tab === "world")
    html =
      "<h3>From your stories</h3><p><b>Faraday & Riverside:</b> trading towns linked by a dangerous road. The Horned Boar is a tavern in Faraday.</p><p><b>Brakkus & Skrall:</b> former members of a mercenary family. Brakkus hunts his former comrades; Skrall’s axes fuse with his hands through his connection to Draghul. Their story remains independent of this expedition.</p><p><b>Stravos:</b> a carpet merchant from Riverside who survived Skrall’s attack.</p><p><b>Basharra:</b> Khaled al-Kazim investigates the cult of Ca’lestra. Braz is the Keeper of Gates; Ca’lestra is an exiled goddess of silence.</p><p><b>Hashrama:</b> the southern desert from which the Kahíf came. His blood-red jewels are sought beneath Basharra.</p><h3>Game additions · provisional</h3><p>The abandoned abbey, its contract, its enemies, the company identities beyond their chosen names, and captain titles are draft game material. Brakkus’s runes and unresolved story mysteries are left unexplained.</p>";
  modal(
    `<small>TALES OF TSARAGOR</small><h2>Codex</h2><div class="codex-tabs">${[
      ["cards", "Cards"],
      ["companies", "Companies & Captains"],
      ["world", "World"],
    ]
      .map(([id, name]) => `<button onclick="codex('${id}')">${name}</button>`)
      .join("")}</div>${html}`,
    true,
  );
}
function musicOptionsBase() {
  modal(
    `<small>GAME SETTINGS</small><h2>Options</h2>${[
      ["sound", "Sound effects"],
      ["motion", "Disable combat animations"],
      ["largeText", "Larger reading text"],
    ]
      .map(
        ([k, n]) =>
          `<div class="option-row"><b>${n}</b><button onclick="option('${k}')">${O[k] ? "On" : "Off"}</button></div>`,
      )
      .join(
        "",
      )}<div class="ts-options-navigation"><button class="primary" onclick="help()">How to Play · Field Manual →</button><button onclick="closeModal();tsDevHub()">Developer Mode · Testing →</button></div><p class="hint">Developer Mode is a temporary testing sandbox. It does not overwrite your normal run. Preferences, captain unlocks, and your current run are saved in this browser.</p>`,
  );
}
function option(k) {
  O[k] = !O[k];
  persist(OPT_KEY, O);
  prefs();
  options();
}
function history() {
  modal(
    "<h2>Chronicles of the Fallen</h2>" +
      (M.history.length
        ? M.history
            .map(
              (r) =>
                `<div class="codex-entry"><small>${r.win ? "VICTORY" : "DEFEAT"} · ACT ${r.act}</small><h3>${CO[r.company].name}</h3><p>${CO[r.company].caps[r.captain][0]} · ${r.wins} battles won${r.ending ? " · " + (r.ending === "expose" ? "Evidence exposed" : "Silence sold") : ""}</p></div>`,
            )
            .join("")
        : "<p>Your completed expeditions will appear here.</p>"),
  );
}
function helpBase() {
  modal(
    `<div class="ts-field-manual"><small>FIELD MANUAL · TALES OF TSARAGOR</small><h2>How to Play</h2><img class="ts-manual-art" alt="Illustrated field manual of battlefield formations and equipment" src="assets/60c7d538cfb9.png"><h3>Leading a company</h3><p>Choose one of four mercenary companies and a captain. Travel across three acts, choosing a route through battles, story encounters, camps, and merchants. Your captain's health persists between encounters; losing it ends the run.</p><h3>Cards &amp; combat</h3><p>Cards cost energy (the number in the top-left circle). Energy refills each turn. Units have attack (crossed swords) and health (heart); tactics resolve their effects when played. Select a unit card from your hand, then click an empty one of your six formation slots to choose where it deploys. Select a ready ally and then its target to attack. Most newly deployed units cannot attack until your next turn.</p><h3>Drawing &amp; your hand</h3><p>You start each battle with 5 cards and draw 3 at the start of every turn after that. Your hand holds up to 7 cards. At the end of your turn you choose up to 2 cards to keep; the rest go to your discard pile, which is shuffled back into your deck when it runs out. Energy is your real limit: it refills to 3 each turn, and War Preparations can raise it to 6.</p><h3>Keywords</h3><div class="ts-manual-keywords"><div><span class="ts-manual-kw guard ts-kw-guard">Guard</span><p>Enemy units must attack your Guard units before attacking other protected targets. Direct damage from tactics can bypass Guard.</p></div><div><span class="ts-manual-kw ts-keyword-sneak ts-kw-sneak">Sneak</span><p>A unit with Sneak ignores enemy Guard when attacking.</p></div><div><span class="ts-manual-kw deploy ts-kw-deploy">Deploy</span><p>Triggers the stated effect when this unit enters the battlefield.</p></div><div><span class="ts-manual-kw charge ts-kw-charge">Charge</span><p>This unit can attack immediately on the turn it is deployed.</p></div><div><span class="ts-manual-kw deathrattle ts-kw-deathrattle">Deathrattle</span><p>Triggers the stated effect when this unit dies or is sacrificed.</p></div><div><span class="ts-manual-kw hunt ts-kw-hunt">Hunt</span><p>Ignores Guard and targets the living enemy unit with the lowest Health. Your ready Hunt units attack automatically at the end of your turn. If no enemy units remain, they attack the enemy captain.</p></div><div><span class="ts-manual-kw devour ts-kw-devour">Devour (X)</span><p>Whenever this unit kills an enemy unit, heal its commander for X Health, up to its maximum Health. X is specified on each card.</p></div><div><span class="ts-manual-kw vulnerable ts-kw-vulnerable">Vulnerable</span><p>A marked unit takes double damage from Wolves during the Black-Maw Matriarch encounter.</p></div></div><h3>Hand keywords</h3><div class="ts-manual-keywords"><div><span class="ts-manual-kw ts-kw-retain">Retain</span><p>At the end of your turn this card stays in your hand and does not count against the 2 cards you may keep.</p></div></div><h3>Elite keywords</h3><div class="ts-manual-keywords"><div><span class="ts-manual-kw  ts-kw-toll">Toll (X)</span><p>An enemy unit that attacks this unit takes X damage first. If that kills it, the attack never lands.</p></div><div><span class="ts-manual-kw  ts-kw-snare">Snare</span><p>The snared enemy unit skips its next attack.</p></div><div><span class="ts-manual-kw  ts-kw-hymn">Hymn</span><p>Silences an enemy unit: it cannot attack this round.</p></div><div><span class="ts-manual-kw  ts-kw-fuse">Fuse (X)</span><p>Plants a charge on an enemy unit. After X turns it explodes, damaging the unit and its neighbours.</p></div><div><span class="ts-manual-kw  ts-kw-rise">Rise</span><p>The first time this unit dies in a battle, it returns at the start of your next turn with 1 Health.</p></div><div><span class="ts-manual-kw  ts-kw-rally">Rally</span><p>Triggers whenever you deploy a unit in a slot next to this one.</p></div><div><span class="ts-manual-kw  ts-kw-kinship">Kinship (name)</span><p>A bonus that applies while the named character is also on the field.</p></div><div><span class="ts-manual-kw  ts-kw-bounty">Bounty (X)</span><p>While this unit lives, every enemy unit you defeat pays X gold.</p></div><div><span class="ts-manual-kw  ts-kw-wages">Wages (X)</span><p>Costs X gold each time you deploy it. Without the gold, it stays in your hand.</p></div><div><span class="ts-manual-kw  ts-kw-last-stand">Last Stand</span><p>Active only while this is your only unit on the field.</p></div><div><span class="ts-manual-kw  ts-kw-desertion">Desertion</span><p>This unit leaves the battle if your captain falls below half health.</p></div><div><span class="ts-manual-kw  ts-kw-stitch">Stitch</span><p>On deploy, you may sacrifice an adjacent ally; this unit gains its Attack and Health.</p></div><div><span class="ts-manual-kw  ts-kw-penance">Penance</span><p>At the start of your turn, this unit loses Health to power its effect.</p></div></div><h3>Elite rites</h3><p>Elites and named mercenaries never train at Inns. Each has three upgrades: a rite of their own and two side roads, earned by what you do on the road. Only one upgrade per elite per run. The Elite Rites panel beside the map shows every road and your progress; Inns offer elite services and settle old rivalries.</p><h3>Positioning &amp; card types</h3><p>Each side has six unit positions. You choose an empty slot when deploying a unit; existing units retain their positions when another unit leaves. Summoned units use an available slot automatically. Animal subtypes such as Wolf, Bear, and Raven identify card families and may matter for synergies.</p><h3>Other effects</h3><p>Rituals and tactics may target allies or enemies, deal damage, grant armour, draw cards, or sacrifice units. Beast commands require a living Handler. Buffs and equipment persist as described on their cards, normally until the unit falls or the battle ends.</p><h3>The roads</h3><p>Each act splits into three stretches. At every crossroads you pick one of three roads: a safe road (merchants, inns and steady fights), a wild road (encounters, strangers and fog) or a hard road (elites and dangerous, well-paid fights). Every road has a trait that changes it, such as Patrolled, Market road, Fogbound, Ambush country or Toll road; the ledger beside the map shows each road's trait and its stops. Now and then a side path crosses to the next road mid-stretch.</p><p>Along the way you meet decision stops: a wayside shrine, dice at the fire, a toll bridge, a wrecked wagon, a wounded messenger, a drill yard and a black market. Each asks you to trade health, gold or cards for something, and some can turn into a fight.</p><h3>Between battles</h3><p>Use camps to recover, train, or remove cards. Merchants sell five cards (one on offer at half price, one seasoned card that is already trained) and a few trinkets, and offer services once per visit: burn a card (50 gold, 25 more each time), hire a drillmaster to train a card (70 gold), a surgeon's tonic (heal 12 for 25 gold) and a restock (15 gold). Sacrificing a unit gives no energy by itself; only cards and abilities that say so do. Units return for the next battle even if they fell in the previous one. Act finales restore 10 health. Card discoveries and captain unlocks are retained across runs.</p><h3>Codex &amp; testing</h3><p>The normal Codex hides undiscovered cards. Under Options → Developer Mode, you can open the full card library and test encounters without affecting your saved journey.</p><div class="actions"><button onclick="options()">← Back to Options</button></div></div>`,
  );
}
function musicEndBase() {
  closeModal();
  document.body.classList.add("menu-open");
  $("#app").innerHTML =
    '<section class="end-screen"><article><h1>The fire burns low.</h1><p>You can close this tab. Your saved journey remains in this browser.</p><button onclick="menu()">Return to menu</button></article></section>';
}
// Recover the finale decision after a refresh, without awarding a second result.

function resume() {
  if (R && !R.over && R.finalPending) return finalChoice();
  oldResume();
}
// Company depth and encounter pass. Existing run keys and captain unlocks are retained.
function companyUnit(company, id, name, cost, atk, hp, img, role, rare, extra = {}) {
  troop(id, name, cost, atk, hp, img, role, { company, rare, ...extra });
}
function companySpell(company, id, name, cost, text, effect, img, rare, extra = {}) {
  spell(id, name, cost, text, effect, img, { company, rare, ...extra });
}
companyUnit(0, "scout", "Road Scout", 1, 1, 2, "soldier", "archer", false, {
  entry: "draw",
  text: "Deployment: draw a card.",
});
companyUnit(0, "pike", "Pike Company", 2, 2, 4, "soldier", "infantry", false, { guard: true });
companyUnit(0, "sergeant", "Veteran Sergeant", 3, 3, 4, "soldier", "support", true, {
  entry: "soldierRally",
  text: "Deployment: give your other soldiers +1 attack.",
});
companyUnit(0, "bannerknight", "Knight of the Wings", 5, 4, 7, "vow", "cavalry", true, {
  guard: true,
  entry: "wingCharge",
  text: "While this Knight lives, units deployed to adjacent allied fields gain Charge on entry.",
});
companySpell(
  0,
  "volley",
  "Coordinated Volley",
  2,
  "Choose two different enemy fields. Deal 3 damage to each unit there.",
  "fieldVolley",
  "soldier",
  false,
);
companySpell(
  0,
  "mobilise",
  "Sound the Muster",
  1,
  "Deploy a Recruit for each soldier role you control, up to three.",
  "mobilise",
  "soldier",
  false,
);
companySpell(
  0,
  "orders",
  "Seize the Opening",
  1,
  "Give an ally +1 attack, ready it, and draw a card.",
  "buff",
  "vow",
  true,
  { power: 1, ready: true, afterDraw: 1 },
);
companySpell(
  0,
  "laststand",
  "The Standard Still Flies",
  2,
  "Give every ally +1 attack and +2 health. Draw a card.",
  "laststand",
  "vow",
  true,
);
companyUnit(1, "heretic", "Doomed Heretic", 2, 2, 3, "rites", "follower", false, {
  death: "energy",
  text: "Death or sacrifice: gain 1 energy.",
});
companyUnit(1, "vessel", "Willing Vessel", 1, 0, 4, "flesh", "follower", false, {
  death: "draw",
  text: "Death or sacrifice: draw a card.",
});
companyUnit(1, "prophet", "Plague Prophet", 4, 3, 6, "rites", "follower", true, {
  entry: "followers",
  text: "Deployment: summon two Plague Followers, if space permits.",
});
companyUnit(1, "apostle", "Crimson Apostle", 5, 5, 7, "flesh", "horror", true, {
  entry: "siphon",
  text: "Deployment: deal 3 damage to the enemy captain and heal for 3.",
});
companySpell(
  1,
  "return",
  "Rise Once More",
  2,
  "Deploy the most recent unit in your discard pile.",
  "return",
  "flesh",
  false,
);
companySpell(
  1,
  "gather",
  "Gather the Faithful",
  1,
  "Deploy two Plague Followers. Requires two open spaces.",
  "followers",
  "rites",
  false,
);
companySpell(
  1,
  "nova",
  "Rupture the Vessel",
  2,
  "Sacrifice an ally. Deal 4 damage to all enemies. Triggers your captain’s sacrifice ability.",
  "nova",
  "flesh",
  true,
);
companySpell(
  1,
  "bloodprice",
  "Price of Revelation",
  0,
  "Lose 3 health. Draw 2 cards and gain 1 energy.",
  "bloodprice",
  "rites",
  true,
);
companyUnit(2, "warder", "Oathscarred Warder", 2, 2, 6, "vow", "veteran", false, { guard: true });
companyUnit(2, "medic", "Forsaken Surgeon", 3, 2, 4, "soldier", "veteran", false, {
  entry: "heal",
  text: "Deployment: heal your captain for 4.",
});
companyUnit(2, "champion", "Last of the Old Guard", 5, 5, 9, "vow", "veteran", true, {
  guard: true,
  entry: "armor",
  text: "Deployment: gain 5 armor on this unit.",
});
companyUnit(2, "avenger", "Unburied Avenger", 4, 5, 5, "soldier", "veteran", true, {
  entry: "ready",
  text: "Charge.",
});
companySpell(
  2,
  "bastion",
  "Armour of the Forsaken",
  2,
  "Give an ally +2 attack, +4 health, and Guard.",
  "buff",
  "vow",
  true,
  { power: 2, health: 4, giveGuard: true },
);
companySpell(
  2,
  "duel",
  "Challenge to Single Combat",
  2,
  "Deal damage equal to twice your strongest ally’s attack to an enemy.",
  "duel",
  "vow",
  true,
);
companySpell(
  2,
  "tend",
  "Tend the Wounded",
  1,
  "Fully heal an allied unit and draw a card.",
  "tend",
  "flesh",
  false,
);
companySpell(
  2,
  "findveteran",
  "Call an Old Friend",
  1,
  "Draw a veteran from your draw or discard pile. Then draw a card.",
  "findveteran",
  "soldier",
  false,
);
companyUnit(3, "pup", "Young March Wolf", 1, 1, 2, "hound", "beast", false, {
  beast: true,
  wolf: true,
  subtype: "Wolf",
});
companyUnit(3, "falconer", "March Falconer", 2, 2, 4, "soldier", "handler", false, {
  handler: true,
  entry: "findbeast",
  text: "Handler. Deployment: draw a beast from your draw or discard pile.",
});
companyUnit(3, "matriarch", "Den Mother", 4, 4, 6, "hound", "beast", true, {
  beast: true,
  wolf: true,
  subtype: "Wolf",
  entry: "wolf",
  text: "Deployment: summon a March Wolf, if space permits.",
});
companyUnit(3, "oldbear", "Ancient Marsh Bear", 5, 5, 10, "hound", "beast", true, {
  beast: true,
  guard: true,
  subtype: "Bear",
  regen: 2,
  text: "Guard. At the start of your turn, recover 2 health.",
});
companySpell(
  3,
  "whistle",
  "Handler’s Whistle",
  0,
  "Draw a handler from your draw or discard pile. If none remain there, draw a card.",
  "findhandler",
  "hound",
  false,
);
companySpell(
  3,
  "tracking",
  "Follow the Tracks",
  1,
  "Draw a beast and a handler from your draw or discard pile.",
  "tracking",
  "hound",
  false,
);
companySpell(
  3,
  "feralchant",
  "Answer the Wild",
  2,
  "Give all beasts +1 attack and +2 health. Works without a handler.",
  "feralchant",
  "hound",
  true,
);
companySpell(
  3,
  "beastcall",
  "Call of the Deep Woods",
  4,
  "Deploy up to two beasts from your draw or discard pile.",
  "beastcall",
  "hound",
  true,
);
spell("rethink", "Change of Plan", 2, "Discard your other cards, then draw 4.", "rethink", "soldier");
spell("recon", "Read the Battlefield", 1, "Draw 2 cards.", "recon", "soldier", { amount: 2 });
spell("fielddressing", "Field Dressing", 1, "Heal an allied unit for 3.", "fielddressing", "flesh", {
  amount: 3,
});
spell(
  "rations",
  "Last Rations",
  0,
  "Double an allied unit’s Attack for the battle and set its current Health to 1. Exhaust.",
  "lastRations",
  "flesh",
  { exhaust: true },
);
for (let i = 0; i < 4; i++) {
  DECKS[i].forEach((id) => {
    if (C[id].company === undefined && !["mend", "brace", "strike", "supplies"].includes(id))
      C[id].company = i;
  });
  REWARDS[i].forEach((id) => (C[id].company = i));
}
for (const id of Object.keys(C)) {
  if (C[id].company !== undefined && !REWARDS[C[id].company].includes(id)) REWARDS[C[id].company].push(id);
}
C.horror.rare = true;
C.resolve.rare = true;
C.standard.rare = true;
// Handler search and beast search replace two generic starting cards.
DECKS[3][DECKS[3].indexOf("brace")] = "tracking";
DECKS[3][DECKS[3].indexOf("mend")] = "whistle";
const T = {
  pennant: {
    name: "Tattered Wing Pennant",
    company: 0,
    text: "The first soldier deployed each turn gains +1 health.",
  },
  paybook: {
    name: "Quartermaster’s Paybook",
    company: 0,
    text: "Gain 6 additional gold after each victory.",
  },
  boots: {
    name: "Boots of the Vanguard",
    company: 0,
    text: "Your first soldier each battle can attack immediately.",
  },
  bowl: {
    name: "Copper Offering Bowl",
    company: 1,
    text: "Every sacrifice gives 3 armor to a surviving allied unit.",
  },
  candle: {
    name: "Red Tallow Candle",
    company: 1,
    text: "The first ritual each turn draws a card after it resolves.",
  },
  chain: {
    name: "Chain of the Faithful",
    company: 1,
    text: "Every third sacrifice heals your captain for 5.",
  },
  whetstone: {
    name: "Whetstone of the Exile",
    company: 2,
    text: "The first targeted buff each turn grants an additional +1 attack.",
  },
  badge: {
    name: "Broken Service Badge",
    company: 2,
    text: "At turn start, give 3 armor to an allied unit if you control one or two units.",
  },
  oathring: {
    name: "Ring of the Last Watch",
    company: 2,
    text: "Your first veteran each battle gains +3 health.",
  },
  tag: { name: "Carved Antler Token", company: 3, text: "Your first beast each battle gains +3 health." },
  collar: {
    name: "Pack Collar",
    company: 3,
    text: "At turn start, if two or more beasts are alive, draw an extra card.",
  },
  gloves: {
    name: "Keeper’s Gloves",
    company: 3,
    text: "The first handler you deploy each battle draws a card.",
  },
  bedroll: { name: "Dry Bedroll", text: "Resting at an inn heals 4 additional health." },
  signet: { name: "Traveller’s Signet", text: "Draw two extra cards on the first turn of each battle." },
  purse: { name: "Merchant’s Scale", text: "Shop prices are reduced by 5 gold." },
  charm: { name: "Cracked Gate Charm", text: "Once per battle, survive lethal damage at 1 health." },
};
function tsOldT(id) {
  // trinkets are handled by ts-trinkets-v2; the old checks stay switched off
  return false;
}
function hasT(id) {
  return !!R?.trinkets?.includes(id);
}
function trinketPool() {
  return Object.keys(T).filter(
    (id) => (T[id].company === undefined || T[id].company === R.company) && !hasT(id),
  );
}

function showTrinkets() {
  modal(
    '<small>COMPANY HEIRLOOMS</small><h2>Trinkets</h2><p>All owned effects are active for the rest of this run.</p><div class="trinket-grid">' +
      (R?.trinkets || []).map(trinketCard).join("") +
      "</div>",
    true,
  );
}
function migrateRun() {
  if (!R) return;
  if (R.orricMaxHealthGained > 0) {
    const earned = R.orricMaxHealthGained;
    R.orricHealthBonus = Math.min(5, (R.orricHealthBonus || 0) + earned);
    R.max = Math.max(1, R.max - earned);
    R.hp = Math.min(R.hp, R.max);
    const snapshot = R.battleSnapshot;
    if (snapshot) {
      snapshot.hp = Math.min(snapshot.hp, R.max);
      for (const ally of snapshot.allies || []) if (ally.id === "ts_elite_orric") ally.max += earned;
    }
    delete R.orricMaxHealthGained;
  }
  R.trinkets = R.trinkets || [["pennant"], ["bowl"], ["whetstone"], ["tag"]][R.company];
  R.active = R.active || null;
  M.seenTrinkets = M.seenTrinkets || [];
  R.trinkets.forEach((id) => {
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
  });
}

function beginRun() {
  beginRunBase();
  migrateRun();
  save();
}

function map() {
  migrateRun();
  document.body.dataset.act = R.act;
  mapBase();
  const side = document.querySelector(".sidebar");
  if (side) {
    side.insertAdjacentHTML(
      "beforeend",
      `<div class="rule"></div><button onclick="showTrinkets()">◇ Trinkets · ${R.trinkets.length}</button><p class="hint">Elites award a rare card choice, 35 gold, and a trinket. Act finales award a trinket too.</p>`,
    );
  }
  document
    .querySelector(".road")
    ?.insertAdjacentHTML(
      "afterbegin",
      `<div class="act-atmosphere">${["DUST · CARAVANS · OUTLAWS", "ASH · DESERTERS · BROKEN OATHS", "CANDLEWAX · CHOIRS · FORBIDDEN RITES"][R.act]}</div>`,
    );
}

function camp(kind) {
  if (kind === "rest" && tsOldT("bedroll")) R.hp = Math.min(R.max, R.hp + 4);
  campBase(kind);
}
// Enemies use their own unit sets, plans, and telegraphed abilities.
function enemy(id, name, atk, hp, img, extra = {}) {
  troop(id, name, 0, atk, hp, img, "enemy", { enemy: true, ...extra });
}
enemy("cutpurse", "Road Cutpurse", 2, 2, "soldier");
enemy("slinger", "Caravan Slinger", 3, 2, "soldier");
enemy("tollguard", "Tollhouse Guard", 2, 5, "soldier", { guard: true });
enemy("marauder", "Road Marauder", 4, 3, "soldier");
enemy("ashpike", "Ashen Pikeman", 3, 5, "soldier", { guard: true });
enemy("asharcher", "Deserter Marksman", 4, 3, "soldier");
enemy("warhound", "Starved War Hound", 3, 3, "hound");
enemy("bannerman", "Hollow Bannerman", 2, 5, "vow", {
  enemyAura: true,
  text: "Other enemy units deal +1 attack damage.",
});
enemy("choir", "Hollow Chorister", 1, 4, "rites", {
  choir: true,
  text: "At enemy turn start, heals its captain for 2.",
});
enemy("penitent", "Nailbound Penitent", 3, 6, "vow", { guard: true });
enemy("abomination", "Abbey Abomination", 5, 5, "flesh");
enemy("shade", "Choir Shade", 4, 3, "rites", { enemy: true, choir: false });
// Act-specific enemy reinforcements. Their descriptions appear on enemy cards.
enemy("knife_runner", "Knife Runner", 2, 2, "soldier", {
  charge: true,
  text: "Charge: attacks the opposing unit immediately on deployment.",
});
enemy("poacher", "Road Poacher", 3, 2, "soldier", { text: "Hunts the weakest unguarded opposing unit." });
enemy("road_trapper", "Road Trapper", 2, 3, "soldier", {
  text: "Deploy: deals 2 damage to the allied unit opposite its position.",
});
enemy("surgeon", "Black-Market Surgeon", 1, 4, "soldier", {
  text: "At the start of the enemy turn, heals a wounded enemy for 2.",
});
enemy("cutthroat_captain", "Cutthroat Captain", 2, 5, "soldier", {
  text: "Formation: adjacent enemy raiders gain +1 attack.",
});
enemy("shieldwall", "Shieldwall Veteran", 2, 7, "soldier", {
  guard: true,
  text: "Formation: takes 1 less damage while adjacent to another enemy.",
});
enemy("war_drummer", "War Drummer", 1, 4, "vow", {
  text: "New enemy arrivals gain +1 attack while this drummer survives.",
});
enemy("arbalest", "Siege Arbalest", 6, 4, "soldier", {
  text: "Charge for one enemy turn, then fire a Heavy Shot for 6 damage without retaliation. Repeats until destroyed.",
});
enemy("field_medic", "Field Medic", 1, 4, "soldier", {
  text: "Heals an adjacent wounded soldier for 2 each enemy turn.",
});
enemy("ashen_sergeant", "Ashen Sergeant", 3, 5, "soldier", {
  text: "Formation: adjacent allies gain +1 attack.",
});
enemy("sapper", "Deserter Sapper", 2, 3, "soldier", {
  text: "Deploy: strips up to 2 unit armor, then damages the captain for 2.",
});
enemy("wax_martyr", "Waxbound Martyr", 2, 3, "vow", {
  text: "Deathrattle: deals 2 damage to the player captain.",
});
enemy("confessor", "Bellless Confessor", 2, 5, "rites", {
  text: "Weakens the opposing allied unit by 1 attack while alive.",
});
enemy("flesh_stitcher", "Flesh Stitcher", 1, 5, "flesh", {
  text: "Heals a wounded enemy for 2 each enemy turn.",
});
enemy("reliquary_keeper", "Reliquary Keeper", 2, 5, "rites", {
  text: "Gains +1 attack whenever another enemy dies.",
});
enemy("hollow_novice", "Hollow Novice", 1, 3, "vow", {
  text: "Ritual: sacrifices itself every third enemy turn to grant another enemy +2 attack.",
});
enemy("silent_executioner", "Silent Executioner", 4, 5, "flesh", {
  text: "Deals +2 damage to wounded units.",
});
const ENCOUNTERS = [
  [
    {
      name: "Roadside Cutpurses",
      hp: 19,
      plan: [["cutpurse"], ["slinger"], ["cutpurse", "cutpurse"]],
      rule: "Quick, fragile raiders. Their third wave brings two cutpurses.",
      kind: "raiders",
    },
    {
      name: "The False Tollhouse",
      hp: 22,
      plan: [["tollguard"], ["slinger"], ["cutpurse"]],
      rule: "Tollhouse Guards shelter their commander and slingers.",
      kind: "toll",
    },
    {
      name: "Caravan Looters",
      hp: 20,
      plan: [["slinger"], ["marauder"], ["cutpurse"]],
      rule: "Looters have dangerous attackers but little protection.",
      kind: "looters",
    },
  ],
  [
    {
      name: "The Ashen Deserters",
      hp: 27,
      plan: [["warhound"], ["asharcher"], ["ashpike"]],
      rule: "Their mixed company combines fast damage with reinforced guards.",
      kind: "deserters",
    },
    {
      name: "The Hollow Standard",
      hp: 29,
      plan: [["bannerman"], ["warhound"], ["ashpike", "warhound"]],
      rule: "Hollow Bannermen grant every other enemy unit +1 attack.",
      kind: "standard",
    },
    {
      name: "The Burning Rearguard",
      hp: 26,
      plan: [["ashpike"], ["asharcher"], ["warhound"]],
      rule: "Every third enemy turn, burning embers deal 2 damage to your captain.",
      kind: "embers",
    },
  ],
  [
    {
      name: "The Unfinished Choir",
      hp: 33,
      plan: [["choir"], ["penitent"], ["shade"]],
      rule: "Each surviving Chorister heals the enemy captain for 2 before it attacks.",
      kind: "choir",
    },
    {
      name: "Keepers of the Wax",
      hp: 35,
      plan: [["penitent"], ["abomination"], ["choir"]],
      rule: "Heavy guards protect the abbey’s fragile support units.",
      kind: "wax",
    },
    {
      name: "The Breathing Reliquary",
      hp: 31,
      plan: [["shade"], ["choir", "choir"], ["abomination"]],
      rule: "Multiple Choristers can undo damage unless you silence them.",
      kind: "reliquary",
    },
  ],
];
// Distinct wave compositions keep each act recognizable.
ENCOUNTERS[0][0].plan = [["cutpurse", "knife_runner"], ["poacher"], ["road_trapper", "cutpurse"]];
ENCOUNTERS[0][1].plan = [["tollguard"], ["surgeon", "slinger"], ["road_trapper", "cutpurse"]];
ENCOUNTERS[0][2].plan = [["slinger", "poacher"], ["cutthroat_captain"], ["marauder", "knife_runner"]];
ENCOUNTERS[1][0].plan = [["warhound", "war_drummer"], ["asharcher"], ["shieldwall", "sapper"]];
ENCOUNTERS[1][1].plan = [["bannerman", "shieldwall"], ["field_medic"], ["ashen_sergeant", "ashpike"]];
ENCOUNTERS[1][2].plan = [["ashpike", "sapper"], ["arbalest"], ["field_medic", "warhound"]];
ENCOUNTERS[2][0].plan = [["choir", "hollow_novice"], ["confessor"], ["shade", "wax_martyr"]];
ENCOUNTERS[2][1].plan = [
  ["penitent", "wax_martyr"],
  ["flesh_stitcher"],
  ["abomination", "silent_executioner"],
];
ENCOUNTERS[2][2].plan = [
  ["reliquary_keeper", "shade"],
  ["choir", "hollow_novice"],
  ["confessor", "silent_executioner"],
];
const ELITES = [
  {
    name: "The Toll Captain’s Enforcers",
    hp: 28,
    plan: [["tollguard"], ["marauder"], ["slinger", "cutpurse"]],
    rule: "Armoured guards lead increasingly dangerous raiders.",
    kind: "enforcers",
  },
  {
    name: "The Unpaid Company",
    hp: 36,
    plan: [["bannerman"], ["ashpike"], ["asharcher", "warhound"]],
    rule: "Every third enemy turn, surviving enemy units gain +1 attack.",
    kind: "warcry",
  },
  {
    name: "The Bellbound Procession",
    hp: 40,
    plan: [["choir"], ["penitent"], ["abomination", "shade"]],
    rule: "Every third enemy turn, lose 1 health for each living Chorister.",
    kind: "procession",
  },
];
// The original three bosses. Not used for boss fights any more (see TS_BOSSES in
// 09-bosses-monsters.js); still read by a few legacy lists such as the encounter-kind lookup.
const BOSSES = [
  {
    name: "The Toll Captain",
    hp: 30,
    plan: [["tollguard"], ["slinger"], ["marauder", "cutpurse"]],
    rule: "At half health, once: calls a Marauder. Clear a space in your plan for the ambush.",
    kind: "tollboss",
  },
  {
    name: "The Oath Collector",
    hp: 38,
    plan: [["bannerman"], ["ashpike"], ["asharcher"]],
    rule: "Every third enemy turn: drains 2 health from you. At half health, once: calls a War Hound.",
    kind: "collector",
  },
  {
    name: "The Saint Beneath the Bells",
    hp: 44,
    plan: [["choir"], ["penitent"], ["shade", "choir"]],
    rule: "Every third player turn has 1 less energy. At half health, once: calls a Penitent. Kill Choristers to stop its healing.",
    kind: "saint",
  },
];
ELITES[0].plan = [
  ["tollguard", "road_trapper"],
  ["cutthroat_captain", "poacher"],
  ["marauder", "knife_runner"],
];
ELITES[1].plan = [
  ["bannerman", "shieldwall"],
  ["war_drummer", "arbalest"],
  ["ashen_sergeant", "sapper"],
];
ELITES[2].plan = [
  ["choir", "wax_martyr"],
  ["penitent", "reliquary_keeper"],
  ["flesh_stitcher", "silent_executioner"],
];
BOSSES[0].plan = [
  ["tollguard", "surgeon"],
  ["cutthroat_captain", "poacher"],
  ["knife_runner", "road_trapper"],
];
BOSSES[1].plan = [
  ["bannerman", "shieldwall"],
  ["ashen_sergeant", "field_medic"],
  ["arbalest", "sapper"],
];
BOSSES[2].plan = [
  ["choir", "wax_martyr"],
  ["penitent", "confessor"],
  ["reliquary_keeper", "hollow_novice"],
];
// Elite variety pass: each act now has three distinct elite companies rather than one fixed fight.
// All rosters use existing enemy units and the act's established elite combat rule.
const TS_ELITE_VARIANTS = [
  [
    ELITES[0],
    {
      name: "The Blackroad Ambushers",
      hp: 29,
      plan: [
        ["road_trapper", "poacher"],
        ["knife_runner", "slinger"],
        ["cutthroat_captain", "cutpurse"],
      ],
      rule: "Ambushers use traps and ranged pressure. Clear their support before the line collapses.",
      kind: "enforcers",
    },
    {
      name: "The Iron Toll Wardens",
      hp: 33,
      plan: [
        ["tollguard", "surgeon"],
        ["tollguard", "marauder"],
        ["road_trapper", "cutthroat_captain"],
      ],
      rule: "An entrenched toll garrison with guards and a field surgeon. Break its protection to reach the back line.",
      kind: "enforcers",
    },
  ],
  [
    ELITES[1],
    {
      name: "The Ashen Pike Square",
      hp: 39,
      plan: [
        ["shieldwall", "ashpike"],
        ["bannerman", "ashen_sergeant"],
        ["arbalest", "field_medic"],
      ],
      rule: "A fortified company of pikes and shields. Every third enemy turn, surviving enemies gain +1 attack.",
      kind: "warcry",
    },
    {
      name: "The Sappers of Greyfield",
      hp: 37,
      plan: [
        ["sapper", "war_drummer"],
        ["arbalest", "asharcher"],
        ["shieldwall", "ashen_sergeant"],
      ],
      rule: "Engineers and ranged troops punish a slow assault. Every third enemy turn, surviving enemies gain +1 attack.",
      kind: "warcry",
    },
  ],
  [
    ELITES[2],
    {
      name: "The Waxen Choir",
      hp: 43,
      plan: [
        ["choir", "wax_martyr"],
        ["choir", "reliquary_keeper"],
        ["confessor", "hollow_novice"],
      ],
      rule: "Choristers sustain the procession. Every third enemy turn, lose 1 health for each living Chorister.",
      kind: "procession",
    },
    {
      name: "The Procession of Stitched Flesh",
      hp: 45,
      plan: [
        ["flesh_stitcher", "penitent"],
        ["reliquary_keeper", "shade"],
        ["silent_executioner", "choir"],
      ],
      rule: "A procession of stitched horrors. Every third enemy turn, lose 1 health for each living Chorister.",
      kind: "procession",
    },
  ],
];
function chooseEncounter() {
  if (R.active.encounter) return R.active.encounter;
  const e =
    R.active.type === "boss"
      ? BOSSES[R.act]
      : R.active.type === "elite"
        ? TS_ELITE_VARIANTS[R.act][Math.floor(Math.random() * TS_ELITE_VARIANTS[R.act].length)]
        : ENCOUNTERS[R.act][Math.floor(Math.random() * ENCOUNTERS[R.act].length)];
  R.active.encounter = JSON.parse(JSON.stringify(e));
  save();
  return R.active.encounter;
}
function takeFromPiles(pred) {
  for (const pile of [B.pile, B.discard]) {
    const i = pile.findIndex((id) => pred(C[id]));
    if (i >= 0) return pile.splice(i, 1)[0];
  }
  return null;
}
function tutor(pred) {
  if (B.hand.length >= HAND_MAX) {
    addLog("Hand full (" + HAND_MAX + " cards): play or cycle a card before searching.");
    return false;
  }
  const id = takeFromPiles(pred);
  if (id) {
    B.hand.push(id);
    addLog("Found " + C[id].name);
    return true;
  }
  return false;
}
const HAND_MAX = 7; // hand limit
const HAND_KEEP = 2; // cards you may keep at the end of your turn
function draw(n) {
  let got = 0;
  while (n-- > 0) {
    if (B.hand.length >= HAND_MAX) {
      addLog("Hand full (" + HAND_MAX + " cards). Play or cycle cards to make room.");
      break;
    }
    if (!B.pile.length) {
      B.pile = shuffle(B.discard);
      B.discard = [];
    }
    if (B.pile.length) {
      B.hand.push(B.pile.pop());
      got++;
    }
  }
  return got;
}
function beginBattle() {
  screen = "battle";
  header();
  closeModal();
  attack = null;
  targeting = null;
  migrateRun();
  const e = chooseEncounter();
  B = {
    hp: R.hp,
    enemy: e.hp,
    enemyMax: e.hp,
    name: e.name,
    encounter: e,
    turn: 0,
    energy: 0,
    armor: 0,
    allies: [],
    foes: [],
    pile: shuffle(R.deck),
    discard: [],
    hand: [],
    log: [],
    sacrifices: 0,
    cycles: 1,
    firstHandler: false,
    charmUsed: false,
    phase: false,
    firstBeast: false,
    firstSoldier: false,
    firstVeteran: false,
  };
  newTurn();
}
function relicNewTurn() {
  B.turn++;
  B.energy = Math.min(6, 3 + (B.warPreparations || 0));
  B.warPreparedThisTurn = false;
  if (B.encounter.kind === "saint" && B.turn % 3 === 0) B.energy--;
  B.cycles = B.turn === 1 ? 1 : 0;
  B.tBuffUsed = false;
  B.tRitualUsed = false;
  B.tSoldierUsed = false;
  B.allies.forEach((u) => {
    u.ready = true;
    if (C[u.id].regen) u.hp = Math.min(u.max, u.hp + C[u.id].regen);
  });
  if (tsOldT("badge") && B.allies.length > 0 && B.allies.length <= 2) tsGrantArmor(3);
  draw(
    (B.turn === 1 ? 5 : 3) +
      (tsOldT("signet") && B.turn === 1 ? 2 : 0) +
      (tsOldT("collar") && B.allies.filter((u) => C[u.id].beast).length >= 2 ? 1 : 0),
  );
  if (R.company === 3 && B.turn === 1 && !B.hand.some((id) => C[id].handler)) {
    const id = takeFromPiles((c) => c.handler);
    if (id) {
      if (B.hand.length >= HAND_MAX) B.pile.push(B.hand.pop());
      B.hand.push(id);
    }
  }
  renderBattle();
}
function relicCycle(i) {
  if (!B || B.cycles <= 0 || !B.hand[i]) return;
  B.cycles--;
  B.discard.push(B.hand.splice(i, 1)[0]);
  targeting = null;
  attack = null;
  draw(1);
  renderBattle();
}
function withdraw(i) {
  if (!B || !B.allies[i]) return;
  if (B.allies[i].rallyLastStand) return toast("This unit is committed to its Last Stand.");
  const u = B.allies.splice(i, 1)[0];
  if (u.id !== "free_recruit") B.discard.push(u.cardId || u.id);
  addLog(C[u.cardId || u.id].name + " withdraws. Buffs are lost; this is not a death or sacrifice.");
  attack = null;
  targeting = null;
  cleanup();
  if (!checkEnd()) renderBattle();
}
let placingOldGuardEcho = false;

function relicSummon(id) {
  if (B.allies.length >= 6) return false;
  const before = B.allies.length;
  if (!summonBase(id)) return false;
  const u = B.allies[before],
    c = C[id];
  if (tsOldT("pennant") && !B.tSoldierUsed && ["infantry", "archer", "cavalry", "support"].includes(c.role)) {
    B.tSoldierUsed = true;
    u.hp++;
    u.max++;
  }
  if (tsOldT("boots") && !B.firstSoldier && ["infantry", "archer", "cavalry", "support"].includes(c.role)) {
    B.firstSoldier = true;
    u.ready = true;
  }
  if (tsOldT("tag") && c.beast && !B.firstBeast) {
    B.firstBeast = true;
    u.hp += 3;
    u.max += 3;
  }
  if (tsOldT("oathring") && c.role === "veteran" && !B.firstVeteran) {
    B.firstVeteran = true;
    u.hp += 3;
    u.max += 3;
  }
  if (tsOldT("gloves") && c.handler && !B.firstHandler) {
    B.firstHandler = true;
    draw(1);
  }
  const deployedCard = C[u.cardId || id];
  if (deployedCard.entry === "draw") draw(deployedCard.deployDraw ?? 1);
  if (deployedCard.entry === "oldGuard" && !placingOldGuardEcho) deployOldGuardAdjacent(u);
  if (deployedCard.entry === "bloodedHunt") {
    B.bloodedHuntQueue ??= [];
    B.bloodedHuntQueue.push(u.uid);
  }
  if (deployedCard.entry === "soldierRally" || (deployedCard.entry === "oldGuard" && !placingOldGuardEcho))
    B.allies
      .filter((x) => x !== u && ["infantry", "archer", "cavalry", "support"].includes(C[x.id].role))
      .forEach((x) => x.atk++);
  if (c.entry === "recruits") {
    summon("recruit");
    summon("recruit");
  }
  if (c.entry === "followers") {
    summon("follower");
    summon("follower");
  }
  if (c.entry === "wolf") summon("wolf");
  if (c.entry === "siphon") {
    B.enemy -= 3;
    B.hp = Math.min(R.max, B.hp + 3);
  }
  if (c.entry === "heal") B.hp = Math.min(R.max, B.hp + 4);
  // Last of the Old Guard gains its 5 Armor in the unit-armor section (it no longer also armors another ally).
  if (c.entry === "ready") u.ready = true;
  if (c.entry === "findbeast") tutor((x) => x.beast);
  return true;
}

function relicEffective(u, foe = false) {
  if (foe) return enemyAttack(u);
  return effectiveBase(u, false);
}
function deployOldGuardAdjacent(unit) {
  placingOldGuardEcho = true;
  try {
    for (const slot of [unit.slot - 1, unit.slot + 1]) {
      if (slot < 0 || slot >= 6 || B.allies.some((ally) => ally.slot === slot)) continue;
      tsRequestedSlot = slot;
      summon(unit.cardId);
    }
  } finally {
    tsRequestedSlot = null;
    placingOldGuardEcho = false;
  }
}
function enemyAttack(u) {
  return u.atk + B.foes.filter((x) => x !== u && C[x.id].enemyAura).length;
}
function unitGuard(u) {
  return u.guard || C[u.cardId || u.id].guard;
}

function pay(i) {
  const id = B.hand[i];
  const result = payBase(i);
  if (C[id].exhaust) {
    const at = B.discard.lastIndexOf(id);
    if (at >= 0) B.discard.splice(at, 1);
  }
  return result;
}
function relicAfterRitual() {
  if (tsOldT("candle") && !B.tRitualUsed) {
    B.tRitualUsed = true;
    draw(1);
  }
}
function spend(i) {
  const id = pay(i);
  return C[id];
}
function relicBuff(u, c) {
  let a = c.power || 0,
    h = c.health || 0;
  if (c.effect === "command") {
    a = 1;
    u.ready = true;
  }
  if (c.effect === "bond") {
    a = 1;
    h = 3;
  }
  if (tsOldT("whetstone") && !B.tBuffUsed) {
    B.tBuffUsed = true;
    a++;
  }
  u.atk += a;
  u.hp += h;
  u.max += h;
  if (c.ready) u.ready = true;
  if (c.giveGuard) u.guard = true;
  if (c.afterDraw) draw(c.afterDraw);
}
function unitSneaks(u) {
  return u?.sneakTurn === B?.turn && Number.isInteger(B?.turn);
}
function isAllyEffect(c) {
  return [
    "buff",
    "sacrifice",
    "nova",
    "command",
    "bond",
    "tend",
    "fielddressing",
    "lastRations",
    "rallyLastStand",
    "ashenSalve",
    "breakthrough",
    "duelingStrike",
    "secretBase",
    "holdTogether",
  ].includes(c.effect);
}
function chooseNeutralPair(unit, side, apply) {
  if (!unit || unit.hp <= 0) return toast("Choose a living unit.");
  const first = side.find((target) => target.uid === targeting.firstUid && target.hp > 0);
  if (!first || first === unit) {
    targeting.firstUid = first === unit ? null : unit.uid;
    return renderBattle();
  }
  spend(targeting.i);
  targeting = null;
  apply([first, unit]);
  afterRitual();
  cleanup();
  if (!checkEnd()) renderBattle();
}
function isEnemyEffect(c) {
  return ["damage", "drain", "duel", "targetShot", "decisiveStrike", "wideSwing"].includes(c.effect);
}
function harmAll(d, commander = true) {
  if (commander) B.enemy -= d;
  B.foes.forEach((u) => tsDamageUnit(u, d));
}
function play(i) {
  if (!B || !B.hand[i]) return;
  const c = C[B.hand[i]];
  if (battleCardCost(B.hand[i]) > B.energy) return toast("Not enough energy.");
  if (c.type === "unit") {
    if (B.allies.length >= 6)
      return toast("Your battlefield is full. Use Withdraw below a unit to make space.");
    tsDeployChoice = tsDeployChoice === i ? null : i;
    attack = null;
    targeting = null;
    renderBattle();
    return;
  }
  if (["reinforce", "followers"].includes(c.effect) && B.allies.length > 4)
    return toast("Two open spaces are needed. Withdraw a unit to make room.");
  if (["command", "bond"].includes(c.effect) && !B.allies.some((u) => C[u.id].handler))
    return toast(
      "A living handler is needed. Cycle cards, or use Tracking or Handler’s Whistle to find one.",
    );
  if (c.effect === "wideSwing" && B.foes.filter((unit) => unit.hp > 0).length < 2)
    return toast("You need two enemy units.");
  if (c.effect === "holdTogether" && B.allies.filter((unit) => unit.hp > 0).length < 2)
    return toast("You need two allied units.");
  if (
    ["duelingStrike", "targetShot", "decisiveStrike"].includes(c.effect) &&
    !B.foes.some((enemy) => enemy.hp > 0)
  )
    return toast("You need an enemy unit.");
  if (isAllyEffect(c) || isEnemyEffect(c)) {
    if (isAllyEffect(c) && !B.allies.length) return toast("Deploy an ally first.");
    if (["command", "bond"].includes(c.effect) && !B.allies.some((u) => C[u.id].beast))
      return toast("Deploy a beast first.");
    if (c.effect === "duel" && !B.allies.length) return toast("Deploy a fighter before issuing a challenge.");
    targeting = { i };
    attack = null;
    renderBattle();
    return;
  }
  spend(i);
  const e = c.effect;
  if (e === "heal") B.hp = Math.min(R.max, B.hp + (c.amount ?? 5));
  if (e === "rations") B.hp = Math.min(R.max, B.hp + 3);
  if (e === "armor") tsGrantArmor(6);
  if (e === "supplies") draw(c.drawCount ?? 2);
  if (e === "recon") draw(c.amount ?? 3);
  if (e === "draw") {
    B.hp -= 2;
    draw(3);
  }
  if (e === "bloodprice") {
    B.hp -= 3;
    draw(2);
    B.energy++;
  }
  if (e === "rally" || e === "rallyTogether")
    B.allies
      .filter((u) => u.hp > 0)
      .forEach((u) => {
        u.atk++;
        if (e === "rallyTogether") {
          u.hp++;
          u.max++;
        }
      });
  if (e === "reinforce") {
    summon("recruit");
    summon("recruit");
  }
  if (e === "followers") {
    summon("follower");
    summon("follower");
  }
  if (e === "mobilise") {
    let n = Math.min(
      3,
      new Set(
        B.allies
          .filter((x) => ["infantry", "archer", "cavalry", "support"].includes(C[x.id].role))
          .map((x) => C[x.id].role),
      ).size,
    );
    while (n-- > 0) summon("recruit");
  }
  if (e === "murrowOutpost") {
    for (const u of B.allies) {
      if (u.hp <= 0) continue;
      u.max += 3;
      u.hp += 3;
    }
    draw(2);
  }
  if (["laststand", "feralchant"].includes(e)) {
    B.allies
      .filter((u) => e === "laststand" || C[u.id].beast)
      .forEach((u) => {
        u.atk++;
        u.hp += 2;
        u.max += 2;
      });
    if (e === "laststand") draw(1);
  }
  if (e === "surpriseAttack") {
    for (const foe of B.foes) if (foe.hp > 0) tsDamageUnit(foe, 2);
    for (const foe of B.foes) if (foe.hp > 0) foe.maraVulnerable = true;
  }
  if (["aoe", "volley"].includes(e)) {
    harmAll(
      (e === "aoe" ? 2 : 3) + (Number.isFinite(Number(B.ritualBonus)) ? Number(B.ritualBonus) : 0),
      e === "aoe",
    );
    B.ritualBonus = 0;
  }
  if (e === "return") {
    for (let j = B.discard.length - 1; j >= 0; j--)
      if (C[B.discard[j]].type === "unit" && B.allies.length < 6) {
        summon(B.discard.splice(j, 1)[0]);
        break;
      }
  }
  if (e === "findhandler") {
    if (!tutor((x) => x.handler)) draw(1);
  }
  if (e === "tracking") {
    tutor((x) => x.beast);
    tutor((x) => x.handler);
  }
  if (e === "findveteran") {
    tutor((x) => x.role === "veteran");
    draw(1);
  }
  if (e === "beastcall") {
    for (let n = 0; n < 2 && B.allies.length < 6; n++) {
      const id = takeFromPiles((x) => x.beast);
      if (id) summon(id);
    }
  }
  if (e === "fillHand") draw(Math.max(0, 6 - B.hand.length));
  if (e === "rethink") {
    B.discard.push(...B.hand);
    B.hand = [];
    draw(4);
  }
  addLog("Played " + c.name);
  afterRitual();
  cleanup();
  if (!checkEnd()) renderBattle();
}

function relicSacrifice(u) {
  sacrificeBase(u);
  if (tsOldT("bowl")) tsGrantArmor(3);
  if (tsOldT("chain") && B.sacrifices % 3 === 0) B.hp = Math.min(R.max, B.hp + 5);
}
function allyTarget(i) {
  if (!B || !B.allies[i]) return;
  const u = B.allies[i];
  if (targeting) {
    const c = C[B.hand[targeting.i]];
    if (!isAllyEffect(c)) return toast("Choose an enemy.");
    if (c.effect === "holdTogether")
      return chooseNeutralPair(u, B.allies, (targets) =>
        targets.forEach((target) => tsGrantArmor(2, target)),
      );
    if (["command", "bond"].includes(c.effect) && !C[u.id].beast) return toast("Choose a beast.");
    if (c.effect === "duelingStrike" && !B.foes.some((enemy) => enemy.hp > 0))
      return toast("Dueling Strike needs an enemy unit.");
    spend(targeting.i);
    targeting = null;
    if (["sacrifice", "nova"].includes(c.effect)) {
      sacrifice(u);
      if (c.effect === "sacrifice" && B) B.energy += 2; // Blood Offering: "Gain 2 energy"
      if (c.effect === "nova") {
        harmAll(4 + (Number.isFinite(Number(B.ritualBonus)) ? Number(B.ritualBonus) : 0));
        B.ritualBonus = 0;
      }
    } else if (c.effect === "tend") {
      u.hp = u.max;
      draw(1);
    } else if (c.effect === "fielddressing") {
      if (c.healAdjacent) {
        for (const ally of B.allies) {
          if (ally.hp > 0 && Math.abs(ally.slot - u.slot) <= 1)
            ally.hp = Math.min(ally.max, ally.hp + c.amount);
        }
      } else {
        const wounded = u.hp < u.max;
        u.hp = Math.min(u.max, u.hp + c.amount);
        if (wounded && c.readyIfWounded) u.ready = true;
      }
    } else if (c.effect === "rallyLastStand") {
      u.atk += 3;
      u.rallyLastStand = true;
    } else if (c.effect === "lastRations") {
      u.atk += u.atk - (u.tsTempAttack || 0);
      u.hp = 1;
    } else if (c.effect === "ashenSalve") {
      u.hunt = true;
      u.devour = Math.max(u.devour || 0, 2);
    } else {
      buffUnit(u, c);
      if (c.effect === "breakthrough") u.sneakTurn = B.turn;
      if (c.effect === "secretBase") {
        for (const ally of B.allies) if (ally.hp > 0) ally.atk += 2;
        u.sneakTurn = B.turn;
        draw(1);
      }
      if (c.effect === "duelingStrike") B.duelingStrikeTarget = u.uid;
    }
    afterRitual();
    cleanup();
    if (!checkEnd()) renderBattle();
    return;
  }
  if (!u.ready) return toast("This unit can attack next turn. You may withdraw it now.");
  attack = attack === i ? null : i;
  renderBattle();
}
function enemyTarget(i) {
  if (!B) return;
  if (targeting) {
    const c = C[B.hand[targeting.i]];
    if (!isEnemyEffect(c)) return toast("Choose an allied unit.");
    if (["targetShot", "decisiveStrike", "wideSwing"].includes(c.effect) && (i < 0 || !(B.foes[i]?.hp > 0)))
      return toast("Choose an enemy unit.");
    if (c.effect === "wideSwing")
      return chooseNeutralPair(B.foes[i], B.foes, (targets) =>
        targets.forEach((target) => tsDamageUnit(target, 4)),
      );
    if (c.effect === "decisiveStrike") {
      const unit = B.foes[i];
      spend(targeting.i);
      targeting = null;
      tsDamageUnit(unit, 4);
      if (unit.hp > 0) unit.maraVulnerable = true;
      afterRitual();
      cleanup();
      if (!checkEnd()) renderBattle();
      return;
    }
    if (i >= 0 && !B.foes[i]) return;
    let dmg =
      (c.effect === "targetShot"
        ? (c.amount ?? 6)
        : c.effect === "duel"
          ? 2 * Math.max(...B.allies.map((u) => effectiveAttack(u)))
          : 4) + (Number.isFinite(Number(B.ritualBonus)) ? Number(B.ritualBonus) : 0);
    // hold on to the target: casting can trigger effects that kill it or reorder the foes
    const tgt = i < 0 ? null : B.foes[i];
    spend(targeting.i);
    targeting = null;
    B.ritualBonus = 0;
    const dealt = i < 0 ? Math.min(dmg, B.enemy) : tgt && tgt.hp > 0 ? Math.min(dmg, tgt.hp) : 0;
    if (i < 0) B.enemy -= dmg;
    else if (tgt && tgt.hp > 0) tsDamageUnit(tgt, dmg);
    if (c.effect === "drain") B.hp = Math.min(R.max, B.hp + dealt);
    afterRitual();
    cleanup();
    if (!checkEnd()) renderBattle();
    return;
  }
  if (attack === null) return toast("Select a ready ally first.");
  const u = B.allies[attack];
  if (!u || !u.ready) return;
  if (!unitSneaks(u) && B.foes.some(unitGuard) && (i < 0 || !unitGuard(B.foes[i])))
    return toast("Defeat the enemy Guard first.");
  const a = effectiveAttack(u);
  if (i < 0) B.enemy -= a;
  else if (B.foes[i]) {
    const foe = B.foes[i];
    hitAllyFromEnemy(foe, u, enemyAttack(foe));
    hitEnemyWithDevour(u, foe, a);
  }
  u.ready = false;
  attack = null;
  cleanup();
  tone();
  if (!checkEnd()) renderBattle();
}
function relicCleanup() {
  const dead = B.allies.filter((u) => u.hp <= 0);
  dead.forEach((u) => {
    if (u.id !== "free_recruit") B.discard.push(u.cardId || u.id);
  });
  B.allies = B.allies.filter((u) => u.hp > 0);
  B.foes = B.foes.filter((u) => u.hp > 0);
  dead.forEach((u) => {
    const death = C[u.cardId || u.id].death;
    if (death === "energy") B.energy++;
    if (death === "draw") draw(1);
    if (death === "martyrRally")
      B.allies.forEach((ally) => {
        ally.atk += 3;
      });
  });
}
function intent() {
  return B.encounter.plan[(B.turn - 1) % B.encounter.plan.length];
}
function specialIntent() {
  const e = B.encounter.kind,
    t = B.turn;
  return e === "embers" && t % 3 === 0
    ? "Embers: deal 2 captain damage."
    : e === "warcry" && t % 3 === 0
      ? "War cry: existing enemies gain +1 attack."
      : e === "collector" && t % 3 === 0
        ? "Drain: steal 2 captain health."
        : e === "procession" && t % 3 === 0
          ? "Procession: lose 1 health per Chorister."
          : e === "saint" && (t + 1) % 3 === 0
            ? "Next player turn: 1 less energy."
            : "No additional action.";
}
var endTurn; // implemented in ts-enemy-formation-ai (extended by later sections)
function checkEnd() {
  if (B.tsBoss?.id === "abbess" && B.tsBoss.eraseKills >= 6) {
    finishRun(false);
    return true;
  }
  if (B.hp <= 0) {
    if (tsOldT("charm") && !B.charmUsed) {
      B.hp = 1;
      B.charmUsed = true;
      addLog("The Gate Charm breaks your fall. You survive at 1 health.");
    } else {
      finishRun(false);
      return true;
    }
  }
  if (B.enemy <= 0 || (B.tsBoss?.id === "abbess" && B.tsBoss.transformed && !abbessFinalFormAlive())) {
    victory();
    return true;
  }
  if (
    !B.phase &&
    B.enemy <= B.enemyMax / 2 &&
    ["tollboss", "collector", "saint"].includes(B.encounter.kind)
  ) {
    B.phase = true;
    const id = { tollboss: "marauder", collector: "warhound", saint: "penitent" }[B.encounter.kind];
    if (B.foes.length < 6) B.foes.push(unit(id));
    addLog("At half health, " + B.name + " calls " + C[id].name + ".");
  }
  return false;
}
function loreCardBase(id, extra = "", u = null) {
  const c = C[id],
    guard = !!(u ? unitGuard(u) : c.guard);
  const typeLabel = c.enemy
    ? "Enemy"
    : c.type === "unit"
      ? [c.role === "guard" ? "unit" : c.role, c.subtype].filter(Boolean).join(" · ")
      : "Tactic";
  const badges = tsKeywordBadges({ ...c, guard });
  const description = tsCardDescription({ ...c, guard }, id);
  return `<div class="card ${extra} ${c.rare ? "rare-card" : ""}"><span class="cost">${c.cost}</span><h3>${c.name}</h3><img class="${id === "veska_thorn" ? "veska-face-framing" : ""}" src="${CARD_ART[id] || EMBEDDED_ASSETS[c.img]}" alt=""><div class="type">${typeLabel}${tsRarityText(c)}</div>${tsCardInfo(c, badges, description)}<div class="power">${c.type === "unit" ? `⚔ ${u ? effectiveAttack(u, extra.includes("enemy-card")) : c.atk} · ♥ ${u ? u.hp + "/" + u.max : unitMaxHealth(id)}` : "✣"}</div></div>`;
}
function formationSlots(units, allied) {
  if (allied) {
    const taken = new Set(units.map((u) => u.slot).filter(Number.isInteger));
    units.forEach((u) => {
      if (!Number.isInteger(u.slot)) {
        for (let j = 0; j < 6; j++)
          if (!taken.has(j)) {
            u.slot = j;
            taken.add(j);
            break;
          }
      }
    });
  }
  return Array.from({ length: 6 }, (_, i) => {
    const u = allied ? units.find((x) => x.slot === i) : units.find((x) => x.slot === i);
    const unitIndex = units.indexOf(u);
    const pairSelected = u && targeting?.firstUid === u.uid;
    const charge = allied && wingChargeAt(i);
    const move = allied && B.commanderRedeploy?.uid != null;
    const relief =
      allied && B.reliefOrders?.[0]?.target != null && reliefDestinations(reliefOrder()).includes(i);
    const volley = !allied && B.fieldVolley;
    const vulnerableField = !allied && B.crossroadsFields?.includes(i);
    const volleyButton = volley
      ? `<button class="wing-field-target" onclick="chooseVolleyField(${i})" aria-pressed="${volley.fields?.includes(i) || volley.first === i}">${volley.fields?.includes(i) || volley.first === i ? "Selected" : "Target"} field ${i + 1}</button>`
      : "";
    if (!u)
      return `<div class="formation-slot vacant ${move || (allied && tsDeployChoice !== null) ? "ts-deploy-open" : ""}" ${move ? `role="button" tabindex="0" onclick="commanderRedeployTo(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();commanderRedeployTo(${i})}"` : allied && tsDeployChoice !== null ? `role="button" tabindex="0" onclick="tsSelectDeployment(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();tsSelectDeployment(${i})}"` : ""} aria-label="Empty ${allied ? "friendly" : "enemy"} deployment slot ${i + 1}"><span>✣</span><small>${i + 1}</small>${charge ? '<span class="wing-field-effect">Charge on entry</span>' : ""}${vulnerableField ? '<span class="wing-field-effect neutral-exposed-field">Vulnerable ×2</span>' : ""}${volleyButton}${relief ? `<button class="wing-field-target" onclick="relocateForRelief(${i})">Move here</button>` : ""}</div>`;
    return allied
      ? `<div class="battle-unit formation-slot occupied"><button class="unit-button" aria-label="Select ${C[u.cardId || u.id].name}" onclick="allyTarget(${unitIndex})">${card(u.cardId || u.id, (u.ready ? "playable" : "exhausted") + (attack === unitIndex || pairSelected ? " chosen" : ""), u)}</button>${unitSneaks(u) ? '<span class="wing-field-effect ts-keyword-sneak" title="Ignores Guard this turn">Sneak</span>' : ""}${u.hunt ? '<span class="wing-field-effect neutral-hunt" title="Attacks automatically when you end your turn: lowest-Health enemy unit, or the enemy captain if none remain">Hunt' + (u.devour ? " · Devour (" + u.devour + ")" : "") + "</span>" : ""}${canOrderHeartMove(u) ? '<div class="heart-unit-actions">' : ""}<button class="withdraw" onclick="withdraw(${unitIndex})" title="Return this unit to the discard pile. Buffs are lost. Does not trigger death effects.">Withdraw</button>${canOrderHeartMove(u) ? `<button class="withdraw" onclick="orderHeartMove(${unitIndex})">Move allies</button></div>` : ""}</div>`
      : `<div class="formation-slot occupied${u.striderVulnerable || u.maraVulnerable || vulnerableField ? " wing-vulnerable" : ""}"><button class="unit-button" aria-label="Target ${C[u.cardId || u.id].name}" onclick="enemyTarget(${unitIndex})">${card(u.id, "enemy-card" + (pairSelected ? " chosen" : ""), u)}</button>${u.striderVulnerable || u.maraVulnerable || vulnerableField ? '<span class="wing-field-effect" title="' + (u.striderVulnerable ? "Takes double damage for the battle" : "Takes double damage until the end of your turn") + '">Vulnerable ×2</span>' : ""}${volleyButton}</div>`;
  }).join("");
}
function relicRender() {
  if (!B) return;
  header();
  document.body.dataset.act = R.act;
  const selection = targeting ? C[B.hand[targeting.i]] : null;
  $("#app").innerHTML =
    `<section class="battle act-battle ts-act-${R.act + 1}"><div class="battle-head"><div><small>${ACTS[R.act].name} · TURN ${B.turn}</small><h2>${B.name}</h2></div><button onclick="abandon()">Abandon run</button></div><div class="enemy-plan"><div class="portrait">${enemyCommanderHTML()}</div></div><div class="battle-field-label enemy-formation-label"><span>ENEMY FORMATION${B.archerShots && B.foes.some((u) => u.hp > 0) ? " · " + archerDeployPrompt() : B.fieldVolley ? (baseCardId(B.fieldVolley.id) === "ts_crossroads" ? " · Crossroads: choose the center field" : " · Volley: choose " + ((C[B.fieldVolley.id].effect === "rainshower" ? 3 : 2) - (B.fieldVolley.fields?.length || 0)) + " more field(s)") : ""}</span><strong>${B.foes.length} / 6</strong></div><div class="board formation-board enemy-formation">${formationSlots(B.foes, false)}</div><div class="battle-field-label allied-formation-label"><span>YOUR FORMATION</span><strong>${B.allies.length} / 6</strong></div><div class="board formation-board allied-formation">${formationSlots(B.allies, true)}</div><div class="battlebar"><div><strong>♥ ${B.hp}/${R.max} · ✣ ${B.energy} / ${Math.min(6, 3 + (B.warPreparations || 0))} energy</strong><p class="hint">${tsDeployChoice !== null && B.hand[tsDeployChoice] ? "Choose an empty highlighted slot for " + C[B.hand[tsDeployChoice]].name + "." : selection ? (selection.effect === "wideSwing" || selection.effect === "holdTogether" ? "Choose " + (targeting.firstUid != null ? "a second" : "the first") + " " + (isAllyEffect(selection) ? "allied" : "enemy") + " unit." : "Choose " + (isAllyEffect(selection) ? "an allied unit" : "an enemy target") + ".") : attack !== null ? "Choose an enemy. Guards protect other targets." : "Draw 3 cards each turn. At the end of your turn, keep up to 2 cards; the rest are discarded."}</p><small>${CO[R.company].caps[R.captain][0]} · ${CO[R.company].caps[R.captain][1]}</small></div><div class="battle-actions"><button onclick="showTrinkets()">◇ ${R.trinkets.length} trinket${R.trinkets.length === 1 ? "" : "s"}</button>${tsDeployChoice !== null ? '<button onclick="tsCancelDeployment()">Cancel deployment</button>' : selection || attack !== null ? '<button onclick="cancelTarget()">Cancel</button>' : '<button class="ts-cancel-placeholder" disabled aria-hidden="true" tabindex="-1">Cancel</button>'}<button class="primary" onclick="endTurn()">End Turn →</button></div></div><div class="hand${B.hand.length >= 6 ? " ts-six-card-hand" : ""}">${B.hand.map((id, i) => `<div class="hand-card"><button class="unit-button" onclick="play(${i})">${battleHandCard(id, i)}</button><button class="cycle" onclick="cycleCard(${i})" ${B.cycles <= 0 ? "disabled" : ""}>Cycle · ${B.cycles} left</button></div>`).join("")}<div class="war-preparations-control"><div class="war-preparations-heading">WAR PREPARATIONS</div><button type="button" class="war-preparations-button" onclick="tsWarPrepare()" ${B.warPreparedThisTurn || (B.warPreparations || 0) >= 3 || B.energy < 2 ? "disabled" : ""}><span class="war-preparations-icon">⚡</span><span>Increase max energy <strong>+1</strong></span><small>Costs 2 energy · next turn</small></button><div class="war-preparations-status">⚡ ${B.energy} / ${Math.min(6, 3 + (B.warPreparations || 0))} energy available ${B.warPreparedThisTurn ? "· Prepared this turn" : ""}</div><div class="war-preparations-deck">Deck ${B.pile.length} · Discard ${B.discard.length}</div></div></div><div class="combatlog">${B.log.slice(0, 5).join("<br>")}</div><p class="hint">Draw ${B.pile.length} · Discard ${B.discard.length} · Free cycle on turn 1. Keep up to 2 cards at the end of each turn. Units and equipment reset after battle.</p></section>`;
}
function cardChoices(rare = false) {
  let pool = REWARDS[R.company].filter((id) => (!rare || C[id].rare) && !tsNamedOwned(id));
  if (!rare)
    pool = pool
      .filter((id) => (C[id].rare ? Math.random() < 0.18 : C[id].uncommon ? Math.random() < 0.6 : true))
      .concat(["mend", "brace", "strike", "supplies", "rethink", "recon", "fielddressing", "rations"]);
  return shuffle([...new Set(pool.filter((id) => !tsNamedOwned(id)))]).slice(0, 3);
}
function victory() {
  const boss = R.active.type === "boss",
    elite = R.active.type === "elite",
    gold = (boss ? 40 : elite ? 35 : 16) + (tsOldT("paybook") ? 6 : 0) + (tsOldT("blackcoin") ? 10 : 0);
  R.hp = Math.max(1, B.hp - (tsOldT("blackcoin") ? 2 : 0));
  R.gold += gold;
  R.wins++;
  if (tsOldT("blackcoin")) R.journal.push("The Black Coin claims 2 health (minimum 1) for 10 extra gold.");
  R.journal.push("Defeated " + B.name + ". Earned " + gold + " gold.");
  B = null;
  attack = null;
  targeting = null;
  if (boss && R.act === 2) {
    R.active = null;
    R.finalPending = true;
    save();
    return finalChoice();
  }
  R.reward = {
    ids: cardChoices(elite || boss),
    boss,
    elite,
    gold,
    stage: "card",
    trinkets: boss || elite ? trinketChoices(3, true) : [],
  };
  save();
  rewards();
}
function rewards() {
  screen = "reward";
  header();
  const rw = R.reward;
  const relic = rw.stage === "trinket";
  $("#app").innerHTML =
    `<section class="selection"><small>${rw.elite ? "ELITE VICTORY" : rw.boss ? "ACT FINALE COMPLETE" : "VICTORY"} · ${rw.gold || "Your"} GOLD COLLECTED</small><h1>${relic ? "Claim a trinket." : rw.elite || rw.boss ? "Choose a rare card." : "Strengthen your company."}</h1><p>${relic ? "Choose one passive effect for the rest of this run. At least one rare trinket is offered while an eligible unowned rare remains." : rw.elite || rw.boss ? "Every card below is rare. A trinket choice follows, even if you skip the card." : "Choose one card, or skip to keep your deck lean."}</p>${relic ? `<div class="trinket-grid">${rw.trinkets.map((id) => `<button type="button" class="trinket-choice" onpointerdown="tsRewardPointer(event,'trinket','${id}')" onclick="tsRewardClick(event,'trinket','${id}')">${trinketCard(id)}</button>`).join("")}</div>` : `<div class="grid">${rw.ids.map((id) => `<button type="button" class="unit-button" onpointerdown="tsRewardPointer(event,'card','${id}')" onclick="tsRewardClick(event,'card','${id}')">${card(id, "reward")}</button>`).join("")}</div>`}<div class="actions"><button onclick="${relic ? "chooseTrinket(null)" : "chooseReward(null)"}">${relic ? "Skip trinket" : "Skip card"} →</button></div></section>`;
}
function finishReward() {
  const boss = R.reward.boss;
  R.reward = null;
  if (boss) {
    R.act++;
    R.hp = Math.min(R.max, R.hp + 10);
    R.row = -1;
    R.lane = 1;
    R.route = makeRoute(R.act);
    R.active = null;
    save();
    actIntro();
  } else completeStop();
}
function chooseReward(id) {
  if (!R.reward || R.reward.stage === "trinket" || (id && !R.reward.ids.includes(id))) return;
  if (id) {
    if (tsNamedOwned(id)) return toast("This named mercenary has already joined your company.");
    R.deck.push(id);
    tsNamedMark(id);
    discover(id);
  }
  if (R.reward.trinkets?.length) {
    R.reward.stage = "trinket";
    save();
    rewards();
  } else finishReward();
}
function chooseTrinket(id) {
  if (!R.reward || R.reward.stage !== "trinket" || (id && !R.reward.trinkets.includes(id))) return;
  if (id && !hasT(id)) {
    R.trinkets.push(id);
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
  }
  finishReward();
}
function cardPrice(id) {
  return C[id]?.rare ? 28 : C[id]?.uncommon ? 23 : 18;
}
function tsRarityText(c) {
  const r = c.rarity || (c.rare ? "rare" : c.uncommon ? "uncommon" : "");
  return r && r !== "common" && r !== "normal" ? " · " + r.charAt(0).toUpperCase() + r.slice(1) : "";
}
function shopCost(base) {
  return base - (tsOldT("purse") ? 5 : 0);
}
function shop() {
  screen = "stop";
  if (!R.active.stock) {
    R.active.stock = shuffle(
      tsNamedAvailable([...new Set(REWARDS[R.company].concat(["rethink", "recon", "mend", "rations"]))]),
    ).slice(0, 6);
    R.active.relicStock = trinketChoices(2);
    save();
  }
  const stock = R.active.stock;
  $("#app").innerHTML =
    `<section class="road-stop-scene road-stop-merchant act-${R.act + 1}"><div class="selection"><small>TRAVELING MERCHANT · ACT ${R.act + 1}</small><h1>Pay before the next battle.</h1><p>◈ ${R.gold} gold. Cards and trinkets are kept for this run.</p><div class="grid">${stock.map((id) => `<div>${card(id)}<button onclick="buy('${id}')" ${R.gold < shopCost(cardPrice(id)) ? "disabled" : ""}>Buy · ${shopCost(cardPrice(id))} gold</button></div>`).join("")}</div><h2>Trinkets</h2><div class="trinket-grid">${
      R.active.relicStock
        .filter((id) => !hasT(id))
        .map(
          (id) =>
            `<div>${trinketCard(id)}<button onclick="buyTrinket('${id}')" ${R.gold < shopCost(45) ? "disabled" : ""}>Buy · ${shopCost(45)} gold</button></div>`,
        )
        .join("") || "<p>No trinkets left in stock.</p>"
    }</div><div class="actions"><button class="primary" onclick="completeStop()">Return to the road →</button></div></div></section>`;
}
function buy(id) {
  if (!R.active || R.active.type !== "shop" || !R.active.stock?.includes(id)) return;
  const cost = shopCost(cardPrice(id));
  if (R.gold < cost) return;
  if (tsNamedOwned(id)) return toast("This named mercenary has already joined your company.");
  R.gold -= cost;
  R.deck.push(id);
  tsNamedMark(id);
  discover(id);
  save();
  shop();
}
function buyTrinket(id) {
  if (
    !R.active ||
    R.active.type !== "shop" ||
    !R.active.relicStock?.includes(id) ||
    hasT(id) ||
    R.gold < shopCost(45)
  )
    return;
  R.gold -= shopCost(45);
  R.trinkets.push(id);
  if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
  save();
  shop();
}

function relicHelp() {
  helpBase();
  document
    .querySelector(".dialog")
    ?.insertAdjacentHTML(
      "beforeend",
      '<div class="rule"></div><h3>New: hand flow and rewards</h3><p>Unplayed cards stay in hand. Start with six cards and draw two each later turn, up to six cards. You may cycle one card for free on the first turn of each battle only, using the button below the card.</p><p>Withdraw a unit at any time to free a battlefield slot. It returns to your discard pile and loses its buffs. Withdrawal does not trigger death or sacrifice effects.</p><p>Beastmasters begin with a handler in their opening hand whenever one is in their deck. Tracking and Whistle find handlers later.</p><p>Elites grant 35 gold, a guaranteed rare card choice, and a trinket choice. Act I and II bosses also grant rare cards and trinkets. Trinkets remain active for the current run only.</p>',
    );
}

function loreCodex(tab = "cards") {
  if (tab === "cards") {
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex · Cards</h2><div class="codex-tabs"><button onclick="codex('cards')">Cards</button><button onclick="codex('companies')">Companies & Captains</button><button onclick="codex('world')">World</button><button onclick="codex('trinkets')">Trinkets</button><button onclick="codex('enemies')">Enemies</button></div><p>Discoveries persist between runs. Gold borders identify rare cards.</p><div class="grid">${Object.keys(
        C,
      )
        .filter((id) => id !== "free_recruit" && !C[id].enemy)
        .map((id) => card(id))
        .join("")}</div>`,
      true,
    );
    return;
  }
  if (tab === "trinkets" || tab === "enemies") {
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex · ${tab === "trinkets" ? "Trinkets" : "Enemies"}</h2><button onclick="codex()">Back to cards</button>${
        tab === "trinkets"
          ? '<div class="trinket-grid">' +
            Object.keys(T)
              .map((id) =>
                (M.seenTrinkets || []).includes(id)
                  ? trinketCard(id)
                  : '<article class="trinket-card locked-card"><h3>Undiscovered trinket</h3><p>Defeat elites or visit a quartermaster.</p></article>',
              )
              .join("") +
            "</div>"
          : ENCOUNTERS.map(
              (list, i) =>
                "<h3>" +
                ACTS[i].name +
                "</h3>" +
                list
                  .concat(ELITES[i], BOSSES[i])
                  .map((e) => '<div class="codex-entry"><b>' + e.name + "</b><p>" + e.rule + "</p></div>")
                  .join(""),
            ).join("")
      }`,
      true,
    );
    return;
  }
  codexBase(tab);
  document
    .querySelector(".codex-tabs")
    ?.insertAdjacentHTML(
      "beforeend",
      "<button onclick=\"codex('trinkets')\">Trinkets</button><button onclick=\"codex('enemies')\">Enemies</button>",
    );
}
migrateRun();

document.querySelector("nav").innerHTML =
  '<button onclick="requestMenu()">Main Menu</button><button onclick="showDeck()">Company Deck</button><button onclick="journal()">Journal</button><button onclick="help()">How to Play</button><button id="sound" onclick="toggleSound()">Sound off</button>';
const CARD_ART = {
  ts_moon_hound: "assets/bedffe6c7436.webp",
  feralHarrier: "assets/4657cb0e1b2d.webp",
  wolf: "assets/bedffe6c7436.webp",
  archer: "assets/77e443b9ff37.webp",
  recruit: "assets/4366ed7ae3fd.webp",
  free_recruit: "assets/9fea480fbef9.webp",
  guard: "assets/aa2bab29ef7f.webp",
  follower: "assets/79399b626462.webp",
  standard: "assets/9a7829594bb6.webp",
  duelist: "assets/e56c89eaa2e7.webp",
  veteran: "assets/83c147cf2d54.webp",
  horror: "assets/9297601c6b4a.webp",
  acolyte: "assets/375c43bd2691.webp",
  rider: "assets/1084a799f71d.webp",
  sentinel: "assets/93bc13eba7b7.webp",
  bear: "assets/cfeb2a684fdd.webp",
  strike: "assets/cfb5eb8eaa3e.webp",
  offering: "assets/aeddc2f2c518.webp",
  handler: "assets/29a2029eeb39.webp",
  command: "assets/5faa69c73bf5.webp",
  rite: "assets/afd545c17d63.webp",
  bond: "assets/c7db4ef97f52.webp",
  reinforce: "assets/ec403f821807.webp",
  mend: "assets/4dafc15bb794.webp",
  drain: "assets/63d94935c2ad.webp",
  brace: "assets/1956cfe14ff0.webp",
  raven: "assets/280e6ef8f434.webp",
  supplies: "assets/9065fcfaebea.webp",
  sergeant: "assets/c86817e94c87.webp",
  blight: "assets/5ddf5d4c2942.webp",
  scout: "assets/01ca3d9c73aa.webp",
  bannerknight: "assets/f2ae60436cc3.webp",
  rally: "assets/3a68b59952e5.webp",
  pike: "assets/2870e28e5d02.webp",
  blade: "assets/9e5a12a3ac1f.webp",
  volley: "assets/91c56594c449.webp",
  plate: "assets/44fe0d1546b3.webp",
  mobilise: "assets/6fde9e9a9974.webp",
  gather: "assets/44a24596b836.webp",
  resolve: "assets/86e2c9f542a4.webp",
  orders: "assets/b7e275ea169b.webp",
  nova: "assets/6c1f2247f6f9.webp",
  laststand: "assets/a733f17ad695.webp",
  medic: "assets/b9e5e78302a7.webp",
  bloodprice: "assets/bd21c406345d.webp",
  heretic: "assets/1d91f7bb8466.webp",
  champion: "assets/2aae445001a5.webp",
  warder: "assets/432916afe05f.webp",
  vessel: "assets/9ffefa010407.webp",
  avenger: "assets/05d41ab936e4.webp",
  prophet: "assets/331967c7110a.webp",
  bastion: "assets/61f1d3c7764b.webp",
  apostle: "assets/ad93e86e616b.webp",
  oldbear: "assets/f03976872e07.webp",
  whistle: "assets/d98bddd3373a.webp",
  pup: "assets/f8f30b961545.webp",
  duel: "assets/c0c224117c8f.webp",
  tend: "assets/3394bd250a6b.webp",
  findveteran: "assets/127551c369d9.webp",
  return: "assets/705991bb5a4d.webp",
  tracking: "assets/686725b52eaf.webp",
  feralchant: "assets/7adb8519ada9.webp",
  matriarch: "assets/18d74635110b.webp",
  falconer: "assets/b9152200c4ad.webp",
  recon: "assets/d119f4758b32.webp",
  beastcall: "assets/0c8381424add.webp",
  fielddressing: "assets/03f0dcf08402.webp",
  rethink: "assets/4d3e495e893e.webp",
  cutpurse: "assets/cfc5b0d2e7d3.webp",
  slinger: "assets/e17a0572adbe.webp",
  rations: "assets/2e76dda6d857.webp",
  tollguard: "assets/92c513feda1f.webp",
  ashpike: "assets/b91280b7f32f.webp",
  marauder: "assets/026f15d1133e.webp",
  warhound: "assets/7afea92e7462.webp",
  asharcher: "assets/12ecfb073260.webp",
  choir: "assets/c91c5a50b08e.webp",
  abomination: "assets/da28a13d17c4.webp",
  penitent: "assets/57b9d0ff8589.webp",
  bannerman: "assets/12367803ddaa.webp",
  shade: "assets/989439d9b1f9.webp",
};
const CAPTAIN_KEYS = [
  ["commander", "recruiter", "drillmaster"],
  ["ritualist", "martyr", "herald"],
  ["veteran", "exile", "undying"],
  ["packleader", "keeper", "wildcaller"],
];
const PORTRAIT_ART = {
  cap_drillmaster: "assets/1f964bdee9a6.webp",
  cap_herald: "assets/ac2e9a6c1d98.webp",
  cap_martyr: "assets/094a087174e1.webp",
  cap_commander: "assets/2f938995bf43.webp",
  cap_ritualist: "assets/0da6ca1ffc92.webp",
  cap_recruiter: "assets/bb7fc512b272.webp",
  cap_veteran: "assets/91532255e4d6.webp",
  cap_wildcaller: "assets/5118ada0fdc7.webp",
  cap_undying: "assets/81fa49937abd.webp",
  cap_exile: "assets/a4c29b08d1e4.webp",
  cap_packleader: "assets/9a9b414953af.webp",
  cap_keeper: "assets/aa01cb154ae1.webp",
  t_pennant: "assets/43cb1446d58c.webp",
  t_paybook: "assets/3a4fdacdf965.webp",
  t_bowl: "assets/4db97bea1dd6.webp",
  t_chain: "assets/15ccd4fbf35e.webp",
  t_candle: "assets/86fd9655b945.webp",
  t_boots: "assets/da2c7a323994.webp",
  t_whetstone: "assets/4eedafa5f2af.webp",
  t_oathring: "assets/70126bbb43e3.webp",
  t_badge: "assets/ce665f26bfc0.webp",
  t_gloves: "assets/6c152742ed99.webp",
  t_collar: "assets/55726dcbb251.webp",
  t_tag: "assets/149ebe99c55d.webp",
  t_purse: "assets/22b37afde990.webp",
  t_signet: "assets/b69466a091f5.webp",
  t_bedroll: "assets/dbcc50b459f2.webp",
  t_charm: "assets/de80d56aadc4.webp",
  t_musterdrum: "assets/3dfdf8a72454.webp",
  t_formation: "assets/8ef3ca1e13b6.webp",
  t_censer: "assets/5909b64ebcb1.webp",
  t_casualty: "assets/99d6d3b4ee24.webp",
  t_duelmedal: "assets/589357eb4a09.webp",
  t_redmirror: "assets/372d632cc31b.webp",
  t_heirloom: "assets/311044230051.webp",
  t_ashglass: "assets/aafc954a12fb.webp",
  t_gravebell: "assets/b8cadd8fe880.webp",
  t_twinfang: "assets/ca611972edc8.webp",
  t_leash: "assets/dbbfa2fc3870.webp",
  t_hourglass: "assets/c9572996ac00.webp",
  t_oakheart: "assets/9b6afb59c022.webp",
  t_mapseal: "assets/35e64fe0cbaa.webp",
  t_emberlantern: "assets/58ba6527aed3.webp",
  t_blackcoin: "assets/a6dc8312650a.webp",
};
// Trinket expansion: build-specific effects, independently tracked each battle/turn.
Object.assign(T, {
  musterdrum: {
    name: "Drum of the Third Rank",
    company: 0,
    rare: true,
    text: "Deploy your third soldier in a turn to gain 1 energy. Once per turn.",
  },
  formation: {
    name: "Clasps of the Three Arms",
    company: 0,
    rare: true,
    text: "At turn start, if three different soldier roles stand, draw a card and grant 2 armor to an ally.",
  },
  casualty: {
    name: "Roll of the Missing",
    company: 0,
    rare: true,
    text: "The first soldier that falls each turn is replaced by a free Reinforcement, if space permits. Withdrawal does not count.",
  },
  censer: {
    name: "Censer of Hungry Prayers",
    company: 1,
    rare: true,
    text: "Your first sacrifice each turn draws 2 cards.",
  },
  ashglass: {
    name: "Hourglass of Red Ash",
    company: 1,
    rare: true,
    text: "Your third tactic each turn deals 3 damage to every enemy, including their captain.",
  },
  redmirror: {
    name: "Mirror of the Next Vessel",
    company: 1,
    rare: true,
    text: "Each sacrifice stores +1 attack and +1 health for the next follower deployed. Stores up to +3/+3; unused power expires after battle.",
  },
  duelmedal: {
    name: "Medal of the Last Duel",
    company: 2,
    rare: true,
    text: "While your only allied unit is a veteran, it deals +2 attack damage.",
  },
  heirloom: {
    name: "The Brothers’ Swordpins",
    company: 2,
    rare: true,
    text: "Once per battle, your first Tempered Blade or Fitted Armour played with two veterans present grants its printed bonuses to a second veteran too.",
  },
  gravebell: {
    name: "The Bell That Waits",
    company: 2,
    rare: true,
    text: "Once per battle, the first veteran defeated by damage survives at 1 health. Sacrifices bypass this protection.",
  },
  twinfang: {
    name: "Fangs of the Running Pack",
    company: 3,
    rare: true,
    text: "The first wolf deployed each turn can attack immediately if another wolf already stands.",
  },
  oakheart: {
    name: "Heartwood of the Old Den",
    company: 3,
    rare: true,
    text: "At turn start, if exactly one beast stands, heal it for 3 and grant it Guard for this battle.",
  },
  leash: {
    name: "The Unspoken Lead",
    company: 3,
    rare: true,
    text: "Your first Sic Them or Strengthen the Bond each turn refunds 1 energy and draws a card.",
  },
  hourglass: {
    name: "The Stolen Moment",
    rare: true,
    text: "Using your one opening-turn card cycle grants 1 energy. Once per battle.",
  },
  mapseal: {
    name: "Compass of the First Step",
    rare: true,
    text: "Begin each battle with 1 additional energy on the first turn.",
  },
  blackcoin: {
    name: "The Employer’s Black Coin",
    rare: true,
    text: "Every victory earns 10 additional gold but costs 2 captain health. This cost cannot reduce you below 1 health.",
  },
  emberlantern: {
    name: "Lantern of Borrowed Embers",
    rare: true,
    text: "The first enemy unit defeated each turn draws a card and grants 2 armor to an ally.",
  },
});
const RELIC_LORE = {
  pennant: "A wing can be patched. A company must keep moving.",
  paybook: "Every name is worth something to the quartermaster.",
  boots: "The road yields to those who step first.",
  bowl: "Polished by hands that never returned.",
  candle: "It burns brighter when no one is watching.",
  chain: "No faithful soul need leave alone.",
  whetstone: "A patient edge outlasts a proud sword.",
  badge: "The army broke before the pin did.",
  oathring: "Its owner has forgotten the words, but not the promise.",
  tag: "A mark of trust, carved rather than spoken.",
  collar: "The pack recognises what the eye cannot.",
  gloves: "The deepest scars were earned in kindness.",
  bedroll: "One night without rain can change a campaign.",
  signet: "A familiar mark at an unfamiliar gate.",
  purse: "The weights are honest. Their owner need not be.",
  charm: "Every gate has a moment between closing and closed.",
  musterdrum: "The third beat belongs to those still arriving.",
  formation: "Spear, bow and hoof: one promise in three parts.",
  casualty: "Beside every missing name, a space for someone new.",
  censer: "The smoke rises only when a prayer is answered.",
  ashglass: "Every third breath leaves a little less of the world.",
  redmirror: "It never shows the face that stands before it.",
  duelmedal: "Awarded to the survivor of a battle no one witnessed.",
  heirloom: "Two brothers. Two blades. One unfinished oath.",
  gravebell: "It will ring when the debt is settled.",
  twinfang: "They were never meant to hunt alone.",
  oakheart: "The forest remembers where its young once slept.",
  leash: "Between hand and fang, a promise needs no word.",
  hourglass: "A stolen second must be spent immediately.",
  mapseal: "The needle points to the first mistake you have yet to make.",
  blackcoin: "The pay is good. That should have been the warning.",
  emberlantern: "Something of the fallen keeps the living warm.",
};
function soldier(c) {
  return ["infantry", "archer", "cavalry", "support"].includes(c.role);
}
function trinketChoices(n = 3, guaranteeRare = false) {
  const pool = shuffle(trinketPool()),
    out = pool.slice(0, n);
  if (guaranteeRare && !out.some((id) => T[id].rare)) {
    const rare = pool.find((id) => T[id].rare);
    if (rare) out[Math.max(0, out.length - 1)] = rare;
  }
  return [...new Set(out)];
}

function newTurn() {
  if (!B) return;
  B.relicSoldiers = 0;
  B.relicCasualty = false;
  B.relicCenser = false;
  B.relicRituals = 0;
  B.relicWolf = false;
  B.relicLead = false;
  B.relicCycle = false;
  B.relicKill = false;
  relicNewTurn();
  if (tsOldT("mapseal") && B.turn === 1) {
    B.energy++;
    addLog("The Compass grants 1 opening energy.");
  }
  if (
    tsOldT("formation") &&
    new Set(B.allies.filter((u) => soldier(C[u.id])).map((u) => C[u.id].role)).size >= 3
  ) {
    draw(1);
    tsGrantArmor(2);
    addLog("Three Arms: draw 1 and grant 2 armor to an ally.");
  }
  const beasts = B.allies.filter((u) => C[u.id].beast);
  if (tsOldT("oakheart") && beasts.length === 1) {
    const u = beasts[0];
    u.hp = Math.min(u.max, u.hp + 3);
    u.guard = true;
    addLog("Heartwood shelters " + C[u.cardId || u.id].name + ".");
  }
  renderBattle();
}

function summon(id) {
  if (!B || B.allies.length >= 6) return false;
  const prior = [...B.allies],
    wolfAlready = prior.some((u) => C[u.id].wolf);
  if (!relicSummon(id)) return false;
  const u = B.allies.find((u) => !prior.includes(u) && u.id === id),
    c = C[id];
  if (!u) return true;
  if (soldier(c)) {
    B.relicSoldiers = (B.relicSoldiers || 0) + 1;
    if (tsOldT("musterdrum") && B.relicSoldiers === 3) {
      B.energy++;
      addLog("Third Rank: gain 1 energy.");
    }
  }
  if (tsOldT("twinfang") && c.wolf && !B.relicWolf) {
    B.relicWolf = true;
    if (wolfAlready) {
      u.ready = true;
      addLog("Running Pack readies " + c.name + ".");
    }
  }
  if (tsOldT("redmirror") && c.role === "follower" && B.mirrorPower) {
    u.atk += B.mirrorPower;
    u.hp += B.mirrorPower;
    u.max += B.mirrorPower;
    addLog("The Mirror grants +" + B.mirrorPower + "/+" + B.mirrorPower + ".");
    B.mirrorPower = 0;
  }
  return true;
}

function effectiveAttack(u, foe = false) {
  let a = relicEffective(u, foe);
  if (!foe && tsOldT("duelmedal") && B.allies.length === 1 && C[u.id].role === "veteran") a += 2;
  return a;
}

function sacrifice(u) {
  u.sacrificed = true;
  relicSacrifice(u);
  if (tsOldT("redmirror")) B.mirrorPower = Math.min(3, (B.mirrorPower || 0) + 1);
  if (tsOldT("censer") && !B.relicCenser) {
    B.relicCenser = true;
    draw(2);
    addLog("Hungry Prayers draws 2 cards.");
  }
}

function cleanup() {
  if (!B) return;
  if (tsOldT("gravebell") && !B.gravebellUsed) {
    const u = B.allies.find((u) => u.hp <= 0 && !u.sacrificed && C[u.id].role === "veteran");
    if (u) {
      u.hp = 1;
      B.gravebellUsed = true;
      addLog("The Bell That Waits preserves " + C[u.cardId || u.id].name + ".");
    }
  }
  const soldierFell = B.allies.some((u) => u.hp <= 0 && soldier(C[u.id])),
    enemyFell = B.foes.some((u) => u.hp <= 0);
  relicCleanup();
  if (tsOldT("casualty") && soldierFell && !B.relicCasualty) {
    B.relicCasualty = true;
    if (B.allies.length < 6) {
      summon("free_recruit");
      addLog("The Roll of the Missing calls a reinforcement.");
    }
  }
  if (tsOldT("emberlantern") && enemyFell && !B.relicKill) {
    B.relicKill = true;
    draw(1);
    tsGrantArmor(2);
    addLog("Borrowed Embers: draw 1 and grant 2 armor to an ally.");
  }
}

function buffUnit(u, c) {
  relicBuff(u, c);
  if (tsOldT("leash") && ["command", "bond"].includes(c.effect) && !B.relicLead) {
    B.relicLead = true;
    B.energy++;
    draw(1);
    addLog("The Unspoken Lead refunds 1 energy and draws a card.");
  }
  if (tsOldT("heirloom") && !B.swordpinsUsed && [C.blade, C.plate].includes(c)) {
    const other = B.allies.find((x) => x !== u && C[x.id].role === "veteran");
    if (C[u.id].role === "veteran" && other) {
      B.swordpinsUsed = true;
      other.atk += c.power || 0;
      other.hp += c.health || 0;
      other.max += c.health || 0;
      addLog("The Swordpins share the equipment with " + C[other.id].name + ".");
    }
  }
}

function afterRitual() {
  relicAfterRitual();
  B.relicRituals = (B.relicRituals || 0) + 1;
  if (tsOldT("ashglass") && B.relicRituals === 3) {
    harmAll(3);
    addLog("Red Ash burns every enemy for 3.");
  }
}

function cycleCard(i) {
  if (!B || B.cycles <= 0 || !B.hand[i]) return;
  relicCycle(i);
  if (tsOldT("hourglass") && B.cycles === 0 && !B.relicCycle) {
    B.relicCycle = true;
    B.energy++;
    addLog("The Stolen Moment grants 1 energy.");
    renderBattle();
  }
}
function loreCaptainPortrait(c, k, cls = "captain-art") {
  const id = CAPTAIN_KEYS[c][k];
  return `<img class="${cls}" src="${PORTRAIT_ART["cap_" + id]}" alt="${CO[c].caps[k][0]} portrait">`;
}
function loreTrinketBase(id) {
  const t = T[id];
  if (!t) return "";
  return `<article class="trinket-card ${t.rare ? "rare-trinket" : ""}"><small>${t.rare ? "RARE" : "COMMON"} TRINKET · ${t.company === undefined ? "ANY COMPANY" : CO[t.company].name}</small><img class="trinket-art" src="${PORTRAIT_ART["t_" + id]}" alt="${t.name}"><h3>${t.name}</h3><p>${t.text}</p>${B && hasT(id) ? '<p class="relic-status">' + relicStatus(id) + "</p>" : ""}<p class="relic-flavour">${RELIC_LORE[id] || ""}</p></article>`;
}

function drawBattle() {
  relicRender();
  if (!B) return;
  const player = document.querySelector(".battlebar > div:first-child");
  if (player) {
    player.classList.add("player-commander");
    player.innerHTML = `<div class="player-portrait">${captainPortrait(R.company, R.captain, "captain-thumb")}</div><div class="player-vitals">${player.innerHTML}</div>`;
  }
  document
    .querySelector(".combatlog")
    ?.insertAdjacentHTML(
      "beforebegin",
      `<div class="owned-relics">${(R.trinkets || []).map((id) => `<button onclick="inspectTrinket('${id}')" title="${T[id].name}: ${T[id].text} · ${relicStatus(id)}" aria-label="Inspect ${T[id].name}"><img src="${PORTRAIT_ART["t_" + id]}" alt=""></button>`).join("")}</div>`,
    );
}
// The battle screen = drawBattle() plus the named steps features add with
// TS_RENDER.battle.step(name, { before | after | around }) (js/render.js).
// TS_RENDER.battle.list() shows them in order.
const TS_RENDER = (window.TS_RENDER = { battle: TS_PIPELINE("battle", () => drawBattle()) });
function renderBattle() {
  return TS_RENDER.battle.run();
}
function inspectTrinket(id) {
  if (!T[id] || !hasT(id)) return;
  modal("<h2>Company trinket</h2>" + trinketCard(id));
}

function help() {
  relicHelp();
  document
    .querySelector(".dialog")
    ?.insertAdjacentHTML(
      "beforeend",
      "<h3>Build-defining trinkets</h3><p>Rare trinkets offer conditional effects. Elite and act-finale trinket choices include at least one rare option while an unowned eligible rare remains. Effects stack across different trinkets; duplicates are excluded. Each-turn triggers reset at the start of your turn. Sacrifices count as fallen units, but withdrawal does not. The Bell That Waits cannot prevent a sacrifice.</p>",
    );
}

function relicStatus(id) {
  if (!B) return "Active for this run";
  const flags = {
    censer: "relicCenser",
    casualty: "relicCasualty",
    twinfang: "relicWolf",
    leash: "relicLead",
    hourglass: "relicCycle",
    emberlantern: "relicKill",
    pennant: "tSoldierUsed",
    candle: "tRitualUsed",
    whetstone: "tBuffUsed",
  };
  if (flags[id]) return B[flags[id]] ? "Triggered this turn" : "Ready this turn";
  if (id === "gravebell")
    return B.gravebellUsed ? "Protection spent this battle" : "One protection remaining";
  if (id === "heirloom")
    return B.swordpinsUsed ? "Shared equipment this battle" : "Waiting for equipment and two veterans";
  if (id === "redmirror") return "Stored bonus: +" + (B.mirrorPower || 0) + "/+" + (B.mirrorPower || 0);
  if (id === "musterdrum") return "Soldiers deployed this turn: " + Math.min(3, B.relicSoldiers || 0) + "/3";
  if (id === "ashglass") return "Tactics played this turn: " + Math.min(3, B.relicRituals || 0) + "/3";
  return "Active for this run";
}

// Draft flavour text expands game material without resolving the stories' mysteries.
const CARD_LORE = {
  recruit: "He signed for the pay. The road will teach him what the signature costs.",
  free_recruit: "Someone must fill the gap. Today, someone answered.",
  guard: "The shield has belonged to three companies. Its bearer hopes to outlast the fourth.",
  archer: "A steady breath, a loose string, and one fewer reason to draw steel.",
  rider: "An outrider learns the shape of danger before the rest of the company sees the dust.",
  standard: "A banner tells the scattered where to gather, and the frightened where to stand.",
  follower: "The promise of belonging is sometimes enough to lead a person into the dark.",
  acolyte: "She measures devotion by what remains after the offering.",
  horror: "The circle was drawn to keep something out. The faithful read it differently.",
  veteran: "She has forgotten the names of more battles than the recruits have heard of.",
  sentinel: "When the order to retreat came, no one could find him. He was still holding the gate.",
  duelist: "Exile took his home and title. It left the lessons of his swordmaster intact.",
  wolf: "The March Wolf follows the company fire, but never quite sleeps within its light.",
  bear: "A handler can ask. A bear decides whether the request deserves an answer.",
  handler: "The whistle is the easy part. Trust takes longer.",
  raven: "It knows the difference between a camp settling down and a battlefield falling quiet.",
  strike: "A measured blow leaves room for the next decision.",
  rally: "The captain raises a hand. For one breath, every soldier remembers why they stayed.",
  reinforce: "The road behind them carries fresh faces, patched shields, and someone else’s courage.",
  offering: "The bowl makes no promises. The faithful make enough for both.",
  drain: "What the spell gives back never feels quite like what was taken.",
  blight: "The wind arrives without a scent. Only afterwards do the leaves begin to curl.",
  rite: "Some pages reward a second reading. Others remember the first.",
  blade: "A good edge is an agreement between the smith’s patience and the bearer’s hand.",
  plate: "Every buckle is checked twice. The blade that finds a loose one will not need a second chance.",
  resolve: "There is a moment when standing up becomes a greater violence than striking back.",
  command: "The hand points. The pack is already moving.",
  bond: "Neither remembers the first command. Both remember the first night they kept watch together.",
  mend: "No songs are written about clean linen. The company would rather have the linen.",
  brace: "The first impact is the loudest. Hold through that, and the next man might hold too.",
  supplies: "Bread, cord, arrows, and dry cloth: the small things from which another day is made.",
  scout: "From above, even the safest road has places where it disappears.",
  pike: "Courage has a longer reach when the whole rank keeps its hands steady.",
  sergeant: "He can hear an undisciplined march through a closed door.",
  bannerknight: "The wing on the crest is bright. The armour beneath it has seen better years.",
  volley: "One arrow asks a question. A hundred demand an answer.",
  mobilise: "The horn does not care who is tired. That is why the company keeps it.",
  orders: "An opening lasts only as long as it takes the enemy to notice it too.",
  laststand: "The ground behind them is no longer worth defending. The people beside them still are.",
  heretic: "They gave him a blindfold for the procession. He learned the route by listening.",
  vessel: "To be chosen is an honour. No one has explained what follows.",
  prophet: "The bells on the staff ring at every step. The listeners swear they hear words between them.",
  apostle: "Behind the bronze, something is breathing in time with the prayers.",
  return: "The company reaches into the earth. Something reaches back.",
  gather: "No one admits who lit the first flame. Everyone brings a little shelter from the rain.",
  nova: "The vessel was never meant to survive what it carried.",
  bloodprice: "Knowledge asks for a price before it tells you what it is worth.",
  warder: "The oath was made at a gate that no longer stands. He guards its memory just as fiercely.",
  medic: "His hands shake when the work is finished. Never before.",
  champion: "The old guard is gone. He still straightens his armour before answering its name.",
  avenger: "A grave is a place to rest. There is still work to be done.",
  bastion: "Behind a raised shield, another soldier finds time to breathe.",
  duel: "For a moment, the battle narrows to two pairs of feet on wet stone.",
  tend: "The wounded speak of tomorrow. Their companion lets them.",
  findveteran: "The greeting is brief. Old comrades know how much can fit into a clasped forearm.",
  pup: "It steals leather straps, chases falling leaves, and refuses to be left behind.",
  falconer: "He watches the bird. The bird watches everything else.",
  matriarch: "At the den mouth, silver fur catches the moon. Behind her, the young sleep without fear.",
  oldbear: "There are stones in the marsh younger than the stories told about this bear.",
  whistle: "A small piece of bone carries a familiar voice farther than shouting ever could.",
  tracking: "Two sets of tracks share the mud. Only one of them needed to be asked.",
  feralchant: "The answer passes from throat to throat until the forest itself seems to draw breath.",
  beastcall: "The horn sounds once. Branches stir long after its note has faded.",
  rethink: "The best plan on the table is the one the captain is willing to change.",
  recon: "Campfires show where an army sleeps. The empty spaces show where it expects trouble.",
  fielddressing: "Cut the cloth. Boil the needle. Keep talking until the shaking stops.",
  rations: "They divide the last apple into more pieces than anyone thinks is possible.",
  cutpurse: "The toll is whatever he thinks you cannot afford to lose.",
  slinger: "A stone from the roadside costs nothing. The lesson it teaches can be expensive.",
  tollguard: "The barrier is official enough for anyone who cannot move it.",
  marauder: "He follows the caravans until their guards begin counting the miles aloud.",
  ashpike: "The ash has settled into every seam. No rain has washed it clean.",
  asharcher: "From the ruined timbers, the marksman has a clear view of the road that brought you here.",
  warhound: "It remembers the whistle. It no longer remembers the hand that held it.",
  bannerman: "The banner moves in a wind the men beside it cannot feel.",
  choir: "The note continues after the candle gutters. Perhaps it began before the singer arrived.",
  penitent: "Every stud has been polished by a patient hand. None offers a place for the light to rest.",
  abomination: "Wax should soften near a flame. This shape leans towards it.",
  shade: "You see the singer most clearly in the moment between two candle flames.",
};
const CAPTAIN_LORE = [
  [
    "He keeps the muster list folded beside his maps. A company is only as strong as the names still answering.",
    "She remembers faces better than contracts. Somewhere along the road, that became her most useful talent.",
    "A battle is a tangle of different trades. He insists each learn when to make room for the others.",
  ],
  [
    "She approaches the altar with the care of a craftswoman returning to familiar work.",
    "He speaks gently to those asked to give everything. He asks no kindness of himself.",
    "The followers listen for the herald’s words. The herald seems to be listening for something underneath them.",
  ],
  [
    "She carries no decoration that has not survived a battle. There are fewer every year.",
    "He has learned that two people can carry an oath neither could bear alone.",
    "The company avoids asking how many times he has been left for dead. He avoids correcting their guesses.",
  ],
  [
    "She knows the pack by its silences as well as its calls. They know the change in her breathing before a fight.",
    "He has never called the bear his possession. Those who work beside them soon learn not to either.",
    "Some commands are spoken. Others are the opening of a gate and the courage to step aside.",
  ],
];

function card(id, extra = "", u = null) {
  let html = loreCardBase(id, extra, u);
  html = html.replace('class="card ', `data-inspect="card" data-entry="${id}" tabindex="0" class="card `);
  return html.replace(/<\/div>$/, `<p class="card-lore">${CARD_LORE[id] || ""}</p></div>`);
}

function trinketCard(id) {
  return loreTrinketBase(id).replace(
    "<article ",
    `<article data-inspect="trinket" data-entry="${id}" tabindex="0" `,
  );
}

function captainPortrait(c, k, cls = "captain-art") {
  return loreCaptainPortrait(c, k, cls).replace(
    "<img ",
    `<img data-inspect="captain" data-entry="${c}:${k}" tabindex="0" `,
  );
}

function selection() {
  hideArtPreview();
  loreSelection();
  document.querySelectorAll(".captain-tile").forEach((el, k) => {
    el.insertAdjacentHTML("beforeend", `<p class="captain-lore">${CAPTAIN_LORE[choice.company][k]}</p>`);
  });
}

function codex(tab = "cards") {
  hideArtPreview();
  if (tab === "enemies") {
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex · Enemies</h2><button onclick="codex()">Back to cards</button><p>Hover over an enemy to study its artwork and lore.</p>${[
        ["cutpurse", "slinger", "tollguard", "marauder"],
        ["ashpike", "asharcher", "warhound", "bannerman"],
        ["choir", "penitent", "abomination", "shade"],
      ]
        .map(
          (ids, i) =>
            `<h3>${ACTS[i].name}</h3><div class="grid">${ids.map((id) => card(id, "codex-enemy")).join("")}</div><div class="encounter-notes">${ENCOUNTERS[
              i
            ]
              .concat(ELITES[i], BOSSES[i])
              .map((e) => `<div class="codex-entry"><b>${e.name}</b><p>${e.rule}</p></div>`)
              .join("")}</div>`,
        )
        .join("")}`,
      true,
    );
    return;
  }
  loreCodex(tab);
  if (tab === "companies") {
    let index = 0;
    document.querySelectorAll(".captain-codex").forEach((el) => {
      const c = Math.floor(index / 3),
        k = index % 3;
      index++;
      el.insertAdjacentHTML("beforeend", `<p class="captain-lore">${CAPTAIN_LORE[c][k]}</p>`);
    });
  }
  if (tab === "cards" || tab === "trinkets")
    document
      .querySelector(".codex-tabs")
      ?.insertAdjacentHTML(
        "afterend",
        '<p class="art-hint">Hover or focus an entry for a larger artwork and lore preview.</p>',
      );
}
let artPreview = null,
  previewSource = null,
  previewDelay = null;
function hideArtPreview() {
  clearTimeout(previewDelay);
  previewDelay = null;
  previewSource = null;
  if (artPreview) artPreview.hidden = true;
}
function getArtPreview() {
  if (!artPreview) {
    artPreview = document.createElement("aside");
    artPreview.id = "art-preview";
    artPreview.setAttribute("aria-hidden", "true");
    artPreview.hidden = true;
    document.body.appendChild(artPreview);
  }
  return artPreview;
}
function showArtPreview(source) {
  if (!source?.isConnected) return;
  const kind = source.dataset.inspect,
    id = source.dataset.entry,
    panel = getArtPreview();
  let contents = "";
  if (kind === "trinket" && !source.matches("article")) {
    // a medallion or small icon (journal, merchant, battle): show the whole trinket, not its picture blown up
    contents = T[id] ? trinketCard(id) : "";
  } else if (kind === "card" || kind === "trinket") {
    contents = source.outerHTML;
  } else if (kind === "captain") {
    const [c, k] = id.split(":").map(Number);
    contents = `<article class="captain-preview"><small>${CO[c].name}</small><h3>${CO[c].caps[k][0]}</h3>${captainPortrait(c, k)}<p>${CO[c].caps[k][1]}</p><p class="captain-lore">${CAPTAIN_LORE[c][k]}</p></article>`;
  } else if (kind === "commander") {
    contents = enemyCommanderPreview(id);
  }
  if (!contents) return;
  panel.innerHTML = contents;
  panel.querySelectorAll("[tabindex]").forEach((el) => el.removeAttribute("tabindex"));
  panel.hidden = false;
  // positions are worked out on screen; the panel itself may be zoomed (55-ui-scale.js)
  const zz = window.tsZoomOf?.(panel) || 1;
  const r = source.getBoundingClientRect(),
    margin = 12,
    width = Math.min((kind === "trinket" ? 320 : 390) * zz, window.innerWidth - 24);
  panel.style.width = width / zz + "px";
  const height = Math.min(panel.getBoundingClientRect().height, window.innerHeight - 24);
  let x = r.right + margin;
  if (x + width > window.innerWidth - margin) x = r.left - width - margin;
  if (x < margin)
    x =
      r.right + margin + width <= window.innerWidth
        ? r.right + margin
        : Math.max(margin, window.innerWidth - width - margin);
  panel.style.left = Math.round(x) / zz + "px";
  panel.style.top =
    Math.round(Math.max(margin, Math.min(r.top, window.innerHeight - height - margin))) / zz + "px";
  previewSource = source;
}
function queueArtPreview(source) {
  if (!source || source === previewSource) return;
  clearTimeout(previewDelay);
  previewDelay = setTimeout(() => showArtPreview(source), 170);
}
document.addEventListener("pointerover", (e) => {
  if (e.pointerType === "touch") return;
  const el = e.target.closest?.("[data-inspect]");
  if (el && !el.closest("#art-preview")) queueArtPreview(el);
});
document.addEventListener("pointerout", (e) => {
  const el = e.target.closest?.("[data-inspect]");
  if (el && !el.contains(e.relatedTarget)) hideArtPreview();
});
document.addEventListener("focusin", (e) => {
  const el = e.target.closest?.("[data-inspect]") || e.target.querySelector?.("[data-inspect]");
  if (el) queueArtPreview(el);
});
document.addEventListener("focusout", hideArtPreview);
document.addEventListener("pointerdown", hideArtPreview, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideArtPreview();
});
window.addEventListener("resize", hideArtPreview);
window.addEventListener("scroll", hideArtPreview, true);

const MUSIC_TRACKS = {
  menu: { title: "A Fire Before the Road", src: "assets/1aa5025c0d02.mp3" },
  road0: { title: "Dust on the Standard", src: "assets/e70f1808460e.mp3" },
  road1: { title: "Ashes of the Company", src: "assets/29836f207ddc.mp3" },
  road2: { title: "Where the Bells Fell Silent", src: "assets/1e6e575a48d3.mp3" },
  combat: { title: "Steel Against the Dusk", src: "assets/4d944330ab0d.mp3" },
  boss0: { title: "The Toll of Iron", src: "assets/cc37332e7f1f.mp3" },
  boss1: { title: "Oaths Written in Ash", src: "assets/2cc67d4336d0.mp3" },
  boss2: { title: "The Saint Beneath the Bells", src: "assets/7214963386a2.mp3" },
  // The full soundtrack (see the music brief): each slot plays its own track once it has
  // a src, and falls back along musicChain() until then, so nothing ever goes silent.
  boar: { title: "The Horned Boar", src: null },
  inn: { title: "A Roof for the Night", src: null },
  merchant: { title: "Stravos Sets Out His Wares", src: null },
  encounter: { title: "Something on the Road", src: null },
  combat0: { title: "Blood on the Riverside Road", src: null },
  combat1: { title: "The Ashen March", src: null },
  combat2: { title: "Under the Bellless Abbey", src: null },
  elite: { title: "A Name Worth Fearing", src: null },
  lair: { title: "The Lair", src: null },
  boss_castellan: { title: "The Iron Castellan", src: null },
  boss_matriarch: { title: "The Black-Maw Matriarch", src: null },
  boss_abbess: { title: "The Ashen Abbess", src: null },
  boss_collector: { title: "The Oath Collector", src: null },
  boss_marshal: { title: "The Ash Marshal", src: null },
  boss_pitchmaster: { title: "The Pitchmaster", src: null },
  boss_warden: { title: "The Reliquary Warden", src: null },
  boss_abbot: { title: "The Silent Abbot", src: null },
  boss_saint: { title: "The Saint Beneath the Bells", src: null },
  saint_woken: { title: "Ring the Bells", src: null },
  victory: { title: "The Company Returns", src: null },
  defeat: { title: "Write It in the Book", src: null },
  ending_bells: { title: "A Bell That Never Stops", src: null },
  ending_helion: { title: "The Song of Iron", src: null },
};
// Original, locally rendered score; every track is embedded in this HTML.
if (typeof O.music !== "boolean") O.music = true;
if (!Number.isFinite(O.musicVolume)) O.musicVolume = 0.28;
O.musicVolume = Math.max(0, Math.min(1, O.musicVolume));
const musicPlayer = {
  unlocked: false,
  active: null,
  voices: new Set(),
  frame: 0,
  last: 0,
  ended: false,
  failed: false,
};
// What should be playing, most specific first; wantedMusic() plays the first that has a track.
function musicChain() {
  const act = Math.max(0, Math.min(2, R?.act || 0));
  const fight = ["combat" + act, "combat"];
  if (B && screen === "battle") {
    const a = R?.active || {};
    if (a.type === "boss") {
      const id = B.tsBoss?.id || a.tsBossId;
      return [...new Set([...(R?.tsBells ? ["saint_woken", "boss_saint"] : []), ...(id ? ["boss_" + id] : []), "boss" + act, ...fight])];
    }
    if (a.monster || B.tsMonster) return ["lair", "elite", ...fight];
    if (a.type === "elite") return ["elite", ...fight];
    return fight;
  }
  if (screen === "boar") return ["boar", "menu"];
  if (screen === "result" && R?.over) {
    if (R.won && R.ending === "bells") return ["ending_bells", "victory", "menu"];
    if (R.won && R.ending === "helion") return ["ending_helion", "victory", "menu"];
    return [R.won ? "victory" : "defeat", "menu"];
  }
  if (["menu", "selection", "result"].includes(screen) || !R || R.over) return ["menu"];
  const road = "road" + act;
  if (screen === "stop") {
    const t = R.active?.type;
    if (t === "camp") return ["inn", road];
    if (t === "shop") return ["merchant", road];
    if (t === "event") return ["encounter", road];
  }
  return [road];
}
function wantedMusic() {
  if (musicPlayer.ended || document.hidden) return null;
  return musicChain().find((k) => MUSIC_TRACKS[k]?.src) || "menu";
}
function ensureMusicDock() {
  let dock = document.getElementById("music-dock");
  if (!dock) {
    dock = document.createElement("div");
    dock.id = "music-dock";
    dock.innerHTML =
      '<button id="music-toggle" onclick="toggleMusic()" aria-label="Toggle music"></button><span id="music-now"></span>';
    document.body.appendChild(dock);
  }
  return dock;
}
function updateMusicDock() {
  ensureMusicDock();
  const key = wantedMusic(),
    name = key ? MUSIC_TRACKS[key].title : "Music paused";
  document.getElementById("music-toggle").textContent = O.music ? "♫ Music on" : "♫ Music off";
  document.getElementById("music-toggle").setAttribute("aria-pressed", String(O.music));
  document.getElementById("music-now").textContent = O.music
    ? musicPlayer.unlocked
      ? name
      : "Click anywhere to begin music"
    : "Muted";
  const current = document.getElementById("music-current-track");
  if (current) current.textContent = name;
}
function animateMusic(time) {
  musicPlayer.frame = 0;
  const dt = Math.min(0.1, Math.max(0.001, (time - (musicPlayer.last || time - 16)) / 1000));
  musicPlayer.last = time;
  let unsettled = false;
  for (const v of [...musicPlayer.voices]) {
    const target =
      v === musicPlayer.active && O.music && !document.hidden && !musicPlayer.ended ? O.musicVolume : 0;
    const step = dt * 0.32;
    v.gain = Math.max(0, Math.min(1, v.gain + Math.max(-step, Math.min(step, target - v.gain))));
    v.audio.volume = v.gain;
    if (Math.abs(v.gain - target) > 0.001) unsettled = true;
    if (target === 0 && v.gain < 0.001) {
      v.audio.pause();
      if (v !== musicPlayer.active) {
        v.audio.removeAttribute("src");
        v.audio.load();
        musicPlayer.voices.delete(v);
      }
    }
  }
  if (unsettled) musicPlayer.frame = requestAnimationFrame(animateMusic);
}
function startMusicFade() {
  if (!musicPlayer.frame) {
    musicPlayer.last = 0;
    musicPlayer.frame = requestAnimationFrame(animateMusic);
  }
}
function syncMusic() {
  updateMusicDock();
  if (!musicPlayer.unlocked) return;
  const key = wantedMusic();
  if (!key || !O.music) {
    startMusicFade();
    return;
  }
  if (musicPlayer.active?.key === key) {
    const v = musicPlayer.active;
    if (v.audio.paused)
      v.audio.play().catch(() => {
        musicPlayer.failed = true;
      });
    startMusicFade();
    return;
  }
  const old = musicPlayer.active;
  let player;
  try {
    player = new Audio(MUSIC_TRACKS[key].src);
    player.loop = true;
    player.preload = "auto";
    player.volume = 0;
    const voice = { audio: player, key, gain: 0 };
    musicPlayer.active = voice;
    musicPlayer.voices.add(voice);
    player
      .play()
      .then(() => {
        musicPlayer.failed = false;
        startMusicFade();
      })
      .catch(() => {
        musicPlayer.voices.delete(voice);
        if (musicPlayer.active === voice) {
          musicPlayer.active = old;
          musicPlayer.failed = true;
          musicPlayer.unlocked = false;
          updateMusicDock();
        }
        player.pause();
      });
    startMusicFade();
  } catch (e) {
    musicPlayer.failed = true;
  }
}
function unlockMusic() {
  if (!musicPlayer.unlocked) {
    musicPlayer.unlocked = true;
    syncMusic();
  }
}
function toggleMusic() {
  O.music = !O.music;
  persist(OPT_KEY, O);
  musicPlayer.unlocked = true;
  syncMusic();
  const toggle = document.getElementById("music-options-toggle");
  if (toggle) toggle.textContent = O.music ? "On" : "Off";
}
function setMusicVolume(value) {
  O.musicVolume = Math.max(0, Math.min(1, Number(value) / 100));
  persist(OPT_KEY, O);
  const label = document.getElementById("music-volume-label");
  if (label) label.textContent = Math.round(O.musicVolume * 100) + "%";
  musicPlayer.unlocked = true;
  syncMusic();
}

function options() {
  musicOptionsBase();
  document
    .querySelector(".dialog")
    ?.insertAdjacentHTML(
      "beforeend",
      `<div class="rule"></div><h3>Music</h3><div class="option-row"><b>Original soundtrack</b><button id="music-options-toggle" onclick="toggleMusic()">${O.music ? "On" : "Off"}</button></div><label class="music-volume">Music volume <input type="range" min="0" max="100" value="${Math.round(O.musicVolume * 100)}" oninput="setMusicVolume(this.value)" aria-label="Music volume"><span id="music-volume-label">${Math.round(O.musicVolume * 100)}%</span></label><p class="hint">Now playing: <span id="music-current-track">${MUSIC_TRACKS[wantedMusic() || "menu"].title}</span></p><p class="hint">${Object.values(MUSIC_TRACKS).filter((t) => t.src).length} instrumental loops, chosen by where you are: the menu, the roads, battles and bosses. Music and sound effects have independent controls. Music pauses when this tab is hidden.</p>`,
    );
}

function menu() {
  musicPlayer.ended = false;
  musicMenuBase();
  syncMusic();
}

function endGame() {
  musicEndBase();
  musicPlayer.ended = true;
  syncMusic();
}
document.addEventListener("pointerdown", unlockMusic, { passive: true });
document.addEventListener("keydown", (e) => {
  if (!e.repeat) unlockMusic();
});
// The scene can change without a click (a battle lost on the enemy turn, a boss rising):
// follow those changes too.
for (const ev of ["battle:start", "battle:won", "run:end", "stop:shown", "boar:open", "map:shown", "menu:shown"])
  TS_EVENTS.on(ev, () => { if (musicPlayer.unlocked) setTimeout(syncMusic, 0); });
document.addEventListener("click", () => {
  if (musicPlayer.unlocked) syncMusic();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    for (const v of musicPlayer.voices) {
      v.audio.pause();
      v.gain = 0;
      v.audio.volume = 0;
    }
    if (musicPlayer.frame) {
      cancelAnimationFrame(musicPlayer.frame);
      musicPlayer.frame = 0;
    }
  } else syncMusic();
});
window.addEventListener("pagehide", () => {
  for (const v of musicPlayer.voices) v.audio.pause();
});
const musicObserver = new MutationObserver(() => syncMusic());
musicObserver.observe(document.getElementById("app"), { childList: true, subtree: true });

const COMMANDER_ART = {
  saint: "assets/679a579b9726.webp",
  tollboss: "assets/64fa46e9bd01.webp",
  collector: "assets/6838cf8008b2.webp",
};
const ENEMY_PORTRAIT_CARDS = {
  raiders: "cutpurse",
  toll: "tollguard",
  looters: "marauder",
  deserters: "asharcher",
  standard: "bannerman",
  embers: "ashpike",
  choir: "choir",
  wax: "penitent",
  reliquary: "abomination",
  enforcers: "marauder",
  warcry: "bannerman",
  procession: "choir",
};
function enemyCommanderInfo(kind) {
  const encounter = [...ENCOUNTERS.flat(), ...ELITES, ...BOSSES].find((e) => e.kind === kind);
  const id = ENEMY_PORTRAIT_CARDS[kind],
    boss = BOSSES.some((e) => e.kind === kind);
  return {
    name: encounter?.name || "Enemy Commander",
    rule: encounter?.rule || "",
    image: COMMANDER_ART[kind] || CARD_ART[id] || CARD_ART.cutpurse,
    boss,
    lore:
      kind === "tollboss"
        ? "He owns neither the road nor the travellers. His men make the distinction expensive."
        : kind === "collector"
          ? "The company’s old promises follow him through the ash. He has come to collect what remains."
          : kind === "saint"
            ? "The bells are broken. Something beneath them still waits for the congregation."
            : CARD_LORE[id] || "A hostile company stands between you and the road ahead.",
  };
}
function enemyCommanderHTML() {
  const e = enemyCommanderInfo(B.encounter.kind);
  return `<div class="enemy-commander"><button class="enemy-leader-portrait" onclick="enemyTarget(-1)" aria-label="Attack ${e.name}" title="Target the enemy commander"><img data-inspect="commander" data-entry="${B.encounter.kind}" src="${e.image}" alt="${e.name} portrait" tabindex="0"></button><div class="enemy-vitals"><small>${e.boss ? "ACT BOSS" : "ENEMY COMMANDER"}</small><button onclick="enemyTarget(-1)">Attack commander · ♥ ${B.enemy}/${B.enemyMax}</button><p>${B.encounter.rule}</p></div></div>`;
}
function enemyCommanderPreview(kind) {
  const e = enemyCommanderInfo(kind);
  return `<article class="captain-preview enemy-commander-preview"><small>${e.boss ? "ACT BOSS" : "ENEMY COMMANDER"}</small><h3>${e.name}</h3><img class="captain-art" src="${e.image}" alt="${e.name}"><p>${e.rule}</p><p class="captain-lore">${e.lore}</p></article>`;
}

prefs();
menu();
