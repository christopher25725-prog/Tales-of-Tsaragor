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
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem(k)) || f;
  } catch (e) {
    return f;
  }
}
function persist(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    toast("Browser storage is unavailable. Keep this page open to retain progress.");
    return false;
  }
}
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
    name: "Murrows Wings",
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
    name: "The Scarelet Plague",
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
    color: "#adabbf",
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
    name: "The Riverside Road",
    sub: "ACT I · A CONTRACT FROM FARADAY",
    boss: "The Toll Captain",
    story:
      "At the Horned Boar in Faraday, a caravan factor offers you a contract: reopen the road towards Riverside. Stravos’s account of a man with axes for hands has made hiring guards difficult.",
  },
  {
    name: "The Broken Standard",
    sub: "ACT II · BEYOND THE TRADE ROAD",
    boss: "The Oath Collector",
    story:
      "Your employer’s missing escort carried a sealed account book. Its last route leads beyond the trade road, towards an abandoned abbey. Your company agrees to recover it for a second payment.",
  },
  {
    name: "The Bellless Abbey",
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
  setTimeout(() => ($("#toast").style.opacity = 0), 2800);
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
      C[attacker.id].name + " devours " + C[enemy.id].name + "; your captain heals " + (B.hp - before) + ".",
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
  addLog(C[u.id].name + " withdraws. Buffs are lost; this is not a death or sacrifice.");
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
    spend(targeting.i);
    targeting = null;
    B.ritualBonus = 0;
    const dealt = Math.min(dmg, i < 0 ? B.enemy : B.foes[i].hp);
    if (i < 0) B.enemy -= dmg;
    else tsDamageUnit(B.foes[i], dmg);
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
      ? `<div class="battle-unit formation-slot occupied"><button class="unit-button" aria-label="Select ${C[u.id].name}" onclick="allyTarget(${unitIndex})">${card(u.cardId || u.id, (u.ready ? "playable" : "exhausted") + (attack === unitIndex || pairSelected ? " chosen" : ""), u)}</button>${unitSneaks(u) ? '<span class="wing-field-effect ts-keyword-sneak" title="Ignores Guard this turn">Sneak</span>' : ""}${u.hunt ? '<span class="wing-field-effect neutral-hunt" title="Attacks automatically when you end your turn: lowest-Health enemy unit, or the enemy captain if none remain">Hunt' + (u.devour ? " · Devour (" + u.devour + ")" : "") + "</span>" : ""}${canOrderHeartMove(u) ? '<div class="heart-unit-actions">' : ""}<button class="withdraw" onclick="withdraw(${unitIndex})" title="Return this unit to the discard pile. Buffs are lost. Does not trigger death effects.">Withdraw</button>${canOrderHeartMove(u) ? `<button class="withdraw" onclick="orderHeartMove(${unitIndex})">Move allies</button></div>` : ""}</div>`
      : `<div class="formation-slot occupied${u.striderVulnerable || u.maraVulnerable || vulnerableField ? " wing-vulnerable" : ""}"><button class="unit-button" aria-label="Target ${C[u.id].name}" onclick="enemyTarget(${unitIndex})">${card(u.id, "enemy-card" + (pairSelected ? " chosen" : ""), u)}</button>${u.striderVulnerable || u.maraVulnerable || vulnerableField ? '<span class="wing-field-effect" title="' + (u.striderVulnerable ? "Takes double damage for the battle" : "Takes double damage until the end of your turn") + '">Vulnerable ×2</span>' : ""}${volleyButton}</div>`;
  }).join("");
}
function relicRender() {
  if (!B) return;
  header();
  document.body.dataset.act = R.act;
  const selection = targeting ? C[B.hand[targeting.i]] : null;
  $("#app").innerHTML =
    `<section class="battle act-battle ts-act-${R.act + 1}"><div class="battle-head"><div><small>${ACTS[R.act].name} · TURN ${B.turn}</small><h2>${B.name}</h2></div><button onclick="abandon()">Abandon run</button></div><div class="enemy-plan"><div class="portrait">${enemyCommanderHTML()}</div></div><div class="battle-field-label enemy-formation-label"><span>ENEMY FORMATION${B.archerShots && B.foes.some((u) => u.hp > 0) ? " · " + archerDeployPrompt() : B.fieldVolley ? (baseCardId(B.fieldVolley.id) === "ts_crossroads" ? " · Crossroads: choose the center field" : " · Volley: choose " + ((C[B.fieldVolley.id].effect === "rainshower" ? 3 : 2) - (B.fieldVolley.fields?.length || 0)) + " more field(s)") : ""}</span><strong>${B.foes.length} / 6</strong></div><div class="board formation-board enemy-formation">${formationSlots(B.foes, false)}</div><div class="battle-field-label allied-formation-label"><span>YOUR FORMATION</span><strong>${B.allies.length} / 6</strong></div><div class="board formation-board allied-formation">${formationSlots(B.allies, true)}</div><div class="battlebar"><div><strong>♥ ${B.hp}/${R.max} · ✣ ${B.energy} / ${Math.min(6, 3 + (B.warPreparations || 0))} energy</strong><p class="hint">${tsDeployChoice !== null && B.hand[tsDeployChoice] ? "Choose an empty highlighted slot for " + C[B.hand[tsDeployChoice]].name + "." : selection ? (selection.effect === "wideSwing" || selection.effect === "holdTogether" ? "Choose " + (targeting.firstUid != null ? "a second" : "the first") + " " + (isAllyEffect(selection) ? "allied" : "enemy") + " unit." : "Choose " + (isAllyEffect(selection) ? "an allied unit" : "an enemy target") + ".") : attack !== null ? "Choose an enemy. Guards protect other targets." : "Draw 3 cards each turn. At the end of your turn, keep up to 2 cards; the rest are discarded."}</p><small>${CO[R.company].caps[R.captain][0]} · ${CO[R.company].caps[R.captain][1]}</small></div><div class="battle-actions"><button onclick="showTrinkets()">◇ ${R.trinkets.length} trinkets</button>${tsDeployChoice !== null ? '<button onclick="tsCancelDeployment()">Cancel deployment</button>' : selection || attack !== null ? '<button onclick="cancelTarget()">Cancel</button>' : '<button class="ts-cancel-placeholder" disabled aria-hidden="true" tabindex="-1">Cancel</button>'}<button class="primary" onclick="endTurn()">End Turn →</button></div></div><div class="hand${B.hand.length >= 6 ? " ts-six-card-hand" : ""}">${B.hand.map((id, i) => `<div class="hand-card"><button class="unit-button" onclick="play(${i})">${battleHandCard(id, i)}</button><button class="cycle" onclick="cycleCard(${i})" ${B.cycles <= 0 ? "disabled" : ""}>Cycle · ${B.cycles} left</button></div>`).join("")}<div class="war-preparations-control"><div class="war-preparations-heading">WAR PREPARATIONS</div><button type="button" class="war-preparations-button" onclick="tsWarPrepare()" ${B.warPreparedThisTurn || (B.warPreparations || 0) >= 3 || B.energy < 2 ? "disabled" : ""}><span class="war-preparations-icon">⚡</span><span>Increase max energy <strong>+1</strong></span><small>Costs 2 energy · next turn</small></button><div class="war-preparations-status">⚡ ${B.energy} / ${Math.min(6, 3 + (B.warPreparations || 0))} energy available ${B.warPreparedThisTurn ? "· Prepared this turn" : ""}</div><div class="war-preparations-deck">Deck ${B.pile.length} · Discard ${B.discard.length}</div></div></div><div class="combatlog">${B.log.slice(0, 5).join("<br>")}</div><p class="hint">Draw ${B.pile.length} · Discard ${B.discard.length} · Free cycle on turn 1. Keep up to 2 cards at the end of each turn. Units and equipment reset after battle.</p></section>`;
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
    addLog("Heartwood shelters " + C[u.id].name + ".");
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
      addLog("The Bell That Waits preserves " + C[u.id].name + ".");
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

function renderBattle() {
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
  if (kind === "card" || kind === "trinket") {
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
  const r = source.getBoundingClientRect(),
    margin = 12,
    width = Math.min(390, window.innerWidth - 24);
  panel.style.width = width + "px";
  const height = Math.min(panel.scrollHeight, window.innerHeight - 24);
  let x = r.right + margin;
  if (x + width > window.innerWidth - margin) x = r.left - width - margin;
  if (x < margin)
    x =
      r.right + margin + width <= window.innerWidth
        ? r.right + margin
        : Math.max(margin, window.innerWidth - width - margin);
  panel.style.left = Math.round(x) + "px";
  panel.style.top =
    Math.round(Math.max(margin, Math.min(r.top, window.innerHeight - height - margin))) + "px";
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
function wantedMusic() {
  if (musicPlayer.ended || document.hidden) return null;
  if (B && screen === "battle") return R?.active?.type === "boss" ? "boss" + R.act : "combat";
  if (["menu", "selection", "result"].includes(screen) || !R || R.over) return "menu";
  return "road" + Math.max(0, Math.min(2, R.act || 0));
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
      `<div class="rule"></div><h3>Music</h3><div class="option-row"><b>Original soundtrack</b><button id="music-options-toggle" onclick="toggleMusic()">${O.music ? "On" : "Off"}</button></div><label class="music-volume">Music volume <input type="range" min="0" max="100" value="${Math.round(O.musicVolume * 100)}" oninput="setMusicVolume(this.value)" aria-label="Music volume"><span id="music-volume-label">${Math.round(O.musicVolume * 100)}%</span></label><p class="hint">Now playing: <span id="music-current-track">${MUSIC_TRACKS[wantedMusic() || "menu"].title}</span></p><p class="hint">Eight original instrumental loops: the menu, three road themes, combat, and a separate piece for each act boss. Music and sound effects have independent controls. Music pauses when this tab is hidden.</p>`,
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

/* ════════════════════════════════════════════════════════════════════
   ts-named-mercenaries-v1
   ════════════════════════════════════════════════════════════════════ */
/* Named recruits: separate from the protagonists of the Tsaragor stories. */
(function () {
  const named = [
    [
      "mara_vesk",
      "Mara Vesk, the Standardless",
      0,
      3,
      2,
      4,
      "vow",
      "support",
      "maraExpose",
      "Mark enemies opposite Mara and in the neighboring fields. They take double damage until your turn ends.",
      "Once a banner bearer, Mara now sells her loyalty one battle at a time.",
    ],
    [
      "isel_ash",
      "Isel of the Ash Choir",
      1,
      2,
      1,
      3,
      "rites",
      "follower",
      "maraDraw",
      "Deployment: draw a card. Death or sacrifice: draw a card.",
      "Isel records the names of those the plague has taken, then sings them into the smoke.",
    ],
    [
      "torren_grey",
      "Torren Grey, the Last Shield",
      2,
      3,
      2,
      6,
      "sentinel",
      "infantry",
      "maraGuard",
      "Guard. Deployment: gain 2 armor on this unit.",
      "Torren survived three sieges by refusing to leave the last man behind.",
    ],
    [
      "nara_fen",
      "Nara Fen, Wolf-Sister",
      3,
      2,
      1,
      4,
      "handler",
      "handler",
      "maraPack",
      "Handler. Deployment: strengthen each allied beast by +1 attack.",
      "Nara trusts the wolves that follow her more than any contract written by men.",
    ],
  ];
  for (const [id, name, company, cost, atk, hp, img, role, entry, description, lore] of named) {
    troop(id, name, cost, atk, hp, img, role, {
      company,
      rare: true,
      named: true,
      entry,
      text: description,
      guard: entry === "maraGuard",
      handler: role === "handler",
      death: id === "isel_ash" ? "draw" : undefined,
    });
    CARD_LORE[id] = lore;
    CARD_ART[id] = EMBEDDED_ASSETS[img];
    REWARDS[company].push(id);
  }
  const TS_NAMED_IDS = new Set(named.map((row) => row[0]));
  function tsNamedOwned(id) {
    return TS_NAMED_IDS.has(id) && !!R && (R.namedAcquired?.includes(id) || R.deck.includes(id));
  }
  function tsNamedMark(id) {
    if (!R || !TS_NAMED_IDS.has(id)) return;
    R.namedAcquired = R.namedAcquired || [];
    if (!R.namedAcquired.includes(id)) R.namedAcquired.push(id);
  }
  function tsNamedAvailable(ids) {
    return ids.filter((id) => !tsNamedOwned(id));
  }
  /* Reward/shop code runs in the global script; expose the named-unit guards there. */
  window.tsNamedOwned = tsNamedOwned;
  window.tsNamedMark = tsNamedMark;
  window.tsNamedAvailable = tsNamedAvailable;
  const baseSummon = summon;
  summon = function (id) {
    const success = baseSummon(id);
    if (!success || !B) return success;
    if (id === "isel_ash") draw(1);
    if (id === "torren_grey") tsGrantArmor(2);
    if (id === "nara_fen") B.allies.filter((u) => u.id !== id && C[u.id].beast).forEach((u) => u.atk++);
    return success;
  };
  const baseSummonForBeasts = summon;
  summon = function (id) {
    const success = baseSummonForBeasts(id);
    if (success && B && C[id].beast && B.allies.some((u) => u.id === "nara_fen"))
      B.allies[B.allies.length - 1].atk++;
    return success;
  };
  /* Existing event structure remains intact; a recruit is an alternative to the deserter reward. */

  window.resolveNamedRecruit = function () {
    if (
      !R ||
      !R.active ||
      R.active.type !== "event" ||
      (R.act + R.active.lane) % 3 !== 2 ||
      tsNamedOwned("mara_vesk")
    )
      return;
    R.deck.push("mara_vesk");
    tsNamedMark("mara_vesk");
    discover("mara_vesk");
    R.journal.push("Mara Vesk joined the company on the road.");
    completeStop();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-double-click-piles-behavior
   ════════════════════════════════════════════════════════════════════ */
(function () {
  let lastUnit = null,
    lastTime = 0;
  const originalAllyTarget = allyTarget;
  allyTarget = function (i) {
    if (!B || !B.allies || !B.allies[i]) return originalAllyTarget(i);
    const unit = B.allies[i],
      now = Date.now();
    // First click selects; second quick click on the SAME unit attacks the commander.
    // Do not hijack clicks while targeting a card effect.
    if (!targeting && unit.ready && lastUnit === unit.uid && now - lastTime < 430) {
      lastUnit = null;
      lastTime = 0;
      attack = i;
      return enemyTarget(-1); // Uses existing Guard restrictions and attack resolution.
    }
    lastUnit = unit.uid;
    lastTime = now;
    return originalAllyTarget(i);
  };
  window.tsShowBattlePile = function (which) {
    if (!B) return;
    const discard = which === "discard";
    const ids = discard ? B.discard : B.pile;
    const counts = new Map();
    for (const id of ids) if (C[id]) counts.set(id, (counts.get(id) || 0) + 1);
    const sorted = [...counts].sort(([a], [b]) => C[a].name.localeCompare(C[b].name) || a.localeCompare(b));
    const gallery = sorted
      .map(
        ([id, count]) =>
          `<div class="ts-pile-gallery-item">${card(id)}${count > 1 ? `<span class="ts-pile-copies" aria-label="${count} copies">×${count}</span>` : ""}</div>`,
      )
      .join("");
    modal(
      `<h2>${discard ? "Discard pile" : "Draw pile"} · ${ids.length} ${ids.length === 1 ? "card" : "cards"}</h2><p class="hint">${discard ? "Cards return to your draw pile when it is empty." : "Cards are shown alphabetically. Draw order is hidden."}</p>${gallery ? `<div class="ts-pile-gallery">${gallery}</div>` : "<p>No cards here.</p>"}`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-battle-render-postprocessing-v14
   ════════════════════════════════════════════════════════════════════ */
/* Single ordered post-render pipeline. Battle logic and rendering remain in the
   original game; this layer handles only secondary UI placement and persistence. */
(function () {
  const coreRenderBattle = renderBattle;
  function updateRelicPosition(battle) {
    const relics = battle.querySelector(":scope > .owned-relics");
    const bar = battle.querySelector(":scope > .battlebar");
    if (!relics || !bar) return;
    const vitals = bar.querySelector(".player-vitals");
    if (vitals) vitals.appendChild(relics);
  }
  function updateCaptainControls(battle) {
    const bar = battle.querySelector(":scope > .battlebar");
    if (!bar) return;
    const hp = bar.querySelector("strong");
    if (hp && !bar.querySelector(".ts-captain-gold")) {
      const gold = document.createElement("div");
      gold.className = "ts-captain-gold";
      gold.textContent = "◈ " + R.gold + " gold · Act " + (R.act + 1) + "/3";
      hp.insertAdjacentElement("afterend", gold);
    }
    if (!bar.querySelector(".ts-battle-navigation")) {
      const brand = document.createElement("div");
      brand.className = "ts-battle-brand";
      brand.textContent = "✣ TALES OF TSARAGOR";
      const nav = document.querySelector("body > header nav");
      const buttons = document.createElement("div");
      buttons.className = "ts-battle-navigation";
      if (nav) {
        for (const btn of nav.querySelectorAll("button")) {
          const copy = btn.cloneNode(true);
          if (copy.id) copy.removeAttribute("id");
          copy.onclick = btn.onclick;
          buttons.appendChild(copy);
        }
      }
      bar.appendChild(brand);
      bar.appendChild(buttons);
    }
  }
  function updatePiles(battle) {
    if (!B) return;
    battle.querySelectorAll(".ts-attack-commander").forEach((el) => el.remove());
    const rail = document.createElement("div");
    rail.className = "ts-pile-rail";
    battle.appendChild(rail);
    for (const [which, label, symbol] of [
      ["discard", "DISCARD", "↶"],
      ["draw", "DECK", "▤"],
    ]) {
      const el = document.createElement("div");
      el.className = "ts-pile-dock ts-" + which;
      const count = which === "discard" ? B.discard.length : B.pile.length;
      el.innerHTML =
        '<button type="button" onclick="tsShowBattlePile(\'' +
        which +
        '\')" aria-label="Inspect ' +
        label.toLowerCase() +
        " pile, " +
        count +
        ' cards"><span class="ts-pile-symbol">' +
        symbol +
        "</span><small>" +
        label +
        '</small><span class="ts-pile-count">' +
        count +
        " cards</span></button>";
      rail.appendChild(el);
    }
  }
  renderBattle = function () {
    coreRenderBattle.apply(this, arguments);
    const battle = document.querySelector(".battle.act-battle");
    if (!battle) {
      document.body.classList.remove("ts-battle-screen");
      return;
    }
    updateRelicPosition(battle);
    document.body.classList.add("ts-battle-screen");
    updateCaptainControls(battle);
    updatePiles(battle);
    if (B && screen === "battle") save();
  };
  const app = document.getElementById("app");
  if (app) {
    const observer = new MutationObserver(function () {
      if (!document.querySelector(".battle.act-battle")) document.body.classList.remove("ts-battle-screen");
    });
    observer.observe(app, { childList: true });
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-reward-direct-selection-v4
   ════════════════════════════════════════════════════════════════════ */
// Direct pointer handling runs before click/hover preview interception.
// Click is retained for keyboard and accessibility, but the pointer guard prevents duplicates.
var tsRewardPointerHandled = new WeakSet();
function tsRewardCommit(kind, id, btn) {
  if (!R || !R.reward || !btn || !btn.isConnected) return;
  if (kind === "card") {
    if (R.reward.stage === "trinket" || R.reward.stage === "champion" || !R.reward.ids.includes(id)) return;
    if (tsNamedOwned(id)) {
      toast("This mercenary is already recruited. Choose another reward.");
      return;
    }
    chooseReward(id);
  } else if (kind === "trinket") {
    if (R.reward.stage !== "trinket" || !R.reward.trinkets.includes(id)) return;
    chooseTrinket(id);
  }
}
function tsRewardPointer(event, kind, id) {
  if (event.button !== 0 && event.pointerType === "mouse") return;
  const btn = event.currentTarget;
  tsRewardPointerHandled.add(btn);
  tsRewardCommit(kind, id, btn);
}
function tsRewardClick(event, kind, id) {
  const btn = event.currentTarget;
  if (tsRewardPointerHandled.has(btn)) {
    event.preventDefault();
    return;
  }
  tsRewardCommit(kind, id, btn);
}

/* ════════════════════════════════════════════════════════════════════
   ts-expanded-road-encounters-v1
   ════════════════════════════════════════════════════════════════════ */
/* Tsaragor: encounter-exclusive rewards and meaningful road decisions. */
(function () {
  const specialCards = [];
  function unitCard(id, name, company, cost, atk, hp, img, role, text, extra = {}) {
    troop(id, name, cost, atk, hp, img, role, { company, rare: true, eventOnly: true, text, ...extra });
    CARD_LORE[id] = text + " Only found through a road encounter.";
    CARD_ART[id] = EMBEDDED_ASSETS[img];
    specialCards.push(id);
  }
  function tactic(id, name, company, cost, text, effect, img) {
    spell(id, name, cost, text, effect, img, { company, rare: true, eventOnly: true });
    CARD_LORE[id] = text + " A tactic learned on the road, never sold by quartermasters.";
    CARD_ART[id] = EMBEDDED_ASSETS[img];
    specialCards.push(id);
  }
  unitCard(
    "ts_oath_standard",
    "Oathbound Standard",
    0,
    2,
    1,
    6,
    "vow",
    "support",
    "Guard. Deployment: summon a Recruit immediately left and right, only if those positions are empty.",
    { guard: true, entry: "recruits" },
  );
  tactic(
    "ts_last_volley",
    "Last Light Volley",
    0,
    2,
    "Deal 3 damage to all enemy units.",
    "volley",
    "soldier",
  );
  unitCard(
    "ts_cinder_witness",
    "Cinder Witness",
    1,
    2,
    2,
    3,
    "rites",
    "follower",
    "Death or sacrifice: draw a card.",
    { death: "draw" },
  );
  tactic(
    "ts_blood_ledger",
    "The Blood Ledger",
    1,
    1,
    "Lose 3 health; draw 2 cards and gain 1 energy.",
    "bloodprice",
    "flesh",
  );
  unitCard(
    "ts_iron_remnant",
    "Iron Remnant",
    2,
    3,
    3,
    7,
    "vow",
    "veteran",
    "Guard. An old soldier whose shield bears no heraldry.",
    { guard: true },
  );
  tactic("ts_final_resolve", "The Last Oath", 2, 1, "Give an ally +2 attack for this battle.", "buff", "vow");
  unitCard(
    "ts_moon_hound",
    "Moon-Scarred Hound",
    3,
    2,
    3,
    4,
    "hound",
    "beast",
    "Gains +1 attack for each other deployed Wolf.",
    { beast: true, wolf: true, subtype: "Wolf" },
  );
  tactic(
    "ts_wild_covenant",
    "Wild Covenant",
    3,
    1,
    "Give a beast +1 attack and +3 health. Requires a living handler.",
    "bond",
    "hound",
  );
  tactic(
    "ts_crossroads",
    "Crossroads Stratagem",
    null,
    1,
    "Choose an enemy field. It and its neighbors are Vulnerable this turn (double damage).",
    "crossroads",
    "soldier",
  );
  tactic(
    "ts_ashen_salve",
    "Ashen Salve",
    null,
    2,
    "Give an allied unit Hunt and Devour (2) for the battle. Exhaust.",
    "ashenSalve",
    "flesh",
  );
  C.ts_ashen_salve.exhaust = true;
  tactic(
    "ts_broken_shield",
    "Broken Shield Drill",
    null,
    1,
    "Give an allied unit Guard for the battle and 2 Armor.",
    "armor",
    "vow",
  );
  Object.assign(C.ts_broken_shield, { amount: 2, giveGuard: true });
  tactic("ts_ration_book", "Ration Book", null, 1, "Heal an allied unit for 2.", "fielddressing", "soldier");
  C.ts_ration_book.amount = 2;

  // Illustrated event-only cards and illustrated encounter backdrops.
  EMBEDDED_ASSETS["ts_oath_standard"] = "assets/a01da78fd42a.jpg";
  EMBEDDED_ASSETS["ts_last_volley"] = "assets/202ef9966ef7.jpg";
  EMBEDDED_ASSETS["ts_cinder_witness"] = "assets/d0948dd5de86.jpg";
  EMBEDDED_ASSETS["ts_blood_ledger"] = "assets/0ee8c851b247.jpg";
  EMBEDDED_ASSETS["ts_iron_remnant"] = "assets/18431f6d546b.jpg";
  EMBEDDED_ASSETS["ts_final_resolve"] = "assets/43312fc447c2.jpg";
  EMBEDDED_ASSETS["ts_moon_hound"] = "assets/13d68992de39.jpg";
  EMBEDDED_ASSETS["ts_wild_covenant"] = "assets/7e7a386fbc09.jpg";
  EMBEDDED_ASSETS["ts_crossroads"] = "assets/ed2853a796a9.jpg";
  EMBEDDED_ASSETS["ts_ashen_salve"] = "assets/a65d92da1f85.jpg";
  EMBEDDED_ASSETS["ts_broken_shield"] = "assets/c05c43a7fa78.jpg";
  EMBEDDED_ASSETS["ts_ration_book"] = "assets/06b028def0c5.jpg";
  EMBEDDED_ASSETS["ts_scene_0_0"] = "assets/714e65609ff6.jpg";
  EMBEDDED_ASSETS["ts_scene_0_1"] = "assets/bdbbdcb5d75a.jpg";
  EMBEDDED_ASSETS["ts_scene_0_2"] = "assets/88799dc7c9e5.jpg";
  EMBEDDED_ASSETS["ts_scene_0_3"] = "assets/fdc52836f635.jpg";
  EMBEDDED_ASSETS["ts_scene_0_4"] = "assets/ade80bebb9a8.jpg";
  EMBEDDED_ASSETS["ts_scene_1_0"] = "assets/a05590e67431.jpg";
  EMBEDDED_ASSETS["ts_scene_1_1"] = "assets/663b6a06738e.jpg";
  EMBEDDED_ASSETS["ts_scene_1_2"] = "assets/4e97e7e94bcb.jpg";
  EMBEDDED_ASSETS["ts_scene_1_3"] = "assets/93f941e640df.jpg";
  EMBEDDED_ASSETS["ts_scene_1_4"] = "assets/19e22fdd978e.jpg";
  EMBEDDED_ASSETS["ts_scene_2_0"] = "assets/183bb3fc80dc.jpg";
  EMBEDDED_ASSETS["ts_scene_2_1"] = "assets/8f928e966a09.jpg";
  EMBEDDED_ASSETS["ts_scene_2_2"] = "assets/6b6f2bf47219.jpg";
  EMBEDDED_ASSETS["ts_scene_2_3"] = "assets/2c78bd0dfcaf.jpg";
  EMBEDDED_ASSETS["ts_scene_2_4"] = "assets/82477193ee2b.jpg";
  C["ts_oath_standard"].img = "ts_oath_standard";
  CARD_ART["ts_oath_standard"] = EMBEDDED_ASSETS["ts_oath_standard"];
  C["ts_last_volley"].img = "ts_last_volley";
  CARD_ART["ts_last_volley"] = EMBEDDED_ASSETS["ts_last_volley"];
  C["ts_cinder_witness"].img = "ts_cinder_witness";
  CARD_ART["ts_cinder_witness"] = EMBEDDED_ASSETS["ts_cinder_witness"];
  C["ts_blood_ledger"].img = "ts_blood_ledger";
  CARD_ART["ts_blood_ledger"] = EMBEDDED_ASSETS["ts_blood_ledger"];
  C["ts_iron_remnant"].img = "ts_iron_remnant";
  CARD_ART["ts_iron_remnant"] = EMBEDDED_ASSETS["ts_iron_remnant"];
  C["ts_final_resolve"].img = "ts_final_resolve";
  CARD_ART["ts_final_resolve"] = EMBEDDED_ASSETS["ts_final_resolve"];
  C["ts_moon_hound"].img = "ts_moon_hound";
  CARD_ART["ts_moon_hound"] = EMBEDDED_ASSETS["ts_moon_hound"];
  C["ts_wild_covenant"].img = "ts_wild_covenant";
  CARD_ART["ts_wild_covenant"] = EMBEDDED_ASSETS["ts_wild_covenant"];
  C["ts_crossroads"].img = "ts_crossroads";
  CARD_ART["ts_crossroads"] = EMBEDDED_ASSETS["ts_crossroads"];
  C["ts_ashen_salve"].img = "ts_ashen_salve";
  CARD_ART["ts_ashen_salve"] = EMBEDDED_ASSETS["ts_ashen_salve"];
  C["ts_broken_shield"].img = "ts_broken_shield";
  CARD_ART["ts_broken_shield"] = EMBEDDED_ASSETS["ts_broken_shield"];
  C["ts_ration_book"].img = "ts_ration_book";
  CARD_ART["ts_ration_book"] = EMBEDDED_ASSETS["ts_ration_book"];
  const specialRelics = {
    ts_crowsign: {
      name: "Crow-Signed Contract",
      text: "At the start of each battle, gain 1 extra energy on the first turn.",
      eventOnly: true,
    },
    ts_bonewhistle: {
      name: "Bone Whistle",
      text: "The first beast deployed each battle gains +2 attack.",
      eventOnly: true,
    },
    ts_votive: {
      name: "Votive of the Nameless",
      text: "Your first sacrifice each battle draws 2 cards.",
      eventOnly: true,
    },
    ts_ironseal: {
      name: "Seal of the Unbroken",
      text: "At the start of each battle, grant 5 armor to your first deployed unit.",
      eventOnly: true,
    },
    ts_roadtithe: {
      name: "Tollkeeper’s Purse",
      text: "Each battle victory awards 6 additional gold.",
      eventOnly: true,
    },
    ts_wolfglass: {
      name: "Wolfglass Charm",
      text: "Draw 2 extra cards on the first turn of each battle.",
      eventOnly: true,
    },
  };
  Object.assign(T, specialRelics);
  PORTRAIT_ART["t_ts_crowsign"] = "assets/64b066609e51.png";
  PORTRAIT_ART["t_ts_bonewhistle"] = "assets/073403133403.png";
  PORTRAIT_ART["t_ts_votive"] = "assets/4760254d6b5f.png";
  PORTRAIT_ART["t_ts_ironseal"] = "assets/201a50c0b8df.png";
  PORTRAIT_ART["t_ts_roadtithe"] = "assets/a1bf9033afc6.png";
  PORTRAIT_ART["t_ts_wolfglass"] = "assets/5721a23f2ec6.png";

  // Never offer encounter-exclusive prizes through ordinary victory, elite, or shop pools.
  for (let i = 0; i < REWARDS.length; i++)
    REWARDS[i] = REWARDS[i].filter((id) => !NAMED.includes(id) && !C[id]?.eventOnly);
  const baseTrinketPool = trinketPool;
  trinketPool = function () {
    return baseTrinketPool().filter((id) => !T[id].eventOnly);
  };
  const baseChoices = cardChoices;
  cardChoices = function (rare = false) {
    return baseChoices(rare).filter((id) => !NAMED.includes(id) && !C[id]?.eventOnly);
  };
  const oldShop = shop;
  shop = function () {
    if (R?.active?.type === "shop" && R.active.stock)
      R.active.stock = R.active.stock.filter((id) => !NAMED.includes(id) && !C[id]?.eventOnly);
    oldShop();
  };
  const oldBuy = buy;
  buy = function (id) {
    if (NAMED.includes(id) || C[id]?.eventOnly)
      return toast("This card can only be found during a road encounter.");
    oldBuy(id);
  };
  const oldChoose = chooseReward;
  chooseReward = function (id) {
    if (id && (NAMED.includes(id) || C[id]?.eventOnly))
      return toast("This card can only be found during a road encounter.");
    oldChoose(id);
  };
  // Older runs may have legacy stock; remove it safely.
  const TS_ENCOUNTER_SCENES = {
    "The Tollkeeper’s Ledger": "assets/5594692be94c.jpg",
    "A Company at the Ford": "assets/5ffb4ba335d3.jpg",
    "The Gallows Orchard": "assets/ac20c7d252a4.jpg",
    "The Crow-Marked Caravan": "assets/bd7dbef4783e.jpg",
    "The Border Shrine": "assets/542df4626539.jpg",
    "The Field of Unburied Names": "assets/813342b59a04.jpg",
    "The Burning Apothecary": "assets/7535a362201e.jpg",
    "The Broken Standard": "assets/15f6d98f254d.jpg",
    "The Bone Whistle": "assets/1d47ae172292.jpg",
    "The Last Quartermaster": "assets/adcfc615c36a.jpg",
    "The Procession Without Bells": "assets/5bb012a5e797.jpg",
    "The Abbey’s Last Watch": "assets/448f6bc6c41e.jpg",
    "The Choir Beneath the Marsh": "assets/336bbd468a73.jpg",
    "The Unlit Chapel": "assets/6282b220a605.jpg",
    "The Grave of the Nameless": "assets/f58f119d5372.jpg",
    "Mara Vesk — The Standardless": "assets/1d3a1a1ddec4.jpg",
    "Isel — The Ash Choir": "assets/8cf3300d3eab.jpg",
    "Torren Grey — The Last Shield": "assets/a77029a98aa3.jpg",
    "Nara Fen — Wolf-Sister": "assets/5d8c1d31a6cf.jpg",
  };
  window.TS_ENCOUNTER_SCENES = TS_ENCOUNTER_SCENES;
  const actNames = ["Riverside Road", "Warlands", "Bellless Abbey"];
  const encounterBook = [
    [
      [
        "The Tollkeeper’s Ledger",
        "A ruined tollhouse holds a register of extorted villages. Its last keeper offers a bargain.",
        [
          ["Burn the ledger · gain 20 gold, lose 4 health", { gold: 20, hp: -4 }],
          ["Keep the evidence · gain a neutral tactic", { card: "ts_crossroads" }],
          [
            "Seize the hidden strongbox · gain a rare trinket, lose 8 health",
            { trinket: "ts_roadtithe", hp: -8 },
          ],
        ],
      ],
      [
        "A Company at the Ford",
        "Stranded sellswords ask you to choose who gets across before nightfall.",
        [
          ["Escort the wounded · heal 10", { hp: 10 }],
          ["Take their abandoned standard · exclusive company card", { faction: true }],
          ["Demand a crossing toll · gain 30 gold, lose 5 health", { gold: 30, hp: -5 }],
        ],
      ],
      [
        "The Gallows Orchard",
        "A deserter hangs above a chest of army pay. A watchman begs you not to disturb the dead.",
        [
          ["Cut the deserter down · gain 5 maximum health", { max: 5 }],
          ["Claim the army pay · gain 26 gold", { gold: 26 }],
          ["Search his effects · gain a neutral defensive card", { card: "ts_broken_shield" }],
        ],
      ],
      [
        "The Crow-Marked Caravan",
        "A trader sells a contract signed in black wax. The seal is warm to the touch.",
        [
          ["Buy the contract · 16 gold, unique trinket", { cost: 16, trinket: "ts_crowsign" }],
          ["Steal the wagon’s supplies · lose 6 health, gain 22 gold", { hp: -6, gold: 22 }],
          ["Treat the wounded teamsters · gain a neutral healing card", { card: "ts_ashen_salve" }],
        ],
      ],
      [
        "The Border Shrine",
        "An abandoned roadside shrine has one candle still burning.",
        [
          ["Leave an offering · 10 gold, gain 8 maximum health", { cost: 10, max: 8 }],
          ["Take the votive · unique trinket, lose 7 health", { hp: -7, trinket: "ts_votive" }],
          ["Make camp beneath its arch · heal 12", { hp: 12 }],
        ],
      ],
    ],
    [
      [
        "The Field of Unburied Names",
        "A regiment lies unburied. The paymaster survived with the wages of the dead.",
        [
          ["Bury the fallen · heal 12", { hp: 12 }],
          ["Claim the pay chest · 34 gold, lose 7 health", { gold: 34, hp: -7 }],
          ["Recover their last drill · exclusive company card", { faction: true }],
        ],
      ],
      [
        "The Burning Apothecary",
        "A surgeon offers her last bottles to the highest bidder.",
        [
          ["Purchase the salve · 12 gold, gain a neutral healing card", { cost: 12, card: "ts_ashen_salve" }],
          ["Carry the injured · heal 10 and lose 8 gold", { cost: 8, hp: 10 }],
          [
            "Raid the medicine wagon · gain a unique trinket, lose 6 health",
            { hp: -6, trinket: "ts_ironseal" },
          ],
        ],
      ],
      [
        "The Broken Standard",
        "Two rival captains demand that you pledge to one side of a hopeless war.",
        [
          ["Defend the retreat · lose 8 health, gain 35 gold", { hp: -8, gold: 35 }],
          ["Refuse both banners · gain 5 maximum health", { max: 5 }],
          ["Learn the enemy formation · gain a neutral tactic", { card: "ts_crossroads" }],
        ],
      ],
      [
        "The Bone Whistle",
        "A wolf circles a battlefield scavenger carrying a carved whistle.",
        [
          ["Buy the whistle · 20 gold, unique trinket", { cost: 20, trinket: "ts_bonewhistle" }],
          ["Feed the wolf · lose 5 health, gain exclusive company card", { hp: -5, faction: true }],
          ["Drive the scavenger away · gain 22 gold", { gold: 22 }],
        ],
      ],
      [
        "The Last Quartermaster",
        "A deserted supply depot still has one locked cellar.",
        [
          ["Break the lock · lose 6 health, gain 28 gold", { hp: -6, gold: 28 }],
          ["Preserve the stores · gain neutral rations card", { card: "ts_ration_book" }],
          ["Reforge the equipment · gain a company-exclusive card", { faction: true }],
        ],
      ],
    ],
    [
      [
        "The Procession Without Bells",
        "Silent penitents carry an empty reliquary through the mist.",
        [
          ["Walk with them · heal 10", { hp: 10 }],
          ["Open the reliquary · lose 8 health, gain a unique trinket", { hp: -8, trinket: "ts_wolfglass" }],
          ["Copy the forbidden litany · gain exclusive company card", { faction: true }],
        ],
      ],
      [
        "The Abbey’s Last Watch",
        "A lone sentinel guards the passage to a monastery no one remembers.",
        [
          ["Stand beside the sentinel · gain 6 maximum health", { max: 6 }],
          ["Take his iron seal · gain a unique trinket", { trinket: "ts_ironseal" }],
          ["Study his defense · gain a neutral armour card", { card: "ts_broken_shield" }],
        ],
      ],
      [
        "The Choir Beneath the Marsh",
        "You hear voices beneath the black water. Something offers a gift for a name.",
        [
          ["Give your own name · lose 9 health, gain exclusive company card", { hp: -9, faction: true }],
          ["Offer coin instead · pay 15 gold, gain a neutral tactic", { cost: 15, card: "ts_crossroads" }],
          ["Silence the choir · heal 8", { hp: 8 }],
        ],
      ],
      [
        "The Unlit Chapel",
        "An empty chapel contains a brazier, a purse, and a blood-stained book.",
        [
          ["Read the book · gain a company-exclusive card", { faction: true }],
          ["Take the purse · gain 30 gold, lose 6 health", { gold: 30, hp: -6 }],
          ["Light the brazier · heal 14", { hp: 14 }],
        ],
      ],
      [
        "The Grave of the Nameless",
        "A final grave lies at the end of a road that has no footprints.",
        [
          ["Leave a vow · gain 5 maximum health", { max: 5 }],
          ["Take the votive · unique trinket", { trinket: "ts_votive" }],
          ["Study the old war record · gain a neutral healing card", { card: "ts_ashen_salve" }],
        ],
      ],
    ],
  ];
  const factionByCompany = [
    ["ts_oath_standard", "ts_last_volley"],
    ["ts_cinder_witness", "ts_blood_ledger"],
    ["ts_iron_remnant", "ts_final_resolve"],
    ["ts_moon_hound", "ts_wild_covenant"],
  ];
  const namedStory = [
    [
      "Mara Vesk — The Standardless",
      "A disgraced banner bearer waits beside a pile of discarded colours. Garran Vale’s men are searching for her. She will not join a company that sells its wounded.",
    ],
    [
      "Isel — The Ash Choir",
      "An ash-stained singer tends plague victims in a burnt chapel. Sereth’s confessors have demanded her surrender.",
    ],
    [
      "Torren Grey — The Last Shield",
      "A veteran holds a ruined bridge alone. He asks you to rescue the last survivors of his company before he will march again.",
    ],
    [
      "Nara Fen — Wolf-Sister",
      "A handler shields her wolves from trappers. She offers her loyalty to whoever proves that beasts are more than tools.",
    ],
  ];
  function eventIndex() {
    const pool = encounterBook[R.act];
    const visits = R.route
      .flat()
      .filter((n) => n.done && Number.isInteger(n.eventIndex))
      .sort((a, b) => b.row - a.row)
      .slice(0, pool.length - 1);
    const recent = new Set(visits.map((n) => n.eventIndex));
    const options = pool.map((_, i) => i).filter((i) => !recent.has(i));
    return options[Math.floor(Math.random() * options.length)];
  }
  function rewardCard(id) {
    if (!id || !C[id]) return;
    R.deck.push(id);
    discover(id);
    R.journal.push("Found " + C[id].name + " in a road encounter.");
  }
  function rewardRelic(id) {
    if (!id || hasT(id)) return false;
    R.trinkets = R.trinkets || [];
    R.trinkets.push(id);
    M.seenTrinkets = M.seenTrinkets || [];
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
    R.journal.push("Found " + T[id].name + " in a road encounter.");
    return true;
  }
  function storyHtml(title, description, choices, tag = "ROADSIDE ENCOUNTER") {
    screen = "stop";
    header();
    const scene =
      window.TS_ENCOUNTER_SCENES?.[title] || EMBEDDED_ASSETS["ts_scene_" + R.act + "_" + eventIndex()];
    $("#app").innerHTML = stopHTML(
      tag,
      title,
      description,
      choices
        .map((c, i) => `<button type="button" onclick="tsChooseEncounter(${i})">${c[0]}</button>`)
        .join(""),
    );
    const el = $(".journey-stop");
    if (el && scene) {
      el.classList.add("ts-illustrated-encounter");
      if (title.includes(" — ")) el.classList.add("ts-named-portrait-scene");
      // Resolve against the page: a relative url() inside a CSS variable would otherwise
      // be resolved against css/styles.css, where the art folder is not.
      el.style.setProperty("--ts-encounter-scene", `url("${new URL(scene, document.baseURI).href}")`);
    }
  }
  window.tsChooseEncounter = function (i) {
    if (!R?.active || R.active.type !== "event") return;
    const n = R.active,
      entry = n.tsEvent,
      choice = entry?.choices?.[i];
    if (!choice) return;
    const eff = choice[1];
    if (eff.cost && R.gold < eff.cost) return toast("You need " + eff.cost + " gold for this choice.");
    if (eff.named) {
      const id = NAMED[R.company];
      if (tsNamedOwned(id)) return toast("This mercenary has already joined you.");
      rewardCard(id);
      tsNamedMark(id);
      R.namedEncounterDone = true;
      R.journal.push("Recruited " + C[id].name + " through an encounter.");
    } else {
      if (eff.cost) R.gold -= eff.cost;
      if (eff.gold) R.gold += eff.gold;
      if (eff.max) {
        R.max += eff.max;
        R.hp += eff.max;
      }
      if (eff.hp) R.hp = Math.max(1, Math.min(R.max, R.hp + eff.hp));
      if (eff.card) rewardCard(eff.card);
      if (eff.faction) rewardCard(factionByCompany[R.company][(n.row + n.lane) % 2]);
      if (eff.trinket) {
        if (!rewardRelic(eff.trinket)) {
          R.gold += 16;
          R.journal.push("Already owned the offered trinket; recovered 16 gold instead.");
        }
      }
      if (eff.skipNamed) R.namedEncounterDone = true;
    }
    R.journal.push("Encounter: " + entry.title + " — " + choice[0].split(" · ")[0]);
    completeStop();
  };
  eventStop = function () {
    if (!R?.active || R.active.type !== "event") return;
    const n = R.active;
    if (!n.tsEvent) {
      const namedId = NAMED[R.company];
      if (canMeetMercenary() && (n.mercenary || !R.route[0][0].randomizedRoute)) {
        const story = namedStory[R.company];
        n.tsEvent = {
          title: story[0],
          description: story[1],
          choices: [
            ["Help them and recruit " + C[namedId].name + " · unique named mercenary", { named: true }],
            ["Accept their payment and leave · 28 gold, forgo recruitment", { gold: 28, skipNamed: true }],
            ["Tend the survivors instead · heal 12, forgo recruitment", { hp: 12, skipNamed: true }],
          ],
          tag: "A FATEFUL MEETING",
        };
      } else {
        n.eventIndex = eventIndex();
        const e = encounterBook[R.act][n.eventIndex];
        n.tsEvent = {
          title: e[0],
          description: e[1],
          choices: e[2],
          tag: actNames[R.act].toUpperCase() + " · ROAD ENCOUNTER",
        };
      }
      save();
    }
    storyHtml(n.tsEvent.title, n.tsEvent.description, n.tsEvent.choices, n.tsEvent.tag);
  };
  // Ensure new event relics actually do what their descriptions promise.
  window.TS_DEV_ENCOUNTER_BOOK = encounterBook;
  window.TS_DEV_NAMED_STORY = namedStory;
  const oldNewTurn = newTurn;
  newTurn = function () {
    oldNewTurn();
    if (!B) return;
    if (B.turn === 1) {
      if (tsOldT("ts_crowsign")) B.energy++;
      if (tsOldT("ts_ironseal")) tsGrantArmor(5);
      if (tsOldT("ts_wolfglass")) draw(2);
    }
  };
  const oldSummon = summon;
  summon = function (id) {
    const before = B?.allies?.length || 0;
    const ok = oldSummon(id);
    if (ok && B && B.allies.length > before && C[id]?.beast && tsOldT("ts_bonewhistle") && !B.tsWhistleUsed) {
      B.allies[B.allies.length - 1].atk += 2;
      B.tsWhistleUsed = true;
    }
    return ok;
  };
  const oldBeginBattle = beginBattle;
  beginBattle = function () {
    oldBeginBattle();
    if (B) B.tsWhistleUsed = false;
  };
  const oldSacrifice = sacrifice;
  sacrifice = function (u) {
    const count = B?.sacrifices || 0;
    oldSacrifice(u);
    if (B && tsOldT("ts_votive") && B.sacrifices > count && !B.tsVotiveUsed) {
      draw(2);
      B.tsVotiveUsed = true;
    }
  };
  const oldVictory = victory;
  victory = function () {
    if (R && tsOldT("ts_roadtithe")) R.gold += 6;
    oldVictory();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-codex-navigation-v2
   ════════════════════════════════════════════════════════════════════ */
(function () {
  window.tsCompanyHeraldry = [
    "assets/a067e6b805eb.jpg",
    "assets/b0d628f1c918.jpg",
    "assets/42648a34f851.jpg",
    "assets/ed112219a565.jpg",
  ];
  const previousCodex = codex;
  const tabs = [
    ["cards", "Cards"],
    ["companies", "Companies & Captains"],
    ["heroes", "Heroes & Villains"],
    ["trinkets", "Trinkets"],
    ["enemies", "Enemies"],
  ];
  const factionLabels = ["Murrows Wings", "The Scarelet Plague", "The Forsaken", "Beastmasters"];
  let currentFaction = "all";
  function nav(tab) {
    return `<div class="ts-codex-main"><div class="codex-tabs">${tabs.map(([id, label]) => `<button class="${tab === id ? "active" : ""}" onclick="codex('${id}')">${label}</button>`).join("")}</div></div>`;
  }
  function factionOf(id) {
    const c = C[id];
    if (!c) return -1;
    if (typeof c.company === "number") return c.company;
    if (typeof c.faction === "number") return c.faction;
    for (let i = 0; i < 4; i++)
      if (
        (REWARDS[i] || []).includes(id) ||
        ((DECKS[i] || []).includes(id) && !(DECKS.filter((d) => d.includes(id)).length > 1))
      )
        return i;
    return -1;
  }
  function cards(faction) {
    if (faction !== undefined) currentFaction = faction;
    const ids = Object.keys(C).filter((id) => id !== "free_recruit" && !C[id].enemy);
    const counts = ["all", "0", "1", "2", "3", "neutral"].map(
      (k) =>
        ids.filter((id) => k === "all" || (k === "neutral" ? factionOf(id) < 0 : factionOf(id) === Number(k)))
          .length,
    );
    const keys = ["all", "0", "1", "2", "3", "neutral"];
    const labels = ["All Cards", ...factionLabels, "Neutral"];
    const selected = keys.includes(String(currentFaction)) ? String(currentFaction) : "all";
    const shown = ids.filter(
      (id) =>
        selected === "all" ||
        (selected === "neutral" ? factionOf(id) < 0 : factionOf(id) === Number(selected)),
    );
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex · Cards</h2>${nav("cards")}<div class="ts-codex-factions">${keys.map((k, i) => `<button class="${selected === k ? "active" : ""}" onclick="codexCardsFaction('${k}')">${labels[i]} · ${counts[i]}</button>`).join("")}</div><div class="ts-codex-content"><p>${shown.length} cards · ${labels[keys.indexOf(selected)]}. Discoveries persist between runs.</p><div class="grid">${shown.map((id) => (hasUpgradePaths(id) ? codexUpgradeCard(id) : window.tsDevFullLibrary === true || M.seen.includes(id) ? card(id) : `<div class="card ts-undiscovered-card"><div class="ts-unknown-mark">?</div><h3>Undiscovered</h3><div class="ts-unknown-art">✦</div><div class="type">UNKNOWN CARD</div><div class="ts-unknown-copy">Discover this card during a run.</div></div>`)).join("")}</div></div>`,
      true,
    );
  }
  window.codexCardsFaction = function (f) {
    cards(f);
  };
  codex = function (tab = "cards") {
    if (tab === "cards") {
      cards();
      return;
    }
    previousCodex(tab);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    const existing = dialog.querySelector(".codex-tabs");
    if (existing) {
      existing.outerHTML = nav(tab);
    } else {
      const back = [...dialog.querySelectorAll("button")].find(
        (b) => b.textContent.trim() === "Back to cards",
      );
      if (back) back.remove();
      const title = dialog.querySelector("h2");
      if (title) title.insertAdjacentHTML("afterend", nav(tab));
    }
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-profile-tracker
   ════════════════════════════════════════════════════════════════════ */
/* Persistent player statistics; entirely separate from run saves and Codex discoveries. */
(function () {
  "use strict";
  const KEY = "tsaragor_player_profile_v1";
  const empty = () => ({
    runs: 0,
    completed: 0,
    wins: 0,
    battles: 0,
    cardsPlayed: 0,
    companies: [0, 0, 0, 0],
    cards: {},
    captains: {},
    firstRunAt: 0,
  });
  function load() {
    try {
      const x = JSON.parse(localStorage.getItem(KEY) || "null");
      return x && typeof x === "object" ? Object.assign(empty(), x) : empty();
    } catch (e) {
      return empty();
    }
  }
  let stats = load();
  function store() {
    try {
      localStorage.setItem(KEY, JSON.stringify(stats));
    } catch (e) {}
  }
  function testing() {
    return (
      document.body.classList.contains("ts-dev-active") || !!window.tsDevActive || !!window.tsDeveloperMode
    );
  }
  const oldMenu = menu;
  menu = function () {
    const result = oldMenu.apply(this, arguments);
    const buttons = document.querySelector(".menu-buttons");
    if (buttons && !buttons.querySelector(".ts-profile-menu-button")) {
      const b = document.createElement("button");
      b.className = "ts-profile-menu-button";
      b.innerHTML = "Profile <span>IV →</span>";
      b.onclick = () => window.tsProfile();
      const historyButton = [...buttons.querySelectorAll("button")].find((el) =>
        el.textContent.includes("Run History"),
      );
      if (historyButton) buttons.insertBefore(b, historyButton);
      else buttons.appendChild(b);
    }
    return result;
  };
  const oldBegin = beginRun;
  beginRun = function () {
    const ok = choice.captain < M.unlocks[choice.company];
    const company = choice.company,
      captain = choice.captain;
    const result = oldBegin.apply(this, arguments);
    if (ok && !testing() && R && !R.over) {
      stats.runs++;
      stats.companies[company] = (stats.companies[company] || 0) + 1;
      const key = company + ":" + captain;
      stats.captains[key] = (stats.captains[key] || 0) + 1;
      if (!stats.firstRunAt) stats.firstRunAt = Date.now();
      store();
    }
    return result;
  };
  const oldPay = pay;
  pay = function (i) {
    const id = B && B.hand && B.hand[i];
    const result = oldPay.apply(this, arguments);
    if (id && result === id && !testing()) {
      stats.cardsPlayed++;
      stats.cards[id] = (stats.cards[id] || 0) + 1;
      store();
    }
    return result;
  };
  const oldVictory = victory;
  victory = function () {
    if (!testing()) {
      stats.battles++;
      store();
    }
    return oldVictory.apply(this, arguments);
  };
  const oldFinish = finishRun;
  finishRun = function (win, ending) {
    if (R && !R.over && !testing()) {
      stats.completed++;
      if (win) stats.wins++;
      store();
    }
    return oldFinish.apply(this, arguments);
  };
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  function profile() {
    screen = "profile";
    closeModal();
    header();
    const historic = Array.isArray(M.history) ? M.history : [];
    const runs = Math.max(stats.runs, historic.length),
      finished = Math.max(stats.completed, historic.length);
    const wins = Math.max(stats.wins, historic.filter((h) => h.win).length);
    const companyCounts = CO.map((c, i) =>
      Math.max(stats.companies[i] || 0, historic.filter((h) => h.company === i).length),
    );
    const totalCompany = companyCounts.reduce((a, b) => a + b, 0);
    const favIndex = companyCounts.indexOf(Math.max(...companyCounts));
    const mostPlayed = Object.entries(stats.cards)
      .filter(([id, n]) => C[id] && n > 0)
      .sort((a, b) => b[1] - a[1])[0];
    const awards = [
      ["first", "First Contract", "Begin your first mercenary run.", runs >= 1, "⚑"],
      ["veteran", "Seasoned Commander", "Complete 5 expeditions.", finished >= 5, "⚔"],
      ["road", "Road-Worn", "Complete 20 expeditions.", finished >= 20, "✦"],
      ["victory", "The Road Endures", "Win a complete campaign.", wins >= 1, "♛"],
      ["champion", "Conqueror of Tsaragor", "Win 5 complete campaigns.", wins >= 5, "♜"],
      [
        "variety",
        "Four Standards",
        "Lead all four mercenary companies.",
        companyCounts.every((n) => n > 0),
        "❖",
      ],
      ["cards", "A Hand Well Played", "Play 100 cards across battles.", stats.cardsPlayed >= 100, "✧"],
      ["cards500", "Master Tactician", "Play 500 cards across battles.", stats.cardsPlayed >= 500, "✥"],
      ["battles", "Battle-Hardened", "Win 25 battles.", stats.battles >= 25, "⚒"],
    ];
    const achieved = awards.filter((a) => a[3]).length;
    const bars = CO.map(
      (c, i) =>
        `<div class="ts-profile-bar-row"><span>${esc(c.name)}</span><div class="ts-profile-bar"><span style="width:${totalCompany ? Math.round((companyCounts[i] / Math.max(...companyCounts)) * 100) : 0}%"></span></div><b>${companyCounts[i]}</b></div>`,
    ).join("");
    const favorite = totalCompany
      ? `<div class="ts-profile-feature">${window.tsCompanyHeraldry && window.tsCompanyHeraldry[favIndex] ? `<img src="${window.tsCompanyHeraldry[favIndex]}" alt="">` : ""}<div><small>MOST PLAYED COMPANY</small><br><strong>${esc(CO[favIndex].name)}</strong><p class="muted">${companyCounts[favIndex]} runs started</p></div></div>`
      : '<p class="muted">Begin a run to establish your favourite company.</p>';
    const cardFav = mostPlayed
      ? `<div class="ts-profile-feature"><img src="${CARD_ART[mostPlayed[0]] || EMBEDDED_ASSETS[C[mostPlayed[0]].img]}" alt=""><div><small>MOST PLAYED CARD</small><br><strong>${esc(C[mostPlayed[0]].name)}</strong><p class="muted">Played ${mostPlayed[1]} times</p></div></div>`
      : '<p class="muted">Play cards in battle to start tracking your favourites. Older plays were not recorded.</p>';
    $("#app").innerHTML =
      `<section class="ts-profile"><div class="ts-profile-top"><div><small>THE MERCENARY'S RECORD</small><h1>Player Profile</h1><p class="lead">Your history across the roads of Tsaragor.</p></div><button onclick="menu()">← Main Menu</button></div><div class="ts-profile-stats"><div class="ts-profile-stat"><small>RUNS STARTED</small><strong>${runs}</strong></div><div class="ts-profile-stat"><small>CAMPAIGNS WON</small><strong>${wins}</strong></div><div class="ts-profile-stat"><small>BATTLES WON</small><strong>${stats.battles}</strong></div><div class="ts-profile-stat"><small>CARDS PLAYED</small><strong>${stats.cardsPlayed}</strong></div></div><div class="ts-profile-grid"><div class="ts-profile-panel"><h2>Company Allegiance</h2>${favorite}${bars}</div><div class="ts-profile-panel"><h2>Favourite Card</h2>${cardFav}<p class="muted">Card usage counts successful plays, including deployed units. Tracking begins with this version.</p></div></div><div class="ts-profile-panel" style="margin-top:18px"><div class="ts-profile-top"><h2>Achievements</h2><small>${achieved} / ${awards.length} UNLOCKED</small></div><div class="ts-profile-achievements">${awards.map((a) => `<div class="ts-profile-achievement ${a[3] ? "" : "locked"}"><span class="symbol">${a[3] ? a[4] : "◇"}</span><div><b>${esc(a[1])}</b><p>${esc(a[2])}</p><small>${a[3] ? "UNLOCKED" : "LOCKED"}</small></div></div>`).join("")}</div></div><p class="muted">Past runs in the Chronicles of the Fallen contribute to historical run and victory totals where available. Detailed card plays, battles won, and new achievements are tracked from this update onward. Developer Mode does not contribute to your profile.</p></section>`;
  }
  window.tsProfile = profile;
})();

/* ════════════════════════════════════════════════════════════════════
   ts-act-enemy-effects
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const neighbor = (a, b) => Math.abs(a.slot - b.slot) === 1;
  const alive = () => (B && B.foes ? B.foes : []);
  const oldEnemyAttack = enemyAttack;
  enemyAttack = function (u) {
    let n = oldEnemyAttack(u);
    if (!B) return n;
    if (u.id === "cutthroat_captain" || u.id === "ashen_sergeant") return n;
    n += alive().filter(
      (x) => x !== u && neighbor(x, u) && ["cutthroat_captain", "ashen_sergeant"].includes(x.id),
    ).length;
    return Math.max(0, n);
  };
  const oldEffectiveAttack = effectiveAttack;
  effectiveAttack = function (u, enemy = false) {
    let a = oldEffectiveAttack.apply(this, arguments);
    if (B && u && B.allies.includes(u) && B.foes.some((f) => f.id === "confessor" && f.slot === u.slot))
      a = Math.max(0, a - 1);
    return a;
  };
  const oldCleanup = cleanup;
  cleanup = function () {
    if (B && B.foes) {
      const dead = B.foes.filter((u) => u.hp <= 0 && !u.tsDeathDone);
      dead.forEach((u) => {
        u.tsDeathDone = true;
        if (u.id === "wax_martyr") {
          B.hp -= 2;
          addLog("Waxbound Martyr: Deathrattle deals 2 damage to your captain.");
        }
        B.foes
          .filter((f) => f !== u && f.hp > 0 && f.id === "reliquary_keeper")
          .forEach((f) => {
            f.atk++;
            addLog("Reliquary Keeper grows stronger from the death.");
          });
      });
    }
    return oldCleanup.apply(this, arguments);
  };

  // The formation AI calls enemyAttack and targetFor; rest turns deal zero.
  const attackBeforeRest = enemyAttack;
  enemyAttack = function (u) {
    if (u.tsResting) return 0;
    return attackBeforeRest(u);
  };
  // Apply Deploy and Charge abilities after the existing reinforcement routine.
})();

/* ════════════════════════════════════════════════════════════════════
   ts-unit-armor-rework
   ════════════════════════════════════════════════════════════════════ */
(function () {
  window.tsDamageUnit = function (u, n) {
    if (!u || !Number.isFinite(n) || n <= 0) return;
    if (
      u.striderVulnerable ||
      u.maraVulnerable ||
      (B?.crossroadsFields?.includes(u.slot) && B.foes.includes(u))
    )
      n *= 2;
    const armor = Math.max(0, Number(u.armor) || 0);
    const blocked = Math.min(armor, n);
    u.armor = armor - blocked;
    u.hp -= n - blocked;
  };
  window.tsGrantArmor = function (n, target) {
    if (!B || !Number.isFinite(n) || n <= 0) return;
    const units = B.allies || [];
    if (!units.length) {
      B.pendingUnitArmor = (B.pendingUnitArmor || 0) + n;
      return;
    }
    const u = target || units.slice().sort((a, b) => (a.armor || 0) - (b.armor || 0))[0];
    u.armor = Math.min(20, (u.armor || 0) + n);
  };
  window.tsStripArmor = function (n) {
    if (!B) return;
    const units = (B.allies || []).filter((u) => u.armor > 0).sort((a, b) => b.armor - a.armor);
    let left = n;
    for (const u of units) {
      const k = Math.min(left, u.armor);
      u.armor -= k;
      left -= k;
      if (!left) break;
    }
    B.hp -= n;
  };
  const oldUnit = unit;
  unit = function (id) {
    const u = oldUnit(id);
    u.armor = 0;
    return u;
  };
  const oldSummon = summon;
  summon = function (id) {
    const before = B?.allies?.length || 0;
    const ok = oldSummon(id);
    if (ok && B && B.allies.length > before) {
      const u = B.allies[B.allies.length - 1];
      if (B.pendingUnitArmor) {
        u.armor = Math.min(20, (u.armor || 0) + B.pendingUnitArmor);
        B.pendingUnitArmor = 0;
      }
      if (["champion", "torren_grey", "garran_vale", "sereth_cinder", "veska_thorn"].includes(id) && !C[id]?.tsV2Base) {
        const n = {
          champion: 5,
          torren_grey: 2,
          garran_vale: 2,
          sereth_cinder: B.allies.length,
          veska_thorn: 2,
        }[id];
        u.armor = Math.min(20, (u.armor || 0) + n);
      }
    }
    return ok;
  };
  const oldBegin = beginBattle;
  beginBattle = function () {
    oldBegin();
    if (B) {
      B.armor = 0;
      B.allies.forEach((u) => (u.armor ??= 0));
      B.foes.forEach((u) => (u.armor ??= 0));
    }
  };
  const oldBuff = buffUnit;
  buffUnit = function (u, c) {
    oldBuff(u, c);
    if (c.effect === "armor") tsGrantArmor(6, u);
  };
  // The two armor tactics now target units rather than granting commander armor.
  const oldPlay = play;
  play = function (i) {
    if (!B || !B.hand[i]) return oldPlay(i);
    const c = C[B.hand[i]];
    if (c?.effect === "armor" && B.allies.length === 0) return toast("Deploy a unit before granting armor.");
    return oldPlay(i);
  };
  const oldRender = renderBattle;
  renderBattle = function () {
    if (B) {
      B.armor = 0;
      B.allies.forEach((u) => (u.armor ??= 0));
      B.foes.forEach((u) => (u.armor ??= 0));
    }
    return oldRender();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-captain-specializations
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const CARDS = [
    {
      id: "ts_cap_0",
      name: "Shieldwall Sergeant",
      cost: 3,
      atk: 2,
      hp: 5,
      img: "soldier",
      role: "support",
      text: "Adjacent allies gain 1 armor at the start of your turn.",
      cap: 0,
      slot: 0,
      ability: "armor_adj",
      armor: 2,
      kind: "unit",
    },
    {
      id: "ts_cap_1",
      name: "Banner Adjutant",
      cost: 2,
      atk: 1,
      hp: 4,
      img: "vow",
      role: "support",
      text: "Deploy: Give adjacent allies +1 attack.",
      cap: 0,
      slot: 1,
      ability: "atk_adj",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_2",
      name: "Hold the Line",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all allied units 2 armor. If three are adjacent, give 3 instead.",
      cap: 0,
      slot: 2,
      ability: "armor_all",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_3",
      name: "Levy Captain",
      cost: 2,
      atk: 2,
      hp: 4,
      img: "soldier",
      role: "archer",
      text: "Deploy: Summon a Recruit into an empty slot.",
      cap: 1,
      slot: 0,
      ability: "recruit",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_4",
      name: "Camp Follower",
      cost: 1,
      atk: 1,
      hp: 2,
      img: "soldier",
      role: "support",
      text: "Deathrattle: Draw a card.",
      cap: 1,
      slot: 1,
      ability: "draw_death",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_5",
      name: "Press the Levy",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give your Recruits on the field +1 attack and +1 health for this battle.",
      cap: 1,
      slot: 2,
      ability: "buff_recruits",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_6",
      name: "Veteran Instructor",
      cost: 3,
      atk: 2,
      hp: 5,
      img: "vow",
      role: "support",
      text: "At the start of your turn, give an adjacent ally +1 attack.",
      cap: 2,
      slot: 0,
      ability: "train",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_7",
      name: "Hardened Spearman",
      cost: 2,
      atk: 2,
      hp: 4,
      img: "soldier",
      role: "infantry",
      text: "Deploy: Gain +1 attack for every other allied troop role, up to +2.",
      cap: 2,
      slot: 1,
      ability: "roles",
      armor: 1,
      kind: "unit",
    },
    {
      id: "ts_cap_8",
      name: "Drill Formation",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all allied soldiers +1 attack.",
      cap: 2,
      slot: 2,
      ability: "train_all",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_9",
      name: "Blood Channeler",
      cost: 2,
      atk: 2,
      hp: 3,
      img: "rites",
      role: "follower",
      text: "Deploy: Lose 2 commander health; gain +2 attack.",
      cap: 3,
      slot: 0,
      ability: "blood",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_10",
      name: "Crimson Vessel",
      cost: 2,
      atk: 1,
      hp: 4,
      img: "rites",
      role: "follower",
      text: "Deathrattle: Give adjacent allies +2 attack.",
      cap: 3,
      slot: 1,
      ability: "death_adj",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_11",
      name: "Sanguine Torrent",
      cost: 3,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Lose 3 commander health; deal 5 damage to enemy commander.",
      cap: 3,
      slot: 2,
      ability: "blood_blast",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_12",
      name: "Doomed Acolyte",
      cost: 1,
      atk: 1,
      hp: 3,
      img: "rites",
      role: "follower",
      text: "Deathrattle: Give your weakest ally 2 armor.",
      cap: 4,
      slot: 0,
      ability: "death_armor",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_13",
      name: "Ash Martyr",
      cost: 2,
      atk: 2,
      hp: 3,
      img: "rites",
      role: "follower",
      text: "Deathrattle: All other allies gain +1 attack.",
      cap: 4,
      slot: 1,
      ability: "death_all",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_14",
      name: "Martyrs Bargain",
      cost: 1,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Sacrifice your weakest ally; draw 3 cards and gain 2 energy.",
      cap: 4,
      slot: 2,
      ability: "martyr_bargain",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_15",
      name: "Plague Whisperer",
      cost: 2,
      atk: 1,
      hp: 4,
      img: "rites",
      role: "support",
      text: "Deploy: Weaken the strongest enemy unit by 2 attack.",
      cap: 5,
      slot: 0,
      ability: "weaken",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_16",
      name: "Rotbound Wretch",
      cost: 3,
      atk: 3,
      hp: 4,
      img: "flesh",
      role: "horror",
      text: "Deal +2 damage to wounded enemies.",
      cap: 5,
      slot: 1,
      ability: "wound_bonus",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_17",
      name: "Black Benediction",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "All enemies lose 1 attack this battle.",
      cap: 5,
      slot: 2,
      ability: "weaken_all",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_18",
      name: "Ironbound Oathkeeper",
      cost: 4,
      atk: 3,
      hp: 6,
      img: "vow",
      role: "veteran",
      text: "Deploy: Gain 4 armor. Retaliate: Deal 2 damage when surviving a hit.",
      cap: 6,
      slot: 0,
      ability: "retaliate",
      armor: 4,
      kind: "unit",
    },
    {
      id: "ts_cap_19",
      name: "Wall of the Lost",
      cost: 2,
      atk: 1,
      hp: 5,
      img: "vow",
      role: "veteran",
      text: "Guard. Deploy: Gain 3 armor.",
      cap: 6,
      slot: 1,
      ability: "guard_armor",
      armor: 3,
      kind: "unit",
    },
    {
      id: "ts_cap_20",
      name: "Oath of Iron",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give the allied unit with the most armor +2 attack and 3 armor.",
      cap: 6,
      slot: 2,
      ability: "iron_oath",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_21",
      name: "Lone Duelist",
      cost: 3,
      atk: 4,
      hp: 4,
      img: "vow",
      role: "duelist",
      text: "Gain +2 attack while neither adjacent slot holds an ally.",
      cap: 7,
      slot: 0,
      ability: "isolate",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_22",
      name: "Outcast Blade",
      cost: 2,
      atk: 3,
      hp: 3,
      img: "vow",
      role: "duelist",
      text: "Charge. Gain 1 armor when attacking alone.",
      cap: 7,
      slot: 1,
      ability: "solo_charge",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_23",
      name: "Single Combat",
      cost: 1,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give an isolated allied unit +3 attack this turn.",
      cap: 7,
      slot: 2,
      ability: "single_combat",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_24",
      name: "Last Survivor",
      cost: 3,
      atk: 2,
      hp: 6,
      img: "vow",
      role: "veteran",
      text: "Gain +2 attack while wounded.",
      cap: 8,
      slot: 0,
      ability: "wounded",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_25",
      name: "Grave Sentinel",
      cost: 2,
      atk: 2,
      hp: 4,
      img: "vow",
      role: "veteran",
      text: "Deathrattle: Give other allied units 2 armor.",
      cap: 8,
      slot: 1,
      ability: "death_shield",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_26",
      name: "Refuse the Grave",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Heal all wounded allied units by 3; give them +1 attack.",
      cap: 8,
      slot: 2,
      ability: "refuse_grave",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_27",
      name: "Alpha of the March",
      cost: 4,
      atk: 4,
      hp: 5,
      img: "wolf",
      role: "beast",
      text: "Other allied Wolves gain +1 attack.",
      cap: 9,
      slot: 0,
      ability: "wolf_alpha",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_28",
      name: "Pack Stalker",
      cost: 2,
      atk: 2,
      hp: 3,
      img: "wolf",
      role: "beast",
      text: "Charge. Gain +1 attack for each other Wolf.",
      cap: 9,
      slot: 1,
      ability: "wolf_stalker",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_29",
      name: "Call the Pack",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Summon two Wolves into empty slots.",
      cap: 9,
      slot: 2,
      ability: "call_wolves",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_30",
      name: "Bearwarden",
      cost: 3,
      atk: 2,
      hp: 5,
      img: "beast",
      role: "handler",
      text: "At the start of your turn, give a Bear 2 armor.",
      cap: 10,
      slot: 0,
      ability: "bear_guard",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_31",
      name: "Ancient Grove Bear",
      cost: 4,
      atk: 3,
      hp: 7,
      img: "bear",
      role: "beast",
      text: "Guard. Deploy: Gain 4 armor.",
      cap: 10,
      slot: 1,
      ability: "bear_armor",
      armor: 4,
      kind: "unit",
    },
    {
      id: "ts_cap_32",
      name: "Shelter the Den",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all Beasts 2 armor; heal each Bear by 2.",
      cap: 10,
      slot: 2,
      ability: "shelter",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_33",
      name: "Feral Harrier",
      cost: 2,
      atk: 3,
      hp: 2,
      img: "feralHarrier",
      role: "beast",
      text: "Charge. Gain 1 armor when it defeats an enemy.",
      cap: 11,
      slot: 0,
      ability: "harrier",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_34",
      name: "Wildhorn Stag",
      cost: 3,
      atk: 4,
      hp: 3,
      img: "beast",
      role: "beast",
      text: "Charge. Gain +1 attack if another Beast is present.",
      cap: 11,
      slot: 1,
      ability: "wildhorn",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_35",
      name: "Unleash the Wild",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all Beasts +2 attack until the end of your turn.",
      cap: 11,
      slot: 2,
      ability: "unleash",
      armor: 0,
      kind: "ritual",
    },
  ];
  const PASSIVES = [
    "Combined Arms: Once per turn, draw a card after playing a unit if you have at least three distinct allied unit roles on the battlefield.",
    "Fresh Blood: The first Civilian you play each turn costs 0 energy. The first allied death each turn adds a Recruit to your hand (maximum 6 cards).",
    "At turn start, give +1 attack to the unit in positions 1 through 6 in order, then repeat. Empty positions receive no bonus.",
    "Blood Rites: Your damaging rituals deal +1 damage. The first one each turn deals +2 instead.",
    "Martyrdom: The first time an ally dies or is sacrificed each turn, your other allies gain +1 Attack.",
    "Rot: The first time an enemy unit takes damage each turn, it loses 1 Attack (to a minimum of 1).",
    "Iron Discipline: At the start of your turn, each Veteran gains 1 Armor.",
    "Lone Blades: Allies with no adjacent ally have +1 Attack and gain 1 Armor at the start of your turn.",
    "Refuse to Die: Wounded allies have +1 Attack. Once per turn, the first ally that would die survives with 1 health instead (not when sacrificed).",
    "Pack Tactics: Your Wolves have +1 Attack while you control another Wolf.",
    "Den Keeper: At the start of your turn, heal each Beast for 2.",
    "Call of the Wild: The first Beast you deploy each turn gains Charge and +1 Attack this turn.",
  ];
  const ABILITIES = [
    "Redeploy: Move an allied unit to an empty field and repeat its Deploy effect. Costs 1 energy, once per battle.",
    "Rally the Desperate: Choose up to 3 empty positions to summon Recruits (2 energy, once per battle).",
    "Breakthrough: Mark a formation position. Its unit ignores Guard when attacking, but takes double damage from all sources.",
    "Blood Rite: Lose 3 health. Deal 3 damage to all enemies, boosted by Blood Rites.",
    "Last Offering: Sacrifice a chosen ally. Gain 2 energy and draw 2 cards.",
    "Withering Word: Choose an enemy unit. It loses 2 Attack and takes 2 damage.",
    "Brace: Choose an ally. It gains 4 Armor and Guard.",
    "Challenge: Choose an ally with no adjacent ally. Ready it and give it +2 Attack this turn.",
    "Endure: Heal every ally for 3.",
    "Howl: Summon a Young March Wolf, then give all Wolves +1 Attack this turn.",
    "Tend: Choose a Beast. Fully heal it and give it 3 Armor.",
    "Stampede: Ready all Beasts and give them +1 Attack this turn.",
  ];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const capIndex = () => (R ? R.company * 3 + R.captain : -1);
  const allies = () => B?.allies || [];
  const bySlot = (slot) => allies().find((u) => u.slot === slot);
  const giveArmor = (u, n) => {
    if (u) u.armor = clamp((u.armor || 0) + n, 0, 20);
  };
  const boost = (u, n) => {
    if (u) u.atk += n;
  };
  const heal = (u, n) => {
    if (u) u.hp = Math.min(u.max, u.hp + n);
  };
  const adjacent = (u) => allies().filter((x) => x !== u && Math.abs((x.slot ?? -20) - (u.slot ?? 20)) === 1);
  const weakest = () => [...allies()].sort((a, b) => a.hp - b.hp)[0];
  const strongestFoe = () => (B?.foes?.length ? [...B.foes].sort((a, b) => b.atk - a.atk)[0] : null);
  const summonSafe = (id) => B && allies().length < 6 && summon(id);
  const addCard = (row) => {
    if (row.kind === "ritual")
      spell(row.id, row.name, row.cost, row.text, "ts_captain_tactic", row.img, {
        tsCap: row.cap * 3 + row.slot,
      });
    else
      troop(row.id, row.name, row.cost, row.atk, row.hp, row.img, row.role, {
        text: row.text,
        tsCap: row.cap * 3 + row.slot,
        tsAbility: row.ability,
        tsInitialArmor: row.armor,
        guard: /\bGuard\b/.test(row.text),
        entry: /\bCharge\b/.test(row.text) ? "ready" : null,
        beast: Math.floor(row.cap / 3) === 3,
        wolf: /Wolf|Stalker|Harrier|Alpha/.test(row.name),
        subtype:
          Math.floor(row.cap / 3) === 3
            ? /Bear/.test(row.name)
              ? "Bear"
              : /Wolf|Stalker|Harrier|Alpha/.test(row.name)
                ? "Wolf"
                : undefined
            : undefined,
      });
  };
  CARDS.forEach(addCard);
  // Company rewards: captain-specific cards are added as weighted picks, while all
  // 9 cards of a company remain available for experimentation across its captains.
  CARDS.forEach((row) => {
    const pool = REWARDS[Math.floor(row.cap / 3)];
    if (pool && !pool.includes(row.id)) pool.push(row.id);
  });
  const oldUnit = unit;
  unit = function (id) {
    const u = oldUnit(id);
    if (C[id]?.tsInitialArmor) u.armor = C[id].tsInitialArmor;
    return u;
  };
  const oldSummon = summon;
  summon = function (id) {
    const before = allies().length;
    const ok = oldSummon(id);
    if (!ok || allies().length <= before) return ok;
    const u = allies()[allies().length - 1],
      c = C[id];
    if (!c) return ok;
    switch (c.tsAbility) {
      case "atk_adj":
        adjacent(u).forEach((x) => boost(x, 1));
        break;
      case "recruit":
        summonSafe("recruit");
        break;
      case "roles":
        boost(
          u,
          Math.min(
            2,
            new Set(
              allies()
                .filter((x) => x !== u)
                .map((x) => C[x.id]?.role),
            ).size,
          ),
        );
        break;
      case "blood":
        B.hp = Math.max(1, B.hp - 2);
        boost(u, 2);
        break;
      case "weaken":
        if (strongestFoe()) strongestFoe().atk = Math.max(0, strongestFoe().atk - 2);
        break;
      case "guard_armor":
        giveArmor(u, 3);
        break;
      case "bear_armor":
        giveArmor(u, 4);
        break;
      case "wildhorn":
        if (allies().some((x) => x !== u && C[x.id]?.beast)) boost(u, 1);
        break;
    }
    return ok;
  };
  const oldAttack = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let n = oldAttack(u, foe);
    if (foe || !u) return n;
    const c = C[u.id] || {};
    if (c.tsAbility === "isolate" && adjacent(u).length === 0) n += 2;
    if (c.tsAbility === "wounded" && u.hp < u.max) n += 2;
    if (c.tsAbility === "wolf_stalker") n += allies().filter((x) => x !== u && C[x.id]?.wolf).length;
    if (c.tsAbility === "wound_bonus" && B.foes.some((f) => f.hp < f.max)) n += 2;
    if (c.tsAbility === "wildhorn" && allies().some((x) => x !== u && C[x.id]?.beast)) n++;
    if (c.wolf) n += allies().filter((x) => x !== u && C[x.id]?.tsAbility === "wolf_alpha").length;
    return n;
  };
  const oldNewTurn = newTurn;
  newTurn = function () {
    oldNewTurn();
    if (!B) return;
    B.tsWildCharge = false;
    const k = capIndex();
    if (k === 2) {
      const drillSlot = (B.turn - 1) % 6;
      const u = bySlot(drillSlot);
      if (u) {
        boost(u, 1);
        addLog("Drillmaster trains " + C[u.id].name + " in position " + (drillSlot + 1) + " (+1 attack).");
      }
      B.tsDrillSlot = drillSlot;
    }
    for (const u of [...allies()]) {
      const c = C[u.cardId || u.id] || {};
      if (c.tsAbility === "armor_adj") adjacent(u).forEach((x) => giveArmor(x, 1));
      if (c.tsAbility === "train") boost(adjacent(u)[0], 1);
      if (c.tsAbility === "bear_guard")
        giveArmor(
          allies().find((x) => C[x.id]?.subtype === "Bear"),
          2,
        );
    }
    renderBattle();
  };
  const oldCleanup = cleanup;
  cleanup = function () {
    if (B) {
      for (const u of allies().filter((x) => x.hp <= 0 && !x.tsDeathProcessed)) {
        u.tsDeathProcessed = true;
        const a = C[u.id]?.tsAbility;
        if (a === "draw_death") draw(1);
        if (a === "death_adj") adjacent(u).forEach((x) => boost(x, 2));
        if (a === "death_all")
          allies()
            .filter((x) => x !== u)
            .forEach((x) => boost(x, 1));
        if (a === "death_shield")
          allies()
            .filter((x) => x !== u)
            .forEach((x) => giveArmor(x, 2));
        if (a === "death_armor")
          giveArmor(
            allies().find((x) => x !== u),
            2,
          );
      }
    }
    oldCleanup();
  };
  function applyTactic(row) {
    const a = row.ability,
      all = allies(),
      enemy = B.foes || [];
    switch (a) {
      case "armor_all":
        all.forEach((u) => giveArmor(u, all.length >= 3 ? 3 : 2));
        break;
      case "two_recruits":
        summonSafe("recruit");
        summonSafe("recruit");
        break;
      case "buff_recruits":
        all
          .filter((u) => u.hp > 0 && ["recruit", "free_recruit"].includes(u.id))
          .forEach((u) => {
            const bonus = 1 + (C[u.id].role === "civilian" ? civilianBuffBoost() : 0);
            u.atk += bonus;
            u.max += bonus;
            u.hp += bonus;
          });
        break;
      case "train_all":
        all
          .filter((u) => ["infantry", "archer", "cavalry", "support"].includes(C[u.id]?.role))
          .forEach((u) => boost(u, 1));
        break;
      case "blood_blast":
        B.hp = Math.max(1, B.hp - 3);
        B.enemy -= 5;
        break;
      case "martyr_bargain": {
        const u = weakest();
        if (u) {
          u.hp = 0;
          cleanup();
          draw(3);
          B.energy += 2;
        }
        break;
      }
      case "weaken_all":
        enemy.forEach((u) => (u.atk = Math.max(0, u.atk - 1)));
        break;
      case "iron_oath": {
        const u = [...all].sort((a, b) => (b.armor || 0) - (a.armor || 0))[0];
        boost(u, 2);
        giveArmor(u, 3);
        break;
      }
      case "single_combat":
        boost(
          all.find((u) => !adjacent(u).length),
          3,
        );
        break;
      case "refuse_grave":
        all
          .filter((u) => u.hp < u.max)
          .forEach((u) => {
            heal(u, 3);
            boost(u, 1);
          });
        break;
      case "call_wolves":
        summonSafe("wolf");
        summonSafe("wolf");
        break;
      case "shelter":
        all
          .filter((u) => C[u.id]?.beast)
          .forEach((u) => {
            giveArmor(u, 2);
            if (C[u.id]?.subtype === "Bear") heal(u, 2);
          });
        break;
      case "unleash":
        all
          .filter((u) => C[u.id]?.beast)
          .forEach((u) => {
            boost(u, 2);
            u.tsTempAttack = (u.tsTempAttack || 0) + 2;
          });
        break;
    }
  }
  const oldPlay = play;
  play = function (i) {
    const id = B?.hand?.[i],
      c = C[id];
    if (!c || c.effect !== "ts_captain_tactic") return oldPlay(i);
    if (B.energy < c.cost) return toast("Not enough energy.");
    if (
      ["martyr_bargain", "single_combat", "iron_oath", "refuse_grave"].includes(
        CARDS.find((x) => x.id === baseCardId(id))?.ability,
      ) &&
      !allies().length
    )
      return toast("Deploy an ally first.");
    const row = CARDS.find((x) => x.id === baseCardId(id));
    pay(i);
    applyTactic(row);
    addLog("Played " + c.name);
    cleanup();
    if (!checkEnd()) renderBattle();
  };

  function captainPower() {
    if (!B || B.tsCaptainUsed || B.energy < 2) return;
    const k = capIndex();
    if (k < 0) return;
    B.energy -= 2;
    B.tsCaptainUsed = true;
    const a = allies(),
      target = a[0];
    switch (k) {
      case 0:
        break;
      case 1:
        summonSafe("recruit");
        break;
      case 2:
        boost(target, 1);
        giveArmor(target, 1);
        break;
      case 3:
        B.hp = Math.max(1, B.hp - 2);
        B.enemy -= 4;
        break;
      case 4:
        if (target) {
          target.hp = 0;
          cleanup();
          draw(2);
        }
        break;
      case 5:
        if (strongestFoe()) strongestFoe().atk = Math.max(0, strongestFoe().atk - 2);
        break;
      case 6:
        giveArmor(target, 3);
        break;
      case 7:
        boost(
          a.find((u) => !adjacent(u).length),
          2,
        );
        break;
      case 8:
        heal([...a].sort((x, y) => x.hp / x.max - y.hp / y.max)[0], 3);
        break;
      case 9:
        a.filter((u) => C[u.id]?.wolf).forEach((u) => {
          boost(u, 1);
          u.tsTempAttack = (u.tsTempAttack || 0) + 1;
        });
        break;
      case 10:
        heal(
          a.find((u) => C[u.id]?.beast),
          3,
        );
        giveArmor(
          a.find((u) => C[u.id]?.beast),
          1,
        );
        break;
      case 11:
        if (target) {
          target.ready = true;
          boost(target, 1);
          target.tsTempAttack = (target.tsTempAttack || 0) + 1;
        }
        break;
    }
    addLog("Captain ability: " + ABILITIES[k]);
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  window.tsCaptainPower = captainPower;
  const oldRender = renderBattle;
  renderBattle = function () {
    oldRender();
    if (!B) return;
    const k = capIndex();
    if (k < 0) return;
    const anchor = document.querySelector(".battle-head");
    if (!anchor) return;
    const box = document.createElement("div");
    box.className = "ts-cap-panel";
    box.innerHTML =
      "<strong>" +
      CO[R.company].caps[R.captain][0] +
      " · Captain specialization</strong><p>" +
      PASSIVES[k] +
      "</p><p>" +
      ABILITIES[k] +
      '</p><button type="button" onclick="tsCaptainPower()" ' +
      (B.tsCaptainUsed || B.energy < 2 ? "disabled" : "") +
      ">" +
      (B.tsCaptainUsed ? "Ability used" : "Activate · 2 energy") +
      "</button>";
    anchor.insertAdjacentElement("afterend", box);
  };
  // Show specialization support cards in the companies gallery, even before discovery.
  const oldCodex = codex;
  codex = function (tab = "cards") {
    if (tab !== "companies") return oldCodex.apply(this, arguments);
    oldCodex.apply(this, arguments);
    const d = document.querySelector("#modal .dialog, .dialog");
    if (!d) return;
    const area = document.createElement("section");
    area.className = "ts-cap-panel";
    area.innerHTML =
      "<h3>Captain-specific card packages · 36 new cards</h3><p>Each captain has two specialized units and one tactical ritual. All nine cards in a company can appear as rewards, allowing cross-captain combinations.</p>" +
      Array.from(
        { length: 12 },
        (_, k) =>
          "<details><summary>" +
          CO[Math.floor(k / 3)].caps[k % 3][0] +
          " — " +
          PASSIVES[k] +
          "</summary><p><strong>Captain ability:</strong> " +
          ABILITIES[k] +
          "</p>" +
          CARDS.filter((x) => x.cap * 3 + x.slot === k)
            .map((x) => "<p><b>" + C[x.id].name + "</b> · " + C[x.id].cost + " energy · " + C[x.id].text + "</p>")
            .join("") +
          "</details>",
      ).join("");
    d.append(area);
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-captain-card-art
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const portraits = {
    ts_cap_0: "assets/90b466f65037.jpg",
    ts_cap_1: "assets/e860d7d59ea7.jpg",
    ts_cap_2: "assets/76cadc752f2a.jpg",
    ts_cap_3: "assets/0334f2f64cfc.jpg",
    ts_cap_4: "assets/7481a14bee10.jpg",
    ts_cap_5: "assets/1532a7273171.jpg",
    ts_cap_6: "assets/c684c56f8ae7.jpg",
    ts_cap_7: "assets/70e16afa8c95.jpg",
    ts_cap_8: "assets/eb2090cb6e7b.jpg",
    ts_cap_9: "assets/c3e75803bbe9.jpg",
    ts_cap_10: "assets/88c6d9037d08.jpg",
    ts_cap_11: "assets/bf290a55ac11.jpg",
    ts_cap_12: "assets/baab09206324.jpg",
    ts_cap_13: "assets/c8d695d9864d.jpg",
    ts_cap_14: "assets/35248cb2f729.jpg",
    ts_cap_15: "assets/b6b40d161f3c.jpg",
    ts_cap_16: "assets/6057bc187dea.jpg",
    ts_cap_17: "assets/1197dbf7680c.jpg",
    ts_cap_18: "assets/ac530d36ee56.jpg",
    ts_cap_19: "assets/5638f0bfb7c4.jpg",
    ts_cap_20: "assets/eaff23884960.jpg",
    ts_cap_21: "assets/b77357b7f50e.jpg",
    ts_cap_22: "assets/160506461eaf.jpg",
    ts_cap_23: "assets/abb7f34a21ba.jpg",
    ts_cap_24: "assets/8f0c43a07494.jpg",
    ts_cap_25: "assets/c47babd1dbbb.jpg",
    ts_cap_26: "assets/bea195e5b6cd.jpg",
    ts_cap_27: "assets/cd28bf88519f.jpg",
    ts_cap_28: "assets/a5cef04b24ca.jpg",
    ts_cap_29: "assets/78aa54cab281.jpg",
    ts_cap_30: "assets/8bcee31dd367.webp",
    ts_cap_31: "assets/ceb5c4b9b599.jpg",
    ts_cap_32: "assets/f165400b0365.jpg",
    ts_cap_33: "assets/530b71164d6e.webp",
    ts_cap_34: "assets/136491984805.jpg",
    ts_cap_35: "assets/26c513dab6a2.jpg",
  };
  for (const [id, src] of Object.entries(portraits)) CARD_ART[id] = src;
})();

/* ════════════════════════════════════════════════════════════════════
   ts-new-card-keyword-render-fix
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldDescription = tsCardDescription;
  tsCardDescription = function (c, id) {
    let t = oldDescription(c, id);
    if (!c || c.type !== "unit") return t;
    // Avoid showing a keyword twice: once as a coloured badge and again as plain text.
    return t.replace(/^\s*(?:Deploy|Deathrattle|Formation|Ritual|Sacrifice|Charge|Guard)\s*:\s*/i, "").trim();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-cycle-pile-layout-fix-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldRender = renderBattle;
  renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    const battle = document.querySelector(".battle.act-battle");
    if (!battle || !B) return result;
    const hand = battle.querySelector(".hand");
    if (!hand) return result;
    const oldPanel = battle.querySelector(".ts-cycle-panel");
    if (oldPanel) oldPanel.remove();
    const cycleButtons = Array.from(hand.querySelectorAll(".hand-card .cycle"));
    if (B.turn === 1 && cycleButtons.length) {
      hand.classList.add("ts-inline-cycle");
      cycleButtons.forEach((button, i) => {
        button.textContent = "↻ Cycle";
        button.setAttribute("aria-label", "Cycle " + C[B.hand[i]].name);
        button.title = "Turn one only · draw a replacement";
      });
      return result;
    }
    cycleButtons.forEach((button) => button.remove());
    return result;
  };
  const oldCycle = cycleCard;
  cycleCard = function (i) {
    if (!B || B.turn !== 1) return toast("Cycle is available only on the first turn.");
    return oldCycle.apply(this, arguments);
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-combat-clarity
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const baseCard = card;
  const escapeHtml = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "&#39;": "&#39;" })[c],
    );
  window.card = function (id, extra = "", u = null) {
    let html = baseCard.apply(this, arguments);
    if (!u || !C[id] || !B) return html;
    const c = C[id],
      badges = [];
    const actualAtk =
      typeof effectiveAttack === "function" ? effectiveAttack(u, extra.includes("enemy-card")) : u.atk;
    const delta = actualAtk - (c.atk || 0);
    if (delta) badges.push(["ATK " + (delta > 0 ? "+" : "") + delta, delta < 0 ? "debuff" : ""]);
    if (u.max > c.hp) badges.push(["Max HP +" + (u.max - c.hp), ""]);
    if (u.armor > 0) badges.push(["Armor " + u.armor, "armor"]);
    if (u.charge && !c.charge) badges.push(["Charge · granted", "charge"]);
    if (u.guard && !c.guard) badges.push(["Guard · granted", "armor"]);
    if (u.tsBuffLabel) badges.push([u.tsBuffLabel, ""]);
    if (!badges.length) return html;
    const tags =
      '<div class="ts-unit-effects" aria-label="Current unit effects">' +
      badges
        .map(([name, kind]) => '<span class="ts-unit-effect ' + kind + '">' + escapeHtml(name) + "</span>")
        .join("") +
      "</div>";
    return html.replace(/(<div class="power">)/, tags + "$1");
  };
  const oldRender = renderBattle;
  window.renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    if (!B) return result;
    const root = document.querySelector(".battle");
    if (!root) return result;
    const lines = Array.isArray(B.tsLastEnemyActions) ? B.tsLastEnemyActions : [];
    const report = document.createElement("details");
    report.className = "ts-enemy-report";
    report.open = true;
    report.innerHTML =
      '<summary>ENEMY TURN REPORT <span class="ts-turn-label">· last enemy turn</span></summary>' +
      (lines.length
        ? "<ul>" + lines.map((x) => "<li>" + escapeHtml(x) + "</li>").join("") + "</ul>"
        : "<p>No enemy turn recorded yet. End your turn to see what happened.</p>");
    const board = root.querySelector(".board");
    if (board) board.parentNode.insertBefore(report, board);
    else root.appendChild(report);
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-combat-report-placement-animation-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const relocate = () => {
    const root = document.querySelector(".battle.act-battle");
    if (!root) return;
    const report = root.querySelector(".ts-enemy-report");
    const plan = root.querySelector(".enemy-plan");
    if (report && plan && report.parentElement !== plan) plan.appendChild(report);
  };
  const render = window.renderBattle;
  window.renderBattle = function () {
    const value = render.apply(this, arguments);
    relocate();
    return value;
  };
  const flash = (el, cls) => {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 520);
  };
  // Immediate, non-blocking visual feedback when a unit is selected to attack.
  document.addEventListener(
    "click",
    function (e) {
      const btn = e.target.closest(".allied-formation .unit-button, .enemy-formation .unit-button");
      if (!btn) return;
      flash(btn.closest(".formation-slot, .unit-slot, .occupied") || btn, "ts-combat-lunge");
      if (btn.closest(".enemy-formation")) flash(btn, "ts-combat-impact");
    },
    true,
  );

  relocate();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-enemy-report-runtime-final
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const escapeText = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  function showReport() {
    if (!B) return;
    const plan = document.querySelector(".battle.act-battle .enemy-plan");
    if (!plan) return;
    let panel = plan.querySelector(".ts-enemy-report");
    if (!panel) {
      panel = document.querySelector(".battle.act-battle .ts-enemy-report");
      if (panel) plan.appendChild(panel);
    }
    if (!panel) return;
    const items = Array.isArray(B.tsLastEnemyActions) ? B.tsLastEnemyActions : [];
    const label = B.tsLastEnemyTurn || "last enemy turn";
    panel.innerHTML =
      '<summary>ENEMY TURN REPORT <span class="ts-turn-label">· ' +
      escapeText(label) +
      "</span></summary>" +
      (items.length
        ? "<ul>" + items.map((x) => "<li>" + escapeText(x) + "</li>").join("") + "</ul>"
        : "<p>No enemy turn recorded yet. End your turn to see what happened.</p>");
    panel.open = true;
  }
  const priorRender = window.renderBattle;
  window.renderBattle = function () {
    const result = priorRender.apply(this, arguments);
    showReport();
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-cinematic-combat-v2-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  let layer = null;
  const enabled = () =>
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !(typeof O !== "undefined" && (O.motion || O.turnAnimations === false));
  function getLayer() {
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "ts-cinematic-layer";
      document.body.appendChild(layer);
    }
    return layer;
  }
  function clean(el, ms = 1300) {
    setTimeout(() => el.remove(), ms);
  }
  function rect(el) {
    return el?.getBoundingClientRect();
  }

  function effect(a, b, label, enemy = false, heal = false) {
    if (!enabled() || !b) return;
    const L = getLayer(),
      r = rect(b);
    if (!r || !r.width) return;
    if (a) {
      const q = rect(a);
      if (q && q.width) {
        const ghost = document.createElement("div");
        ghost.className = "ts-cinematic-ghost";
        ghost.style.cssText = `left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px;--dx:${r.left + r.width / 2 - q.left - q.width / 2}px;--dy:${r.top + r.height / 2 - q.top - q.height / 2}px`;
        const img = a.querySelector?.("img") || (a.tagName === "IMG" ? a : null);
        if (img) {
          const pic = document.createElement("img");
          pic.src = img.src;
          ghost.appendChild(pic);
        }
        L.appendChild(ghost);
        clean(ghost, 850);
      }
    }
    const hit = document.createElement("div");
    hit.className = "ts-cinematic-hit" + (enemy ? " enemy" : "");
    hit.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    L.appendChild(hit);
    clean(hit, 750);
    if (label) {
      const n = document.createElement("div");
      n.className = "ts-cinematic-number" + (heal ? " heal" : "");
      n.textContent = label;
      n.style.cssText = `left:${r.left + r.width * 0.55}px;top:${r.top + r.height * 0.25}px`;
      L.appendChild(n);
      clean(n);
    }
    const flash = document.createElement("div");
    flash.className = "ts-cinematic-screen";
    flash.style.setProperty("--fx-x", r.left + r.width / 2 + "px");
    flash.style.setProperty("--fx-y", r.top + r.height / 2 + "px");
    L.appendChild(flash);
    clean(flash, 500);
  }
  // Keep combat calculations immediate; animate the visual result after the state updates.
  let selectedAlly = null;
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest(".allied-formation .unit-button");
      if (b) {
        selectedAlly = b.closest(".formation-slot") || b;
        return;
      }
      const foe = e.target.closest(".enemy-formation .unit-button, .enemy-plan .ts-attack-commander");
      if (foe && selectedAlly) {
        const src = selectedAlly;
        const dest = foe.closest(".formation-slot") || foe;
        effect(src, dest, "HIT", true);
        selectedAlly = null;
      }
    },
    true,
  );

  // Remove the obsolete report from every render (including resumed battles).
  const oldRender = window.renderBattle;
  window.renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    document.querySelectorAll(".ts-enemy-report").forEach((x) => x.remove());
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-enemy-attack-sequence
   ════════════════════════════════════════════════════════════════════ */

/* ════════════════════════════════════════════════════════════════════
   ts-combat-stats-single-row-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  function mergeFooter() {
    document.querySelectorAll(".battle .formation-slot .card").forEach(function (card) {
      const footer = card.querySelector(".power");
      if (!footer) return;
      const existing = card.querySelector(".ts-unit-effects:not(.ts-footer-buffs)");
      let buffs = footer.querySelector(".ts-footer-buffs");
      let stats = footer.querySelector(".ts-footer-stats");
      if (!stats) {
        stats = document.createElement("span");
        stats.className = "ts-footer-stats";
        while (footer.firstChild) stats.appendChild(footer.firstChild);
        footer.appendChild(stats);
      }
      if (existing) {
        if (!buffs) {
          buffs = document.createElement("span");
          buffs.className = "ts-footer-buffs";
          footer.insertBefore(buffs, stats);
        }
        while (existing.firstChild) buffs.appendChild(existing.firstChild);
        existing.remove();
      }
      if (buffs && !buffs.children.length) buffs.remove();
    });
  }
  const old = window.renderBattle;
  if (typeof old === "function")
    window.renderBattle = function () {
      const result = old.apply(this, arguments);
      mergeFooter();
      return result;
    };
  // The battle UI can also be replaced by other rendering paths.
  const observer = new MutationObserver(function () {
    mergeFooter();
  });
  const root = document.getElementById("app") || document.body;
  observer.observe(root, { childList: true, subtree: true });
  mergeFooter();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-player-attack-cinematic
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const resolveAttack = window.enemyTarget;
  let active = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const center = (el, fallback) => {
    if (!el) return fallback;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const slotEl = (side, slot) => {
    const root = document.querySelector(side === "ally" ? ".allied-formation" : ".enemy-formation");
    return root?.querySelectorAll(".formation-slot")?.[slot] || null;
  };
  window.enemyTarget = function (i) {
    if (active) return;
    if (!B || targeting || attack === null || !B.allies[attack] || !B.allies[attack].ready)
      return resolveAttack.apply(this, arguments);
    const attacker = B.allies[attack],
      defender = i >= 0 ? B.foes[i] : null;
    if (i >= 0 && !defender) return resolveAttack.apply(this, arguments);
    if (!unitSneaks(attacker) && B.foes.some(unitGuard) && (i < 0 || !defender || !unitGuard(defender)))
      return resolveAttack.apply(this, arguments);
    const enabled =
      typeof O !== "undefined" &&
      !O.motion &&
      !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!enabled) return resolveAttack.apply(this, arguments);
    const attackIndex = attack,
      attackerName = C[attacker.id]?.name || attacker.id,
      targetName = defender ? C[defender.id]?.name || defender.id : "enemy commander";
    const from = center(slotEl("ally", Number.isInteger(attacker.slot) ? attacker.slot : attackIndex), {
      x: innerWidth * 0.42,
      y: innerHeight * 0.6,
    });
    const to = defender
      ? center(slotEl("enemy", Number.isInteger(defender.slot) ? defender.slot : i), {
          x: innerWidth * 0.42,
          y: innerHeight * 0.24,
        })
      : center(
          document.querySelector(".enemy-panel .commander-portrait,.enemy-panel img,.enemy-commander img"),
          { x: innerWidth * 0.88, y: innerHeight * 0.2 },
        );
    const damage = typeof effectiveAttack === "function" ? effectiveAttack(attacker) : attacker.atk;
    const art = typeof CARD_ART !== "undefined" ? CARD_ART[attacker.id] : null;
    active = true;
    (async () => {
      let stage;
      try {
        stage = document.createElement("div");
        stage.id = "ts-player-cinematic";
        const banner = document.createElement("div");
        banner.className = "ts-pc-banner";
        banner.textContent = attackerName + " attacks " + targetName;
        stage.appendChild(banner);
        const target = document.createElement("div");
        target.className = "ts-pc-target";
        target.style.left = to.x + "px";
        target.style.top = to.y + "px";
        stage.appendChild(target);
        const card = document.createElement("div");
        card.className = "ts-pc-card";
        card.style.left = from.x + "px";
        card.style.top = from.y + "px";
        if (art) {
          const img = document.createElement("img");
          img.src = art;
          card.appendChild(img);
        }
        const label = document.createElement("span");
        label.textContent = attackerName;
        card.appendChild(label);
        stage.appendChild(card);
        document.body.appendChild(stage);
        await wait(280);
        card.style.left = to.x + "px";
        card.style.top = to.y + 24 + "px";
        card.style.transform = "translate(-50%,-50%) scale(1.2) rotate(5deg)";
        await wait(510);
        target.style.background = "rgba(235,76,38,.40)";
        const hit = document.createElement("div");
        hit.className = "ts-pc-impact";
        hit.style.left = to.x + "px";
        hit.style.top = to.y + "px";
        hit.textContent = "⚔ " + damage;
        stage.appendChild(hit);
        await wait(610);
      } catch (e) {
        console.error("Player attack cinematic:", e);
      } finally {
        if (stage) stage.remove();
        active = false;
      }
      // Resolve after the visual strike; preserve existing attack, counterattack, Guard, armor and death logic.
      if (B && B.allies.includes(attacker) && attacker.ready) resolveAttack.call(window, i);
    })();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-targeted-armor-summons-fix
   ════════════════════════════════════════════════════════════════════ */
/* Player-selected targets for single-target armor and positions for spell-created allies. */
(function () {
  let pending = null;
  const basePlay = play,
    baseAlly = allyTarget,
    baseRender = renderBattle,
    baseSelect = tsSelectDeployment;
  const summonEffects = new Set([
    "reinforce",
    "followers",
    "mobilise",
    "return",
    "beastcall",
    "callVanguard",
    "callMilitia",
    "cityCouncil",
    "ringBells",
  ]);
  function openPlacement(ids, label) {
    pending = { ids: ids.filter(Boolean), label };
    if (!pending.ids.length) {
      pending = null;
      renderBattle();
      return;
    }
    renderBattle();
  }
  function finish() {
    if (!pending) return;
    const name = pending.label;
    pending = null;
    addLog("Played " + name);
    if (typeof afterRitual === "function") afterRitual();
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  window.tsOpenPlacement = openPlacement;
  window.tsPickSummonSlot = function (slot) {
    if (!B || !pending) return;
    if (B.allies.some((u) => u.slot === slot) || slot < 0 || slot >= 6)
      return toast("Choose an empty position.");
    const id = pending.ids.shift();
    tsRequestedSlot = slot;
    try {
      summon(id);
    } finally {
      tsRequestedSlot = null;
    }
    if (!pending.ids.length || B.allies.length >= 6) {
      finish();
      return;
    }
    renderBattle();
  };
  window.tsCancelSummonPlacement = function () {
    if (!pending) return; // Preserve the already paid-for summons in free positions.
    while (pending.ids.length && B.allies.length < 6) summon(pending.ids.shift());
    finish();
  };
  play = function (i) {
    if (!B || !B.hand?.[i]) return basePlay(i);
    if (pending) return toast("Place the summoned creatures first.");
    const c = C[B.hand[i]];
    if (c.effect === "armor") {
      if (c.cost > B.energy) return toast("Not enough energy.");
      if (!B.allies.length) return toast("Deploy an ally before granting armor.");
      targeting = { i, tsArmor: true };
      attack = null;
      tsDeployChoice = null;
      renderBattle();
      return;
    }
    if (!summonEffects.has(c.effect)) return basePlay(i);
    if (c.cost > B.energy) return toast("Not enough energy.");
    let ids = [];
    if (c.effect === "reinforce") ids = ["recruit", "recruit"];
    if (c.effect === "callMilitia") ids = ["trained:recruit:militia", "trained:recruit:militia"];
    if (c.effect === "callVanguard")
      ids = ["guard", "rider"].map(
        (base) => R.deck.find((id) => id !== base && baseCardId(id) === base) || base,
      );
    if (c.effect === "followers") ids = ["follower", "follower"];
    if (c.effect === "cityCouncil" || c.effect === "ringBells") {
      const roles = B.allies
        .filter((u) => u.hp > 0)
        .map((u) => C[u.cardId || u.id].role)
        .filter((role) => ["infantry", "archer", "cavalry", "support"].includes(role));
      const count = c.effect === "cityCouncil" ? Math.min(3, new Set(roles).size) : roles.length;
      ids = Array(Math.min(count, 6 - B.allies.length)).fill(
        c.effect === "cityCouncil" ? "trained:recruit:farmer" : "trained:recruit:militia",
      );
      if (!ids.length) return toast("You need a soldier and an empty field.");
    }
    if (c.effect === "mobilise")
      ids = Array(
        Math.min(
          3,
          new Set(
            B.allies
              .filter((x) => ["infantry", "archer", "cavalry", "support"].includes(C[x.id].role))
              .map((x) => C[x.id].role),
          ).size,
        ),
      ).fill("recruit");
    if (c.effect === "return") {
      const j = B.discard.findLastIndex((id) => C[id]?.type === "unit");
      if (j >= 0) ids = [B.discard.splice(j, 1)[0]];
    }
    if (c.effect === "beastcall") {
      for (let n = 0; n < 2; n++) {
        const id = takeFromPiles((x) => x.beast);
        if (id) ids.push(id);
      }
    }
    if (ids.length > 6 - B.allies.length) {
      // Return any cards taken from the discard when there is insufficient room.
      if (c.effect === "return") B.discard.push(...ids);
      if (c.effect === "beastcall") B.discard.push(...ids);
      return toast("Not enough empty formation positions for these summons.");
    }
    spend(i);
    openPlacement(ids, c.name);
  };
  allyTarget = function (i) {
    if (!B || !B.allies?.[i]) return;
    if (targeting?.tsArmor) {
      const c = C[B.hand?.[targeting.i]];
      if (!c || c.effect !== "armor") {
        targeting = null;
        return renderBattle();
      }
      spend(targeting.i);
      targeting = null;
      const u = B.allies[i],
        amount = c.amount ?? 6;
      tsGrantArmor(amount, u);
      if (c.giveGuard) u.guard = true;
      addLog(
        "Granted " + amount + " Armor" + (c.giveGuard ? " and Guard" : "") + " to " + C[u.id].name + ".",
      );
      if (typeof afterRitual === "function") afterRitual();
      cleanup();
      if (!checkEnd()) renderBattle();
      return;
    }
    return baseAlly(i);
  };
  tsSelectDeployment = function (slot) {
    if (pending) return window.tsPickSummonSlot(slot);
    return baseSelect(slot);
  };
  renderBattle = function () {
    baseRender();
    if (!B || !pending) return;
    const board = document.querySelector(".allied-formation");
    if (!board) return;
    // The active battle renderer uses DIV.formation-slot.vacant, not
    // BUTTON.ts-empty-slot. Enable the real formation cells directly.
    const empty = [...board.querySelectorAll(".formation-slot.vacant, .ts-empty-slot")];
    empty.forEach((cell) => {
      const m = (cell.getAttribute("aria-label") || "").match(/(?:slot|position)\s+(\d+)/i);
      if (!m) return;
      const slot = Number(m[1]) - 1;
      cell.classList.add("ts-deploy-open");
      cell.removeAttribute("disabled");
      cell.setAttribute("role", "button");
      cell.setAttribute("tabindex", "0");
      cell.setAttribute("onclick", "tsPickSummonSlot(" + slot + ")");
      cell.setAttribute(
        "onkeydown",
        "if(event.key==='Enter'||event.key===' '){event.preventDefault();tsPickSummonSlot(" + slot + ")}",
      );
      cell.innerHTML = "<span>✣</span><small>Deploy here</small>";
      cell.title = "Place " + (C[pending.ids[0]]?.name || "summoned unit") + " here";
    });
    // Use the same highlighted formation cells as ordinary unit deployment.
    // Keep instructions in the existing battlebar instead of a floating popup
    // that obscures the deck and discard piles.
    const hint = document.querySelector(".battlebar .hint");
    if (hint)
      hint.textContent =
        "Select a glowing empty position for " +
        (C[pending.ids[0]]?.name || "the summoned unit") +
        " (" +
        pending.ids.length +
        " remaining).";
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-armor-gain-animation
   ════════════════════════════════════════════════════════════════════ */
(function () {
  // Compare unit armor across consecutive battle renders. Works for targeted buffs,
  // automatic effects, and armor granted to newly summoned creatures.
  if (typeof renderBattle !== "function") return;
  const lastArmor = new WeakMap();
  const originalRenderBattle = renderBattle;
  renderBattle = function () {
    const allies = typeof B !== "undefined" && B && Array.isArray(B.allies) ? B.allies : [];
    const gained = [];
    for (const u of allies) {
      const now = Number(u.armor) || 0;
      const previous = lastArmor.get(u);
      if (previous !== undefined && now > previous) gained.push(u);
    }
    const result = originalRenderBattle.apply(this, arguments);
    for (const u of allies) lastArmor.set(u, Number(u.armor) || 0);
    if (!gained.length) return result;
    const slots = [...document.querySelectorAll(".battle.act-battle .allied-formation .formation-slot")];
    for (const u of gained) {
      const slot = Number(u.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= slots.length) continue;
      const container = slots[slot];
      const el = container?.querySelector(".unit-button") || container;
      if (!el || el.classList.contains("ts-empty-slot") || container?.classList.contains("vacant")) continue;
      el.classList.remove("ts-armor-ward-active");
      void el.offsetWidth;
      el.classList.add("ts-armor-ward-active");
      const shield = document.createElement("span");
      shield.className = "ts-armor-ward-icon";
      shield.textContent = "⬡";
      shield.setAttribute("aria-hidden", "true");
      el.appendChild(shield);
      setTimeout(() => {
        shield.remove();
        el.classList.remove("ts-armor-ward-active");
      }, 1050);
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-oath-standard-adjacent-recruits-fix
   ════════════════════════════════════════════════════════════════════ */
/* Oathbound Standard: adjacent spaces only, never a fallback position. */
(function () {
  const previousSummon = summon;
  summon = function (id) {
    if (id !== "ts_oath_standard") return previousSummon.apply(this, arguments);
    const definition = C[id];
    const originalEntry = definition.entry;
    definition.entry = null; // prevent the old global free-slot recruit spawns
    let deployed = false;
    try {
      deployed = previousSummon.apply(this, arguments);
    } finally {
      definition.entry = originalEntry;
    }
    if (!deployed || !B) return deployed;
    const standard = B.allies[B.allies.length - 1];
    if (!standard || standard.id !== id || (standard.cardId && standard.cardId !== id)) return deployed;
    const chosenSlot = standard.slot;
    for (const neighbor of [chosenSlot - 1, chosenSlot + 1]) {
      if (neighbor < 0 || neighbor >= 6) continue;
      if (B.allies.some((u) => u.slot === neighbor)) continue;
      const oldRequest = tsRequestedSlot;
      try {
        tsRequestedSlot = neighbor;
        previousSummon.call(this, "recruit");
      } finally {
        tsRequestedSlot = oldRequest;
      }
    }
    return deployed;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-drillmaster-formation-highlights
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previousRender = window.renderBattle;
  window.renderBattle = function () {
    const result = previousRender.apply(this, arguments);
    if (!B || !R || R.company !== 0 || R.captain !== 2) return result;
    const slots = Array.from(
      document.querySelectorAll(".battle.act-battle .allied-formation .formation-slot"),
    );
    const next = B.turn % 6;
    slots.forEach((el, i) => {
      el.classList.remove("ts-drill-current");
      el.classList.toggle("ts-drill-next", i === next);
      if (i === next) el.title = "Drillmaster: +1 attack here next turn";
    });
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-breakthrough-active
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const isDrill = () => !!(B && R && R.company === 0 && R.captain === 2);
  let choosing = false;
  const oldPower = window.tsCaptainPower;
  window.tsCaptainPower = function () {
    if (!isDrill()) return oldPower.apply(this, arguments);
    if (B.tsCaptainUsed || B.energy < 2) return;
    choosing = !choosing;
    renderBattle();
  };
  const oldRender = window.renderBattle;
  window.renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    if (!isDrill()) return result;
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (panel) {
      const btn = panel.querySelector('button[onclick*="tsCaptainPower"]');
      if (btn) {
        btn.textContent = choosing
          ? "Cancel Breakthrough targeting"
          : B.tsCaptainUsed
            ? "Breakthrough used"
            : "Breakthrough · 2 energy";
        btn.disabled = !!(B.tsCaptainUsed || (!choosing && B.energy < 2));
      }
      const note = document.createElement("div");
      note.className = "ts-breakthrough-note";
      note.textContent = choosing
        ? "Choose a formation slot to mark for Breakthrough."
        : Number.isInteger(B.tsBreakthroughSlot)
          ? "Breakthrough: position " +
            (B.tsBreakthroughSlot + 1) +
            " ignores Guard; takes double damage from all sources."
          : "Breakthrough: choose one formation slot (2 energy, once per battle).";
      panel.append(note);
    }
    const slots = [...document.querySelectorAll(".battle .allied-formation .formation-slot")];
    slots.forEach((el, i) => {
      const slot =
        Number.isFinite(Number(el.dataset.slot)) && el.dataset.slot !== undefined
          ? Number(el.dataset.slot)
          : i;
      el.classList.toggle("ts-breakthrough-marked", slot === B.tsBreakthroughSlot);
      el.classList.toggle("ts-breakthrough-pick", choosing);
      if (choosing) el.title = "Mark position " + (slot + 1) + " for Breakthrough";
    });
    return result;
  };
  document.addEventListener(
    "click",
    function (e) {
      if (!choosing || !isDrill()) return;
      const el = e.target.closest(".battle .allied-formation .formation-slot");
      if (!el) return;
      const slots = [...document.querySelectorAll(".battle .allied-formation .formation-slot")];
      const slot = el.dataset.slot !== undefined ? Number(el.dataset.slot) : slots.indexOf(el);
      if (!Number.isInteger(slot) || slot < 0 || slot > 5) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      B.energy -= 2;
      B.tsCaptainUsed = true;
      B.tsBreakthroughSlot = slot;
      choosing = false;
      addLog("Drillmaster marks position " + (slot + 1) + " for Breakthrough.");
      renderBattle();
    },
    true,
  );
  const oldTarget = window.enemyTarget;
  window.enemyTarget = function (i) {
    if (!isDrill() || !Number.isInteger(B.tsBreakthroughSlot) || targeting || attack === null)
      return oldTarget.apply(this, arguments);
    const u = B.allies[attack];
    if (!u || !u.ready || u.slot !== B.tsBreakthroughSlot) return oldTarget.apply(this, arguments);
    const foe = i >= 0 ? B.foes[i] : null;
    if (i >= 0 && !foe) return oldTarget.apply(this, arguments);
    const amount = effectiveAttack(u);
    if (i < 0) {
      B.enemy -= amount;
    } else {
      hitAllyFromEnemy(foe, u, Math.max(0, foe.atk));
      hitEnemyWithDevour(u, foe, amount);
    }
    u.ready = false;
    attack = null;
    addLog(C[u.id].name + " uses Breakthrough: ignores Guard" + (foe ? " and takes double damage." : "."));
    cleanup();
    if (typeof tone === "function") tone();
    if (!checkEnd()) renderBattle();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-breakthrough-all-damage-ai-priority
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const isMarked = function (u) {
    return !!(
      B &&
      R &&
      R.company === 0 &&
      R.captain === 2 &&
      u &&
      Number.isInteger(B.tsBreakthroughSlot) &&
      u.slot === B.tsBreakthroughSlot &&
      B.allies.includes(u)
    );
  };
  // Centralized unit damage covers enemy attacks, Charge, deployment effects, hazards and retaliation.
  const previousDamage = tsDamageUnit;
  tsDamageUnit = function (u, amount) {
    return previousDamage.call(this, u, isMarked(u) ? amount * 2 : amount);
  };
  // Enemy AI prioritizes the vulnerable marked formation slot unless a Guard unit blocks it.
  if (typeof targetFor === "function") {
    const previousTarget = targetFor;
    targetFor = function (f) {
      if (B && Array.isArray(B.allies)) {
        const guards = B.allies.filter((u) => u.hp > 0 && unitGuard(u));
        if (!guards.length) {
          const marked = B.allies.find((u) => u.hp > 0 && isMarked(u));
          if (marked) return marked;
        }
      }
      return previousTarget.apply(this, arguments);
    };
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-breakthrough-special-attack-animation
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = window.enemyTarget;
  let busy = false;
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const center = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  window.enemyTarget = function (i) {
    if (busy) return;
    if (
      !B ||
      !R ||
      R.company !== 0 ||
      R.captain !== 2 ||
      !Number.isInteger(B.tsBreakthroughSlot) ||
      targeting ||
      attack === null
    )
      return original.apply(this, arguments);
    const unit = B.allies[attack];
    if (!unit || !unit.ready || unit.slot !== B.tsBreakthroughSlot) return original.apply(this, arguments);
    const defender = i >= 0 ? B.foes[i] : null;
    if (i >= 0 && !defender) return original.apply(this, arguments);
    const animations =
      typeof O !== "undefined" &&
      O.turnAnimations !== false &&
      !O.motion &&
      !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!animations) return original.apply(this, arguments);
    const args = arguments,
      ctx = this,
      run = B,
      attacker = unit;
    const slotEl = [...document.querySelectorAll(".battle .allied-formation .formation-slot")][unit.slot];
    const foeEl = defender
      ? [...document.querySelectorAll(".battle .enemy-formation .formation-slot")][defender.slot]
      : document.querySelector(
          ".battle .enemy-panel .commander-portrait,.battle .enemy-panel img,.battle .enemy-commander img",
        );
    const from = center(slotEl) || { x: innerWidth * 0.35, y: innerHeight * 0.65 };
    const to = center(foeEl) || { x: innerWidth * 0.77, y: innerHeight * 0.22 };
    const damage = effectiveAttack(unit);
    busy = true;
    (async () => {
      const layer = document.createElement("div");
      layer.className = "ts-bt-fx";
      try {
        const banner = document.createElement("div");
        banner.className = "ts-bt-banner";
        banner.textContent = "BREAKTHROUGH";
        layer.appendChild(banner);
        const card = document.createElement("div");
        card.className = "ts-bt-card";
        card.style.left = from.x + "px";
        card.style.top = from.y + "px";
        const art = typeof CARD_ART !== "undefined" ? CARD_ART[unit.id] : null;
        if (art) {
          const img = document.createElement("img");
          img.src = art;
          card.appendChild(img);
        }
        layer.appendChild(card);
        const flash = document.createElement("div");
        flash.className = "ts-bt-flash";
        flash.style.left = to.x + "px";
        flash.style.top = to.y + "px";
        layer.appendChild(flash);
        document.body.appendChild(layer);
        await pause(130);
        card.style.left = to.x + "px";
        card.style.top = to.y + "px";
        card.style.transform = "translate(-50%,-50%) scale(1.35) rotate(-9deg)";
        await pause(480);
        flash.classList.add("hit");
        const number = document.createElement("div");
        number.className = "ts-bt-damage";
        number.style.left = to.x + "px";
        number.style.top = to.y - 48 + "px";
        number.textContent = "⚔ " + damage;
        layer.appendChild(number);
        await pause(420);
      } catch (err) {
        console.error("Breakthrough animation:", err);
      } finally {
        layer.remove();
        busy = false;
      }
      if (B === run && B.allies.includes(attacker) && attacker.ready) original.apply(ctx, args);
    })();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-drillmaster-clickable-ability-card
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const prior = window.renderBattle;
  window.renderBattle = function () {
    const result = prior.apply(this, arguments);
    if (!B || !R || R.company !== 0 || R.captain !== 2) return result;
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (!panel) return result;
    panel.classList.add("ts-drill-clickable");
    panel.setAttribute("role", "button");
    panel.setAttribute("tabindex", "0");
    const disabled = !!(B.tsCaptainUsed || B.energy < 2);
    panel.classList.toggle("ts-drill-disabled", disabled);
    panel.setAttribute("aria-disabled", String(disabled));
    let cost = panel.querySelector(".ts-drill-cost");
    if (!cost) {
      cost = document.createElement("span");
      cost.className = "ts-drill-cost";
      panel.prepend(cost);
    }
    cost.textContent = "⚡ 2 energy";
    let summary = panel.querySelector(".ts-drill-summary");
    if (!summary) {
      summary = document.createElement("div");
      summary.className = "ts-drill-summary";
      panel.append(summary);
    }
    summary.textContent =
      "Train the next position (+1 attack). Breakthrough: ignore Guard, but take double damage.";
    let detail = panel.querySelector(".ts-drill-tooltip");
    if (!detail) {
      detail = document.createElement("div");
      detail.className = "ts-drill-tooltip";
      panel.append(detail);
    }
    detail.textContent =
      "Rotating Training: At turn start, give +1 attack to the unit in positions 1 through 6 in order, then repeat. Empty positions receive no bonus. Breakthrough (2 energy, once per battle): Mark a formation position. Its unit ignores Guard when attacking, but takes double damage from all sources. Enemies prioritize that position unless Guard protects it.";

    let hint = panel.querySelector(".ts-drill-action");
    if (!hint) {
      hint = document.createElement("span");
      hint.className = "ts-drill-action";
      panel.append(hint);
    }
    hint.textContent = B.tsCaptainUsed
      ? "Breakthrough used"
      : B.energy < 2
        ? "Not enough energy"
        : "Click to activate Breakthrough";
    const activate = () => {
      if (!B || B.tsCaptainUsed || B.energy < 2) return;
      window.tsCaptainPower();
    };
    panel.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      activate();
    });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-finite-enemy-health-recovery
   ════════════════════════════════════════════════════════════════════ */
(function () {
  function repair() {
    if (typeof B === "undefined" || !B) return;
    if (!Number.isFinite(B.enemy)) {
      const cap = Number(B.enemyMax);
      B.enemy = Number.isFinite(cap) && cap > 0 ? cap : 1;
      B.ritualBonus = 0;
      if (typeof addLog === "function") addLog("Enemy commander health recovered from an invalid value.");
    }
    if (!Number.isFinite(Number(B.ritualBonus))) B.ritualBonus = 0;
  }
  const priorRender = window.renderBattle;
  window.renderBattle = function () {
    repair();
    return priorRender.apply(this, arguments);
  };
  const priorCheck = window.checkEnd;
  window.checkEnd = function () {
    repair();
    return priorCheck.apply(this, arguments);
  };
  const priorTarget = window.enemyTarget;
  window.enemyTarget = function (i) {
    repair();
    const result = priorTarget.apply(this, arguments);
    repair();
    return result;
  };
  repair();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-persistent-hand-label
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const prev = window.renderBattle;
  window.renderBattle = function () {
    const v = prev.apply(this, arguments);
    const el = document.querySelector(".battle .hand");
    if (el && !document.querySelector(".battle .ts-hand-rule")) {
      const label = document.createElement("div");
      label.className = "ts-hand-rule";
      label.textContent = "Persistent hand · Draw 2 per turn · Maximum 6 cards";
      document.querySelector(".battle .ts-pile-rail")?.prepend(label);
    }
    return v;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-fates-rework-v2
   ════════════════════════════════════════════════════════════════════ */
/* 24 named elites / 8 per act; exclusive Recruit / Spare / Kill choices. */
(function () {
  window.tsEliteRoster = null;
  const roster = [
    {
      id: "garran",
      act: 0,
      name: "Garran Vale, the Tollbreaker",
      short: "Garran Vale",
      portrait: "tollguard",
      base: "guard",
      plan: [["tollguard"], ["marauder"], ["slinger", "cutpurse"]],
      kind: "enforcers",
      hp: 28,
      link: "Mara Vesk · old oath",
      lore: "Garran Vale, the Tollbreaker commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Garran Vale in your company.",
      trinket: "Garran Vale’s War Token",
    },
    {
      id: "maela",
      act: 0,
      name: "Maela Blackroad, the Snare Queen",
      short: "Maela Blackroad",
      portrait: "road_trapper",
      base: "archer",
      plan: [
        ["road_trapper", "poacher"],
        ["knife_runner", "slinger"],
        ["cutthroat_captain", "cutpurse"],
      ],
      kind: "enforcers",
      hp: 30,
      link: "Blackroad smugglers · stolen provisions",
      lore: "Maela Blackroad, the Snare Queen commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Maela Blackroad in your company.",
      trinket: "Maela Blackroad’s War Token",
    },
    {
      id: "orric",
      act: 0,
      name: "Orric Ironhand, the Gatekeeper",
      short: "Orric Ironhand",
      portrait: "tollguard",
      base: "guard",
      plan: [
        ["tollguard", "surgeon"],
        ["tollguard", "marauder"],
        ["road_trapper", "cutthroat_captain"],
      ],
      kind: "enforcers",
      hp: 32,
      link: "Garran Vale · disputed tolls",
      lore: "Orric Ironhand, the Gatekeeper commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Orric Ironhand in your company.",
      trinket: "Orric Ironhand’s War Token",
    },
    {
      id: "rusk",
      act: 0,
      name: "Rusk the Unpaid",
      short: "Rusk the Unpaid",
      portrait: "marauder",
      base: "recruit",
      plan: [
        ["marauder", "cutpurse"],
        ["slinger", "knife_runner"],
        ["tollguard", "marauder"],
      ],
      kind: "enforcers",
      hp: 34,
      link: "The Recruiter · former levy",
      lore: "Rusk the Unpaid commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Rusk the Unpaid in your company.",
      trinket: "Rusk the Unpaid’s War Token",
    },
    {
      id: "hessa",
      act: 0,
      name: "Hessa Crowmark, the Scout",
      short: "Hessa Crowmark",
      portrait: "poacher",
      base: "archer",
      plan: [
        ["poacher", "slinger"],
        ["road_trapper", "cutpurse"],
        ["knife_runner", "poacher"],
      ],
      kind: "enforcers",
      hp: 36,
      link: "Nara Fen · hunting trails",
      lore: "Hessa Crowmark, the Scout commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Hessa Crowmark in your company.",
      trinket: "Hessa Crowmark’s War Token",
    },
    {
      id: "bram",
      act: 0,
      name: "Bram Redknife, the Deserter",
      short: "Bram Redknife",
      portrait: "knife_runner",
      base: "rider",
      plan: [
        ["knife_runner", "cutpurse"],
        ["marauder", "slinger"],
        ["cutthroat_captain", "knife_runner"],
      ],
      kind: "enforcers",
      hp: 38,
      link: "Blackroad Ambushers · rival",
      lore: "Bram Redknife, the Deserter commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Bram Redknife in your company.",
      trinket: "Bram Redknife’s War Token",
    },
    {
      id: "ysolda",
      act: 0,
      name: "Ysolda the Quartermaster",
      short: "Ysolda the Quartermaster",
      portrait: "surgeon",
      base: "standard",
      plan: [
        ["surgeon", "tollguard"],
        ["slinger", "marauder"],
        ["road_trapper", "surgeon"],
      ],
      kind: "enforcers",
      hp: 40,
      link: "Faraday · unpaid debts",
      lore: "Ysolda the Quartermaster commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Ysolda the Quartermaster in your company.",
      trinket: "Ysolda the Quartermaster’s War Token",
    },
    {
      id: "corven",
      act: 0,
      name: "Corven Pike, the Road Marshal",
      short: "Corven Pike",
      portrait: "cutthroat_captain",
      base: "veteran",
      plan: [
        ["cutthroat_captain", "tollguard"],
        ["marauder", "poacher"],
        ["slinger", "cutpurse"],
      ],
      kind: "enforcers",
      hp: 42,
      link: "Toll Captain · former officer",
      lore: "Corven Pike, the Road Marshal commands a fractured band in the Blackroad. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Corven Pike in your company.",
      trinket: "Corven Pike’s War Token",
    },
    {
      id: "sereth",
      act: 1,
      name: "Sereth, the Cinder Confessor",
      short: "Sereth",
      portrait: "ashpike",
      base: "acolyte",
      plan: [["bannerman"], ["ashpike"], ["asharcher", "warhound"]],
      kind: "warcry",
      hp: 36,
      link: "Isel of the Ash Choir · contested rites",
      lore: "Sereth, the Cinder Confessor commands a fractured band in the Ashen March. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Sereth in your company.",
      trinket: "Sereth’s War Token",
    },
    {
      id: "dorran",
      act: 1,
      name: "Dorran Ashshield, the Bulwark",
      short: "Dorran Ashshield",
      portrait: "shieldwall",
      base: "guard",
      plan: [
        ["shieldwall", "ashpike"],
        ["bannerman", "ashen_sergeant"],
        ["arbalest", "field_medic"],
      ],
      kind: "warcry",
      hp: 38,
      link: "Ashen Pike Square · defensive line",
      lore: "Dorran Ashshield, the Bulwark commands a fractured band in the Ashen March. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Dorran Ashshield in your company.",
      trinket: "Dorran Ashshield’s War Token",
    },
    {
      id: "kestrel",
      act: 1,
      name: "Kestrel Greyfield, the Sapper",
      short: "Kestrel Greyfield",
      portrait: "sapper",
      base: "archer",
      plan: [
        ["sapper", "war_drummer"],
        ["arbalest", "asharcher"],
        ["shieldwall", "ashen_sergeant"],
      ],
      kind: "warcry",
      hp: 40,
      link: "Greyfield sappers · lost workshop",
      lore: "Kestrel Greyfield, the Sapper commands a fractured band in the Ashen March. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Kestrel Greyfield in your company.",
      trinket: "Kestrel Greyfield’s War Token",
    },
    {
      id: "mirelle",
      act: 1,
      name: "Mirelle of the Last Banner",
      short: "Mirelle of the Last Banner",
      portrait: "bannerman",
      base: "standard",
      plan: [
        ["bannerman", "ashpike"],
        ["war_drummer", "asharcher"],
        ["shieldwall", "bannerman"],
      ],
      kind: "warcry",
      hp: 42,
      link: "Unpaid Company · broken standard",
      lore: "Mirelle of the Last Banner commands a fractured band in the Ashen March. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Mirelle of the Last Banner in your company.",
      trinket: "Mirelle of the Last Banner’s War Token",
    },
    {
      id: "varric",
      act: 1,
      name: "Rimefang, the Packbreaker",
      short: "Rimefang",
      portrait: "wolf",
      base: "wolf",
      plan: [
        ["wolf", "handler"],
        ["warhound", "wolf"],
        ["ts_beast_alpha", "wolf"],
      ],
      kind: "warcry",
      hp: 44,
      link: "The Red-Maw Pack · broken hunting horns",
      lore: "Rimefang is an enormous ash-grey wolf with a split muzzle and a mane of old scars. He leads the Red-Maw Pack through the ruined war roads, answering only to the oldest hunters of the wild.",
      quest: "Win two more battles with Rimefang in your company.",
      trinket: "Rimefang’s Fang",
    },
    {
      id: "tamsin",
      act: 1,
      name: "Tamsin Bloodledger, the Paymaster",
      short: "Tamsin Bloodledger",
      portrait: "ashen_sergeant",
      base: "recruit",
      plan: [
        ["ashen_sergeant", "warhound"],
        ["bannerman", "ashpike"],
        ["asharcher", "war_drummer"],
      ],
      kind: "warcry",
      hp: 46,
      link: "The Recruiter · unpaid levies",
      lore: "Tamsin Bloodledger, the Paymaster commands a fractured band in the Ashen March. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Tamsin Bloodledger in your company.",
      trinket: "Tamsin Bloodledger’s War Token",
    },
    {
      id: "halvek",
      act: 1,
      name: "Grond, the Scarred Bear",
      short: "Grond",
      portrait: "bear",
      base: "bear",
      plan: [
        ["bear", "handler"],
        ["warhound", "wolf"],
        ["bear", "ts_beast_tamer"],
      ],
      kind: "warcry",
      hp: 48,
      link: "The Old Den · wounded beasts",
      lore: "Grond is a gigantic battle-scarred brown bear, marked by old spearheads and a torn ear. Beastmasters once healed him after a siege; now he guards their wounded and crushes anyone who threatens his den.",
      quest: "Win two more battles with Grond in your company.",
      trinket: "Grond’s Claw",
    },
    {
      id: "edris",
      act: 1,
      name: "Edris Flint, the Pikewarden",
      short: "Edris Flint",
      portrait: "ashpike",
      base: "veteran",
      plan: [
        ["ashpike", "shieldwall"],
        ["ashen_sergeant", "war_drummer"],
        ["arbalest", "ashpike"],
      ],
      kind: "warcry",
      hp: 50,
      link: "Drillmaster · disputed doctrine",
      lore: "Edris Flint, the Pikewarden commands a fractured band in the Ashen March. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Edris Flint in your company.",
      trinket: "Edris Flint’s War Token",
    },
    {
      id: "veska",
      act: 2,
      name: "Veska Thorn, the Bell-Hunter",
      short: "Veska Thorn",
      portrait: "penitent",
      base: "handler",
      plan: [["choir"], ["penitent"], ["abomination", "shade"]],
      kind: "procession",
      hp: 44,
      link: "Nara Fen · former hunting companion",
      lore: "Veska Thorn, the Bell-Hunter commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Veska Thorn in your company.",
      trinket: "Veska Thorn’s War Token",
    },
    {
      id: "motherwax",
      act: 2,
      name: "Mother Wax, the Candlekeeper",
      short: "Mother Wax",
      portrait: "wax_martyr",
      base: "acolyte",
      plan: [
        ["choir", "wax_martyr"],
        ["choir", "reliquary_keeper"],
        ["confessor", "hollow_novice"],
      ],
      kind: "procession",
      hp: 46,
      link: "Waxen Choir · forbidden rites",
      lore: "Mother Wax, the Candlekeeper commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Mother Wax in your company.",
      trinket: "Mother Wax’s War Token",
    },
    {
      id: "othren",
      act: 2,
      name: "Othren the Flesh-Stitcher",
      short: "Othren the Flesh-Stitcher",
      portrait: "flesh_stitcher",
      base: "horror",
      plan: [
        ["flesh_stitcher", "penitent"],
        ["reliquary_keeper", "shade"],
        ["silent_executioner", "choir"],
      ],
      kind: "procession",
      hp: 48,
      link: "Procession of Stitched Flesh · victims",
      lore: "Othren the Flesh-Stitcher commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Othren the Flesh-Stitcher in your company.",
      trinket: "Othren the Flesh-Stitcher’s War Token",
    },
    {
      id: "sistervale",
      act: 2,
      name: "Sister Vale, the Hollow Cantor",
      short: "Sister Vale",
      portrait: "choir",
      base: "standard",
      plan: [
        ["choir", "hollow_novice"],
        ["confessor", "shade"],
        ["choir", "penitent"],
      ],
      kind: "procession",
      hp: 50,
      link: "Bellbound Procession · choir",
      lore: "Sister Vale, the Hollow Cantor commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Sister Vale in your company.",
      trinket: "Sister Vale’s War Token",
    },
    {
      id: "pale",
      act: 2,
      name: "The Pale Confessor",
      short: "The Pale Confessor",
      portrait: "confessor",
      base: "acolyte",
      plan: [
        ["confessor", "penitent"],
        ["wax_martyr", "shade"],
        ["silent_executioner", "choir"],
      ],
      kind: "procession",
      hp: 52,
      link: "Isel of the Ash Choir · heresy",
      lore: "The Pale Confessor commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with The Pale Confessor in your company.",
      trinket: "The Pale Confessor’s War Token",
    },
    {
      id: "rhett",
      act: 2,
      name: "Rhett the Gravebound",
      short: "Rhett the Gravebound",
      portrait: "silent_executioner",
      base: "veteran",
      plan: [
        ["silent_executioner", "shade"],
        ["penitent", "hollow_novice"],
        ["abomination", "confessor"],
      ],
      kind: "procession",
      hp: 54,
      link: "Abbey Watchers · fallen comrades",
      lore: "Rhett the Gravebound commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Rhett the Gravebound in your company.",
      trinket: "Rhett the Gravebound’s War Token",
    },
    {
      id: "alwen",
      act: 2,
      name: "Alwen of the Reliquary",
      short: "Alwen of the Reliquary",
      portrait: "reliquary_keeper",
      base: "guard",
      plan: [
        ["reliquary_keeper", "choir"],
        ["wax_martyr", "penitent"],
        ["flesh_stitcher", "shade"],
      ],
      kind: "procession",
      hp: 56,
      link: "Waxen Choir · relics",
      lore: "Alwen of the Reliquary commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with Alwen of the Reliquary in your company.",
      trinket: "Alwen of the Reliquary’s War Token",
    },
    {
      id: "penitent",
      act: 2,
      name: "The Last Penitent",
      short: "The Last Penitent",
      portrait: "hollow_novice",
      base: "recruit",
      plan: [
        ["hollow_novice", "penitent"],
        ["choir", "shade"],
        ["abomination", "hollow_novice"],
      ],
      kind: "procession",
      hp: 58,
      link: "The Bellbound Procession · lost name",
      lore: "The Last Penitent commands a fractured band in the Bellbound Abbey. Their followers have sworn to settle an old debt before yielding the road.",
      quest: "Win two more battles with The Last Penitent in your company.",
      trinket: "The Last Penitent’s War Token",
    },
  ];
  window.tsEliteRoster = roster;
  const tsEliteAbilityData = [
    [
      "Rallying Presence",
      "Deploy: Give another allied unit +1 attack.",
      "War Standard",
      "At battle start, your first allied unit gains +1 attack.",
    ],
    [
      "Ambush Expert",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Snare Kit",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Hold the Line",
      "Deploy: Gain 3 Armor on this unit.",
      "Iron Seal",
      "Give your first deployed unit 3 Armor.",
    ],
    [
      "Levy Master",
      "Deploy: Add a Recruit to your hand (if there is room).",
      "Levy Ledger",
      "At battle start, add a Recruit to your hand.",
    ],
    ["Pathfinder", "Deploy: Draw 1 card.", "Scout’s Compass", "At battle start, draw 1 card."],
    [
      "Cutthroat",
      "Deploy: Gain +2 attack if another ally is present.",
      "Red Knife",
      "At battle start, your first allied unit gains +2 attack.",
    ],
    [
      "Field Provisioner",
      "Deploy: Heal your commander for 3.",
      "Supply Satchel",
      "At battle start, heal your commander for 3.",
    ],
    [
      "Veteran Discipline",
      "Deploy: Give the ally in the nearest adjacent slot +1 attack and +1 health.",
      "Marshal’s Baton",
      "At battle start, your first allied unit gains +1 attack and +1 health.",
    ],
    [
      "Cinder Sermon",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Cinder Censer",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Shield Doctrine",
      "Deploy: Gain 3 Armor on this unit.",
      "Ashen Bulwark",
      "Give your first deployed unit 3 Armor.",
    ],
    [
      "Saboteur",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Sapper’s Fuse",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Last Banner",
      "Deploy: Give another allied unit +1 attack.",
      "Torn Standard",
      "At battle start, your first allied unit gains +1 attack.",
    ],
    [
      "Pack Ferocity",
      "Deploy: Gain +2 attack if another ally is present.",
      "Rimefang’s Fang",
      "At battle start, your first allied unit gains +2 attack.",
    ],
    [
      "Paid in Blood",
      "Deploy: Add a Recruit to your hand (if there is room).",
      "Blood Ledger",
      "At battle start, add a Recruit to your hand.",
    ],
    [
      "Den Guardian",
      "Deploy: Heal your commander for 3.",
      "Grond’s Claw",
      "At battle start, heal your commander for 3.",
    ],
    [
      "Pike Formation",
      "Deploy: Give the ally in the nearest adjacent slot +1 attack and +1 health.",
      "Pikewarden’s Pin",
      "At battle start, your first allied unit gains +1 attack and +1 health.",
    ],
    ["Bell Tracker", "Deploy: Draw 1 card.", "Hunter’s Bell", "At battle start, draw 1 card."],
    [
      "Wax Offering",
      "Deploy: Heal your commander for 3.",
      "Waxen Reliquary",
      "At battle start, heal your commander for 3.",
    ],
    [
      "Stitched Resilience",
      "Deploy: Gain 3 Armor on this unit.",
      "Stitching Needle",
      "Give your first deployed unit 3 Armor.",
    ],
    [
      "Hollow Hymn",
      "Deploy: Give another allied unit +1 attack.",
      "Choir Mask",
      "At battle start, your first allied unit gains +1 attack.",
    ],
    [
      "Confession",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Confessor’s Seal",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Grave Discipline",
      "Deploy: Gain +2 attack if another ally is present.",
      "Grave Iron",
      "At battle start, your first allied unit gains +2 attack.",
    ],
    ["Relic Keeper", "Deploy: Draw 1 card.", "Reliquary Key", "At battle start, draw 1 card."],
    [
      "Unending Penitence",
      "Deploy: Add a Recruit to your hand (if there is room).",
      "Penitent’s Cord",
      "At battle start, add a Recruit to your hand.",
    ],
  ];
  roster.forEach((e, i) => {
    const [ability, effect, heirloom, heirloomEffect] = tsEliteAbilityData[i];
    Object.assign(e, { ability, effect, heirloom, heirloomEffect });
  });
  Object.assign(
    roster.find((e) => e.id === "orric"),
    {
      ability: "Shield Oath",
      effect:
        "Deploy: Give another allied unit Guard and 2 Armor. When Orric kills a unit, he gains +1 maximum Health for the rest of the run (up to +5).",
    },
  );
  roster.find((e) => e.id === "garran").ability = "Rally the Guard";
  const oldById = { garran: "garran_vale", sereth: "sereth_cinder", veska: "veska_thorn" };
  const oldRelic = { garran: "garran_chain", sereth: "sereth_censer", veska: "veska_bell" };
  const pools = [[], [], []];
  for (const e of roster) {
    e.card = oldById[e.id] || "ts_elite_" + e.id;
    e.relic = oldRelic[e.id] || "ts_token_" + e.id;
    e.rule =
      e.act === 0
        ? "The commander uses road ambushes and rotating mercenary formations."
        : e.act === 1
          ? "Every third enemy turn, surviving enemies gain +1 attack."
          : "Every third enemy turn, lose 1 health for each living Chorister.";
    pools[e.act].push(e);
    if (!oldById[e.id]) {
      const base = C[e.base] || C.veteran;
      const atk = Math.max(1, (base.atk || 2) + (e.act === 2 ? 1 : 0));
      const hp = Math.max(3, (base.hp || 4) + 1);
      troop(
        e.card,
        e.name,
        Math.min(5, Math.max(2, base.cost || 2)),
        atk,
        hp,
        base.img || "soldier",
        e.id === "varric" || e.id === "halvek" ? "beast" : base.role || "infantry",
        {
          rare: true,
          named: true,
          guard: !!base.guard,
          entry: "tsEliteEffect",
          text: e.effect.replace(/^Deploy:\s*/, ""),
        },
      );
      CARD_LORE[e.card] = e.lore + " " + e.link;
      CARD_ART[e.card] = EMBEDDED_ASSETS[e.portrait] || CARD_ART[e.base] || CARD_ART.veteran;
      T[e.relic] = { name: e.heirloom, text: e.heirloomEffect, rare: true };
    }
  }
  Object.assign(C.ts_elite_orric, { cost: 1, atk: 1, hp: 2, guard: false });
  // Every named elite has a distinct, implemented deployment effect and heirloom.
  for (const e of roster) {
    if (C[e.card]) {
      C[e.card].text = e.effect.replace(/^Deploy:\s*/, "");
      C[e.card].entry = "tsEliteEffect";
      C[e.card].named = true;
    }
    if (T[e.relic]) {
      T[e.relic].name = e.heirloom;
      T[e.relic].text = e.heirloomEffect;
    }
  }
  const tsOriginalSummon = summon;
  summon = function (id) {
    const ok = tsOriginalSummon(id);
    if (!ok || !B) return ok;
    const e = roster.find((x) => x.card === id);
    if (!e) return ok;
    if (C[id]?.tsV2Base) return ok;
    const u = B.allies[B.allies.length - 1];
    const index = roster.indexOf(e),
      mode = index % 8;
    const other = B.allies.filter((x) => x !== u);
    if (e.id === "garran") {
      u.atk += other.filter((ally) => ally.hp > 0 && unitGuard(ally)).length;
      if (other.some((ally) => ally.hp > 0 && ally.id === "mara_vesk")) {
        B.discard.push(...B.hand);
        B.hand = [];
        draw(3);
      }
    } else if (e.id === "orric") {
      if (other.some((ally) => ally.hp > 0)) (B.orricDeployQueue ??= []).push(u.uid);
    } else if (mode === 0 || (mode === 3 && index === 11) || (mode === 3 && index === 19)) {
      if (other.length) other[0].atk += 1;
    } else if ([1, 8, 10, 20].includes(index)) {
      B.enemy = Math.max(0, B.enemy - 2);
    } else if ([2, 9, 18].includes(index)) {
      tsGrantArmor(3, u);
    } else if ([3, 13, 23].includes(index)) {
      if (B.hand.length < HAND_MAX) B.hand.push("recruit");
    } else if ([4, 16, 22].includes(index)) {
      draw(1);
    } else if ([5, 12, 21].includes(index)) {
      if (other.length) u.atk += 2;
    } else if ([6, 14, 17].includes(index)) {
      B.hp = Math.min(R.max, B.hp + 3);
    } else if ([7, 15].includes(index)) {
      const adjacent = other.filter((x) => Math.abs(x.slot - u.slot) === 1)[0];
      if (adjacent) {
        adjacent.atk++;
        adjacent.hp++;
        adjacent.max++;
      }
    } else if ([11, 19].includes(index)) {
      if (other.length) other[0].atk++;
    }
    addLog(e.short + ": " + e.ability);
    return ok;
  };
  const tsOriginalBattleStart = beginBattle;
  beginBattle = function () {
    tsOriginalBattleStart();
    if (!B || !R) return;
    for (const e of roster) {
      continue; // heirloom effects now live in ts-trinkets-v2
      const i = roster.indexOf(e),
        m = i;
      if ([0, 11, 19].includes(m)) {
        B.tsEliteFirstUnitBuff = (B.tsEliteFirstUnitBuff || []).concat("attack1");
      } else if ([1, 8, 10, 20].includes(m)) B.enemy = Math.max(1, B.enemy - 2);
      else if ([2, 9, 18].includes(m)) tsGrantArmor(3);
      else if ([3, 13, 23].includes(m)) {
        if (B.hand.length < HAND_MAX) B.hand.push("recruit");
      } else if ([4, 16, 22].includes(m)) draw(1);
      else if ([5, 12, 21].includes(m))
        B.tsEliteFirstUnitBuff = (B.tsEliteFirstUnitBuff || []).concat("attack2");
      else if ([6, 14, 17].includes(m)) B.hp = Math.min(R.max, B.hp + 3);
      else if ([7, 15].includes(m)) B.tsEliteFirstUnitBuff = (B.tsEliteFirstUnitBuff || []).concat("both1");
    }
    renderBattle();
  };
  // Apply first-unit heirloom buffs when the first ally is actually deployed.
  const tsEliteSummonWithAbility = summon;
  summon = function (id) {
    const ok = tsEliteSummonWithAbility(id);
    if (ok && B?.allies?.length === 1 && B.tsEliteFirstUnitBuff?.length) {
      const u = B.allies[0];
      for (const buff of B.tsEliteFirstUnitBuff) {
        if (buff === "attack1") u.atk++;
        if (buff === "attack2") u.atk += 2;
        if (buff === "both1") {
          u.atk++;
          u.hp++;
          u.max++;
        }
      }
      B.tsEliteFirstUnitBuff = [];
    }
    return ok;
  };
  const oldChoose = chooseEncounter;
  chooseEncounter = function () {
    if (!R?.active || R.active.type !== "elite") return oldChoose();
    if (R.active.encounter) return R.active.encounter;
    R.tsEliteSeen = R.tsEliteSeen || [];
    let available = pools[R.act].filter((e) => !R.tsEliteSeen.includes(e.id));
    if (!available.length) available = pools[R.act];
    const e = available[Math.floor(Math.random() * available.length)];
    R.tsEliteSeen.push(e.id);
    R.active.encounter = {
      name: e.name,
      hp: e.hp,
      plan: e.plan,
      rule: e.rule,
      kind: e.kind,
      champion: e.id,
      tsEliteFate: true,
    };
    save();
    return R.active.encounter;
  };
  const oldVictory = victory;
  victory = function () {
    const defeated = B?.encounter?.tsEliteFate ? roster.find((e) => e.id === B.encounter.champion) : null;
    oldVictory();
    if (!R) return;
    R.tsEliteFates = R.tsEliteFates || {};
    // Progress a recruit's personal obligation only after later victories.
    if (!R.tsEliteQuestProgress) R.tsEliteQuestProgress = {};
    for (const e of roster) {
      if (R.tsEliteFates[e.id] !== "recruit" || e.id === defeated?.id || R.tsEliteQuestProgress[e.id] >= 2)
        continue;
      const n = (R.tsEliteQuestProgress[e.id] || 0) + 1;
      R.tsEliteQuestProgress[e.id] = n;
      if (n === 2) {
        R.gold += 20;
        R.journal.push(e.short + " fulfilled their obligation. The company gains 20 gold.");
      }
    }
    if (defeated && R.reward) {
      R.reward.champion = defeated.id;
      R.reward.stage = "ts-elite-fate";
      R.reward.trinkets = [];
      save();
      showFate();
    } else save();
  };
  function showFate() {
    const e = roster.find((x) => x.id === R?.reward?.champion);
    if (!e) return;
    screen = "reward";
    header();
    $("#app").innerHTML =
      `<section class="selection ts-fate-screen"><small>ELITE DEFEATED · ONE FATE, ONE REWARD</small><h1>${e.name}</h1><p>${e.lore}</p><p><strong>Connection:</strong> ${e.link}</p><p>Choose their fate. You cannot claim another outcome for this character during this run.</p><div class="ts-fate-grid"><button class="primary" onclick="tsChooseEliteFate('recruit')"><b>RECRUIT</b><span>Add ${e.name} as a unique unit to your deck.</span><small>Personal obligation: ${e.quest} Reward: 20 gold.</small></button><button onclick="tsChooseEliteFate('spare')"><b>SPARE</b><span>Leave ${e.short} alive as a potential ally.</span><small>Their contacts provide 12 gold and 3 healing at your next battle.</small></button><button onclick="tsChooseEliteFate('kill')"><b>KILL · CLAIM HEIRLOOM</b><span>Take ${T[e.relic]?.name || e.trinket}.</span><small>${T[e.relic]?.text || "A unique relic."} Their story ends.</small></button></div></section>`;
  }
  window.tsChooseEliteFate = function (choice) {
    const e = roster.find((x) => x.id === R?.reward?.champion);
    if (!e || R.reward.stage !== "ts-elite-fate" || !["recruit", "spare", "kill"].includes(choice)) return;
    R.tsEliteFates = R.tsEliteFates || {};
    if (R.tsEliteFates[e.id]) return;
    R.tsEliteFates[e.id] = choice;
    if (choice === "recruit") {
      if (!R.deck.includes(e.card)) R.deck.push(e.card);
      discover(e.card);
      R.tsEliteQuestProgress = R.tsEliteQuestProgress || {};
      R.tsEliteQuestProgress[e.id] = 0;
      R.journal.push(e.name + " joined the company. " + e.quest);
    } else if (choice === "spare") {
      R.tsEliteAllies = (R.tsEliteAllies || 0) + 1;
      R.journal.push("Spared " + e.name + ". Their contacts promised aid on the next road.");
    } else {
      if (!R.trinkets.includes(e.relic)) R.trinkets.push(e.relic);
      M.seenTrinkets = M.seenTrinkets || [];
      if (!M.seenTrinkets.includes(e.relic)) M.seenTrinkets.push(e.relic);
      R.journal.push("Killed " + e.name + " and claimed " + T[e.relic].name + ".");
    }
    M.tsHeroes = M.tsHeroes || {};
    M.tsHeroes[e.id] = choice === "kill" ? "relic claimed" : choice === "spare" ? "spared" : "recruited";
    R.reward.champion = null;
    R.reward.stage = "card";
    save();
    rewards();
  };
  const oldRewards = rewards;
  rewards = function () {
    if (R?.reward?.stage === "ts-elite-fate") return showFate();
    return oldRewards();
  };
  const oldBegin = beginBattle;
  beginBattle = function () {
    oldBegin();
    if (!R || !B) return;
    const heals = 0;
    if (heals) B.hp = Math.min(R.max, B.hp + heals);
    if (R.tsEliteAllies > 0) {
      R.tsEliteAllies--;
      R.gold += 12;
      B.hp = Math.min(R.max, B.hp + 3);
      R.journal.push("A spared elite’s contacts delivered 12 gold and battlefield aid.");
      save();
    }
    if (heals || R.tsEliteAllies >= 0) renderBattle();
  };
  // Show the entire elite roster in the existing Heroes & Villains codex, with per-run outcomes.
  const oldCodex = codex;
  codex = function (tab = "cards") {
    if (tab !== "heroes") return oldCodex(tab);
    screen = "codex";
    header();
    const html =
      `<p>Eight named elite commanders per act. Their fate is exclusive: recruit, spare or kill. Recruitment unlocks a personal obligation; sparing grants future aid; killing yields a unique relic.</p>` +
      [0, 1, 2]
        .map(
          (act) =>
            `<h3>Act ${act + 1}</h3><div class="ts-roster-grid">${pools[act].map((e) => `<article><small>${R?.tsEliteFates?.[e.id] || M.tsHeroes?.[e.id] || "Undiscovered"}</small><h4>${e.name}</h4><div class="ts-elite-faction">${e.faction || "Unaffiliated"}</div><p class="ts-elite-lore">${e.lore}</p><p><b>Connection:</b> ${e.link}</p><div class="ts-elite-mechanics"><span class="ts-elite-deploy-label">Deploy</span><span class="ts-elite-mechanics-text">${e.effect.replace(/^Deploy:\s*/, "")}</span></div><p class="ts-elite-heirloom"><b>Heirloom · ${e.heirloom}</b><span>${e.heirloomEffect}</span></p><div class="ts-elite-deck"><b>Enemy deployment</b>${(e.deck || e.plan || []).map((wave, i) => "<p>Wave " + (i + 1) + ": " + wave.map((id) => C[id]?.name || id).join(" · ") + "</p>").join("")}</div><p><small>Recruit: unique unit + personal obligation · Spare: future aid · Kill: heirloom</small></p></article>`).join("")}</div>`,
        )
        .join("");
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Heroes & Villains</h2><div class="codex-tabs"><button onclick="codex('cards')">Cards</button><button onclick="codex('companies')">Companies & Captains</button><button onclick="codex('heroes')">Heroes & Villains</button></div>${html}`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-hv-final-override
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = codex;
  const escapeHtml = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const originalMercs = [
    ["mara_vesk", "Mara Vesk, the Standardless", "Garran Vale · former comrade"],
    ["isel_ash", "Isel of the Ash Choir", "Sereth · disputed funeral rites"],
    ["torren_grey", "Torren Grey, the Last Shield", "The Forsaken · last surviving watch"],
    ["nara_fen", "Nara Fen, Wolf-Sister", "Veska Thorn · former hunting companion"],
  ];
  codex = function (tab = "cards") {
    if (tab !== "heroes") return original.apply(this, arguments);
    const roster = window.tsEliteRoster || [];
    const portrait = (id) => CARD_ART?.[id] || "";
    const art = (id) =>
      portrait(id)
        ? `<div class="ts-hv-art" style="background-image:url(&quot;${escapeHtml(portrait(id))}&quot;)"></div>`
        : "";
    const mercs = originalMercs
      .map(
        ([id, name, link]) =>
          `<article class="ts-hv-new-card">${art(id)}<small>Named mercenary</small><h3>${escapeHtml(name)}</h3><p>${escapeHtml(CARD_LORE?.[id] || "")}</p><p><b>Connections:</b> ${escapeHtml(link)}</p></article>`,
      )
      .join("");
    const elites = [0, 1, 2]
      .map(
        (act) =>
          `<h3>Act ${act + 1} · Named elites</h3><div class="ts-hv-new-grid">${roster
            .filter((e) => e.act === act)
            .map((e) => {
              const text = String(e.effect || "").replace(/^[^:]+:\s*/, "");
              const keyword = /^Deploy\s*:/i.test(e.effect || "")
                ? "Deploy"
                : /^Deathrattle\s*:/i.test(e.effect || "")
                  ? "Deathrattle"
                  : "";
              const wave = (e.deck || e.plan || [])
                .map(
                  (w, i) =>
                    `<p>Wave ${i + 1}: ${w.map((id) => escapeHtml(C[id]?.name || id)).join(" · ")}</p>`,
                )
                .join("");
              const outcome = R?.tsEliteFates?.[e.id] || M?.tsHeroes?.[e.id] || "Not yet encountered";
              return `<article class="ts-hv-new-card">${art(e.card || e.portrait)}<small>${escapeHtml(e.faction || "Unaffiliated")} · ${escapeHtml(outcome)}</small><h3>${escapeHtml(e.name)}</h3><p>${escapeHtml(e.lore)}</p><p><b>Connections:</b> ${escapeHtml(e.link)}</p><div class="ts-hv-rules"><b>Recruit ability</b><br>${keyword ? `<span class="ts-hv-keyword">${keyword}</span>` : ""}${escapeHtml(text)}</div><div class="ts-hv-relic"><b>Trinket · ${escapeHtml(e.heirloom || "")}</b><p>${escapeHtml(e.heirloomEffect || "")}</p></div><div class="ts-hv-deck"><b>Enemy encounter</b><p>${escapeHtml(e.rule)}</p>${wave}</div><small>Recruit · Spare · Kill</small></article>`;
            })
            .join("")}</div>`,
      )
      .join("");
    const stories = [
      ["Brakkus", "A former mercenary waterboy hunting Skrall and the comrades of his past."],
      ["Skrall the Ravager", "An axe-wielding mercenary bound to Draghul."],
      ["Khaled al-Kazim", "A guardsman in Basharra investigating earless victims."],
      ["Samir", "A wary guardsman investigating the same disappearances."],
    ]
      .map(
        ([n, l]) =>
          `<article class="ts-hv-new-card"><small>From the short stories · not recruitable</small><h3>${escapeHtml(n)}</h3><p>${escapeHtml(l)}</p></article>`,
      )
      .join("");
    screen = "codex";
    header();
    const tabs = [
      ["cards", "Cards"],
      ["companies", "Companies & Captains"],
      ["heroes", "Heroes & Villains"],
      ["trinkets", "Trinkets"],
      ["enemies", "Enemies"],
    ];
    const nav = `<div class="codex-tabs">${tabs.map(([id, label]) => `<button class="${id === "heroes" ? "active" : ""}" onclick="codex('${id}')">${label}</button>`).join("")}</div>`;
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex</h2>${nav}<p class="ts-hv-new-intro">Named mercenaries and 24 elite commanders. Each elite offers an exclusive choice: recruit their unit, spare them for future aid, or kill them for their personal trinket.</p><h3>Named mercenaries</h3><div class="ts-hv-new-grid">${mercs}</div>${elites}<h3>Figures from the stories</h3><div class="ts-hv-new-grid">${stories}</div>`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-portraits-24-integrated
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const portraits = {
    garran: "assets/3c03e1c53f48.jpg",
    maela: "assets/995b64e50d23.jpg",
    orric: "assets/7100b9b7db4e.jpg",
    rusk: "assets/fb16e3eb4584.jpg",
    hessa: "assets/f6bc389881a9.jpg",
    bram: "assets/5e65878e435a.jpg",
    ysolda: "assets/2fc6af6c8bdf.jpg",
    corven: "assets/6f64995377ac.jpg",
    sereth: "assets/5f5ccec2b1dd.jpg",
    dorran: "assets/15617eafd4ac.jpg",
    kestrel: "assets/d809fe66ef1e.jpg",
    mirelle: "assets/71b511e3501a.jpg",
    varric: "assets/d63182a9a430.jpg",
    tamsin: "assets/4415b1059faa.jpg",
    halvek: "assets/a4b70ea74a7b.jpg",
    edris: "assets/8cd777f33a6d.jpg",
    veska: "assets/3c73f67db3e1.jpg",
    motherwax: "assets/8f8597df0124.jpg",
    othren: "assets/6ffd35b40e80.jpg",
    sistervale: "assets/d6745140efc3.jpg",
    pale: "assets/364998c82adc.jpg",
    rhett: "assets/b18e896fe191.jpg",
    alwen: "assets/2bcd9c53a62d.jpg",
    penitent: "assets/67c83786b9aa.jpg",
  };
  const roster = window.tsEliteRoster || [];
  for (const e of roster) {
    const img = portraits[e.id];
    if (!img) continue;
    e.uniquePortrait = img;
    // The recruited elite card, inspected card, and Heroes & Villains Codex
    // all read from CARD_ART[e.card].
    if (e.card && typeof CARD_ART !== "undefined") CARD_ART[e.card] = img;
  }
  // Keep the elite encounter's own portrait aligned with the recruitable card.
  // Do not overwrite the general act enemy art used by other battles.
  window.tsElitePortraitFor = function (id) {
    const e = roster.find((x) => x.id === id || x.card === id);
    return e ? portraits[e.id] || "" : "";
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-rework-act-one-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const defs = [
    {
      id: "castellan",
      name: "The Iron Castellan",
      hp: 48,
      kind: "ts_boss",
      subtitle: "The Gate That Will Not Fall",
      art: "tollguard",
      rule: "Break the shieldwall. His soldiers protect the gate until his final stand.",
      cards: ["ts_cast_bulwark", "ts_cast_standard", "ts_cast_halberd", "ts_cast_hold"],
      waves: [
        [
          ["ts_cast_bulwark", "guard"],
          ["ts_cast_standard", "tollguard"],
          ["ts_cast_halberd", "veteran"],
        ],
        [
          ["ts_cast_halberd", "ts_cast_bulwark"],
          ["veteran", "ts_cast_standard"],
          ["ts_cast_halberd", "rider"],
        ],
        [
          ["ts_cast_halberd", "veteran"],
          ["ts_cast_bulwark", "rider"],
          ["ts_cast_halberd", "ts_cast_standard"],
        ],
      ],
      phases: ["The Shieldwall", "The Broken Line", "The Last Stand"],
      notes: [
        "Guards and fortified soldiers hold the gate.",
        "The line breaks; veterans press forward.",
        "The Castellan commits his last reserves.",
      ],
    },
    {
      id: "matriarch",
      name: "The Black-Maw Matriarch",
      hp: 43,
      kind: "ts_boss",
      subtitle: "The Hunger in the Pines",
      art: "wolf",
      rule: "Wolves become stronger as the pack thins. Watch for the Bloodtrail.",
      cards: ["ts_maw_stalker", "ts_maw_cub", "ts_maw_hunter", "ts_maw_howl"],
      waves: [
        [
          ["ts_maw_cub", "wolf"],
          ["ts_maw_stalker", "handler"],
          ["ts_maw_cub", "raven"],
        ],
        [
          ["ts_maw_stalker", "ts_maw_hunter"],
          ["wolf", "ts_maw_cub"],
          ["ts_maw_hunter", "handler"],
        ],
        [
          ["ts_maw_hunter", "ts_maw_stalker"],
          ["ts_maw_hunter", "wolf"],
          ["ts_maw_stalker", "bear"],
        ],
      ],
      phases: ["The Hunt Begins", "Blood on the Snow", "The Last Howl"],
      notes: [
        "The pack probes your weakest positions.",
        "The wolves become more aggressive.",
        "A desperate final hunt begins.",
      ],
    },
    {
      id: "abbess",
      name: "The Ashen Abbess",
      hp: 45,
      kind: "ts_boss",
      subtitle: "The Chapel of Cinders",
      art: "rites",
      rule: "Clear her Plague Followers to stop the third-turn sacrifice. Below 20 Health, the Abbess wipes both formations and enters the field.",
      cards: ["ts_abb_devotee", "ts_abb_censer", "ts_abb_martyr", "ts_abb_offering"],
      waves: [
        [
          ["ts_abb_wither_devotee", "follower"],
          ["ts_abb_censer", "acolyte"],
          ["ts_abb_wither_devotee", "follower"],
        ],
        [
          ["ts_abb_wither_martyr", "ts_abb_censer"],
          ["ts_abb_wither_devotee", "acolyte"],
          ["ts_abb_wither_martyr", "follower"],
        ],
        [
          ["ts_abb_wither_martyr", "horror"],
          ["ts_abb_censer", "ts_abb_wither_devotee"],
          ["ts_abb_wither_martyr", "acolyte"],
        ],
      ],
      phases: ["Gather the Faithful", "The Censer Burns", "The Final Offering"],
      notes: [
        "The congregation assembles.",
        "Her strongest units join the ritual.",
        "The Abbess enters the field alone.",
      ],
    },
  ];
  const units = [
    [
      "ts_ash_abbess_unit",
      "The Ashen Abbess",
      5,
      1,
      20,
      "rites",
      "support",
      { rarity: "legendary", guard: true, erase: true, text: "" },
    ],
    [
      "ts_abb_wither_devotee",
      "Ashbound Devotee",
      2,
      2,
      3,
      "follower",
      "follower",
      {
        enemy: true,
        wither: true,
        text: "Wither: Health damage reduces the target’s Attack by 1 for the battle (minimum 0).",
      },
    ],
    [
      "ts_abb_wither_martyr",
      "Cinder Martyr",
      3,
      3,
      4,
      "follower",
      "follower",
      {
        enemy: true,
        wither: true,
        text: "Wither: Health damage reduces the target’s Attack by 1 for the battle (minimum 0).",
      },
    ],
    [
      "ts_cast_bulwark",
      "Castellan's Bulwark",
      3,
      2,
      7,
      "tollguard",
      "infantry",
      { guard: true, entry: "armor", text: "Gain 5 commander armor." },
    ],
    [
      "ts_cast_standard",
      "Iron Standard",
      3,
      1,
      6,
      "bannerman",
      "support",
      { entry: "soldierRally", text: "Give other allied soldiers +1 attack." },
    ],
    ["ts_cast_halberd", "Veteran Halberdier", 3, 4, 5, "veteran", "infantry", { entry: "ready", text: "" }],
    [
      "ts_maw_stalker",
      "Black-Maw Stalker",
      3,
      4,
      4,
      "wolf",
      "beast",
      { beast: true, wolf: true, subtype: "Wolf", text: "Gains +1 attack for each other allied Wolf." },
    ],
    [
      "ts_maw_cub",
      "Moonfang Cub",
      1,
      1,
      2,
      "wolf",
      "beast",
      { beast: true, wolf: true, subtype: "Wolf", death: "draw", text: "Deathrattle: Draw 1 card." },
    ],
    [
      "ts_maw_hunter",
      "Bloodtrail Hunter",
      3,
      4,
      3,
      "wolf",
      "beast",
      { beast: true, wolf: true, subtype: "Wolf", entry: "ready", text: "Charge." },
    ],
    [
      "ts_abb_devotee",
      "Ashbound Devotee",
      2,
      2,
      3,
      "follower",
      "follower",
      { death: "draw", text: "Deathrattle: Draw 1 card." },
    ],
    [
      "ts_abb_censer",
      "Censer Bearer",
      3,
      2,
      6,
      "acolyte",
      "support",
      { entry: "followers", text: "Summon two Plague Followers." },
    ],
    [
      "ts_abb_martyr",
      "Cinder Martyr",
      3,
      3,
      4,
      "follower",
      "follower",
      { death: "energy", text: "Deathrattle: Gain 1 energy." },
    ],
  ];
  for (const [id, name, cost, atk, hp, img, role, extra] of units) {
    if (!C[id]) troop(id, name, cost, atk, hp, img, role, { ...extra, rare: true, eventOnly: true });
    if (typeof CARD_ART !== "undefined" && !CARD_ART[id])
      CARD_ART[id] = CARD_ART[img] || EMBEDDED_ASSETS[img] || EMBEDDED_ASSETS.soldier;
    if (typeof CARD_LORE !== "undefined")
      CARD_LORE[id] = name + " fought in the last battle for the Riverside Road.";
  }
  const spells = [
    ["ts_cast_hold", "Hold the Gate", 2, "Give your allied units +1 attack this battle.", "rally", "vow"],
    ["ts_maw_howl", "Pack Howl", 2, "Give your allied units +1 attack this battle.", "rally", "hound"],
    ["ts_abb_offering", "Final Offering", 2, "Deal 4 damage to an enemy.", "damage", "rites"],
  ];
  for (const [id, name, cost, description, effect, img] of spells) {
    if (!C[id]) spell(id, name, cost, description, effect, img, { rare: true, eventOnly: true });
    if (typeof CARD_ART !== "undefined" && !CARD_ART[id]) CARD_ART[id] = EMBEDDED_ASSETS[img];
    if (typeof CARD_LORE !== "undefined") CARD_LORE[id] = "A forbidden tactic preserved by " + name + ".";
  }
  function boss() {
    return B && R?.active?.type === "boss" && R.act === 0 && B.tsBoss
      ? defs.find((x) => x.id === B.tsBoss.id)
      : null;
  }
  function phase() {
    const d = boss();
    if (!d) return 0;
    return B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0;
  }
  function refresh() {
    const d = boss();
    if (!d) return;
    if (d.id === "abbess") {
      refreshAbbess(d);
      return;
    }
    const ph = phase();
    if (B.tsBoss.phase !== ph) {
      B.tsBoss.phase = ph;
      B.encounter.plan = d.waves[ph].map((w) => w.slice());
      B.tsBoss.phaseTurn = 0;
      addLog(d.name + " enters phase " + (ph + 1) + ": " + d.phases[ph] + ".");
      if (ph === 2 && B.foes.length < 6) {
        const sig =
          d.id === "castellan" ? "ts_cast_halberd" : d.id === "matriarch" ? "ts_maw_hunter" : "ts_abb_martyr";
        const u = unit(sig);
        u.slot = Array.from({ length: 6 }, (_, i) => i).find((i) => !B.foes.some((f) => f.slot === i));
        B.foes.push(u);
      }
    }
  }
  const priorAttack = window.effectiveAttack;
  window.effectiveAttack = function (u, foe) {
    const base = priorAttack.apply(this, arguments);
    if (u?.id !== "ts_maw_stalker" || !B) return base;
    const army = foe ? B.foes : B.allies;
    return base + army.filter((x) => x !== u && C[x.id]?.wolf && x.hp > 0).length;
  };
  const oldBegin = window.beginBattle;
  window.beginBattle = function () {
    if (R?.active?.type === "boss" && R.act === 0) {
      const actOne = defs.filter((x) => !x.act || x.act === 1);
      if (!R.active.tsBossId) R.active.tsBossId = actOne[Math.floor(Math.random() * actOne.length)].id;
      const d = defs.find((x) => x.id === R.active.tsBossId) || defs[0];
      R.active.encounter = {
        name: d.name,
        hp: d.hp,
        kind: d.kind,
        rule: d.rule,
        plan: d.waves[0].map((w) => w.slice()),
        tsBossId: d.id,
      };
    }
    const ret = oldBegin.apply(this, arguments);
    if (B && R?.active?.tsBossId && R.act === 0 && R.active.type === "boss") {
      const d = defs.find((x) => x.id === R.active.tsBossId);
      if (d) {
        B.tsBoss = { id: d.id, phase: 0, phaseTurn: 0 };
        B.encounter = {
          ...B.encounter,
          name: d.name,
          hp: d.hp,
          kind: d.kind,
          plan: d.waves[0].map((w) => w.slice()),
        };
        B.name = d.name;
        B.enemy = d.hp;
        B.enemyMax = d.hp;
        renderBattle();
      }
    }
    return ret;
  };
  const oldRender = window.renderBattle;
  window.renderBattle = function () {
    if (boss()) refresh();
    const result = oldRender.apply(this, arguments);
    const d = boss();
    if (d) {
      const el = document.querySelector(".battle-head");
      if (el && !el.querySelector(".ts-boss-phase")) {
        const phaseNo = B.tsBoss.phase;
        const line = document.createElement("div");
        line.className = "ts-boss-phase";
        line.innerHTML =
          "<b>ACT I BOSS · " +
          d.phases[phaseNo] +
          "</b><span>" +
          d.notes[phaseNo] +
          "</span><span>Next danger: " +
          (d.id === "abbess"
            ? abbessWarning()
            : d.id === "castellan"
              ? "Fortified reinforcements every third enemy turn"
              : "Pack frenzy every third enemy turn") +
          "</span>";
        el.appendChild(line);
      }
    }
    return result;
  };
  const oldIntent = window.intent;
  window.intent = function () {
    const d = boss();
    if (!d) return oldIntent.apply(this, arguments);
    const w = d.waves[B.tsBoss.phase],
      ix = (B.turn - 1) % w.length;
    return w[ix].filter((id) => C[id]).slice(0, Math.max(0, 6 - B.foes.length));
  };

  const oldVictory = window.victory;
  window.victory = function () {
    const d = boss();
    const result = oldVictory.apply(this, arguments);
    if (d && R) {
      R.tsBossReward = { id: d.id, act: 0, ids: d.cards.slice() };
      if (R.reward) {
        R.reward.ids = d.cards.slice(0, 3);
        R.reward.tsBoss = d.id;
      }
      save();
      if (R.reward) rewards();
      else bossFinalReward();
    }
    return result;
  };
  function bossFinalReward() {
    const data = R?.tsBossReward;
    if (!data) return;
    const d = defs.find((x) => x.id === data.id);
    if (!d) return;
    screen = "reward";
    header();
    document.querySelector("#app").innerHTML =
      '<section class="selection"><small>' + String(ACTS[R.act]?.name || "The Road").toUpperCase() + ' · BOSS DEFEATED</small><h1>' +
      d.name +
      '</h1><p>Claim one of this boss’s signature cards. Your choice is permanent for this run.</p><div class="grid">' +
      data.ids
        .filter((id) => d.cards.includes(id))
        .map(
          (id) =>
            `<button class="unit-button" onclick="tsClaimBossCard('${id}')">` +
            card(id, "reward") +
            "</button>",
        )
        .join("") +
      "</div></section>";
  }
  window.tsClaimBossCard = function (id) {
    const data = R?.tsBossReward;
    const boss = defs.find((x) => x.id === data?.id);
    if (!boss || !data.ids.includes(id) || !boss.cards.includes(id)) return;
    R.deck.push(id);
    discover(id);
    R.journal.push("Claimed " + C[id].name + " after defeating " + boss.name + ".");
    const last = R.act === 2;
    R.tsBossReward = null;
    if (last) {
      save();
      finalChoice();
      return;
    }
    if (R.reward) {
      R.reward.ids = [id];
      chooseReward(null);
      return;
    }
    save();
    finalChoice();
  };
  const oldRewards = window.rewards;
  window.rewards = function () {
    if (R?.tsBossReward && R?.reward?.tsBoss) {
      bossFinalReward();
      return;
    }
    return oldRewards.apply(this, arguments);
  };
  const oldChoose = window.chooseReward;
  window.chooseReward = function (id) {
    if (R?.tsBossReward && R?.reward?.tsBoss) {
      if (
        id &&
        R.tsBossReward.ids.includes(id) &&
        defs.find((d) => d.id === R.tsBossReward.id)?.cards.includes(id)
      )
        return window.tsClaimBossCard(id);
      return bossFinalReward();
    }
    return oldChoose.apply(this, arguments);
  };
  window.tsBossActOneDefinitions = defs;
  window.tsBossFinalReward = bossFinalReward;
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-artwork-act-one
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    castellan: "assets/3d21a1c87f71.jpg",
    matriarch: "assets/5f1ee1444fd7.jpg",
    abbess: "assets/d685b5ecc91f.jpg",
    ts_cast_bulwark: "assets/1c043afa94cc.jpg",
    ts_maw_stalker: "assets/6985d8cca0ab.jpg",
    ts_abb_devotee: "assets/d15930d7d2bf.jpg",
    ts_cast_standard: "assets/1cb409ceea4a.jpg",
    ts_maw_cub: "assets/7cae74284cfa.jpg",
    ts_abb_censer: "assets/152f96207885.jpg",
    ts_cast_halberd: "assets/a2bbf9707379.jpg",
    ts_maw_hunter: "assets/96027b800f36.jpg",
    ts_abb_martyr: "assets/1226da3ba580.jpg",
    ts_cast_hold: "assets/3d21a1c87f71.jpg",
    ts_maw_howl: "assets/0e3c8e27178d.webp",
    ts_abb_offering: "assets/d685b5ecc91f.jpg",
  };
  for (const [id, src] of Object.entries(art)) {
    if (typeof CARD_ART !== "undefined" && id.startsWith("ts_")) CARD_ART[id] = src;
  }
  window.tsActOneBossArt = art;
  const previous = window.renderBattle;
  window.renderBattle = function () {
    const result = previous.apply(this, arguments);
    const d = B?.tsBoss?.id && art[B.tsBoss.id];
    if (d) {
      const head = document.querySelector(".battle-head");
      if (head && !head.querySelector(".ts-boss-portrait")) {
        const img = document.createElement("img");
        img.className = "ts-boss-portrait";
        img.src = d;
        img.alt = "Boss portrait";
        head.prepend(img);
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-signature-unit-art-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    ts_wing_banner: "assets/af5310e1963f.jpg",
    ts_wing_vanguard: "assets/3a50b9167ff5.jpg",
    ts_plague_zealot: "assets/e6dc266dc5f5.jpg",
    ts_plague_revenant: "assets/8f7566971d57.jpg",
    ts_forsaken_oathguard: "assets/236a619af8bb.jpg",
    ts_forsaken_blade: "assets/07a33739d58b.jpg",
    ts_beast_alpha: "assets/5a84f7a4f1c4.jpg",
    ts_beast_tamer: "assets/5c0e3b703fea.jpg",
  };
  if (typeof CARD_ART !== "undefined") Object.assign(CARD_ART, art);
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-commander-portrait-fix-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = window.enemyCommanderInfo;
  window.enemyCommanderInfo = function (kind) {
    const info = original.apply(this, arguments);
    const id = (typeof B !== "undefined" && B && B.encounter && B.encounter.champion) || null;
    const elite = window.tsEliteRoster?.find((e) => e.id === id);
    if (elite && elite.uniquePortrait) {
      info.image = elite.uniquePortrait;
      info.name = elite.name;
      info.rule = B.encounter.rule || info.rule;
      info.lore = elite.lore || info.lore;
    }
    return info;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-trinket-art-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    pennant: "assets/706215009450.webp",
    paybook: "assets/1b83fc5ce153.webp",
    boots: "assets/9df889f87bc4.webp",
    bowl: "assets/a544d7fa31b0.webp",
    candle: "assets/65a8b26f6c60.webp",
    chain: "assets/2e8edf28779a.webp",
    whetstone: "assets/a9e59c4a06a7.webp",
    badge: "assets/27f6671a0f25.webp",
    oathring: "assets/16af0b09059f.webp",
    tag: "assets/7c704b9d2557.webp",
    collar: "assets/6f62b884d74a.webp",
    gloves: "assets/5bc2df55e2a0.webp",
    bedroll: "assets/550aa3f49b04.webp",
    signet: "assets/3c3ca490a2ad.webp",
    purse: "assets/4ab2ada3473c.webp",
    charm: "assets/cce5cb1937af.webp",
  };
  window.TSARAGOR_TRINKET_ART = art;
  const old = window.trinketCard;
  window.trinketCard = function (id) {
    const html = old(id),
      src = art[id];
    if (!src) return html;
    return html.replace("<b>◇</b>", '<img class="ts-trinket-art" src="' + src + '" alt="" loading="lazy">');
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-commander-layout-fix-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previous = window.renderBattle;
  window.renderBattle = function () {
    const result = previous.apply(this, arguments);
    const bossId = B?.tsBoss?.id;
    if (!bossId || R?.active?.type !== "boss") return result;
    const d = (window.tsBossActOneDefinitions || []).find((x) => x.id === bossId);
    const src = window.tsActOneBossArt?.[bossId];
    const enemy = document.querySelector(".enemy-commander");
    if (!enemy) return result;
    enemy.classList.add("ts-boss-commander");
    const portrait = enemy.querySelector(".enemy-leader-portrait img");
    if (portrait && src) {
      portrait.src = src;
      portrait.alt = (d?.name || "Act I boss") + " portrait";
    }
    const target = enemy.querySelector(".enemy-leader-portrait");
    if (target && d) target.setAttribute("aria-label", "Attack " + d.name);
    const vitals = enemy.querySelector(".enemy-vitals");
    if (vitals && d) {
      const small = vitals.querySelector("small");
      if (small) small.textContent = "ACT " + (["I", "II", "III"][R?.act] || "I") + " BOSS · " + d.name;
      const rule = vitals.querySelector("p");
      if (rule) rule.textContent = d.rule;
    }
    const phase = document.querySelector(".battle-head .ts-boss-phase");
    if (phase) enemy.appendChild(phase);
    // Older boss-art script also injects a second portrait at the far left.
    document.querySelectorAll(".battle-head>.ts-boss-portrait").forEach((el) => el.remove());
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-hover-preview-correction-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = window.enemyCommanderPreview;
  window.enemyCommanderPreview = function (kind) {
    const id = B?.tsBoss?.id;
    const art = id && window.tsActOneBossArt?.[id];
    const boss = (window.tsBossActOneDefinitions || []).find((x) => x.id === id);
    if (!art || R?.active?.type !== "boss") return original.apply(this, arguments);
    const node = document.createElement("article");
    node.className = "captain-preview enemy-commander-preview";
    const label = document.createElement("small");
    label.textContent = "ACT " + (["I", "II", "III"][R?.act] || "I") + " BOSS";
    const title = document.createElement("h3");
    title.textContent = boss?.name || B.name || "Act I Boss";
    const img = document.createElement("img");
    img.className = "captain-art";
    img.src = art;
    img.alt = title.textContent + " portrait";
    const rule = document.createElement("p");
    rule.textContent = boss?.rule || B.encounter?.rule || "";
    node.append(label, title, img, rule);
    return node.outerHTML;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-matriarch-vulnerable-interface-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  C.ts_black_maw_matriarch_unit = {
    name: "The Black-Maw Matriarch",
    type: "unit",
    cost: 5,
    atk: 5,
    hp: 20,
    wolf: true,
    role: "beast",
    charge: true,
    hunt: true,
    devour: 5,
    keywords: ["Hunt", "Charge", "Devour (5)"],
    text: "Hunt: Ignore Guard and attack the weakest enemy unit. Charge: Attack immediately when deployed. Devour (5): Whenever this unit kills a unit, heal its commander for 5 Health.",
    lore: "The ancient mother of the Black-Maw pack descends to hunt among her children.",
  };
  if (typeof CARD_ART !== "undefined") {
    const bossArt = window.tsActOneBossArt?.matriarch || CARD_ART.ts_maw_hunter || CARD_ART.wolf;
    if (bossArt) CARD_ART.ts_black_maw_matriarch_unit = bossArt;
  }
  const oldCleanup = window.cleanup;
  window.cleanup = function () {
    if (B?.tsBoss?.id === "matriarch") {
      const dead = B.allies.filter((u) => u.hp <= 0);
      if (dead.length) {
        B.tsBloodtrailPending = true;
        for (const u of dead) if (u.tsBloodtrail) delete u.tsBloodtrail;
      }
    }
    return oldCleanup.apply(this, arguments);
  };
  const previousRender = window.renderBattle;
  window.renderBattle = function () {
    const result = previousRender.apply(this, arguments);
    if (B?.tsBoss?.id !== "matriarch") return result;
    const phase = B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0;
    const next = B.turn % 2 === 0 ? "Pack Frenzy this enemy turn" : "Pack Frenzy next enemy turn";
    const extra = B.enemy < B.enemyMax * 0.5 ? " · Desperate Howl may call a Wolf" : "";
    const box = document.querySelector(".ts-boss-phase");
    if (box) {
      box.innerHTML =
        "<b>ACT I BOSS · " +
        ["THE HUNT BEGINS", "BLOOD ON THE SNOW", "THE LAST HUNT"][phase] +
        "</b><span>Next: " +
        next +
        extra +
        "</span><span>Bloodtrail: when an ally dies, another becomes Vulnerable (double damage from Wolves).</span>" +
        (phase === 2 ? "<span>Last Hunt: Matriarch 5/20 · heals commander 5 on kill.</span>" : "");
    }
    for (const u of B.allies.filter((u) => u.tsBloodtrail)) {
      const slot = document.querySelector('.allied-formation [data-slot="' + u.slot + '"]');
      if (slot) {
        slot.classList.add("ts-bloodtrail-vulnerable");
        slot.title = "Vulnerable: Wolves deal double damage to this unit";
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-matriarch-native-keyword-render-fix-v3
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const id = "ts_black_maw_matriarch_unit";
  if (!C[id]) return;
  Object.assign(C[id], {
    rarity: "legendary",
    rare: false,
    charge: true,
    entry: "ready",
    hunt: true,
    devour: 5,
    keywords: ["Charge", "Hunt", "Devour (5)"],
    text: "",
  });
  const original = window.card;
  window.card = function (cardId, extra = "", unit = null) {
    const html = original.apply(this, arguments);
    if (cardId !== id) return html;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const el = doc.querySelector(".card");
    if (!el) return html;
    el.classList.add("legendary-card");
    let info = el.querySelector(".ts-card-info");
    if (!info) {
      info = doc.createElement("div");
      info.className = "ts-card-info";
      el.querySelector(".power")?.before(info);
    }
    // Use exactly the same ts-keywords/ts-keyword DOM and CSS classes as other cards.
    // Do not rely on late tsKeywordBadges overrides, which omit Hunt and Devour.
    info.innerHTML =
      '<div class="ts-keywords">' +
      '<span class="ts-keyword ts-keyword-charge">Charge</span>' +
      '<span class="ts-keyword ts-keyword-hunt">Hunt</span>' +
      '<span class="ts-keyword ts-keyword-devour">Devour (5)</span></div>';
    return el.outerHTML;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-rarity-frame-system-runtime-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldCard = window.card;
  if (typeof oldCard !== "function") return;
  window.card = function (id, extra = "", u = null) {
    const html = oldCard.apply(this, arguments);
    const c = (typeof C !== "undefined" && C[id]) || {};
    const rarity = String(c.rarity || "").toLowerCase();
    const tier =
      rarity === "legendary" || id === "ts_black_maw_matriarch_unit"
        ? "legendary"
        : rarity === "rare" || c.rare
          ? "rare"
          : rarity === "uncommon" || c.uncommon
            ? "uncommon"
            : "normal";
    return html.replace(/class="card(\s)/, 'class="card ts-frame-' + tier + "$1");
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-captain-compact-universal-script-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const old = window.renderBattle;
  window.renderBattle = function () {
    const result = old.apply(this, arguments);
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (!panel || !R || !B) return result;
    panel.classList.add("ts-cap-compact");
    const title = panel.querySelector(":scope > strong");
    const paragraphs = Array.from(panel.querySelectorAll(":scope > p"));
    let details = panel.querySelector(":scope > .ts-cap-details");
    if (!details) {
      details = document.createElement("div");
      details.className = "ts-cap-details";
      panel.appendChild(details);
    }
    const name = (title?.textContent || "Captain").replace(/ · Captain specialization/i, "");
    const isCommander = R.company === 0 && /commander/i.test(name);
    const passive = paragraphs[0]?.textContent || "";
    const active = paragraphs[1]?.textContent || "";
    let summary = panel.querySelector(":scope > .ts-cap-compact-summary");
    if (!summary) {
      summary = document.createElement("div");
      summary.className = "ts-cap-compact-summary";
      title?.after(summary);
    }
    if (isCommander) {
      summary.textContent =
        "Combined Arms · " +
        commanderRoles().size +
        " roles on field" +
        (B.combinedArmsDrawTurn === B.turn ? " · Draw used" : "");
      details.innerHTML =
        "<strong>Combined Arms</strong><p>" + passive + "</p><strong>Redeploy</strong><p>" + active + "</p>";
    } else {
      summary.textContent =
        passive.replace(/^Passive\s*/i, "").slice(0, 85) + (passive.length > 85 ? "…" : "");
      details.replaceChildren();
      for (const [heading, value] of [
        ["Passive", passive],
        ["Active", active],
      ]) {
        if (!value) continue;
        const label = document.createElement("strong");
        label.textContent = heading;
        const p = document.createElement("p");
        p.textContent = value;
        details.append(label, p);
      }
    }
    if (title) title.title = "Hover to read captain abilities";
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-heirloom-art-complete-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    ts_token_maela: "assets/8d88714c46fd.jpg",
    ts_token_orric: "assets/49dd873fbbf8.jpg",
    ts_token_rusk: "assets/97824213b366.jpg",
    ts_token_hessa: "assets/143d31bf5d55.jpg",
    ts_token_bram: "assets/b847c447ae3c.jpg",
    ts_token_ysolda: "assets/ab7c83da0f3f.jpg",
    ts_token_corven: "assets/118b2858536f.jpg",
    ts_token_dorran: "assets/d02369e3fad2.jpg",
    ts_token_kestrel: "assets/7908f1805d27.jpg",
    ts_token_mirelle: "assets/ee425c2d25a1.jpg",
    ts_token_varric: "assets/217302508dee.jpg",
    ts_token_tamsin: "assets/ed985e6dc5d6.jpg",
    ts_token_halvek: "assets/fedc7de0edd1.jpg",
    ts_token_edris: "assets/d26717894d8f.jpg",
    ts_token_motherwax: "assets/4ff7109d95d5.jpg",
    ts_token_othren: "assets/679338e8fee6.jpg",
    ts_token_sistervale: "assets/1b33d6e79d25.jpg",
    ts_token_pale: "assets/b5a7df49acd6.jpg",
    ts_token_rhett: "assets/3fb1b44c68bc.jpg",
    ts_token_alwen: "assets/2b427fe957df.jpg",
    ts_token_penitent: "assets/df667c857de0.jpg",
  };
  for (const [id, src] of Object.entries(art)) {
    PORTRAIT_ART["t_" + id] = src;
    if (window.TSARAGOR_TRINKET_ART) window.TSARAGOR_TRINKET_ART[id] = src;
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-recruitable-elites-v1
   ════════════════════════════════════════════════════════════════════ */
/* Original Tsaragor-inspired characters; existing story protagonists are not altered. */
(function () {
  const champions = [
    {
      id: "garran",
      act: 0,
      name: "Garran Vale, the Tollbreaker",
      short: "Garran Vale",
      kind: "enforcers",
      card: "garran_vale",
      relic: "garran_chain",
      portrait: "tollguard",
      hp: 30,
      plan: [["tollguard"], ["marauder"], ["slinger", "cutpurse"]],
      rule: "His shield line protects a wounded tollhouse; Garran refuses to surrender until his guards are beaten.",
      lore: "Once Mara Vesk’s fellow standard bearer, Garran kept his oath to a commander who stopped paying his men. Mara calls him loyal. Garran calls her a deserter.",
      link: "Mara Vesk · former comrades",
      ability:
        "Gain +1 Attack for each other allied Guard. If Mara Vesk is on the field, discard your hand and draw 3 cards.",
      trinket: "Broken Toll Chain",
      trinketText: "Give your first deployed unit +1 Attack and 4 Armor.",
    },
    {
      id: "sereth",
      act: 1,
      name: "Sereth, the Cinder Confessor",
      short: "Sereth",
      kind: "warcry",
      card: "sereth_cinder",
      relic: "sereth_censer",
      portrait: "ashpike",
      hp: 38,
      plan: [["bannerman"], ["ashpike"], ["asharcher", "warhound"]],
      rule: "Every third enemy turn, surviving enemy units gain +1 attack. The confessor demands a price for every survivor.",
      lore: "Sereth once led the funeral rites that Isel of the Ash Choir recorded. He believes remembrance is an indulgence; she believes forgetting is the greater sin.",
      link: "Isel of the Ash Choir · former ritual partners",
      ability:
        "Give your first other ally +1 Attack. Grant the ally with the least Armor 1 Armor per allied unit.",
      trinket: "Cinder Confessor’s Censer",
      trinketText:
        "At battle start, deal 2 damage to the enemy commander. When you sacrifice a friendly unit, grant 2 Armor to an ally.",
    },
    {
      id: "veska",
      act: 2,
      name: "Veska Thorn, the Bell-Hunter",
      short: "Veska Thorn",
      kind: "procession",
      card: "veska_thorn",
      relic: "veska_bell",
      portrait: "penitent",
      hp: 42,
      plan: [["choir"], ["penitent"], ["abomination", "shade"]],
      rule: "Every third enemy turn, lose 1 health for each living Chorister. Veska pursues the bell’s sound.",
      lore: "Veska once hunted with Nara Fen. The pair parted when Veska sold a wounded wolf to the abbey’s collectors. Neither has forgotten.",
      link: "Nara Fen · former hunting companion",
      ability:
        "Give your first other ally +1 Attack and all allied beasts +1 Health. If Nara Fen is on the field, grant 2 Armor to the ally with the least Armor.",
      trinket: "Cracked Hunter’s Bell",
      trinketText: "At battle start, draw up to 2 cards if there is room in your hand.",
    },
  ];
  const originalElite = ELITES.map((e) => ({ ...e }));
  champions.forEach((ch) => {
    const e = ELITES[ch.act];
    Object.assign(e, {
      name: ch.name,
      hp: ch.hp,
      plan: ch.plan,
      rule: ch.rule,
      kind: ch.kind,
      champion: ch.id,
    });
  });
  troop("garran_vale", "Garran Vale, the Tollbreaker", 4, 1, 7, "sentinel", "infantry", {
    rare: true,
    named: true,
    guard: true,
    text: champions[0].ability,
  });
  troop("sereth_cinder", "Sereth, the Cinder Confessor", 2, 1, 4, "rites", "follower", {
    rare: true,
    named: true,
    text: champions[1].ability,
  });
  troop("veska_thorn", "Veska Thorn, the Bell-Hunter", 2, 2, 4, "handler", "handler", {
    rare: true,
    named: true,
    text: champions[2].ability,
  });
  for (const ch of champions) {
    CARD_LORE[ch.card] = ch.lore;
    CARD_ART[ch.card] = EMBEDDED_ASSETS[ch.portrait];
    T[ch.relic] = { name: ch.trinket, text: ch.trinketText, rare: true };
  }
  for (const ch of champions) {
    const elite = window.tsEliteRoster.find((e) => e.id === ch.id);
    const card = C[ch.card],
      trinket = T[ch.relic];
    card.entry = "tsEliteEffect";
    Object.assign(elite, {
      effect: "Deploy: " + card.text,
      heirloom: trinket.name,
      heirloomEffect: trinket.text,
    });
  }

  const oldSummon = summon;
  summon = function (id) {
    const success = oldSummon(id);
    if (!success || !B) return success;
    if (C[id]?.tsV2Base) return success;
    if (id === "sereth_cinder") tsGrantArmor(B.allies.length);
    if (id === "veska_thorn") {
      B.allies
        .filter((u) => C[u.id].beast)
        .forEach((u) => {
          u.hp++;
          u.max++;
        });
      if (B.allies.some((u) => u.id === "nara_fen")) tsGrantArmor(2);
    }
    return success;
  };
  /* Unique trinkets have real, immediate combat effects. */
  const heroBeginBattle = beginBattle;
  beginBattle = function () {
    heroBeginBattle();
    if (!B) return;
    if (tsOldT("garran_chain")) tsGrantArmor(4);
    if (tsOldT("veska_bell")) draw(1);
    renderBattle();
  };
  const heroSacrifice = sacrifice;
  sacrifice = function (u) {
    heroSacrifice(u);
    if (B && tsOldT("sereth_censer")) tsGrantArmor(2);
  };
  const oldVictory = victory;
  victory = function () {
    const ch = B && B.encounter && champions.find((c) => c.id === B.encounter.champion);
    if (!ch) return oldVictory();
    oldVictory();
    if (!R || !R.reward) return;
    R.reward.champion = ch.id;
    R.reward.stage = "champion";
    R.reward.trinkets = [];
    M.tsHeroes = M.tsHeroes || {};
    M.tsHeroes[ch.id] = "defeated";
    save();
    championReward();
  };
  function championReward() {
    const ch = champions.find((c) => c.id === R?.reward?.champion);
    if (!ch) return rewards();
    screen = "reward";
    header();
    $("#app").innerHTML =
      `<section class="selection"><small>ELITE DEFEATED · A FATE TO DECIDE</small><h1>${ch.name}</h1><p>${ch.lore}</p><p><strong>Connection:</strong> ${ch.link}</p><p>With their followers scattered, the defeated commander awaits your judgement. You may take them into your company or claim a unique heirloom. The choice is permanent for this victory.</p><div class="hv-choices"><button class="primary" onclick="resolveChampion('recruit')"><b>Recruit ${ch.short}</b><small>Gain their unique unit card · ${ch.ability}</small></button><button onclick="resolveChampion('trinket')"><b>Claim ${ch.trinket}</b><small>${ch.trinketText}</small></button></div></section>`;
  }
  window.resolveChampion = function (choice) {
    const ch = champions.find((c) => c.id === R?.reward?.champion);
    if (!ch || R.reward.stage !== "champion" || !["recruit", "trinket"].includes(choice)) return;
    if (choice === "recruit") {
      R.deck.push(ch.card);
      discover(ch.card);
      R.journal.push(ch.name + " joined the company after their defeat.");
    } else {
      if (!R.trinkets.includes(ch.relic)) R.trinkets.push(ch.relic);
      M.seenTrinkets = M.seenTrinkets || [];
      if (!M.seenTrinkets.includes(ch.relic)) M.seenTrinkets.push(ch.relic);
      R.journal.push("Claimed " + ch.trinket + " after defeating " + ch.short + ".");
    }
    M.tsHeroes = M.tsHeroes || {};
    M.tsHeroes[ch.id] = choice === "recruit" ? "recruited" : "relic claimed";
    R.reward.champion = null;
    R.reward.stage = "card";
    save();
    rewards();
  };
  const oldRewards = rewards;
  rewards = function () {
    if (R?.reward?.stage === "champion") return championReward();
    return oldRewards();
  };
  const oldCodex = codex;
  function tsEliteCodexContent() {
    const entries = window.tsEliteRoster || [];
    const safe = (v) =>
      String(v ?? "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
      );
    if (!entries.length) return "<p>Elite roster is unavailable.</p>";
    return (
      "<h2>Named elite commanders · " +
      entries.length +
      "</h2><p>Two commanders from each company per act. Their recruitable cards, heirlooms, and enemy decks are listed below.</p>" +
      [0, 1, 2]
        .map(
          (act) =>
            "<h3>Act " +
            (act + 1) +
            '</h3><div class="ts-elite-codex-grid">' +
            entries
              .filter((e) => e.act === act)
              .map((e) => {
                const ability = String(e.effect || e.ability || "").replace(/^[^:]+:\s*/, "");
                const keyword = /^Deploy:/i.test(e.effect || "")
                  ? '<span class="ts-elite-codex-keyword">Deploy</span>'
                  : "";
                const art =
                  typeof CARD_ART !== "undefined"
                    ? CARD_ART[e.card] || CARD_ART[e.portrait] || CARD_ART[e.base] || ""
                    : "";
                return (
                  '<article class="ts-elite-codex-entry">' +
                  (art
                    ? '<div class="ts-elite-codex-art" style="background-image:url(' +
                      String.fromCharCode(39) +
                      safe(art) +
                      String.fromCharCode(39) +
                      ')"></div>'
                    : "") +
                  "<small>" +
                  safe(e.faction || "Named elite") +
                  "</small><h3>" +
                  safe(e.name) +
                  "</h3><p>" +
                  safe(e.lore) +
                  "</p><p><b>Connections:</b> " +
                  safe(e.link) +
                  '</p><div class="ts-elite-codex-rules"><b>Recruit ability</b><br>' +
                  keyword +
                  safe(ability) +
                  "</div><p><b>Heirloom: " +
                  safe(e.heirloom || e.trinket) +
                  "</b></p><p>" +
                  safe(e.heirloomEffect || "") +
                  "</p>" +
                  (e.deck
                    ? "<details><summary>Enemy encounter</summary><p>" +
                      safe(e.rule) +
                      "</p>" +
                      e.deck
                        .map(
                          (w, i) =>
                            "<p>Wave " +
                            (i + 1) +
                            ": " +
                            w.map((id) => safe(C[id]?.name || id)).join(" · ") +
                            "</p>",
                        )
                        .join("") +
                      "</details>"
                    : "") +
                  "</article>"
                );
              })
              .join("") +
            "</div>",
        )
        .join("")
    );
  }
  codex = function (tab = "cards") {
    if (tab !== "heroes") {
      oldCodex(tab === "world" ? "heroes" : tab);
      if (tab !== "world") {
        const tabs = document.querySelector(".codex-tabs");
        if (tabs) {
          const world = [...tabs.querySelectorAll("button")].find((b) => b.textContent.trim() === "World");
          if (world) {
            world.textContent = "Heroes & Villains";
            world.setAttribute("onclick", "codex('heroes')");
          }
        }
        return;
      }
    }
    const named = [
      {
        name: "Mara Vesk, the Standardless",
        portraitCard: "mara_vesk",
        status: "Named mercenary",
        lore: CARD_LORE.mara_vesk,
        link: "Garran Vale · former comrade",
      },
      {
        name: "Isel of the Ash Choir",
        portraitCard: "isel_ash",
        status: "Named mercenary",
        lore: CARD_LORE.isel_ash,
        link: "Sereth · disputed funeral rites",
      },
      {
        name: "Torren Grey, the Last Shield",
        portraitCard: "torren_grey",
        status: "Named mercenary",
        lore: CARD_LORE.torren_grey,
        link: "The Forsaken · last surviving watch",
      },
      {
        name: "Nara Fen, Wolf-Sister",
        portraitCard: "nara_fen",
        status: "Named mercenary",
        lore: CARD_LORE.nara_fen,
        link: "Veska Thorn · former hunting companion",
      },
    ];
    const all = [
      ...named,
      {
        name: "Brakkus",
        status: "From the short stories · not recruitable",
        lore: "A former mercenary waterboy hunting Skrall and the comrades of his past. His story remains unresolved.",
        link: "Skrall · former mercenary family",
      },
      {
        name: "Skrall the Ravager",
        status: "From the short stories · not recruitable",
        lore: "An axe-wielding mercenary bound to Draghul, whose violent history still haunts Brakkus.",
        link: "Brakkus, Helion, Tigress and Anders",
      },
      {
        name: "Khaled al-Kazim",
        status: "From the short stories · not recruitable",
        lore: "A guardsman in Basharra investigating earless victims and the cult of Ca’lestra.",
        link: "Samir · fellow guardsman",
      },
      {
        name: "Samir",
        status: "From the short stories · not recruitable",
        lore: "A wary guardsman who fears the consequences of confronting Ca’lestra’s followers.",
        link: "Khaled al-Kazim · fellow guardsman",
      },
    ];
    const html = `<p>Mercenaries, adversaries and figures from Tsaragor’s stories. Twenty-four named elite commanders can be recruited, spared, or killed for their unique heirlooms. Characters from the short stories are presented as lore only; their fates are not changed.</p><div class="hv-list">${all.map((c) => `<article class="hv-entry">${c.portraitCard ? `<div class="hv-portrait" style="background-image:url('${CARD_ART[c.portraitCard] || ""}')"></div>` : ""}<small>${c.status}</small><h3>${c.name}</h3><p>${c.lore}</p><p><b>Connections:</b> ${c.link}</p>${c.progress ? `<small>Codex record: ${c.progress}</small>` : ""}</article>`).join("")}</div>`;
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex</h2><div class="codex-tabs">${[
        ["cards", "Cards"],
        ["companies", "Companies & Captains"],
        ["heroes", "Heroes & Villains"],
      ]
        .map(([id, name]) => `<button onclick="codex('${id}')">${name}</button>`)
        .join("")}</div>${html}${tsEliteCodexContent()}`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-missing-named-art-restoration
   ════════════════════════════════════════════════════════════════════ */
/* All sources are already bundled into the standalone HTML. */
(function () {
  const art = { garran_vale: "tollguard", sereth_cinder: "ashpike", veska_thorn: "handler" };
  for (const [id, existing] of Object.entries(art)) if (CARD_ART[existing]) CARD_ART[id] = CARD_ART[existing];
  const relics = { garran_chain: "t_chain", sereth_censer: "t_censer", veska_bell: "t_gravebell" };
  for (const [id, existing] of Object.entries(relics))
    if (PORTRAIT_ART[existing]) PORTRAIT_ART["t_" + id] = PORTRAIT_ART[existing];
})();

/* ════════════════════════════════════════════════════════════════════
   Named character art (folded from: ts-unique-elite-art-v1, ts-named-character-art-v2,
   ts-elite-landscape-card-art-v3, ts-frame-native-named-mercenary-art-v1 — only the final images kept)
   ════════════════════════════════════════════════════════════════════ */
/* Elite champions: 3:2 card compositions; original portrait versions for their commanders.
   Veska's card art is set further down (ts-veska-portrait-visible-face). */
CARD_ART["garran_vale"] = "assets/3bfcaa92af1e.webp";
CARD_ART["sereth_cinder"] = "assets/8d53ec5cc2f3.webp";
COMMANDER_ART["enforcers"] = "assets/afb17e2311b5.webp";
COMMANDER_ART["warcry"] = "assets/79e8d989708a.webp";
COMMANDER_ART["procession"] = "assets/80b805bca8da.webp";
/* Named mercenaries: landscape artwork authored for the 150:94 card-art ratio. */
CARD_ART["mara_vesk"] = "assets/45c2c640a137.webp";
CARD_ART["isel_ash"] = "assets/70aa1febcd00.webp";
CARD_ART["torren_grey"] = "assets/0ca38bc73405.webp";
CARD_ART["nara_fen"] = "assets/2782cb9e5fdd.webp";

/* ════════════════════════════════════════════════════════════════════
   ts-developer-mode-v1
   ════════════════════════════════════════════════════════════════════ */
/* Isolated developer sandbox: ordinary saves are never overwritten by previews. */
(function () {
  "use strict";
  let dev = false,
    savedRun = null,
    savedBattle = null,
    savedScreen = null;
  const originalSave = save,
    originalMenu = menu;
  function safe(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }
  function esc(v) {
    return String(v).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }
  function updateBar() {
    let bar = document.getElementById("ts-dev-toolbar");
    if (!dev) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ts-dev-toolbar";
      document.body.appendChild(bar);
    }
    bar.innerHTML =
      '<span>⚙ DEV SANDBOX · Not saved</span><button onclick="tsDevHub()">Dev Hub</button><button onclick="tsDevAct(0)">Act I</button><button onclick="tsDevAct(1)">Act II</button><button onclick="tsDevAct(2)">Act III</button><button onclick="tsDevExit()">Exit Dev</button>';
  }
  menu = function () {
    originalMenu();
    let b = document.querySelector(".main-menu .menu-buttons");
    updateBar();
  };
  save = function () {
    if (dev) return;
    return originalSave();
  };
  function ensure() {
    if (dev) return;
    dev = true;
    savedRun = safe(R);
    savedBattle = safe(B);
    savedScreen = screen;
    choice.company = R?.company ?? choice.company;
    choice.captain = R?.captain ?? 0;
    initRun(choice.company, choice.captain, 0);
  }
  function initRun(company, captain, act) {
    company = Math.max(0, Math.min(3, Number(company) || 0));
    captain = Math.max(0, Math.min(2, Number(captain) || 0));
    choice.company = company;
    choice.captain = captain;
    R = {
      v: 2,
      company,
      captain,
      hp: 100,
      max: 100,
      gold: 500,
      deck: startingDeck(company, captain),
      act,
      row: -1,
      lane: 1,
      route: makeRoute(act),
      active: null,
      reward: null,
      over: false,
      wins: 0,
      journal: ["Developer sandbox — no progress is saved."],
      started: Date.now(),
      trinkets: [],
    };
    B = null;
    attack = null;
    targeting = null;
    closeModal();
    updateBar();
  }
  window.tsDevOpenLibrary = function () {
    ensure();
    document.body.classList.add("ts-dev-active");
    window.tsDevFullLibrary = true;
    codex("cards");
  };
  window.tsDevHub = function () {
    ensure();
    document.body.classList.add("ts-dev-active");
    screen = "dev";
    B = null;
    R.active = null;
    R.reward = null;
    header();
    document.body.classList.remove("menu-open");
    updateBar();
    const act = R.act;
    const entries = window.TS_DEV_ENCOUNTER_BOOK?.[act] || [];
    const named = window.TS_DEV_NAMED_STORY?.[R.company] || null;
    document.querySelector("#app").innerHTML =
      `<section class="ts-dev-hub"><small>TESTING ONLY · DOES NOT CHANGE YOUR REAL SAVE</small><h1>Developer Mode</h1><button class="primary" onclick="tsDevOpenLibrary()">Open Full Card Library</button><p>Jump to an act, open any story encounter, or test a battle, elite, boss, Inn or Traveling Merchant. Choices and rewards affect only this temporary sandbox.</p>
 <div class="ts-dev-grid"><div class="ts-dev-panel"><h2>Company & captain</h2><div class="ts-dev-buttons">${CO.map((c, i) => `<button class="${R.company === i ? "active" : ""}" onclick="tsDevCompany(${i})">${esc(c.name)}</button>`).join("")}</div><div class="ts-dev-buttons">${CO[R.company].caps.map((c, i) => `<button class="${R.captain === i ? "active" : ""}" onclick="tsDevCaptain(${i})">${esc(c[0])}</button>`).join("")}</div><h2>Jump to an act</h2><div class="ts-dev-buttons">${ACTS.map((a, i) => `<button class="${act === i ? "active" : ""}" onclick="tsDevAct(${i})">Act ${i + 1} · ${esc(a.name)}</button>`).join("")}</div><button class="primary" onclick="tsDevMap()">Open Act ${act + 1} Campaign Map</button></div>
 <div class="ts-dev-panel"><h2>Test encounter types</h2><div class="ts-dev-buttons">${["battle", "elite", "boss", "camp", "shop"].map((t) => `<button onclick="tsDevStop('${t}')">${t === "boss" ? "Act Boss" : TYPES[t][1]}</button>`).join("")}</div><h2>Named mercenary</h2><button onclick="tsDevNamed()">${esc(named ? named[0] : "Recruitment encounter")}</button><h2>Story encounters · Act ${act + 1}</h2><div class="ts-dev-event-list">${entries.map((e, i) => `<button onclick="tsDevStory(${i})"><span>${esc(e[0])}</span><small>${esc(e[1]).slice(0, 105)}…</small></button>`).join("")}</div></div></div><p class="ts-dev-warning">Developer Mode uses a separate temporary run. Exit Dev to restore your normal run. Refreshing the page also restores the normal saved run.</p></section>`;
  };
  window.tsDevCompany = function (i) {
    ensure();
    initRun(i, 0, R.act);
    tsDevHub();
  };
  window.tsDevCaptain = function (i) {
    ensure();
    initRun(R.company, i, R.act);
    tsDevHub();
  };
  window.tsDevAct = function (i) {
    ensure();
    initRun(R.company, R.captain, Math.max(0, Math.min(2, i)));
    tsDevHub();
  };
  window.tsDevMap = function () {
    ensure();
    R.active = null;
    R.reward = null;
    R.row = -1;
    R.lane = 1;
    map();
    updateBar();
  };
  function makeEventNode() {
    const row = 1,
      lane = 1;
    return { id: "ts-dev-event", row, lane, type: "event", from: [0, 1, 2], done: false };
  }
  window.tsDevNamed = function () {
    ensure();
    R.active = makeEventNode();
    R.namedEncounterDone = false;
    delete R.active.tsEvent;
    eventStop();
    updateBar();
  };
  window.tsDevStory = function (i) {
    ensure();
    const e = window.TS_DEV_ENCOUNTER_BOOK?.[R.act]?.[i];
    if (!e) return;
    R.active = makeEventNode();
    R.active.tsEvent = {
      title: e[0],
      description: e[1],
      choices: e[2],
      tag: ACTS[R.act].name.toUpperCase() + " · DEV PREVIEW",
    };
    eventStop();
    updateBar();
  };
  window.tsDevStop = function (type) {
    ensure();
    R.active = { id: "ts-dev-" + type, row: 1, lane: 1, type, from: [0, 1, 2], done: false };
    R.reward = null;
    showStop();
    updateBar();
  };
  window.tsDevExit = function () {
    if (!dev) return menu();
    dev = false;
    R = savedRun;
    B = savedBattle;
    screen = savedScreen || "menu";
    savedRun = null;
    savedBattle = null;
    savedScreen = null;
    closeModal();
    updateBar();
    menu();
  };
  if (screen === "menu") menu();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-contract-system-v1
   ════════════════════════════════════════════════════════════════════ */
/* Contracts are self-contained and persist in the existing run save. */
(function () {
  const CONTRACTS = [
    [
      "blood",
      "The Price of Blood",
      "Defeat two elite enemies during this act.",
      "High risk",
      "elite",
      2,
      "goldrare",
    ],
    [
      "noman",
      "No Man Left Behind",
      "Win three battles without losing a friendly unit.",
      "Precision",
      "flawless",
      3,
      "defrelic",
    ],
    [
      "tithe",
      "The King’s Tithe",
      "Reach the act finale holding at least 120 gold.",
      "Economy",
      "goldAtEnd",
      120,
      "tithe",
    ],
    ["corpses", "A Trail of Corpses", "Win five normal battles.", "Warfare", "normal", 5, "goldrare"],
    [
      "ledger",
      "The Black Ledger",
      "Visit two merchants and spend at least 100 gold.",
      "Economy",
      "merchantSpend",
      100,
      "ecrelic",
    ],
    [
      "march",
      "The Wounded March",
      "Defeat the act boss without resting at an inn.",
      "Endurance",
      "bossNoRest",
      1,
      "goldrare",
    ],
    ["vendetta", "A Noble’s Vendetta", "Defeat an elite warband.", "High risk", "elite", 1, "vendetta"],
    [
      "scavenger",
      "The Scavenger’s Due",
      "Acquire three cards during this act.",
      "Collection",
      "cards",
      3,
      "scavenger",
    ],
    [
      "silent",
      "The Silent Company",
      "Win two battles without taking commander damage.",
      "Precision",
      "unhurt",
      2,
      "defrelic",
    ],
    [
      "butcher",
      "The Butcher’s Wager",
      "Defeat twelve enemy units in battle.",
      "Warfare",
      "kills",
      12,
      "butcher",
    ],
    [
      "ration",
      "The Last Ration",
      "Defeat the act boss without purchasing healing.",
      "Endurance",
      "bossNoHeal",
      1,
      "goldrare",
    ],
    [
      "collector",
      "The Collector’s Commission",
      "Acquire two trinkets this act.",
      "Collection",
      "relics",
      2,
      "ecrelic",
    ],
    [
      "road",
      "The Road Less Travelled",
      "Complete two story encounters.",
      "Exploration",
      "events",
      2,
      "neutral",
    ],
    [
      "iron",
      "The Oath of Iron",
      "Win three battles with at least two friendly units surviving.",
      "Precision",
      "survivors",
      3,
      "upgrades",
    ],
    [
      "red",
      "The Red Standard",
      "Defeat an elite and hold at least 60 gold.",
      "High risk",
      "eliteGold",
      1,
      "red",
    ],
    [
      "grave",
      "The Grave Robber’s Pact",
      "Remove two cards from your deck.",
      "Collection",
      "removed",
      2,
      "grave",
    ],
    [
      "escort",
      "The Merchant’s Escort",
      "Win three battles ending above half commander health.",
      "Endurance",
      "healthy",
      3,
      "escort",
    ],
    [
      "blade",
      "The Unbroken Blade",
      "Defeat the act boss without losing a friendly unit.",
      "High risk",
      "bossFlawless",
      1,
      "offrelic",
    ],
    [
      "coin",
      "Blood for Coin",
      "Win four battles and finish the act below half health.",
      "High risk",
      "lowHpBoss",
      4,
      "coin",
    ],
    [
      "shrine",
      "The Forgotten Shrine",
      "Complete two encounters and choose a sacrifice or costly bargain.",
      "Exploration",
      "sacrificeEvents",
      2,
      "occrelic",
    ],
  ];
  // Monster hunts, challenges and the special mercenaries' own contracts
  CONTRACTS.push(
    ["hunt_wyrm", "The Bog Wyrm", "Slay the Bog Wyrm in its lair. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_scale"],
    ["hunt_hound", "The Gallows Hound", "Slay the Gallows Hound in its lair. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_tooth"],
    ["hunt_golem", "The Ash Golem", "Slay the Ash Golem in its kiln. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_heart"],
    ["hunt_belleater", "The Bell-Eater", "Slay the Bell-Eater in the drowned belfry. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_clapper"],
    ["lean", "The Lean March", "Finish the act with ten or fewer cards in your deck.", "Challenge", "leanEnd", 1, "trinket:ts_t_satchel"],
    ["swift", "Swift Steel", "Win three battles by your fourth turn.", "Challenge", "fast", 3, "trinket:ts_t_ring"],
    ["fogwalk", "Into the Fog", "Visit three stops hidden in fog.", "Challenge", "fogStops", 3, "trinket:ts_t_compass"],
    ["bloodsport", "Blood Sport", "Defeat twenty enemy units.", "Challenge", "kills", 20, "trinket:ts_t_hook"],
    ["hardroad", "The Hard Road", "Clear four stops on the hard road.", "Challenge", "hardStops", 4, "goldrare"],
    ["merra", "Merra's Survey", "Complete three encounters.", "Ally", "events", 3, "ally"],
    ["hale", "Sister Hale's Ward", "Win three battles ending above half health.", "Ally", "healthy", 3, "ally"],
    ["gorm", "Gorm's Wager", "Defeat fifteen enemy units.", "Ally", "kills", 15, "ally"],
  );
  // The Sealed Account Book: one contract for the whole road, one stage per act
  CONTRACTS.push(
    ["account1", "The Sealed Account Book · I", "Follow the missing escort's trail: complete two encounters.", "Campaign", "events", 2, "stage1"],
    ["account2", "The Sealed Account Book · II", "Take the account book from the deserters: defeat two elites.", "Campaign", "elite", 2, "stage2"],
    ["account3", "The Sealed Account Book · III", "Carry the book to the abbey: win four battles.", "Campaign", "battles", 4, "stage3"],
  );
  const BYID = Object.fromEntries(CONTRACTS.map((c) => [c[0], c]));
  // Who asks, and what kind of reward: ally (a named sword joins), map (next act's map changes), coin (paid now)
  const META = {
    noman: ["ally", "Captain Ilsa Moor of the Faraday Watch", "“Bring my people home alive and I'll lend you my best blade.”"],
    iron: ["ally", "Old Brannoc, a retired drillmaster", "“Show me a company that holds together. I know someone who'd follow it.”"],
    vendetta: ["ally", "Lady Cressida Vane", "“Break the warband that shamed my house. Its rival will ride with you.”"],
    blade: ["ally", "The Widow of Harrowgate", "“My husband died alone on this road. Let no one else.”"],
    silent: ["ally", "Brother Aldric of the roadside shrine", "“Walk the road without bleeding for it, and a pilgrim-sword will join you.”"],
    road: ["map", "Merra the Pathfinder", "“Walk the old paths for me and I'll tell you what waits at the end of the next road.”", "informant"],
    shrine: ["map", "The Hermit of the Hollow Shrine", "“Pay the shrine its due. It sees further than any map.”", "informant"],
    escort: ["map", "The Wayhouse Guild", "“Keep our caravans whole and our doors will open for you on every road.”", "safehouse"],
    march: ["map", "The Wayhouse Guild", "“Prove you can march without our beds, and you'll have them when it matters.”", "safehouse"],
    ledger: ["map", "Stravos the caravan factor", "“Spend in my markets and I'll leave supplies along your road.”", "cache"],
    scavenger: ["map", "The Rag-Pickers of Faraday", "“Bring us salvage. We'll stash the best of it where you'll need it.”", "cache"],
    corpses: ["map", "The Faraday Watch", "“Clear the road of bandits and our scouts will clear the next one.”", "informant"],
    tithe: ["coin", "The King's Tax-Reeve", "“The crown is owed. Arrive with your purse full.”"],
    butcher: ["coin", "A Greyford bookmaker", "“A wager: twelve of theirs before the act is out.”"],
    coin: ["coin", "A Nameless Moneylender", "“Bleed for me. I pay well for blood.”"],
    collector: ["coin", "The Curio Dealer", "“Find me curiosities. I collect them.”"],
    grave: ["coin", "The Grave Robbers' Pact", "“Lighten your load. The dead don't mind.”"],
    ration: ["coin", "The Quartermaster's Bet", "“No bought bandages. Let's see how hard you are.”"],
    red: ["coin", "The Red Standard", "“Kill a champion and keep your coin. The Standard pays the bold.”"],
    blood: ["coin", "The Price of Blood", "“Two champions. Then we talk payment.”"],
    flawless: ["coin", "", ""],
    hunt_wyrm: ["hunt", "The Reedfolk of Hollowmere", "“It took the children's ferry and the ferryman. Bring us its scales.”"],
    hunt_hound: ["hunt", "The Hangman of Greyford", "“My dog got loose. It has not stopped hanging people since.”"],
    hunt_golem: ["hunt", "Brother Fennick, the alchemist", "“I built it to carry ash. Please. Make it stop carrying things.”"],
    hunt_belleater: ["hunt", "The Last Bell-Ringer", "“It ate the bells. Then the ringers. I am the last. Kill it.”"],
    lean: ["challenge", "The Quartermaster of Faraday", "“Travel light. I'll give you a satchel worth the weight.”"],
    swift: ["challenge", "Captain Orsa of the Swift Blades", "“Win fast or don't bother winning. Prove it, and wear our signet.”"],
    fogwalk: ["challenge", "The Mapmakers' Guild", "“Walk where our maps go blank. Bring back what you saw.”"],
    bloodsport: ["challenge", "The Pit-Master of Greyford", "“Twenty kills and the hook is yours. The crowd wants blood.”"],
    hardroad: ["challenge", "The Iron Brotherhood", "“Only the hard road makes hard men. Take it.”"],
    merra: ["ally", "Merra the Pathfinder", "“Walk the strange roads with me for a while. Then I'll walk with you.”"],
    hale: ["ally", "Sister Hale, field surgeon", "“Keep your people standing and I'll keep them standing longer.”"],
    gorm: ["ally", "Gorm the Butcher", "“Fifteen of theirs. Win my wager and I'll carry a cleaver for you.”"],
    account1: ["stage", "Stravos the caravan factor", "“My escort vanished with a sealed account book. Find it, whatever it takes, however long it takes.”"],
    account2: ["stage", "Stravos the caravan factor", "“The deserters have my book. Take it back.”"],
    account3: ["stage", "Stravos the caravan factor", "“The pages lead to the abbey. Bring the book there and read what was hidden.”"],
  };
  for (const [id, m] of Object.entries(META)) if (m[3] && BYID[id]) BYID[id][6] = m[3];
  // these patrons join you themselves
  const FIXED_ALLY = { merra: "ts_merc_merra", iron: "ts_merc_brannoc", hale: "ts_merc_hale", gorm: "ts_merc_gorm" };
  // hunts and challenges that only fit some acts
  const ACT_ONLY = { hunt_wyrm: [0], hunt_hound: [1], hunt_golem: [1, 2], hunt_belleater: [2], fogwalk: [0, 1, 2] };
  const MONSTER_OF = { hunt_wyrm: "wyrm", hunt_hound: "hound", hunt_golem: "golem", hunt_belleater: "belleater" };
  for (const id of Object.keys(META)) if (META[id][0] === "ally" && BYID[id]) BYID[id][6] = "ally";
  const kindOf = (c) => (META[c[0]] || ["coin"])[0];
  // the legendary payoff of the whole-road contract
  T.ts_missing_pages = { name: "The Missing Pages", rare: true, text: "Gain 1 extra energy on your first turn of each battle, and draw 2 extra cards at the start of your second turn." };
  if (typeof PORTRAIT_ART !== "undefined") PORTRAIT_ART.t_ts_missing_pages = PORTRAIT_ART.t_paybook || PORTRAIT_ART.t_heirloom;
  // allies: your company's named mercenary first, then elite commanders not yet in your deck
  function pickAlly(taken) {
    const named = typeof NAMED !== "undefined" ? NAMED[R.company] : null;
    if (named && C[named] && !(typeof tsNamedOwned === "function" && tsNamedOwned(named)) && !R.deck.includes(named) && !taken.includes(named)) return named;
    const word = (CO[R.company]?.name || "").split(" ").pop().toLowerCase().replace(/s$/, "");
    const roster = (window.tsEliteRoster || []).filter((e) => C[e.card] && !R.deck.includes(e.card) && !taken.includes(e.card));
    const mine = roster.filter((e) => String(e.faction || "").toLowerCase().includes(word));
    const near = (list) => list.filter((e) => e.act === Math.min(2, R.act + 1)).concat(list.filter((e) => e.act !== Math.min(2, R.act + 1)));
    const pool = near(mine.length ? mine : roster);
    return pool[Math.floor(Math.random() * Math.min(3, pool.length))]?.card || null;
  }
  const METRICS = [
    "elite",
    "flawless",
    "normal",
    "merchantSpend",
    "cards",
    "unhurt",
    "kills",
    "relics",
    "events",
    "survivors",
    "removed",
    "healthy",
    "battles",
    "sacrifice",
  ];
  const rewardLabels = {
    goldrare: "100 gold + a rare card",
    defrelic: "Defensive trinket (or 60 gold)",
    tithe: "180 gold + a card improvement",
    ecrelic: "Economic trinket (or 60 gold)",
    vendetta: "130 gold",
    scavenger: "70 gold + remove a card",
    butcher: "110 gold",
    neutral: "70 gold + neutral card",
    upgrades: "Two card improvements",
    red: "150 gold",
    grave: "Rare card + trinket",
    escort: "120 gold",
    offrelic: "Offensive trinket (or 60 gold)",
    coin: "180 gold + heal 15",
    occrelic: "Occult trinket (or 60 gold)",
  };
  const BOON_TEXT = {
    safehouse: "Next act: a Safe House on every road (rest heals fully)",
    informant: "Next act: no fog, and you learn which boss waits",
    cache: "Next act: the first stop on every road also pays a trinket",
  };
  function payLabel(c) {
    if (!c) return "";
    const k = c[6];
    if (k === "ally") {
      const id = R?.tsContract?.allies?.[c[0]];
      return id && C[id] ? C[id].name + " joins your company" : "A named sword joins your company";
    }
    if (BOON_TEXT[k]) return BOON_TEXT[k];
    if (/^trinket:/.test(k)) {
      const t = T[k.slice(8)];
      return t ? t.name + " (trinket): " + t.text : "A rare trinket";
    }
    if (k === "stage1") return "80 gold · the trail continues in Act II";
    if (k === "stage2") return "A rare card · the trail continues in Act III";
    if (k === "stage3") return "The Missing Pages (legendary trinket) + 100 gold";
    return rewardLabels[k] || "";
  }
  function metrics() {
    return Object.fromEntries(METRICS.map((k) => [k, 0]));
  }
  function state() {
    if (!R) return null;
    if (!R.tsContract || R.tsContract.act !== R.act)
      R.tsContract = {
        act: R.act,
        offers: [],
        id: null,
        done: false,
        failed: false,
        m: metrics(),
        startHp: R.hp,
        allies: {},
      };
    const s = R.tsContract;
    if (!s.id && R.tsCampaign?.alive && R.act > 0 && BYID["account" + (R.act + 1)] && R.tsCampaign.stage === R.act) {
      s.id = "account" + (R.act + 1);
      s.offers = [s.id];
      R.journal.push("The Sealed Account Book: the trail continues (stage " + (R.act + 1) + " of 3).");
    }
    return s;
  }
  function cdef() {
    return R?.tsContract?.id ? BYID[R.tsContract.id] : null;
  }
  function value(c) {
    const m = state().m;
    switch (c[4]) {
      case "goldAtEnd":
        return R.gold;
      case "bossNoRest":
        return m.rest ? 0 : m.boss || 0;
      case "bossNoHeal":
        return m.healBuy ? 0 : m.boss || 0;
      case "eliteGold":
        return m.elite > 0 && R.gold >= 60 ? 1 : 0;
      case "bossFlawless":
        return m.bossFlawless || 0;
      case "lowHpBoss":
        return m.boss && m.battles >= 4 && R.hp < R.max / 2 ? 4 : Math.min(4, m.battles);
      case "sacrificeEvents":
        return m.events >= 2 && m.sacrifice ? 2 : Math.min(1, m.events);
      case "leanEnd":
        return R.deck.length <= 10 ? 1 : 0;
      default:
        return m[c[4]] || 0;
    }
  }
  function eligible(c) {
    const count = (type) => {
      let best = [];
      for (const row of R.route) {
        best = row.map(
          (n) =>
            (n.type === type ? 1 : 0) +
            (n.row ? Math.max(...best.filter((_, lane) => routeConnected(lane, n))) : 0),
        );
      }
      return Math.max(...best);
    };
    if (ACT_ONLY[c[0]] && !ACT_ONLY[c[0]].includes(R.act)) return false;
    if (c[0] === "fogwalk") return R.route.flat().filter((n) => n.fog).length >= 3;
    if (c[0] === "hardroad") return R.route.flat().some((n) => n.road === "hard");
    if (c[0] === "lean") return R.deck.length <= 13;
    switch (c[4]) {
      case "elite":
        return count("elite") >= c[5];
      case "normal":
        return count("battle") >= c[5];
      case "events":
      case "sacrificeEvents":
        return count("event") >= 2;
      case "merchantSpend":
        return count("shop") >= 2;
      case "relics":
        return count("shop") >= 1;
      case "removed":
        return count("camp") >= 1;
      default:
        return true;
    }
  }
  function offers() {
    const s = state();
    if (s.offers.length) return s.offers;
    let pool = CONTRACTS.filter((c) => kindOf(c) !== "stage").filter(eligible),
      of = (...kinds) => pool.filter((c) => kinds.includes(kindOf(c))),
      groups = [
        of("ally"),
        R.act < 2 ? (Math.random() < 0.5 ? of("map") : of("hunt")) : of("hunt", "challenge"),
        R.act === 0 && !R.tsCampaign ? [BYID.account1] : Math.random() < 0.6 ? of("challenge", "hunt") : of("coin", "challenge"),
      ];
    s.offers = [];
    for (const g of groups) {
      const left = g.filter((c) => c && !s.offers.includes(c[0]));
      if (left.length) s.offers.push(left[Math.floor(Math.random() * left.length)][0]);
    }
    s.allies = s.allies || {};
    for (const id of s.offers)
      if (BYID[id][6] === "ally")
        s.allies[id] = FIXED_ALLY[id] && C[FIXED_ALLY[id]] && !R.deck.includes(FIXED_ALLY[id]) ? FIXED_ALLY[id] : pickAlly(Object.values(s.allies));
    while (s.offers.length < 3) {
      const available = pool.filter((c) => !s.offers.includes(c[0]));
      if (!available.length) break;
      s.offers.push(available[Math.floor(Math.random() * available.length)][0]);
    }
    save();
    return s.offers;
  }
  window.tsContractBoard = function () {
    if (!R || R.over) return;
    const s = state();
    if (s.id) return map();
    screen = "contract";
    header();
    const cs = offers().map((id) => BYID[id]);
    document.querySelector("#app").innerHTML =
      `<section class="ts-contract-board"><small>ACT ${R.act + 1} · COMMISSIONS FROM THE ROAD</small><h1>Choose your contract.</h1><p>Three patrons offer work. Accept one before your company marches; fulfil it during the act. Allies join you, scouting pays off on the next act's map, and one contract runs the whole road.</p><div class="ts-contract-offers">${cs.map((c) => offerHTML(c)).join("")}</div><p>Contracts expire at the end of this act. Your choice cannot be changed.</p></section>`;
  };
  function offerHTML(c) {
    const meta = META[c[0]] || [];
    const kind = kindOf(c);
    const label = { ally: "AN ALLY", map: "SCOUTING · NEXT ACT", hunt: "MONSTER HUNT", challenge: "A CHALLENGE", coin: c[3].toUpperCase(), stage: "A CONTRACT FOR THE WHOLE ROAD" }[kind] || c[3].toUpperCase();
    const mon = kind === "hunt" && window.tsMonsters?.[MONSTER_OF[c[0]]];
    const monArt = mon && CARD_ART[mon.unit] ? `<img class="tsc-ally tsc-monster" src="${CARD_ART[mon.unit]}" alt="${mon.name}">` : "";
    const ally = kind === "ally" ? s0().allies?.[c[0]] : null;
    const art = ally && CARD_ART[ally] ? `<img class="tsc-ally" src="${CARD_ART[ally]}" alt="${C[ally].name}">` : "";
    const chain =
      kind === "stage"
        ? `<p class="tsc-chain">Three stages, one per act. It takes your contract slot each act. Finish all three for <b>The Missing Pages</b>: +1 energy and +1 card at the start of every battle.</p>`
        : "";
    return `<article class="ts-contract-offer tsc-${kind}"><small>${label}</small><h2>${c[1]}</h2>${meta[1] ? `<p class="tsc-patron">${meta[1]}</p>` : ""}${meta[2] ? `<p class="tsc-quote">${meta[2]}</p>` : ""}${art}${monArt}<p>${c[2]}</p>${chain}<p><strong>PAY:</strong> ${payLabel(c)}</p><button onclick="tsAcceptContract('${c[0]}')">Accept commission →</button></article>`;
  }
  const s0 = () => state();
  window.tsAcceptContract = function (id) {
    const s = state();
    if (s.id || !s.offers.includes(id)) return;
    s.id = id;
    if (id === "account1") R.tsCampaign = { alive: true, stage: 0 };
    if (MONSTER_OF[id] && typeof window.tsPlaceMonster === "function") {
      const node = window.tsPlaceMonster(MONSTER_OF[id]);
      if (node) R.journal.push("The lair of " + window.tsMonsters[MONSTER_OF[id]].name + " is marked on your map.");
    }
    R.journal.push("Accepted " + BYID[id][1] + " in Act " + (R.act + 1) + ".");
    save();
    map();
  };
  function grantCard(kind) {
    const options = (
      kind === "neutral" ? ["mend", "brace", "strike", "supplies"] : REWARDS[R.company]
    ).filter((id) => C[id] && !(typeof tsNamedOwned === "function" && tsNamedOwned(id)));
    if (!options.length) {
      R.gold += 40;
      return;
    }
    const id = options[Math.floor(Math.random() * options.length)];
    R.deck.push(id);
    discover(id);
  }
  function grantRelic(kind) {
    let pool = Object.keys(T).filter(
      (id) => !hasT(id) && (!Number.isInteger(T[id].company) || T[id].company === R.company),
    );
    if (kind === "defrelic")
      pool = pool.filter((id) =>
        /guard|shield|armor|armour|ward|stone|chain|pennant|bowl|protect|cloak/i.test(id + " " + T[id].name),
      );
    if (kind === "ecrelic")
      pool = pool.filter((id) =>
        /gold|coin|book|pay|purse|merchant|ledger|scav|trade/i.test(id + " " + T[id].name),
      );
    if (kind === "offrelic")
      pool = pool.filter((id) => /blade|fang|whet|blood|candle|hunt|attack|war/i.test(id + " " + T[id].name));
    if (kind === "occrelic")
      pool = pool.filter((id) =>
        /bone|eye|shrine|ritual|candle|choir|ash|charm/i.test(id + " " + T[id].name),
      );
    if (!pool.length) {
      R.gold += 60;
      return;
    }
    const id = pool[Math.floor(Math.random() * pool.length)];
    R.trinkets = R.trinkets || [];
    R.trinkets.push(id);
    M.seenTrinkets = M.seenTrinkets || [];
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
  }
  function upgradeCards(n) {
    R.max += n * 2;
    R.hp = Math.min(R.max, R.hp + n * 2);
    R.journal.push("Contract training: " + n * 2 + " maximum health.");
  }
  function reward(kind) {
    const c = cdef();
    if (/^trinket:/.test(kind)) {
      const id = kind.slice(8);
      R.trinkets = R.trinkets || [];
      if (T[id] && !R.trinkets.includes(id)) {
        R.trinkets.push(id);
        M.seenTrinkets = M.seenTrinkets || [];
        if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
      } else R.gold += 80;
      return;
    }
    switch (kind) {
      case "ally": {
        const id = R.tsContract?.allies?.[c?.[0]] || pickAlly([]);
        if (id && C[id]) {
          R.deck.push(id);
          discover(id);
          if (typeof tsNamedMark === "function" && typeof NAMED !== "undefined" && NAMED.includes(id)) tsNamedMark(id);
          R.journal.push(C[id].name + " joins your company.");
        } else R.gold += 100;
        break;
      }
      case "trinket":
        break;
      case "safehouse":
      case "informant":
      case "cache":
        R.tsBoons = R.tsBoons || {};
        (R.tsBoons[R.act + 1] = R.tsBoons[R.act + 1] || []).push(kind);
        break;
      case "stage1":
        R.gold += 80;
        R.tsCampaign = { alive: true, stage: 1 };
        break;
      case "stage2":
        grantCard("rare");
        R.tsCampaign = { alive: true, stage: 2 };
        break;
      case "stage3":
        R.gold += 100;
        R.trinkets = R.trinkets || [];
        if (!R.trinkets.includes("ts_missing_pages")) R.trinkets.push("ts_missing_pages");
        M.seenTrinkets = M.seenTrinkets || [];
        if (!M.seenTrinkets.includes("ts_missing_pages")) M.seenTrinkets.push("ts_missing_pages");
        R.tsCampaign = { alive: false, stage: 3, done: true };
        R.journal.push("The Sealed Account Book is delivered. The Missing Pages are yours.");
        break;
      case "goldrare":
        R.gold += 100;
        grantCard("rare");
        break;
      case "defrelic":
      case "ecrelic":
      case "offrelic":
      case "occrelic":
        grantRelic(kind);
        break;
      case "tithe":
        R.gold += 180;
        upgradeCards(1);
        break;
      case "vendetta":
        R.gold += 130;
        break;
      case "scavenger":
        R.gold += 70;
        if (R.deck.length > 8) {
          const id = R.deck.findIndex((x) => !C[x]?.unique);
          if (id >= 0) R.deck.splice(id, 1);
        }
        break;
      case "butcher":
        R.gold += 110;
        break;
      case "neutral":
        R.gold += 70;
        grantCard("neutral");
        break;
      case "upgrades":
        upgradeCards(2);
        break;
      case "red":
        R.gold += 150;
        break;
      case "grave":
        grantCard("rare");
        grantRelic("occrelic");
        break;
      case "escort":
        R.gold += 120;
        break;
      case "coin":
        R.gold += 180;
        R.hp = Math.min(R.max, R.hp + 15);
        break;
    }
  }
  function update() {
    const s = state(),
      c = cdef();
    if (!c || s.done || s.failed) return;
    const progress = value(c);
    if (
      progress >= c[5] &&
      (!["goldAtEnd", "bossNoRest", "bossNoHeal", "bossFlawless", "lowHpBoss", "leanEnd"].includes(c[4]) || s.m.boss)
    ) {
      s.done = true;
      reward(c[6]);
      R.journal.push("Contract completed: " + c[1] + " — " + payLabel(c) + ".");
      save();
      if (typeof toast === "function") toast("Commission fulfilled: " + c[1] + "!");
    }
  }
  function finishAct() {
    const s = state();
    if (!s.id || s.done) return;
    update();
    if (!s.done) {
      s.failed = true;
      if (/^account/.test(s.id) && R.tsCampaign) {
        R.tsCampaign.alive = false;
        R.journal.push("The Sealed Account Book: the trail goes cold.");
      }
      R.journal.push("Contract expired: " + BYID[s.id][1] + ".");
      save();
    }
  }
  function inc(k, n = 1) {
    if (!R || !R.tsContract?.id || R.tsContract.done || R.tsContract.failed) return;
    const m = state().m;
    m[k] = (m[k] || 0) + n;
    update();
    save();
  }
  const oldIntro = actIntro;
  actIntro = function () {
    if (!R) return oldIntro();
    state();
    if (!R.tsContract.id) {
      tsContractBoard();
      return;
    }
    oldIntro();
  };
  function applyBoons() {
    const list = R?.tsBoons?.[R.act];
    if (!list || !list.length || !R.route) return;
    R.tsBoonsApplied = R.tsBoonsApplied || {};
    if (R.tsBoonsApplied[R.act]) return;
    R.tsBoonsApplied[R.act] = true;
    const rows = R.route;
    if (list.includes("safehouse")) {
      const row = rows[5] && rows[5].length === 3 ? rows[5] : rows[Math.floor(rows.length / 2)];
      for (const n of row || []) if (n.type !== "boss" && !n.done) Object.assign(n, { type: "camp", safehouse: true, mod: null, fog: false, mercenary: false });
    }
    if (list.includes("cache")) for (const n of rows[1] || []) if (!n.done) n.cache = true;
    if (list.includes("informant")) {
      rows.flat().forEach((n) => (n.fog = false));
      const boss = rows[rows.length - 1]?.[0];
      const pool =
        R.act === 0
          ? (window.tsBossActOneDefinitions || []).filter((d) => !d.act || d.act === 1)
          : Object.values(window.tsBossDefinitionsV2 || {}).filter((d) => d.act === R.act + 1);
      if (boss && pool.length && !boss.tsBossId) boss.tsBossId = pool[Math.floor(Math.random() * pool.length)].id;
    }
    R.journal.push("Your patrons' help shapes the road: " + list.map((k) => ({ safehouse: "Safe Houses", informant: "an informant's report", cache: "supply caches" })[k]).join(", ") + ".");
    save();
  }
  window.tsApplyContractBoons = applyBoons;
  const oldMap = map;
  map = function () {
    if (R && !R.over) {
      state();
      applyBoons();
      if (!R.tsContract.id) {
        tsContractBoard();
        return;
      }
    }
    oldMap();
    if (!R || !R.tsContract?.id) return;
    const c = cdef(),
      s = state(),
      progress = Math.min(c[5], value(c));
    const host = document.querySelector(".campaign-map-heading");
    if (host) {
      const el = document.createElement("div");
      el.className = "ts-contract-strip";
      el.innerHTML = `<span>⚑ <b>${c[1]}</b> · ${s.done ? "FULFILLED" : s.failed ? "EXPIRED" : `${progress}/${c[5]}`} · ${payLabel(c)}</span><button onclick="tsContractInfo()">Contract details</button>`;
      host.after(el);
    }
  };
  window.tsContractInfo = function () {
    const c = cdef();
    if (!c) return;
    const s = state();
    modal(
      `<small>ACT ${R.act + 1} · ACTIVE COMMISSION</small><h2>${c[1]}</h2><p>${c[2]}</p><p>Progress: ${Math.min(c[5], value(c))}/${c[5]}</p><p>Reward: ${payLabel(c)}</p><p>${s.done ? "Commission fulfilled." : s.failed ? "Commission expired." : "Complete the objective before the act ends."}</p>`,
    );
  };
  const oldVictory = victory;
  victory = function () {
    const b = B && { hp: B.hp, allies: B.allies.length, foes: B.foes.length, turn: B.turn, enemy: B.enemy };
    const type = R?.active?.type;
    const oldhp = R?.hp;
    const oldAct = R?.act;
    const m = R?.tsContract?.m;
    const isBoss = type === "boss";
    if (m && R.tsContract.id) {
      m.battles++;
      if (type === "elite") m.elite++;
      if (type === "battle") m.normal++;
      if (R.active?.monster) m.monster = (m.monster || 0) + 1;
      if (b && b.turn <= 4) m.fast = (m.fast || 0) + 1;
      if (b?.allies >= 2) m.survivors++;
      if (b?.hp > R.max / 2) m.healthy++;
      if (b?.hp >= oldhp) m.unhurt++;
      if ((m.deathsThisBattle || 0) === 0) m.flawless++;
      if (isBoss) {
        m.boss = 1;
        if ((m.deathsThisBattle || 0) === 0) m.bossFlawless = 1;
      }
      m.deathsThisBattle = 0;
    }
    if (isBoss) finishAct();
    oldVictory();
    if (R && R.act === oldAct && R.tsContract?.id && !R.tsContract.done) update();
  };
  const oldBeginBattle = beginBattle;
  beginBattle = function () {
    if (R?.tsContract?.m) R.tsContract.m.deathsThisBattle = 0;
    return oldBeginBattle();
  };
  const oldCleanup = cleanup;
  cleanup = function () {
    const before = B?.allies?.filter((u) => u.hp <= 0).length || 0;
    const kills = B?.foes?.filter((u) => u.hp <= 0).length || 0;
    if (before && R?.tsContract?.m)
      R.tsContract.m.deathsThisBattle = (R.tsContract.m.deathsThisBattle || 0) + before;
    if (kills && R?.tsContract?.m) {
      R.tsContract.m.kills += kills;
      update();
    }
    return oldCleanup();
  };
  const oldComplete = completeStop;
  completeStop = function () {
    const type = R?.active?.type;
    if (R?.active?.cache) {
      const node = R.route?.flat().find((n) => n.id === R.active.id);
      if (node && !node.cacheTaken) {
        node.cacheTaken = true;
        const before = (R.trinkets || []).length;
        grantRelic("any");
        const got = (R.trinkets || []).slice(before)[0];
        R.journal.push(got ? "A supply cache held " + T[got].name + "." : "The supply cache held 60 gold.");
        if (typeof toast === "function") toast(got ? "Supply cache: " + T[got].name : "Supply cache: 60 gold");
      }
    }
    if (R?.active?.fog) inc("fogStops");
    if (R?.active?.road === "hard") inc("hardStops");
    if (type === "event") inc("events");
    return oldComplete();
  };
  const oldBuy = buy;
  buy = function (id) {
    const before = R.gold,
      sz = R.deck.length;
    const ret = oldBuy(id);
    if (R.deck.length > sz) {
      inc("cards");
      inc("merchantSpend", Math.max(0, before - R.gold));
    }
    return ret;
  };
  const oldTrim = trimCard;
  trimCard = function (i) {
    const before = R.deck.length;
    const ret = oldTrim(i);
    if (R.deck.length < before) inc("removed");
    return ret;
  };
  const oldCamp = camp;
  camp = function (k) {
    if (k === "rest" && R?.tsContract?.m) R.tsContract.m.rest = 1;
    if (k === "rest" && R?.active?.safehouse) {
      R.hp = R.max;
      R.journal.push("The Safe House: a real bed, a hot meal. Fully healed.");
    }
    return oldCamp(k);
  };
  const oldShowStop = showStop;
  showStop = function () {
    const r = oldShowStop.apply(this, arguments);
    if (R?.active?.safehouse) {
      const h = document.querySelector("#app .journey-stop h1");
      if (h) h.textContent = "A Safe House of the Wayhouse Guild.";
      const b = document.querySelector('#app .journey-stop button[onclick*="camp(\'rest\')"]');
      if (b) b.textContent = "Rest · heal fully";
    }
    return r;
  };
  const oldNewTurn = newTurn;
  newTurn = function () {
    const r = oldNewTurn.apply(this, arguments);
    if (B && B.turn === 1 && hasT("ts_missing_pages")) {
      B.energy++;
      addLog("The Missing Pages: +1 energy.");
    }
    if (B && B.turn === 2 && hasT("ts_missing_pages")) {
      draw(2);
      addLog("The Missing Pages: draw 2.");
    }
    return r;
  };
  const oldChooseReward = chooseReward;
  chooseReward = function (id) {
    const before = R?.deck?.length || 0;
    const ret = oldChooseReward(id);
    if (R && R.deck.length > before) inc("cards");
    return ret;
  };
  if (typeof chooseTrinket === "function") {
    const oldChooseTrinket = chooseTrinket;
    chooseTrinket = function (id) {
      const before = R?.trinkets?.length || 0;
      const ret = oldChooseTrinket(id);
      if (R && (R.trinkets?.length || 0) > before) inc("relics");
      return ret;
    };
  }
  if (typeof window.tsChooseEncounter === "function") {
    const oldEncounter = window.tsChooseEncounter;
    window.tsChooseEncounter = function (i) {
      const entry = R?.active?.tsEvent;
      const choice = entry?.choices?.[i];
      const beforeCards = R?.deck?.length || 0,
        beforeRelics = R?.trinkets?.length || 0;
      const eff = choice?.[1];
      const accepted = !!(eff && (!eff.cost || R.gold >= eff.cost));
      const ret = oldEncounter(i);
      if (accepted && R) {
        if (R.deck.length > beforeCards) inc("cards", R.deck.length - beforeCards);
        if ((R.trinkets?.length || 0) > beforeRelics) inc("relics", R.trinkets.length - beforeRelics);
        if (
          eff.hp < 0 ||
          eff.max < 0 ||
          eff.cost ||
          /sacrif|offer|blood|surrend|burn|abandon|bargain/i.test(choice[0])
        )
          inc("sacrifice");
      }
      return ret;
    };
  }
  const oldFinish = finishRun;
  finishRun = function (win, ending) {
    if (R?.tsContract?.id && !R.tsContract.done) finishAct();
    return oldFinish(win, ending);
  };
  /* Existing saves remain valid: if a run is already in progress, the contract board appears on its next map visit. */
})();

/* ════════════════════════════════════════════════════════════════════
   ts-veska-portrait-visible-face
   ════════════════════════════════════════════════════════════════════ */
/* Use a landscape crop composed around Veska’s face; no CSS positioning can reveal content cropped out of an image. */
CARD_ART["veska_thorn"] = "assets/a1948a43475c.jpg";

/* ════════════════════════════════════════════════════════════════════
   ts-codex-final-navigation-repair
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const prior = codex;
  const tabs = [
    ["cards", "Cards"],
    ["companies", "Companies & Captains"],
    ["heroes", "Heroes & Villains"],
    ["trinkets", "Trinkets"],
    ["enemies", "Enemies"],
  ];
  codex = function (tab = "cards") {
    prior(tab);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    dialog.classList.add("ts-codex-dialog");
    const navigation = `<div class="ts-codex-main"><div class="codex-tabs">${tabs.map(([key, name]) => `<button class="${tab === key ? "active" : ""}" onclick="codex('${key}')">${name}</button>`).join("")}</div></div>`;
    const old = dialog.querySelector(".ts-codex-main") || dialog.querySelector(".codex-tabs");
    if (old) old.outerHTML = navigation;
    else {
      const heading = dialog.querySelector("h2");
      if (heading) heading.insertAdjacentHTML("afterend", navigation);
    }
    // Older Codex screens include a redundant return button; navigation replaces it.
    for (const b of dialog.querySelectorAll("button"))
      if (b.textContent.trim() === "Back to cards") b.remove();
  };
  const priorFaction = window.codexCardsFaction;
  if (typeof priorFaction === "function")
    window.codexCardsFaction = function (f) {
      priorFaction(f);
      const d = document.querySelector("#modal .dialog");
      if (d) d.classList.add("ts-codex-dialog");
    };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-deathrattle-and-company-gallery
   ════════════════════════════════════════════════════════════════════ */
(function () {
  // Text changes only: existing death/sacrifice event handlers remain untouched.
  const oldDescription = tsCardDescription;
  tsCardDescription = function (c, id) {
    let t = oldDescription(c, id);
    if (c.type === "unit" && c.death) {
      t = t.replace(/^\s*(?:Death or sacrifice|On death or sacrifice|Deathrattle)\s*:\s*/i, "");
    }
    return t;
  };

  tsKeywordBadges = function (c) {
    // Build text-only badges, with no glyphs or duplicate unit-type labels.
    if (c.type !== "unit") return "";
    const badges = [];
    if (c.guard) badges.push('<span class="ts-keyword ts-keyword-guard">Guard</span>');
    if (c.entry === "ready" || /^\s*Charge\.?\s*$/i.test(c.text || ""))
      badges.push('<span class="ts-keyword ts-keyword-charge">Charge</span>');
    return badges.length ? '<div class="ts-keywords">' + badges.join(" ") + "</div>" : "";
  };
  tsCardInfo = function (c, badges, description) {
    description = description?.replace(
      /\bSneak\b/,
      '<span class="ts-keyword ts-keyword-sneak" title="Ignores enemy Guard when attacking">Sneak</span>',
    );
    const deploy = c.type === "unit" && c.entry && c.entry !== "ready";
    const death = c.type === "unit" && !!c.death;
    let html = '<div class="ts-card-info">' + badges;
    if (deploy) {
      html +=
        '<div class="ts-deploy-line"><span class="ts-keyword ts-keyword-deploy">Deploy:</span><span class="ts-deploy-copy">' +
        description +
        "</span></div>";
    } else if (death) {
      html +=
        '<div class="ts-deathrattle-line"><span class="ts-keyword ts-keyword-deathrattle">Deathrattle:</span><span class="ts-deathrattle-copy">' +
        description +
        "</span></div>";
    } else if (description) {
      html += '<p class="ts-card-rules">' + description + "</p>";
    }
    return html + "</div>";
  };
  const previousCodex = codex;
  codex = function (tab = "cards") {
    if (tab !== "companies") {
      previousCodex(tab);
      return;
    }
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
    const gallery = CO.map((co, i) => {
      const hero =
        '<img class="ts-company-portrait" alt="' +
        co.name +
        ' heraldry" src="' +
        window.tsCompanyHeraldry[i] +
        '">';
      const caps = co.caps
        .map(
          (cap, k) =>
            '<div class="ts-company-captain">' +
            captainPortrait(i, k, "") +
            "<div><b>" +
            cap[0] +
            "</b><small>" +
            cap[1] +
            "</small></div></div>",
        )
        .join("");
      return (
        '<article class="ts-company-profile">' +
        hero +
        '<div class="ts-company-body"><small style="letter-spacing:.1em;color:' +
        co.color +
        '">MERCENARY COMPANY</small><h3>' +
        co.name +
        '</h3><p class="ts-company-motto">' +
        co.pitch +
        "</p><p>" +
        co.desc +
        '</p><div class="ts-company-captains">' +
        caps +
        "</div></div></article>"
      );
    }).join("");
    modal(
      "<small>TALES OF TSARAGOR</small><h2>Codex · Companies & Captains</h2>" +
        nav +
        '<p>Four mercenary companies, each led by three captains with distinct battlefield doctrines.</p><div class="ts-company-gallery">' +
        gallery +
        "</div>",
      true,
    );
    const dialog = document.querySelector("#modal .dialog");
    if (dialog) dialog.classList.add("ts-codex-dialog");
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-dev-library-cleanup
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const exit = window.tsDevExit;
  if (typeof exit === "function")
    window.tsDevExit = function () {
      window.tsDevFullLibrary = false;
      document.body.classList.remove("ts-dev-active");
      return exit.apply(this, arguments);
    };
  const menuFn = window.menu;
  if (typeof menuFn === "function")
    window.menu = function () {
      if (!document.body.classList.contains("ts-dev-active")) window.tsDevFullLibrary = false;
      return menuFn.apply(this, arguments);
    };
})();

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
  const rosters = [
    [
      "The Riverside Road",
      "Ambushes, traps, and opportunistic raiders",
      [
        "cutpurse",
        "slinger",
        "tollguard",
        "marauder",
        "knife_runner",
        "poacher",
        "road_trapper",
        "surgeon",
        "cutthroat_captain",
      ],
    ],
    [
      "The Warlands",
      "Disciplined formations and coordinated battlefield support",
      [
        "ashpike",
        "asharcher",
        "warhound",
        "bannerman",
        "shieldwall",
        "war_drummer",
        "arbalest",
        "field_medic",
        "ashen_sergeant",
        "sapper",
      ],
    ],
    [
      "The Bellless Abbey",
      "Sacrifice, healing, and unnatural rites",
      [
        "choir",
        "penitent",
        "abomination",
        "shade",
        "wax_martyr",
        "confessor",
        "flesh_stitcher",
        "reliquary_keeper",
        "hollow_novice",
        "silent_executioner",
      ],
    ],
  ];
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
          addLog(C[u.id].name + " hunts " + C[foe.id].name + ".");
        } else {
          B.enemy -= amount;
          addLog(C[u.id].name + " hunts the enemy captain for " + amount + " damage.");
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
  addLog("Redeploy: " + C[u.id].name + " enters field " + (slot + 1) + ".");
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

/* ════════════════════════════════════════════════════════════════════
   ts-inn-card-training
   ════════════════════════════════════════════════════════════════════ */
const cardUpgradePaths = {
  guard: {
    towershield: {
      name: "Towershield",
      cost: 1,
      atk: 2,
      hp: 6,
      art: "assets/ee75d994f801.webp",
      lore: "He plants his shield in the mud and gives the line somewhere to stand.",
    },
    ram: {
      name: "Ram",
      cost: 2,
      atk: 4,
      hp: 4,
      art: "assets/626bcbb1dc66.webp",
      lore: "The same soldier who once held the line now drives it forward.",
    },
  },
  archer: {
    headhunter: {
      name: "Headhunter",
      cost: 2,
      atk: 4,
      hp: 1,
      text: "Deal 2 damage to an enemy unit. Double it if the target has less than full Health.",
      art: "assets/07cb7d179bf5.webp",
      lore: "She waits for the moment a wounded foe lets their guard drop.",
    },
    strider: {
      name: "Strider",
      cost: 2,
      atk: 2,
      hp: 2,
      text: "Make a chosen enemy unit Vulnerable for the rest of the battle.",
      art: "assets/ba16f5038e6b.webp",
      lore: "From the high ground, she spots where the enemy line will break.",
    },
  },
  rider: {
    nightrider: {
      name: "Nightrider",
      cost: 3,
      atk: 4,
      hp: 3,
      entry: "ready",
      art: "assets/a2cff9c2d02d.webp",
      lore: "He spurs his mount before the sentries see him.",
    },
    frontrunner: {
      name: "Frontrunner",
      cost: 3,
      atk: 5,
      hp: 2,
      death: "draw",
      text: "Deathrattle: Draw a card.",
      art: "assets/128c5ca4f99b.webp",
      lore: "His comrades ride by the trail he leaves behind.",
    },
  },
  recruit: {
    militia: {
      name: "Militia",
      cost: 1,
      atk: 1,
      hp: 2,
      civilianAttackAura: 1,
      text: "Other allied Civilians have +1 Attack while this unit is on the field.",
      art: "assets/4c4e9da15d96.webp",
      lore: "When the company calls, he rallies the village.",
    },
    farmer: {
      name: "Farmer",
      cost: 1,
      atk: 1,
      hp: 2,
      civilianHealthAura: 1,
      text: "Other allied Civilians have +1 Health while this unit is on the field.",
      art: "assets/c25cd25ccd16.webp",
      lore: "He keeps the company fed through the lean days.",
    },
  },
  standard: {
    martyr: {
      name: "Martyr",
      cost: 3,
      atk: 3,
      hp: 1,
      infantryAttackAura: 0,
      death: "martyrRally",
      text: "Deathrattle: All surviving allied units gain +3 Attack.",
      art: "assets/f2b5ea9fc015.webp",
      lore: "As he falls, the company lifts his banner.",
    },
    flagbearer: {
      name: "Flagbearer",
      cost: 5,
      atk: 2,
      hp: 5,
      infantryAttackAura: 3,
      text: "Living allied Infantry have +3 Attack while this unit is on the field.",
      art: "assets/349bb5d0c913.webp",
      lore: "The infantry gather beneath his banner.",
    },
  },
  rally: {
    laststand: {
      name: "Last Stand",
      cost: 1,
      effect: "rallyLastStand",
      text: "Give a chosen allied unit +3 Attack. It dies at the end of this turn.",
      art: "assets/4cc7aa252ac2.webp",
      lore: "One stays behind so the rest can escape.",
    },
    together: {
      name: "Together We Stand",
      cost: 1,
      effect: "rallyTogether",
      text: "Give all allied units +1 Attack and +1 Health for this battle.",
      art: "assets/034911173f0f.webp",
      lore: "Shoulder to shoulder, the company holds.",
    },
  },
  reinforce: {
    vanguard: {
      name: "Call the Vanguard",
      cost: 3,
      effect: "callVanguard",
      text: "Deploy a Shieldbearer and an Outrider. Use a trained version of each if your deck contains one.",
      art: "assets/e01a30ea1ff0.webp",
      lore: "The shield arrives first. The hoofbeats follow.",
    },
    militia: {
      name: "Call the Militia",
      cost: 2,
      effect: "callMilitia",
      text: "Deploy two Militia.",
      art: "assets/91cb7b7adcb3.webp",
      lore: "The village bell calls them to muster.",
    },
  },
  scout: {
    runner: {
      name: "Road Runner",
      cost: 1,
      atk: 1,
      hp: 2,
      entry: "draw",
      deployDraw: 2,
      text: "Deployment: Draw 2 cards.",
      art: "assets/4e912650187e.webp",
      lore: "She carries word faster than a column can march.",
    },
    vanguard: {
      name: "Vanguard Scout",
      cost: 1,
      atk: 2,
      hp: 2,
      entry: null,
      death: "draw",
      text: "Deathrattle: Draw 1 card.",
      art: "assets/113be6d16fc9.webp",
      lore: "She marks a route the company can follow.",
    },
  },
  pike: {
    lancer: {
      name: "Lancer",
      cost: 2,
      atk: 2,
      hp: 4,
      antiCavalry: true,
      text: "Deals double damage to Cavalry.",
      art: "assets/79389d96d921.webp",
    },
    phalanx: {
      name: "Phalanx",
      cost: 2,
      atk: 2,
      hp: 4,
      phalanx: true,
      text: "Has +1 Attack for each other living Phalanx on the battlefield.",
      art: "assets/03e9bc433f0c.webp",
    },
  },
  sergeant: {
    oldguard: {
      name: "Old Guard",
      cost: 5,
      atk: 1,
      hp: 4,
      entry: "oldGuard",
      text: "Deploy an Old Guard in each empty adjacent field, then give your other soldiers +1 Attack.",
      art: "assets/847a27aec8fc.webp",
    },
    newblooded: {
      name: "New Blooded Sergeant",
      cost: 2,
      atk: 3,
      hp: 4,
      entry: "bloodedHunt",
      text: "Give another allied unit Hunt and Devour 2.",
      art: "assets/7416a9068212.webp",
    },
  },
  bannerknight: {
    royal: {
      name: "Royal Knight",
      cost: 6,
      atk: 5,
      hp: 8,
      entry: "royalCharge",
      text: "Deploy: Your fields grant Charge for 3 turns.",
      art: "assets/9266a517951e.webp",
    },
    winged: {
      name: "Winged Cavalry",
      cost: 4,
      atk: 5,
      hp: 5,
      entry: "ready",
      cavalryAttackAura: 1,
      text: "Other allied Cavalry have +1 Attack.",
      art: "assets/b60ef5550518.webp",
    },
  },
  volley: {
    target: {
      name: "Target Shot",
      cost: 2,
      effect: "targetShot",
      text: "Deal 6 damage to a chosen enemy unit.",
      art: "assets/f3c1c8542491.webp",
    },
    rain: {
      name: "Rainshower",
      cost: 2,
      effect: "rainshower",
      text: "Choose 3 enemy fields. Deal 3 damage to each unit there.",
      art: "assets/c91775558216.webp",
    },
  },
  mobilise: {
    council: {
      name: "City Council",
      cost: 1,
      effect: "cityCouncil",
      text: "Deploy a Farmer for each distinct soldier role you control, up to three.",
      art: "assets/48115891cdef.webp",
    },
    bells: {
      name: "Ring the Bells",
      cost: 1,
      effect: "ringBells",
      text: "Deploy a Militia for each soldier you control, as space allows.",
      art: "assets/c46f578ae8f7.webp",
    },
  },
  orders: {
    breakthrough: {
      name: "Breakthrough",
      cost: 2,
      effect: "breakthrough",
      text: "Give an ally +1 Attack, ready it, draw a card, and give it Sneak this turn.",
      art: "assets/f511e25c0159.webp",
    },
    duel: {
      name: "Dueling Strike",
      cost: 1,
      effect: "duelingStrike",
      text: "Give an ally +1 Attack, ready it, draw a card, and have it fight an enemy unit.",
      art: "assets/7e8159b5ba2f.webp",
    },
  },
  laststand: {
    outpost: {
      name: "Murrow Outpost",
      cost: 2,
      effect: "murrowOutpost",
      text: "Give all allied units +3 Health for this battle. Draw 2 cards.",
      art: "assets/207ba74f5611.webp",
    },
    secret: {
      name: "Secret Base",
      cost: 2,
      effect: "secretBase",
      text: "Give all allied units +2 Attack for this battle and give a chosen ally Sneak this turn. Draw a card.",
      art: "assets/626b37e0285a.webp",
    },
  },
  mara_vesk: {
    soldout: {
      name: "Mara Vesk, Sold Out",
      cost: 4,
      atk: 4,
      hp: 4,
      entry: "maraSoldOut",
      text: "Make all enemy units Vulnerable this turn.",
      art: "assets/fc964b15df5d.webp",
    },
    standard: {
      name: "Mara Vesk, the Standard Bearer",
      cost: 4,
      atk: 2,
      hp: 4,
      entry: null,
      maraArmor: true,
      text: "At the start of your turn, give all allied units 2 Armor.",
      art: "assets/8231970e862b.webp",
    },
    heartless: {
      name: "Mara Vesk, the Heartless",
      cost: 1,
      atk: 3,
      hp: 1,
      entry: "maraHeartless",
      text: "Make a chosen enemy unit Vulnerable this turn.",
      art: "assets/ea271a80822d.webp",
    },
  },
  ts_cap_6: {
    coach: {
      name: "Formation Coach",
      cost: 3,
      atk: 2,
      hp: 5,
      tsAbility: null,
      formationCoach: true,
      text: "Once per turn, when an ally moves into an adjacent field, give it +1 Attack for this battle.",
      art: "assets/d7973ee0d2b2.webp",
    },
    relief: {
      name: "Relief Officer",
      cost: 2,
      atk: 2,
      hp: 4,
      tsAbility: null,
      entry: "reliefMove",
      text: "Move an adjacent ally to an empty allied field and give it 2 Armor.",
      art: "assets/1d6c7dbfd8e9.webp",
    },
  },
  ts_oath_standard: {
    heart: {
      name: "Heart of the Battle",
      cost: 3,
      atk: 1,
      hp: 8,
      guard: true,
      entry: null,
      heartMoves: true,
      text: "Each turn, you may move up to two different allied units to empty allied fields.",
      art: "assets/a4f70d9de3fb.webp",
    },
    revolt: {
      name: "Peasants’ Revolt",
      cost: 3,
      atk: 0,
      hp: 4,
      guard: false,
      entry: null,
      civilianBuffBoost: true,
      text: "Your Civilian-specific buffs give +1 more of each stat they grant.",
      art: "assets/ebb993a33648.webp",
    },
  },
  ts_last_volley: {
    heartshot: {
      name: "Heartshot",
      cost: 2,
      effect: "targetShot",
      amount: 9,
      text: "Deal 9 damage to a chosen enemy unit.",
      art: "assets/d939060e9954.webp",
    },
    surprise: {
      name: "Surprise Attack",
      cost: 3,
      effect: "surpriseAttack",
      text: "Deal 2 damage to all enemy units, then make survivors Vulnerable this turn.",
      art: "assets/8930121b14ea.webp",
    },
  },
  ts_cap_0: {
    medic: {
      name: "Field Medic",
      cost: 3,
      atk: 2,
      hp: 6,
      tsAbility: null,
      adjacentHeal: 2,
      text: "At the start of your turn, heal adjacent allies for 2.",
      art: "assets/108d6f1308b1.webp",
    },
    organizer: {
      name: "Shieldwall Organizer",
      cost: 2,
      atk: 1,
      hp: 5,
      tsAbility: null,
      organizer: true,
      text: "At the start of your turn, you may move an ally into an empty adjacent field. Then heal adjacent allies for 1.",
      art: "assets/fee58ecf0a28.webp",
    },
  },
  strike: {
    decisive: {
      name: "Decisive Strike",
      cost: 1,
      effect: "decisiveStrike",
      text: "Deal 4 damage to an enemy unit, then make it Vulnerable this turn.",
      art: "assets/9bfd5da28477.webp",
    },
    wide: {
      name: "Wide Swing",
      cost: 2,
      effect: "wideSwing",
      text: "Choose two enemy units. Deal 4 damage to each.",
      art: "assets/768dacbb03dc.webp",
    },
  },
  mend: {
    surgery: {
      name: "Battlefield Surgery",
      cost: 1,
      effect: "fielddressing",
      amount: 3,
      text: "Heal a chosen allied unit for 3.",
      art: "assets/5e66707c715e.webp",
    },
    general: {
      name: "Save the General",
      cost: 1,
      effect: "heal",
      amount: 6,
      exhaust: true,
      text: "Heal your commander for 6. Exhaust.",
      art: "assets/82d603395275.webp",
    },
  },
  brace: {
    steady: {
      name: "Hold Steady",
      cost: 1,
      effect: "armor",
      amount: 4,
      text: "Give a chosen allied unit 4 Armor.",
      art: "assets/5121b3868163.webp",
    },
    together: {
      name: "Hold Together",
      cost: 2,
      effect: "holdTogether",
      text: "Choose two allied units. Give each 2 Armor.",
      art: "assets/8672acdfe64d.webp",
    },
  },
  rethink: {
    committee: {
      name: "Planning Committee",
      cost: 3,
      effect: "fillHand",
      text: "Draw until your hand is full.",
      art: "assets/dcb5f3f84629.webp",
    },
    rushed: {
      name: "Rushed Plan",
      cost: 0,
      effect: "supplies",
      text: "Draw 1 card.",
      drawCount: 1,
      art: "assets/b6ecba4079e4.webp",
    },
  },
  fielddressing: {
    feet: {
      name: "Back on Your Feet",
      cost: 2,
      effect: "fielddressing",
      amount: 3,
      readyIfWounded: true,
      text: "Heal an allied unit for 3. If it was wounded, ready it.",
      art: "assets/6db4da1668a7.webp",
    },
    triage: {
      name: "Triage",
      cost: 1,
      effect: "fielddressing",
      amount: 2,
      healAdjacent: true,
      text: "Heal a chosen allied unit and each ally adjacent to it for 2.",
      art: "assets/16059c511f01.webp",
    },
  },
};
const maraUpgradeRequirements = {
  soldout: "Pay Mara 150 gold at an Inn.",
  standard: "Defeat an act boss with Mara Vesk and Garran Vale in your deck.",
  heartless: "Choose Kill after defeating a Murrow’s Wings elite with Mara Vesk in your deck.",
};
function hasUpgradePaths(id) {
  return Object.hasOwn(cardUpgradePaths, id);
}
function canTrainCard(id) {
  const c = C[id];
  return !!c && id !== "mara_vesk" && id === baseCardId(id) && (c.type === "unit" || c.cost > 0);
}
function registerTrainedCard(id, path) {
  const key = "trained:" + id + (path ? ":" + path : "");
  if (C[key]) return key;
  const base = C[id];
  if (!base) return null;
  const pathCard = path ? cardUpgradePaths[id]?.[path] : null;
  if (path && !pathCard) return null;
  const trained = { ...base, rarity: "uncommon", rare: false };
  if (pathCard) {
    const { art, lore, ...changes } = pathCard;
    Object.assign(trained, changes);
    CARD_ART[key] = art;
    CARD_LORE[key] = lore;
    Object.defineProperty(C, key, { value: trained, configurable: true });
    return key;
  }
  trained.name = base.name + " +";
  if (base.type === "unit") {
    trained.atk++;
    trained.hp++;
    Object.defineProperty(trained, "cost", { get: () => base.cost });
  } else trained.cost = Math.max(0, base.cost - 1);
  Object.defineProperty(C, key, { value: trained, configurable: true });
  CARD_ART[key] = CARD_ART[id] || EMBEDDED_ASSETS[base.img];
  if (CARD_LORE[id]) CARD_LORE[key] = CARD_LORE[id];
  return key;
}
function showInnTraining() {
  const options = R.deck
    .map((id, i) =>
      canTrainCard(id)
        ? `<button type="button" class="unit-button" onclick="trainInnCard(${i})" aria-label="Upgrade ${C[id].name}">${card(id)}<span>${hasUpgradePaths(id) ? "Choose an upgrade path" : C[id].type === "unit" ? "+1 Attack · +1 Health" : "−1 energy cost"}</span></button>`
        : "",
    )
    .join("");
  modal(
    '<h2>Train a card</h2><p>Choose one card to upgrade for this run.</p><div class="grid">' +
      (options || "<p>No eligible cards.</p>") +
      "</div>",
    true,
  );
}
let upgradeCodexScroll = 0;
let upgradeCodexCard = null;
function openCardUpgradePaths(id) {
  if (!hasUpgradePaths(id)) return;
  upgradeCodexCard = id;
  upgradeCodexScroll = document.querySelector("#modal .dialog")?.scrollTop || 0;
  const paths = Object.keys(cardUpgradePaths[id])
    .map((path) => {
      const preview = card("trained:" + id + ":" + path);
      return id === "mara_vesk"
        ? "<div>" + preview + "<p>" + maraUpgradeRequirements[path] + "</p></div>"
        : preview;
    })
    .join("");
  const instruction =
    id === "mara_vesk"
      ? "Choose whether to accept each offer when its condition is met."
      : "Train this card at an Inn to choose one.";
  modal(
    '<button type="button" onclick="returnToUpgradeCodex()">Back to Cards</button><h2>' +
      C[id].name +
      " upgrade paths</h2><p>" +
      instruction +
      '</p><div class="ts-codex-upgrade-paths">' +
      paths +
      "</div>",
    true,
  );
}
function codexUpgradeCard(id) {
  return card(id, "ts-codex-upgrade-card").replace(
    /^<div /,
    `<div role="button" tabindex="0" aria-label="${C[id].name} upgrade paths" data-upgrade-card="${id}" onclick="openCardUpgradePaths(this.dataset.upgradeCard)" onkeydown="activateCodexUpgrade(event,this)" `,
  );
}
function activateCodexUpgrade(event, element) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (!event.repeat) element.click();
  }
}
function returnToUpgradeCodex() {
  codex("cards");
  const dialog = document.querySelector("#modal .dialog");
  if (dialog) dialog.scrollTop = upgradeCodexScroll;
  document
    .querySelector('.ts-codex-upgrade-card[aria-label="' + C[upgradeCodexCard].name + ' upgrade paths"]')
    ?.focus({ preventScroll: true });
}
function chooseInnUpgrade(index, id) {
  const options = Object.entries(cardUpgradePaths[id])
    .map(
      ([path, def]) =>
        `<button type="button" class="unit-button" onclick="trainInnCard(${index},'${path}')" aria-label="Train ${C[id].name} as ${def.name}">${card("trained:" + id + ":" + path)}</button>`,
    )
    .join("");
  modal(
    "<h2>Upgrade " +
      C[id].name +
      '</h2><p>Choose one path for this copy.</p><div class="grid">' +
      options +
      '</div><button type="button" onclick="showInnTraining()">Back</button>',
    true,
  );
}
function trainInnCard(index, path) {
  if (R?.active?.type !== "camp" || !Number.isInteger(index)) return;
  const id = R.deck[index];
  if (!canTrainCard(id)) return;
  if (hasUpgradePaths(id) && !path) return chooseInnUpgrade(index, id);
  const trained = registerTrainedCard(id, path);
  if (!trained) return;
  R.deck[index] = trained;
  R.journal.push("Trained " + C[id].name + " as " + C[trained].name + " at the inn.");
  closeModal();
  completeStop();
}
for (const [id, paths] of Object.entries(cardUpgradePaths))
  for (const path of Object.keys(paths)) registerTrainedCard(id, path);
for (const id of R?.deck || [])
  if (id !== baseCardId(id)) registerTrainedCard(baseCardId(id), id.split(":")[2]);
const summonBeforeTraining = summon;
summon = function (id) {
  const base = baseCardId(id);
  if (id === base) return summonBeforeTraining.apply(this, arguments);
  const previous = trainedUnitInProgress;
  trainedUnitInProgress = { base, id };
  try {
    return summonBeforeTraining.call(this, base);
  } finally {
    trainedUnitInProgress = previous;
  }
};

function civilianBuffBoost() {
  return B.allies.filter((ally) => ally.hp > 0 && C[ally.cardId || ally.id]?.civilianBuffBoost).length;
}
function civilianAuraBonus(unit, property) {
  if (!B || C[unit.id]?.role !== "civilian") return 0;
  const boost = civilianBuffBoost();
  return B.allies.reduce((bonus, source) => {
    const amount = C[source.cardId || source.id]?.[property];
    return source !== unit && source.hp > 0 && amount ? bonus + amount + boost : bonus;
  }, 0);
}
function updateCivilianHealth() {
  for (const unit of B.allies) {
    if (unit.hp <= 0 || C[unit.id]?.role !== "civilian") continue;
    const bonus = civilianAuraBonus(unit, "civilianHealthAura");
    const delta = bonus - (unit.civilianHealthBonus || 0);
    if (!delta) continue;
    unit.civilianHealthBonus = bonus;
    unit.max += delta;
    unit.hp += delta;
  }
}
const attackBeforeCivilianAuras = effectiveAttack;
effectiveAttack = function (unit, foe = false) {
  const attack = attackBeforeCivilianAuras.apply(this, arguments);
  const phalanx =
    unit && B && C[unit.cardId || unit.id]?.phalanx
      ? [...B.allies, ...B.foes].filter(
          (other) => other !== unit && other.hp > 0 && C[other.cardId || other.id]?.phalanx,
        ).length
      : 0;
  const cavalry =
    unit && !foe && B && C[unit.cardId || unit.id]?.role === "cavalry"
      ? B.allies.reduce(
          (bonus, ally) =>
            bonus + (ally !== unit && ally.hp > 0 ? C[ally.cardId || ally.id]?.cavalryAttackAura || 0 : 0),
          0,
        )
      : 0;
  return attack + phalanx + cavalry + (unit && !foe ? civilianAuraBonus(unit, "civilianAttackAura") : 0);
};
const summonBeforeCivilianAuras = summon;
summon = function () {
  const deployed = summonBeforeCivilianAuras.apply(this, arguments);
  if (deployed) updateCivilianHealth();
  return deployed;
};
const cleanupBeforeCivilianAuras = cleanup;
cleanup = function () {
  const result = cleanupBeforeCivilianAuras.apply(this, arguments);
  while (B) {
    updateCivilianHealth();
    if (!B.allies.some((unit) => unit.hp <= 0)) break;
    cleanupBeforeCivilianAuras.apply(this, arguments);
  }
  return result;
};

(function () {
  const prompt = "New Blooded Sergeant: choose another ally to gain Hunt and Devour 2.";
  function pendingSource() {
    while (B?.bloodedHuntQueue?.length) {
      const source = B.allies.find((unit) => unit.uid === B.bloodedHuntQueue[0] && unit.hp > 0);
      if (source && B.allies.some((unit) => unit !== source && unit.hp > 0)) return source;
      B.bloodedHuntQueue.shift();
    }
    return null;
  }
  const priorTarget = allyTarget;
  allyTarget = function (i) {
    const source = pendingSource();
    if (!source) return priorTarget.apply(this, arguments);
    const target = B.allies[i];
    if (!target || target === source || target.hp <= 0) return toast(prompt);
    B.bloodedHuntQueue.shift();
    target.hunt = true;
    target.devour = Math.max(target.devour || 0, 2);
    renderBattle();
  };
  function blockWhileChoosing(action) {
    return function () {
      if (pendingSource()) return toast(prompt);
      return action.apply(this, arguments);
    };
  }
  play = blockWhileChoosing(play);
  endTurn = blockWhileChoosing(endTurn);
  enemyTarget = blockWhileChoosing(enemyTarget);
  window.tsCaptainPower = blockWhileChoosing(window.tsCaptainPower);
  const priorRender = renderBattle;
  renderBattle = function () {
    const result = priorRender.apply(this, arguments);
    if (pendingSource()) {
      const label = document.querySelector(".allied-formation-label span");
      if (label) label.textContent = prompt;
    }
    return result;
  };
})();

(function () {
  const prompt = "Dueling Strike: choose an enemy unit to fight.";
  function duelist() {
    if (B?.duelingStrikeTarget == null) return null;
    const unit = B.allies.find((ally) => ally.uid === B.duelingStrikeTarget && ally.hp > 0);
    if (unit && B.foes.some((enemy) => enemy.hp > 0)) return unit;
    delete B.duelingStrikeTarget;
    return null;
  }
  const priorEnemyTarget = enemyTarget;
  enemyTarget = function (index) {
    const ally = duelist();
    if (!ally) return priorEnemyTarget.apply(this, arguments);
    const enemy = B.foes[index];
    if (!enemy || enemy.hp <= 0) return toast(prompt);
    delete B.duelingStrikeTarget;
    const amount = effectiveAttack(ally);
    hitAllyFromEnemy(enemy, ally, enemyAttack(enemy));
    hitEnemyWithDevour(ally, enemy, amount);
    addLog(C[ally.cardId || ally.id].name + " fights " + C[enemy.id].name + ".");
    cleanup();
    if (!checkEnd()) renderBattle();
  };
  function blockDuringDuel(action) {
    return function () {
      if (duelist()) return toast(prompt);
      return action.apply(this, arguments);
    };
  }
  play = blockDuringDuel(play);
  allyTarget = blockDuringDuel(allyTarget);
  endTurn = blockDuringDuel(endTurn);
  withdraw = blockDuringDuel(withdraw);
  window.tsCaptainPower = blockDuringDuel(window.tsCaptainPower);
  const priorRender = renderBattle;
  renderBattle = function () {
    const result = priorRender.apply(this, arguments);
    if (duelist()) {
      const label = document.querySelector(".enemy-formation-label span");
      if (label) label.textContent = prompt;
    }
    return result;
  };
})();

function showMaraUpgradeOffer(path = R?.maraUpgradeOffer) {
  const atInn = path === "soldout";
  if (!R?.deck.includes("mara_vesk") || !Object.hasOwn(maraUpgradeRequirements, path)) return;
  if (atInn ? R.active?.type !== "camp" : R.maraUpgradeOffer !== path) return;
  const id = "trained:mara_vesk:" + path;
  const canAfford = !atInn || R.gold >= 150;
  modal(
    `<h2>${C[id].name}</h2><p>${maraUpgradeRequirements[path]}</p><div class="ts-codex-upgrade-paths">${card(id)}</div><div class="actions"><button class="primary" onclick="resolveMaraUpgrade('${path}',true)" ${canAfford ? "" : "disabled"}>${atInn ? "Pay 150 gold and upgrade" : "Take upgrade"}</button><button onclick="resolveMaraUpgrade('${path}',false)">Keep Mara as she is</button></div>`,
    true,
  );
  document.querySelector("#modal .close")?.setAttribute("onclick", `resolveMaraUpgrade('${path}',false)`);
}
function resolveMaraUpgrade(path, accept) {
  if (!R || !Object.hasOwn(maraUpgradeRequirements, path)) return;
  const atInn = path === "soldout";
  const index = R.deck.indexOf("mara_vesk");
  if (index < 0 || (atInn ? R.active?.type !== "camp" : R.maraUpgradeOffer !== path)) return;
  if (accept) {
    if (atInn && R.gold < 150) return toast("You need 150 gold.");
    if (atInn) R.gold -= 150;
    const id = "trained:mara_vesk:" + path;
    R.deck[index] = id;
    R.journal.push(C[id].name + " took a new path.");
  }
  if (!atInn) delete R.maraUpgradeOffer;
  closeModal();
  save();
  if (atInn) showStop();
}
const maraPriorVictory = victory;
victory = function () {
  const standard =
    R?.active?.type === "boss" &&
    R.deck.includes("mara_vesk") &&
    R.deck.some((id) => baseCardId(id) === "garran_vale");
  const result = maraPriorVictory.apply(this, arguments);
  if (standard && R.deck.includes("mara_vesk")) {
    R.maraUpgradeOffer = "standard";
    save();
    showMaraUpgradeOffer();
  }
  return result;
};
const maraPriorEliteFate = window.tsChooseEliteFate;
window.tsChooseEliteFate = function (fate) {
  const elite = window.tsEliteRoster?.find((entry) => entry.id === R?.reward?.champion);
  const eligible =
    fate === "kill" &&
    elite?.faction === "Murrow’s Wings" &&
    R?.reward?.stage === "ts-elite-fate" &&
    R.deck.includes("mara_vesk") &&
    !R.tsEliteFates?.[elite.id];
  const result = maraPriorEliteFate.apply(this, arguments);
  if (eligible && R.tsEliteFates?.[elite.id] === "kill") {
    R.maraUpgradeOffer = "heartless";
    save();
    showMaraUpgradeOffer();
  }
  return result;
};
const maraPriorResume = resume;
resume = function () {
  const result = maraPriorResume.apply(this, arguments);
  if (R?.maraUpgradeOffer) showMaraUpgradeOffer();
  return result;
};
const maraPriorTurn = newTurn;
newTurn = function () {
  const result = maraPriorTurn.apply(this, arguments);
  if (!B) return result;
  const allies = B.allies.filter((ally) => ally.hp > 0);
  if (allies.some((ally) => C[ally.cardId || ally.id]?.maraArmor)) {
    allies.forEach((ally) => tsGrantArmor(2, ally));
    renderBattle();
  }
  return result;
};

function onAllyMoved(ally) {
  if (!B || ally.hp <= 0) return;
  for (const coach of B.allies) {
    if (coach.hp <= 0 || Math.abs(coach.slot - ally.slot) !== 1 || coach.coachedOnTurn === B.turn) continue;
    if (!C[coach.cardId || coach.id]?.formationCoach) continue;
    coach.coachedOnTurn = B.turn;
    ally.atk++;
  }
}
function healAround(source, amount) {
  for (const ally of B.allies)
    if (ally.hp > 0 && Math.abs(ally.slot - source.slot) === 1)
      ally.hp = Math.min(ally.max, ally.hp + amount);
}
function heartMovedUnits(source) {
  return source.heartMoveTurn === B.turn ? source.heartMoved || [] : [];
}
function canOrderHeartMove(source) {
  return (
    source.hp > 0 &&
    !B.archerShots &&
    !B.bloodedHuntQueue?.length &&
    !B.orricDeployQueue?.length &&
    B.duelingStrikeTarget == null &&
    C[source.cardId || source.id]?.heartMoves &&
    B.allies.length < 6 &&
    heartMovedUnits(source).length < 2 &&
    B.allies.some((u) => u.hp > 0 && !heartMovedUnits(source).includes(u.uid))
  );
}
function orderHeartMove(index) {
  const source = B?.allies[index];
  if (!source || reliefOrder() || B.commanderRedeploy || !canOrderHeartMove(source)) return;
  tsDeployChoice = null;
  targeting = null;
  attack = null;
  delete B.fieldVolley;
  (B.reliefOrders ??= []).push({ source: source.uid, kind: "heart" });
  renderBattle();
}
function reliefOrder() {
  while (B?.reliefOrders?.length) {
    const order = B.reliefOrders[0];
    const source = B.allies.find((u) => u.uid === order.source && u.hp > 0);
    const kind = order.kind || "relief";
    const adjacent = source
      ? B.allies.filter(
          (u) =>
            u.hp > 0 &&
            (kind === "heart"
              ? !heartMovedUnits(source).includes(u.uid)
              : kind === "organizer"
                ? u !== source
                : Math.abs(u.slot - source.slot) === 1),
        )
      : [];
    const pending = { order, source, kind, adjacent };
    if (source && adjacent.length && reliefDestinations(pending).length) {
      if (!adjacent.some((u) => u.uid === order.target)) delete order.target;
      return pending;
    }
    if (source && kind === "organizer") healAround(source, 1);
    B.reliefOrders.shift();
  }
  return null;
}
function reliefDestinations(pending) {
  if (!pending) return [];
  return [0, 1, 2, 3, 4, 5].filter(
    (slot) =>
      !B.allies.some((u) => u.slot === slot) &&
      (pending.kind !== "organizer" || Math.abs(slot - pending.source.slot) === 1),
  );
}
function relocateForRelief(slot) {
  const pending = reliefOrder();
  const ally = pending?.adjacent.find((u) => u.uid === pending.order.target);
  if (!ally || !reliefDestinations(pending).includes(slot)) return;
  ally.slot = slot;
  if (pending.kind === "relief") tsGrantArmor(2, ally);
  if (pending.kind === "heart") {
    const moved = heartMovedUnits(pending.source);
    pending.source.heartMoved = [...moved, ally.uid];
    pending.source.heartMoveTurn = B.turn;
  }
  onAllyMoved(ally);
  if (pending.kind === "organizer") healAround(pending.source, 1);
  B.reliefOrders.shift();
  renderBattle();
}
function skipReliefMove() {
  const pending = reliefOrder();
  if (!pending) return;
  if (pending.kind === "organizer") healAround(pending.source, 1);
  B.reliefOrders.shift();
  renderBattle();
}
const movementPriorTurn = newTurn;
newTurn = function () {
  const result = movementPriorTurn.apply(this, arguments);
  if (!B) return result;
  let refresh = false;
  for (const ally of B.allies) {
    if (ally.hp <= 0) continue;
    const definition = C[ally.cardId || ally.id];
    if (definition.adjacentHeal) {
      healAround(ally, definition.adjacentHeal);
      refresh = true;
    }
    if (definition.organizer) {
      (B.reliefOrders ??= []).push({ source: ally.uid, kind: "organizer" });
      refresh = true;
    }
  }
  if (refresh) renderBattle();
  return result;
};
(function () {
  const priorTarget = allyTarget;
  allyTarget = function (i) {
    const pending = reliefOrder();
    if (!pending) return priorTarget.apply(this, arguments);
    const ally = B.allies[i];
    if (!pending.adjacent.includes(ally)) return toast("Choose an eligible allied unit.");
    pending.order.target = ally.uid;
    renderBattle();
  };
  function blockWhileRelocating(action) {
    return function () {
      if (reliefOrder()) return toast("Finish or skip the move.");
      return action.apply(this, arguments);
    };
  }
  play = blockWhileRelocating(play);
  endTurn = blockWhileRelocating(endTurn);
  enemyTarget = blockWhileRelocating(enemyTarget);
  withdraw = blockWhileRelocating(withdraw);
  window.tsCaptainPower = blockWhileRelocating(window.tsCaptainPower);
  const priorRender = renderBattle;
  renderBattle = function () {
    const pending = reliefOrder();
    const result = priorRender.apply(this, arguments);
    if (pending) {
      const label = document.querySelector(".allied-formation-label span");
      const name = C[pending.source.cardId || pending.source.id].name;
      if (label)
        label.innerHTML =
          name +
          (pending.order.target == null
            ? pending.kind === "relief"
              ? ": choose an adjacent ally."
              : ": choose an ally to move."
            : pending.kind === "organizer"
              ? ": choose an empty neighboring field."
              : ": choose an empty allied field.") +
          ' <button type="button" onclick="skipReliefMove()">Skip move</button>';
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-balance-pass-v1
   Card balance, upgrade paths for every company card, and reworked
   captains for the Scarlet Plague, the Forsaken and the Beastmasters.
   Mechanics are declared on cards as small "ops" lists:
     rw.deploy / rw.death / rw.turn  — run when the unit enters, dies or a turn starts
     rw.isolated / rw.wounded / rw.perArmor / rw.withBeast / rw.wolfAura / rw.vsWounded / rw.killReady
     effect "rwSpell" with target (ally | beast | enemy | foeUnit | none) and ops
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const capIndex = () => (R && B ? R.company * 3 + R.captain : -1);
  const card = (u) => C[u?.cardId || u?.id] || {};
  const rwOf = (u) => card(u).rw || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const adjacentAllies = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -20) - (u.slot ?? 20)) === 1);
  const isolated = (u) => adjacentAllies(u).length === 0;
  const isBeast = (u) => !!C[u.id]?.beast;
  const isWolf = (u) => !!C[u.id]?.wolf;
  const armor = (u, n) => {
    if (u && n) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n));
  };
  const heal = (u, n) => {
    if (u) u.hp = Math.min(u.max, u.hp + n);
  };
  const grow = (u, a = 0, h = 0) => {
    if (!u) return;
    u.atk += a;
    u.hp += h;
    u.max += h;
  };
  const tempAtk = (u, n) => {
    if (!u || !n) return;
    u.atk += n;
    u.rwTemp = (u.rwTemp || 0) + n;
  };
  const healCaptain = (n) => (B.hp = Math.min(R.max, B.hp + n));
  const loseHp = (n) => (B.hp = Math.max(1, B.hp - n));
  const ROLE_SOLDIER = ["infantry", "archer", "cavalry", "support"];
  const pick = {
    weakestOther: (self) => [...live()].filter((u) => u !== self).sort((a, b) => a.hp - b.hp)[0],
    lowestArmorBeast: () => live().filter(isBeast).sort((a, b) => (a.armor || 0) - (b.armor || 0))[0],
  };
  const filters = {
    all: () => true,
    follower: (u) => C[u.id]?.role === "follower",
    veteran: (u) => C[u.id]?.role === "veteran",
    beast: isBeast,
    wolf: isWolf,
    recruit: (u) => ["recruit", "free_recruit"].includes(u.id),
    soldier: (u) => ROLE_SOLDIER.includes(C[u.id]?.role),
    wounded: (u) => u.hp < u.max,
  };
  const ritualBonus = () => {
    const n = Number(B.ritualBonus);
    B.ritualBonus = 0;
    return Number.isFinite(n) ? n : 0;
  };

  /* ── op executor ── */
  function run(ops, ctx = {}) {
    if (!B || !ops) return;
    for (const op of ops) {
      const [k, a, b] = op;
      const self = ctx.self,
        t = ctx.target;
      switch (k) {
        case "draw":
          draw(a);
          break;
        case "energy":
          B.energy += a;
          break;
        case "cycle":
          B.cycles = (B.cycles || 0) + a;
          break;
        case "healCaptain":
          healCaptain(a);
          break;
        case "loseHp":
          loseHp(a);
          break;
        case "hitCommander":
          B.enemy -= a + (ctx.bonus || 0);
          break;
        case "hitFoes":
          liveFoes().forEach((f) => tsDamageUnit(f, a + (ctx.bonus || 0)));
          break;
        case "hitAll":
          harmAll(a + (ctx.bonus || 0));
          break;
        case "hitTarget":
          if (t === "commander") B.enemy -= a + (ctx.bonus || 0);
          else if (t) {
            const before = t.hp;
            tsDamageUnit(t, a + (ctx.bonus || 0));
            ctx.dealt = Math.max(0, before - Math.max(0, t.hp));
          }
          if (t === "commander") ctx.dealt = a + (ctx.bonus || 0);
          break;
        case "healDealt":
          healCaptain(ctx.dealt || 0);
          break;
        case "duelTarget": {
          const best = Math.max(0, ...live().map((u) => effectiveAttack(u)));
          const n = best * a + (ctx.bonus || 0);
          if (t === "commander") B.enemy -= n;
          else if (t) tsDamageUnit(t, n);
          break;
        }
        case "weakenFoes":
          liveFoes().forEach((f) => (f.atk = Math.max(0, f.atk - a)));
          break;
        case "weakenTarget":
          if (t && t !== "commander") t.atk = Math.max(0, t.atk - a);
          break;
        case "armorSelf":
          armor(self, a);
          break;
        case "armorAdj":
          adjacentAllies(self).forEach((u) => armor(u, a));
          break;
        case "armorAllies":
          live()
            .filter(filters[b || "all"])
            .filter((u) => u !== self)
            .forEach((u) => armor(u, a));
          break;
        case "armorLowBeast":
          armor(pick.lowestArmorBeast(), a);
          break;
        case "atkSelf":
          grow(self, a);
          break;
        case "atkAdj":
          adjacentAllies(self).forEach((u) => grow(u, a));
          break;
        case "atkAllies":
          live()
            .filter(filters[b || "all"])
            .filter((u) => u !== self)
            .forEach((u) => grow(u, a));
          break;
        case "growAllies":
          live()
            .filter(filters[b?.f || "all"])
            .forEach((u) => grow(u, a, b?.h || 0));
          break;
        case "tempAllies":
          live()
            .filter(filters[b || "all"])
            .forEach((u) => tempAtk(u, a));
          break;
        case "readyAllies":
          live()
            .filter(filters[a || "all"])
            .forEach((u) => (u.ready = true));
          break;
        case "tempOtherBeast": {
          const u = live().find((x) => x !== self && isBeast(x));
          tempAtk(u, a);
          break;
        }
        case "healAllies":
          live()
            .filter(filters[b || "all"])
            .forEach((u) => heal(u, a));
          break;
        case "healSelf":
          heal(self, a);
          break;
        case "ready":
          if (self) self.ready = true;
          break;
        case "isolatedArmor":
          if (self && isolated(self)) armor(self, a);
          break;
        case "summon":
          for (let n = 0; n < (b || 1); n++) if (B.allies.length < 6) summon(a);
          break;
        case "summonEach": // [summonEach, [ids...]]
          for (const id of a) if (B.allies.length < 6) summon(id);
          break;
        case "summonBuffed": {
          const before = new Set(B.allies);
          for (let n = 0; n < (b?.n || 1); n++) if (B.allies.length < 6) summon(a);
          B.allies.filter((u) => !before.has(u)).forEach((u) => grow(u, b?.atk || 0, b?.hp || 0));
          break;
        }
        case "sacWeakestOther": {
          const u = pick.weakestOther(self);
          if (u) {
            sacrifice(u);
            if (B) B.energy += 2; // Hungering Horror: "(gain 2 energy)"
            grow(self, b?.atk || 0, b?.hp || 0);
          }
          break;
        }
        case "returnUnits":
          for (let n = 0; n < a; n++)
            for (let j = B.discard.length - 1; j >= 0; j--)
              if (C[B.discard[j]].type === "unit" && B.allies.length < 6) {
                summon(B.discard.splice(j, 1)[0]);
                break;
              }
          break;
        case "tutor":
          for (let n = 0; n < (b || 1); n++)
            if (!tutor((c) => (a === "veteran" ? c.role === "veteran" : !!c[a])) && ctx.fallbackDraw) draw(1);
          break;
        case "deployFromPiles":
          for (let n = 0; n < a && B.allies.length < 6; n++) {
            const id = takeFromPiles((c) => !!c.beast);
            if (id) summon(id);
          }
          break;
        // effects on a chosen allied target
        case "sacTarget":
          if (t && t !== "commander") {
            ctx.sacCost = C[t.cardId || t.id]?.cost || 0;
            sacrifice(t);
            if (B) B.energy += 2; // every sacrifice spell says "Gain 2 energy"
          }
          break;
        case "energyFromSac":
          B.energy += (ctx.sacCost || 0) + (a || 0);
          break;
        case "growTarget":
          grow(t, a, b || 0);
          break;
        case "armorTarget":
          armor(t, a);
          break;
        case "atkPerArmorTarget":
          if (t) grow(t, Math.floor((t.armor || 0) / a));
          break;
        case "tempTarget":
          tempAtk(t, a);
          break;
        case "readyTarget":
          if (t) t.ready = true;
          break;
        case "readyIfIsolated":
          if (t && isolated(t)) t.ready = true;
          break;
        case "guardTarget":
          if (t) t.guard = true;
          break;
        case "healTarget":
          heal(t, a === "full" ? 999 : a);
          break;
        case "healAll":
          live().forEach((u) => heal(u, a === "full" ? 999 : a));
          break;
        case "huntTarget":
          if (t) t.hunt = true;
          break;
      }
    }
  }

  /* ── card helpers ── */
  const unitDef = (id, name, cost, atk, hp, img, role, extra) => troop(id, name, cost, atk, hp, img, role, extra);
  const spellDef = (id, name, cost, text, img, extra) => spell(id, name, cost, text, "rwSpell", img, extra);
  const capUnit = (n, name, cost, atk, hp, img, role, extra = {}) => {
    const company = Math.floor(Math.floor(n / 3) / 3);
    unitDef("ts_cap_" + n, name, cost, atk, hp, img, role, {
      tsCap: n,
      beast: company === 3 && !extra.handler,
      ...extra,
    });
  };
  const capSpell = (n, name, cost, text, img, extra) => spellDef("ts_cap_" + n, name, cost, text, img, { tsCap: n, ...extra });

  /* ── 1. Balance changes to existing cards ── */
  C.supplies.cost = 1;
  C.recon.text = "Draw 2 cards. Gain 1 cycle this turn.";
  C.recon.effect = "rwSpell";
  C.recon.rw = { ops: [["draw", 2], ["cycle", 1]] };
  C.acolyte.text = "Death or sacrifice: heal your captain for 2.";
  C.acolyte.rw = { death: [["healCaptain", 2]] };
  Object.assign(C.horror, { cost: 5, atk: 6, hp: 8, text: "Guard." });
  Object.assign(C.raven, { atk: 2, hp: 1, entry: "ready", text: "Charge." });

  /* ── 2. Reworked captain cards (Plague, Forsaken, Beastmasters) ── */
  // Ritualist
  capUnit(9, "Blood Channeler", 2, 3, 3, "rites", "follower", {
    text: "Deploy: lose 2 health and draw a card.",
    rw: { deploy: [["loseHp", 2], ["draw", 1]] },
  });
  capUnit(10, "Crimson Vessel", 2, 1, 4, "rites", "follower", {
    text: "Death or sacrifice: deal 2 damage to all enemies.",
    rw: { death: [["hitAll", 2]] },
  });
  capSpell(11, "Sanguine Torrent", 2, "Lose 3 health. Deal 6 damage to an enemy.", "rites", {
    target: "enemy",
    damaging: true,
    rw: { ops: [["loseHp", 3], ["hitTarget", 6]] },
  });
  // Martyr
  capUnit(12, "Doomed Acolyte", 1, 1, 3, "rites", "follower", {
    text: "Death or sacrifice: adjacent allies gain +1 Attack and 1 Armor.",
    rw: { death: [["atkAdj", 1], ["armorAdj", 1]] },
  });
  capUnit(13, "Ash Martyr", 2, 2, 3, "rites", "follower", {
    text: "Death or sacrifice: summon a Plague Follower.",
    rw: { death: [["summon", "follower"]] },
  });
  capSpell(14, "Martyrs Bargain", 1, "Sacrifice an ally. Gain 2 energy and draw 2 cards.", "rites", {
    target: "ally",
    rw: { ops: [["sacTarget"], ["draw", 2]] },
  });
  // Herald
  capUnit(15, "Plague Whisperer", 2, 1, 4, "rites", "support", {
    text: "Deploy: deal 1 damage to all enemy units.",
    rw: { deploy: [["hitFoes", 1]] },
  });
  capUnit(16, "Rotbound Wretch", 3, 3, 5, "flesh", "horror", {
    text: "Deals +2 damage to wounded enemy units.",
    rw: { vsWounded: 2 },
  });
  capSpell(17, "Black Benediction", 2, "All enemy units lose 1 Attack. Draw a card.", "rites", {
    rw: { ops: [["weakenFoes", 1], ["draw", 1]] },
  });
  // Veteran
  capUnit(18, "Ironbound Oathkeeper", 4, 3, 6, "vow", "veteran", {
    text: "Deploy: gain 4 Armor. Has +1 Attack for every 2 Armor it has.",
    rw: { deploy: [["armorSelf", 4]], perArmor: 2 },
  });
  capUnit(19, "Wall of the Lost", 2, 1, 5, "vow", "veteran", {
    guard: true,
    text: "Guard. Deploy: gain 3 Armor.",
    rw: { deploy: [["armorSelf", 3]] },
  });
  capSpell(20, "Oath of Iron", 2, "Give an ally 3 Armor, then +1 Attack for every 3 Armor it has.", "vow", {
    target: "ally",
    rw: { ops: [["armorTarget", 3], ["atkPerArmorTarget", 3]] },
  });
  // Exile
  capUnit(21, "Lone Duelist", 3, 4, 4, "vow", "veteran", {
    text: "Has +2 Attack while no ally is adjacent.",
    rw: { isolated: 2 },
  });
  capUnit(22, "Outcast Blade", 2, 3, 3, "vow", "veteran", {
    entry: "ready",
    text: "Charge. Deploy: if no ally is adjacent, gain 2 Armor.",
    rw: { deploy: [["isolatedArmor", 2]] },
  });
  capSpell(23, "Single Combat", 1, "Give an ally +3 Attack this turn. If no ally is adjacent to it, ready it.", "vow", {
    target: "ally",
    rw: { ops: [["tempTarget", 3], ["readyIfIsolated"]] },
  });
  // Undying
  capUnit(24, "Last Survivor", 3, 3, 6, "vow", "veteran", {
    text: "Has +2 Attack while wounded.",
    rw: { wounded: 2 },
  });
  capUnit(25, "Grave Sentinel", 2, 2, 4, "vow", "veteran", {
    guard: true,
    text: "Guard. Death: your other allies gain 2 Armor.",
    rw: { death: [["armorAllies", 2]] },
  });
  capSpell(26, "Refuse the Grave", 2, "Heal each wounded ally for 3 and give it +1 Attack.", "flesh", {
    rw: { ops: [["growAllies", 1, { f: "wounded" }], ["healAllies", 3]] },
  });
  // Packleader
  capUnit(27, "Alpha of the March", 4, 4, 5, "hound", "beast", {
    wolf: true,
    subtype: "Wolf",
    text: "Your other Wolves have +1 Attack.",
    rw: { wolfAura: 1 },
  });
  capUnit(28, "Pack Stalker", 2, 2, 3, "hound", "beast", {
    wolf: true,
    subtype: "Wolf",
    entry: "ready",
    hunt: true,
    text: "Charge. Hunt.",
  });
  capSpell(29, "Call the Pack", 2, "Summon a March Wolf and a Young March Wolf.", "hound", {
    rw: { ops: [["summonEach", ["wolf", "pup"]]] },
  });
  // Keeper
  capUnit(30, "Bearwarden", 3, 2, 5, "soldier", "handler", {
    handler: true,
    text: "Handler. At the start of your turn, give your Beast with the least Armor 2 Armor.",
    rw: { turn: [["armorLowBeast", 2]] },
  });
  capUnit(31, "Ancient Grove Bear", 4, 3, 7, "hound", "beast", {
    subtype: "Bear",
    guard: true,
    text: "Guard. Deploy: gain 4 Armor.",
    rw: { deploy: [["armorSelf", 4]] },
  });
  capSpell(32, "Shelter the Den", 1, "Give all Beasts 2 Armor and heal them for 2.", "hound", {
    rw: { ops: [["armorAllies", 2, "beast"], ["healAllies", 2, "beast"]] },
  });
  // Wildcaller
  capUnit(33, "Feral Harrier", 2, 3, 2, "hound", "beast", {
    wolf: true,
    subtype: "Wolf",
    entry: "ready",
    text: "Charge. Deploy: give another Beast +1 Attack this turn.",
    rw: { deploy: [["tempOtherBeast", 1]] },
  });
  capUnit(34, "Wildhorn Stag", 3, 4, 3, "hound", "beast", {
    entry: "ready",
    text: "Charge. Has +1 Attack while you control another Beast.",
    rw: { withBeast: 1 },
  });
  capSpell(35, "Unleash the Wild", 2, "Give all Beasts +2 Attack this turn.", "hound", {
    rw: { ops: [["tempAllies", 2, "beast"]] },
  });

  /* ── 3. Upgrade paths ── */
  const U = (name, cost, atk, hp, text, more = {}) => ({ name, cost, atk, hp, text, ...more });
  const S = (name, cost, text, ops, more = {}) => ({ name, cost, text, effect: "rwSpell", rw: { ops }, ...more });
  const PATHS = {
    // Murrows Wings captain cards
    ts_cap_1: {
      captain: U("Banner Captain", 2, 2, 4, "Deploy: give adjacent allies +1 Attack and 1 Armor.", { rw: { deploy: [["armorAdj", 1]] } }),
      signal: U("Signal Adjutant", 2, 1, 4, "Deploy: give adjacent allies +1 Attack and draw a card.", { rw: { deploy: [["draw", 1]] } }),
    },
    ts_cap_2: {
      shieldwall: S("Shieldwall", 2, "Give all allied units 3 Armor.", [["armorAllies", 3]]),
      brace: S("Brace the Line", 1, "Give all allied units 2 Armor.", [["armorAllies", 2]]),
    },
    ts_cap_3: {
      muster: U("Muster Captain", 3, 2, 4, "Deploy: summon two Recruits into empty fields.", { rw: { deploy: [["summon", "recruit"]] } }),
      sergeant: U("Levy Sergeant", 2, 3, 4, "Deploy: summon a Recruit into an empty field."),
    },
    ts_cap_4: {
      cook: U("Camp Cook", 1, 1, 3, "Death: draw a card and heal your captain for 2.", { rw: { death: [["healCaptain", 2]] } }),
      runner: U("Camp Runner", 1, 1, 2, "Deploy: draw a card. Death: draw a card.", { rw: { deploy: [["draw", 1]] } }),
    },
    ts_cap_5: {
      arm: S("Arm the Levy", 1, "Give your Recruits +1 Attack and +1 Health for this battle.", [["growAllies", 1, { f: "recruit", h: 1 }]]),
      harden: S("Harden the Levy", 2, "Give your Recruits +2 Attack and +2 Health for this battle.", [["growAllies", 2, { f: "recruit", h: 2 }]]),
    },
    ts_cap_7: {
      spearcaptain: U("Spear Captain", 2, 2, 5, "Guard. Deploy: gain +1 Attack for every other allied troop role, up to +2.", { guard: true }),
      drilled: U("Drilled Spearman", 2, 3, 4, "Deploy: gain +1 Attack for every other allied troop role, up to +2."),
    },
    ts_cap_8: {
      perfect: S("Perfect Drill", 2, "Give all allied soldiers +1 Attack and +1 Health.", [["growAllies", 1, { f: "soldier", h: 1 }]]),
      quick: S("Quick Drill", 1, "Give all allied soldiers +1 Attack.", [["growAllies", 1, { f: "soldier" }]]),
    },
    // Scarlet Plague
    follower: {
      fanatic: U("Fanatic", 1, 2, 3, "Death or sacrifice: deal 1 damage to all enemy units.", { rw: { death: [["hitFoes", 1]] } }),
      devout: U("Devout Follower", 1, 1, 4, "Death or sacrifice: gain 1 energy.", { death: "energy" }),
    },
    acolyte: {
      priest: U("Blood Priest", 2, 2, 4, "Deploy: heal your captain for 3. Death or sacrifice: heal your captain for 2.", {
        rw: { deploy: [["healCaptain", 3]] },
      }),
      sanguine: U("Sanguine Acolyte", 2, 3, 4, "Death or sacrifice: deal 3 damage to the enemy commander.", { rw: { death: [["hitCommander", 3]] } }),
    },
    horror: {
      hungering: U("Hungering Horror", 5, 6, 8, "Guard. Deploy: sacrifice your weakest other ally (gain 2 energy) to gain +3 Attack and +3 Health.", {
        rw: { deploy: [["sacWeakestOther", 0, { atk: 3, hp: 3 }]] },
      }),
      endless: U("Endless Horror", 6, 7, 10, "Guard. At the start of your turn, recover 3 health.", { rw: { turn: [["healSelf", 3]] } }),
    },
    heretic: {
      burning: U("Burning Heretic", 2, 2, 3, "Death or sacrifice: gain 1 energy and deal 2 damage to all enemy units.", { rw: { death: [["hitFoes", 2]] } }),
      unrepentant: U("Unrepentant", 1, 2, 2, "Death or sacrifice: gain 1 energy."),
    },
    vessel: {
      brimming: U("Brimming Vessel", 1, 0, 5, "Death or sacrifice: draw 2 cards.", { death: null, rw: { death: [["draw", 2]] } }),
      hollow: U("Hollow Vessel", 0, 0, 3, "Death or sacrifice: draw a card."),
    },
    prophet: {
      ash: U("Prophet of Ash", 4, 3, 6, "Deploy: summon two Plague Followers. Your Followers gain +1 Attack.", { rw: { deploy: [["atkAllies", 1, "follower"]] } }),
      false: U("False Prophet", 3, 2, 5, "Deploy: summon two Plague Followers, if space permits."),
    },
    apostle: {
      saint: U("Crimson Saint", 5, 5, 8, "Deploy: deal 3 damage to the enemy captain and heal for 3. Death: deal 3 damage to all enemies.", {
        rw: { death: [["hitAll", 3]] },
      }),
      thirst: U("Apostle of Thirst", 4, 4, 6, "Deploy: deal 3 damage to the enemy captain and heal for 3."),
    },
    offering: {
      willing: S("Willing Offering", 0, "Sacrifice an ally. Gain 2 energy and draw a card.", [["sacTarget"], ["draw", 1]], { target: "ally" }),
      tithe: S("Blood Tithe", 0, "Sacrifice an ally. Gain 2 energy, plus energy equal to its cost.", [["sacTarget"], ["energyFromSac", 0]], { target: "ally" }),
    },
    drain: {
      exsanguinate: S("Exsanguinate", 2, "Deal 6 damage to an enemy. Heal your captain for the damage dealt.", [["hitTarget", 6], ["healDealt"]], { target: "enemy", damaging: true }),
      swarm: S("Siphon Swarm", 2, "Deal 2 damage to all enemies. Heal your captain for 3.", [["hitAll", 2], ["healCaptain", 3]], { damaging: true }),
    },
    blight: {
      tempest: S("Plague Tempest", 3, "Deal 3 damage to all enemies, including their captain.", [["hitAll", 3]], { damaging: true }),
      miasma: S("Lingering Miasma", 2, "Deal 2 damage to all enemies, including their captain. Enemy units lose 1 Attack.", [["hitAll", 2], ["weakenFoes", 1]], { damaging: true }),
    },
    rite: {
      lore: S("Forbidden Lore", 1, "Lose 3 health. Draw 4 cards.", [["loseHp", 3], ["draw", 4]]),
      quiet: S("Quiet Insight", 1, "Lose 1 health. Draw 2 cards.", [["loseHp", 1], ["draw", 2]]),
    },
    return: {
      again: S("Rise Again", 3, "Deploy the two most recent units in your discard pile.", [["returnUnits", 2]]),
      unholy: S("Unholy Return", 1, "Deploy the most recent unit in your discard pile.", [["returnUnits", 1]]),
    },
    gather: {
      congregation: S("Call the Congregation", 2, "Deploy three Plague Followers.", [["summon", "follower", 3]]),
      zealous: S("Gather the Zealous", 1, "Deploy two Plague Followers with +1 Attack.", [["summonBuffed", "follower", { n: 2, atk: 1 }]]),
    },
    nova: {
      cataclysm: S("Cataclysm", 3, "Sacrifice an ally (gain 2 energy). Deal 6 damage to all enemies.", [["sacTarget"], ["hitAll", 6]], { target: "ally", damaging: true }),
      controlled: S("Controlled Rupture", 1, "Sacrifice an ally (gain 2 energy). Deal 3 damage to all enemies.", [["sacTarget"], ["hitAll", 3]], { target: "ally", damaging: true }),
    },
    bloodprice: {
      power: S("Price of Power", 0, "Lose 3 health. Gain 2 energy.", [["loseHp", 3], ["energy", 2]]),
      knowledge: S("Price of Knowledge", 0, "Lose 3 health. Draw 3 cards.", [["loseHp", 3], ["draw", 3]]),
    },
    ts_cap_9: {
      scribe: U("Blood Scribe", 2, 3, 3, "Deploy: lose 2 health and draw 2 cards.", { rw: { deploy: [["loseHp", 2], ["draw", 2]] } }),
      thorns: U("Channeler of Thorns", 2, 3, 4, "Deploy: lose 2 health and deal 3 damage to the enemy commander.", { rw: { deploy: [["loseHp", 2], ["hitCommander", 3]] } }),
    },
    ts_cap_10: {
      bursting: U("Bursting Vessel", 2, 1, 4, "Death or sacrifice: deal 3 damage to all enemies.", { rw: { death: [["hitAll", 3]] } }),
      font: U("Crimson Font", 2, 1, 5, "Death or sacrifice: deal 2 damage to all enemies and heal your captain for 2.", { rw: { death: [["hitAll", 2], ["healCaptain", 2]] } }),
    },
    ts_cap_11: {
      flood: S("Sanguine Flood", 3, "Lose 4 health. Deal 4 damage to all enemies.", [["loseHp", 4], ["hitAll", 4]], { damaging: true }),
      lance: S("Red Lance", 1, "Lose 2 health. Deal 4 damage to an enemy.", [["loseHp", 2], ["hitTarget", 4]], { target: "enemy", damaging: true }),
    },
    ts_cap_12: {
      choir: U("Doomed Choir", 1, 1, 3, "Death or sacrifice: adjacent allies gain +2 Attack.", { rw: { death: [["atkAdj", 2]] } }),
      novice: U("Doomed Novice", 0, 1, 2, "Death or sacrifice: adjacent allies gain +1 Attack and 1 Armor."),
    },
    ts_cap_13: {
      saint: U("Ash Saint", 2, 2, 3, "Death or sacrifice: summon two Plague Followers.", { rw: { death: [["summon", "follower", 2]] } }),
      ember: U("Ember Martyr", 2, 2, 3, "Death or sacrifice: summon a Plague Follower and draw a card.", { rw: { death: [["summon", "follower"], ["draw", 1]] } }),
    },
    ts_cap_14: {
      gift: S("Martyr's Gift", 1, "Sacrifice an ally. Gain 2 energy and draw 3 cards.", [["sacTarget"], ["draw", 3]], { target: "ally" }),
      price: S("Martyr's Price", 1, "Sacrifice an ally. Gain 2 energy, draw 2 cards and heal your captain for 3.", [["sacTarget"], ["draw", 2], ["healCaptain", 3]], { target: "ally" }),
    },
    ts_cap_15: {
      crier: U("Plague Crier", 2, 1, 4, "Deploy: deal 2 damage to all enemy units.", { rw: { deploy: [["hitFoes", 2]] } }),
      thrall: U("Whispering Thrall", 1, 1, 3, "Deploy: deal 1 damage to all enemy units."),
    },
    ts_cap_16: {
      ravager: U("Rotbound Ravager", 3, 3, 5, "Deals +3 damage to wounded enemy units.", { rw: { vsWounded: 3 } }),
      brute: U("Rotbound Brute", 3, 3, 6, "Guard. Deals +2 damage to wounded enemy units.", { guard: true }),
    },
    ts_cap_17: {
      mass: S("Black Mass", 2, "All enemy units lose 1 Attack and take 1 damage. Draw a card.", [["weakenFoes", 1], ["hitFoes", 1], ["draw", 1]], { damaging: true }),
      quiet: S("Quiet Benediction", 1, "All enemy units lose 1 Attack.", [["weakenFoes", 1]]),
    },
    // Forsaken
    veteran: {
      grizzled: U("Grizzled Veteran", 2, 3, 5, "At the start of your turn, gain 1 Armor.", { rw: { turn: [["armorSelf", 1]] } }),
      scarred: U("Scarred Veteran", 2, 3, 6, "Has +2 Attack while wounded.", { rw: { wounded: 2 } }),
    },
    sentinel: {
      unmoving: U("Unmoving Sentinel", 3, 2, 8, "Guard. Deploy: gain 4 Armor.", { rw: { deploy: [["armorSelf", 4]] } }),
      watchful: U("Watchful Sentinel", 3, 3, 8, "Guard. At the start of your turn, adjacent allies gain 1 Armor.", { rw: { turn: [["armorAdj", 1]] } }),
    },
    duelist: {
      champion: U("Exiled Champion", 3, 5, 4, "Has +2 Attack while no ally is adjacent.", { rw: { isolated: 2 } }),
      swift: U("Swift Duelist", 3, 5, 3, "Charge.", { rw: { deploy: [["ready"]] } }),
    },
    warder: {
      shieldwarden: U("Shieldwarden", 2, 2, 6, "Guard. Deploy: give adjacent allies 2 Armor.", { rw: { deploy: [["armorAdj", 2]] } }),
      ironwarder: U("Ironwarder", 2, 2, 6, "Guard. Deploy: gain 3 Armor.", { rw: { deploy: [["armorSelf", 3]] } }),
    },
    medic: {
      surgeon: U("Field Surgeon", 3, 2, 4, "Deploy: heal your captain for 4 and every ally for 2.", { rw: { deploy: [["healAllies", 2]] } }),
      combat: U("Combat Medic", 2, 2, 4, "Deploy: heal your captain for 4."),
    },
    champion: {
      captain: U("Captain of the Old Guard", 5, 5, 9, "Guard. Deploy: gain 5 Armor and give adjacent allies 2 Armor.", { rw: { deploy: [["armorAdj", 2]] } }),
      last: U("Last Champion", 4, 5, 8, "Guard. Deploy: gain 5 Armor."),
    },
    avenger: {
      vengeful: U("Vengeful Dead", 4, 5, 5, "Charge. Has +2 Attack while wounded.", { rw: { wounded: 2 } }),
      graverider: U("Grave Rider", 4, 6, 4, "Charge. The first time each turn it defeats an enemy unit, ready it.", { rw: { killReady: true } }),
    },
    blade: {
      masterwork: S("Masterwork Blade", 1, "Give an ally +3 Attack this battle.", [["growTarget", 3]], { target: "ally" }),
      balanced: S("Balanced Blade", 1, "Give an ally +2 Attack and 2 Armor.", [["growTarget", 2], ["armorTarget", 2]], { target: "ally" }),
    },
    plate: {
      heavy: S("Heavy Plate", 1, "Give an ally +4 Health and 3 Armor.", [["growTarget", 0, 4], ["armorTarget", 3]], { target: "ally" }),
      repairs: S("Field Repairs", 0, "Give an ally +4 current and maximum Health.", [["growTarget", 0, 4]], { target: "ally" }),
    },
    resolve: {
      unyielding: S("Unyielding Resolve", 1, "Give an ally +2 Attack and +2 Health. Ready it.", [["growTarget", 2, 2], ["readyTarget"]], { target: "ally" }),
      second: S("Second Wind", 1, "Give an ally +1 Attack and +2 Health. Ready it and draw a card.", [["growTarget", 1, 2], ["readyTarget"], ["draw", 1]], { target: "ally" }),
    },
    bastion: {
      bulwark: S("Bulwark of the Forsaken", 2, "Give an ally +2 Attack, +4 Health, Guard and 3 Armor.", [["growTarget", 2, 4], ["guardTarget"], ["armorTarget", 3]], { target: "ally" }),
      light: S("Light Bastion", 1, "Give an ally +1 Attack, +3 Health and Guard.", [["growTarget", 1, 3], ["guardTarget"]], { target: "ally" }),
    },
    duel: {
      trial: S("Trial by Combat", 2, "Deal damage equal to twice your strongest ally's Attack to an enemy. Draw a card.", [["duelTarget", 2], ["draw", 1]], { target: "enemy", damaging: true, needs: "ally" }),
      honour: S("Duel of Honour", 1, "Deal damage equal to your strongest ally's Attack to an enemy.", [["duelTarget", 1]], { target: "enemy", damaging: true, needs: "ally" }),
    },
    tend: {
      arm: S("Tend and Arm", 1, "Fully heal an ally, give it 2 Armor and draw a card.", [["healTarget", "full"], ["armorTarget", 2], ["draw", 1]], { target: "ally" }),
      triage: S("Mass Triage", 2, "Fully heal every allied unit.", [["healAll", "full"]], { needs: "ally" }),
    },
    findveteran: {
      friends: S("Old Friends", 1, "Draw two veterans from your draw or discard pile.", [["tutor", "veteran", 2]]),
      familiar: S("A Familiar Face", 0, "Draw a veteran from your draw or discard pile.", [["tutor", "veteran", 1]]),
    },
    ts_cap_18: {
      champion: U("Ironbound Champion", 4, 3, 7, "Deploy: gain 6 Armor. Has +1 Attack for every 2 Armor it has.", { rw: { deploy: [["armorSelf", 6]], perArmor: 2 } }),
      gate: U("Oathkeeper of the Gate", 4, 3, 6, "Guard. Deploy: gain 4 Armor. Has +1 Attack for every 2 Armor it has.", { guard: true }),
    },
    ts_cap_19: {
      fallen: U("Wall of the Fallen", 2, 1, 6, "Guard. Deploy: gain 3 Armor and give adjacent allies 1 Armor.", { rw: { deploy: [["armorSelf", 3], ["armorAdj", 1]] } }),
      ironclad: U("Ironclad Wall", 2, 2, 5, "Guard. Deploy: gain 4 Armor.", { rw: { deploy: [["armorSelf", 4]] } }),
    },
    ts_cap_20: {
      steel: S("Oath of Steel", 2, "Give an ally 5 Armor, then +1 Attack for every 3 Armor it has.", [["armorTarget", 5], ["atkPerArmorTarget", 3]], { target: "ally" }),
      quick: S("Quick Oath", 1, "Give an ally 3 Armor.", [["armorTarget", 3]], { target: "ally" }),
    },
    ts_cap_21: {
      champion: U("Lone Champion", 3, 4, 5, "Has +3 Attack while no ally is adjacent.", { rw: { isolated: 3 } }),
      wanderer: U("Wandering Blade", 3, 4, 4, "Charge. Has +2 Attack while no ally is adjacent.", { rw: { isolated: 2, deploy: [["ready"]] } }),
    },
    ts_cap_22: {
      captain: U("Outcast Captain", 2, 3, 4, "Charge. Deploy: if no ally is adjacent, gain 3 Armor.", { rw: { deploy: [["isolatedArmor", 3]] } }),
      raider: U("Outcast Raider", 2, 4, 3, "Charge.", { rwReplace: true }),
    },
    ts_cap_23: {
      trial: S("Trial of Blades", 1, "Give an ally +4 Attack this turn. If no ally is adjacent to it, ready it.", [["tempTarget", 4], ["readyIfIsolated"]], { target: "ally" }),
      vigil: S("Lonely Vigil", 1, "Give an ally +2 Attack this battle.", [["growTarget", 2]], { target: "ally" }),
    },
    ts_cap_24: {
      standing: U("Last One Standing", 3, 3, 7, "Has +3 Attack while wounded.", { rw: { wounded: 3 } }),
      grim: U("Grim Survivor", 3, 3, 6, "Has +2 Attack while wounded. At the start of your turn, recover 2 health.", { rw: { wounded: 2, turn: [["healSelf", 2]] } }),
    },
    ts_cap_25: {
      warden: U("Grave Warden", 2, 2, 5, "Guard. Death: your other allies gain 3 Armor.", { rw: { death: [["armorAllies", 3]] } }),
      herald: U("Grave Herald", 2, 2, 4, "Guard. Death: your other allies gain +1 Attack.", { rw: { death: [["atkAllies", 1]] } }),
    },
    ts_cap_26: {
      defy: S("Defy Death", 2, "Heal every ally for 4. Wounded allies also gain +1 Attack.", [["growAllies", 1, { f: "wounded" }], ["healAll", 4]], { needs: "ally" }),
      stubborn: S("Stubborn Hearts", 1, "Heal each wounded ally for 2 and give it +1 Attack.", [["growAllies", 1, { f: "wounded" }], ["healAllies", 2]], { needs: "ally" }),
    },
    // Beastmasters
    wolf: {
      hunting: U("Hunting Wolf", 2, 3, 3, "Hunt.", { hunt: true }),
      swift: U("Swift Wolf", 2, 3, 2, "Charge.", { rw: { deploy: [["ready"]] } }),
    },
    bear: {
      cave: U("Cave Bear", 4, 4, 9, "Guard. At the start of your turn, recover 2 health.", { rw: { turn: [["healSelf", 2]] } }),
      raging: U("Raging Bear", 4, 6, 7, "Guard."),
    },
    handler: {
      trainer: U("Beast Trainer", 1, 1, 3, "Handler. Deploy: give your Beasts +1 Attack.", { rw: { deploy: [["atkAllies", 1, "beast"]] } }),
      kennel: U("Kennel Master", 1, 1, 3, "Handler. Deploy: draw a beast from your draw or discard pile.", { rw: { deploy: [["tutor", "beast", 1]] } }),
    },
    raven: {
      flock: U("Carrion Flock", 1, 2, 1, "Charge. Death: draw a card.", { death: "draw" }),
      scout: U("Scout Raven", 1, 1, 1, "Charge. Deploy: draw a card.", { rw: { deploy: [["draw", 1]] } }),
    },
    pup: {
      growing: U("Growing Pup", 1, 1, 2, "At the start of your turn, gain +1 Attack and +1 Health.", { rw: { turn: [["growSelf"]] } }),
      litter: U("Litter of Pups", 2, 1, 2, "Deploy: summon another Young March Wolf.", { rw: { deploy: [["summon", "pup"]] } }),
    },
    falconer: {
      master: U("Master Falconer", 2, 2, 4, "Handler. Deploy: draw a beast from your draw or discard pile, then draw a card.", { rw: { deploy: [["draw", 1]] } }),
      hawk: U("Hawk Handler", 2, 3, 4, "Handler. Deploy: draw a beast from your draw or discard pile."),
    },
    matriarch: {
      mother: U("Den Mother of the March", 4, 4, 6, "Deploy: summon a March Wolf and a Young March Wolf.", { rw: { deploy: [["summon", "pup"]] } }),
      protective: U("Protective Mother", 4, 4, 7, "Guard. Deploy: summon a March Wolf, if space permits.", { guard: true }),
    },
    oldbear: {
      elder: U("Elder of the Marsh", 5, 5, 10, "Guard. At the start of your turn, recover 2 health and give adjacent allies 1 Armor.", { rw: { turn: [["armorAdj", 1]] } }),
      titan: U("Marsh Titan", 6, 7, 12, "Guard. At the start of your turn, recover 2 health."),
    },
    command: {
      kill: S("Kill Order", 1, "Ready a beast and give it +2 Attack this battle. Requires a living handler.", [["readyTarget"], ["growTarget", 2]], { target: "beast", needs: "handler" }),
      loose: S("Loose the Hounds", 1, "Ready a beast and give it +1 Attack this battle. Works without a handler.", [["readyTarget"], ["growTarget", 1]], { target: "beast" }),
    },
    bond: {
      unbreakable: S("Unbreakable Bond", 1, "Give a beast +2 Attack and +3 Health. Requires a living handler.", [["growTarget", 2, 3]], { target: "beast", needs: "handler" }),
      instinct: S("Shared Instinct", 1, "Give a beast +1 Attack, +3 Health and 2 Armor. Works without a handler.", [["growTarget", 1, 3], ["armorTarget", 2]], { target: "beast" }),
    },
    whistle: {
      rallying: S("Rallying Whistle", 0, "Draw a handler from your draw or discard pile, then draw a card.", [["tutor", "handler", 1], ["draw", 1]]),
      horn: S("Hunting Horn", 0, "Draw a beast from your draw or discard pile. If none remain there, draw a card.", [["tutor", "beast", 1]], { fallbackDraw: true }),
    },
    tracking: {
      fresh: S("Fresh Tracks", 1, "Draw a beast and a handler from your draw or discard pile, then draw a card.", [["tutor", "beast", 1], ["tutor", "handler", 1], ["draw", 1]]),
      quick: S("Quick Tracks", 0, "Draw a beast from your draw or discard pile.", [["tutor", "beast", 1]]),
    },
    feralchant: {
      roar: S("Roar of the Wild", 2, "Give all beasts +2 Attack and +2 Health.", [["growAllies", 2, { f: "beast", h: 2 }]]),
      instinct: S("Call of Instinct", 2, "Give all beasts +1 Attack and +2 Health and ready them.", [["growAllies", 1, { f: "beast", h: 2 }], ["readyAllies", "beast"]]),
    },
    beastcall: {
      herd: S("Gather the Herd", 5, "Deploy up to three beasts from your draw or discard pile.", [["deployFromPiles", 3]]),
      woods: S("Call of the Woods", 3, "Deploy a beast from your draw or discard pile. Draw a card.", [["deployFromPiles", 1], ["draw", 1]]),
    },
    ts_cap_27: {
      hunt: U("Alpha of the Hunt", 4, 4, 5, "Your other Wolves have +1 Attack. Deploy: ready your other Wolves.", { rw: { wolfAura: 1, deploy: [["readyAllies", "wolf"]] } }),
      old: U("Old Alpha", 3, 3, 5, "Your other Wolves have +1 Attack."),
    },
    ts_cap_28: {
      killer: U("Pack Killer", 2, 3, 3, "Charge. Hunt."),
      shadow: U("Pack Shadow", 1, 2, 2, "Charge. Hunt."),
    },
    ts_cap_29: {
      howl: S("Howl of the Pack", 3, "Summon two March Wolves.", [["summon", "wolf", 2]]),
      lone: S("Lone Howl", 1, "Summon a March Wolf.", [["summon", "wolf", 1]]),
    },
    ts_cap_30: {
      grove: U("Grovewarden", 3, 2, 5, "Handler. At the start of your turn, give each Beast 1 Armor.", { rw: { turn: [["armorAllies", 1, "beast"]] } }),
      den: U("Den Warden", 3, 2, 6, "Handler. Guard. At the start of your turn, give your Beast with the least Armor 2 Armor.", { guard: true }),
    },
    ts_cap_31: {
      elder: U("Grove Elder", 4, 3, 8, "Guard. Deploy: gain 4 Armor. At the start of your turn, recover 2 health.", { rw: { deploy: [["armorSelf", 4]], turn: [["healSelf", 2]] } }),
      young: U("Young Grove Bear", 3, 3, 6, "Guard. Deploy: gain 3 Armor.", { rw: { deploy: [["armorSelf", 3]] } }),
    },
    ts_cap_32: {
      fortress: S("Fortress of Fur", 2, "Give all Beasts 3 Armor and heal them for 3.", [["armorAllies", 3, "beast"], ["healAllies", 3, "beast"]]),
      comforts: S("Den Comforts", 1, "Heal all Beasts for 4.", [["healAllies", 4, "beast"]]),
    },
    ts_cap_33: {
      striker: U("Feral Striker", 2, 3, 2, "Charge. The first time each turn it defeats an enemy unit, ready it.", { rw: { killReady: true, deploy: [] } }),
      pack: U("Feral Pack Harrier", 2, 3, 3, "Charge. Deploy: give another Beast +1 Attack this turn."),
    },
    ts_cap_34: {
      great: U("Great Wildhorn", 3, 4, 4, "Charge. Has +2 Attack while you control another Beast.", { rw: { withBeast: 2 } }),
      runner: U("Wildhorn Runner", 2, 3, 3, "Charge. Has +1 Attack while you control another Beast."),
    },
    ts_cap_35: {
      frenzy: S("Frenzy of the Wild", 2, "Give all Beasts +2 Attack this turn and ready them.", [["tempAllies", 2, "beast"], ["readyAllies", "beast"]]),
      surge: S("Wild Surge", 1, "Give all Beasts +1 Attack this turn.", [["tempAllies", 1, "beast"]]),
    },
    // Neutral
    recon: {
      survey: S("Survey the Field", 1, "Draw 3 cards.", [["draw", 3]]),
      report: S("Scouting Report", 0, "Draw a card. Gain 1 cycle this turn.", [["draw", 1], ["cycle", 1]]),
    },
    supplies: {
      full: S("Full Supplies", 1, "Draw 2 cards and heal your captain for 2.", [["draw", 2], ["healCaptain", 2]]),
      light: S("Light Supplies", 0, "Draw a card.", [["draw", 1]]),
    },
  };
  // A path inherits its base card's mechanics; paths that say "Charge" keep the base entry.
  // Unit paths keep the base rw (deploy/death/turn) unless they replace it; merge here.
  for (const [base, paths] of Object.entries(PATHS)) {
    const b = C[base];
    if (!b) continue;
    for (const [key, p] of Object.entries(paths)) {
      if (b.type === "unit") {
        // a path keeps the base card's hooks unless it defines its own for that hook
        p.rw = p.rwReplace ? { ...(p.rw || {}) } : { ...(b.rw || {}), ...(p.rw || {}) };
      }
      if (p.effect === "rwSpell") {
        p.target = p.target || null;
      }
      p.art = CARD_ART[base] || EMBEDDED_ASSETS[b.img];
      p.lore = CARD_LORE[base] || "";
      (cardUpgradePaths[base] ??= {})[key] = p;
      registerTrainedCard(base, key);
    }
  }
  // Recruit summoned twice by Muster Captain is handled by the base "recruit" ability plus one rw summon.

  // 0-cost cards with upgrade paths can be trained too.
  const priorCanTrain = canTrainCard;
  canTrainCard = function (id) {
    if (priorCanTrain(id)) return true;
    const c = C[id];
    return !!c && id === baseCardId(id) && id !== "mara_vesk" && hasUpgradePaths(id);
  };
  for (const id of R?.deck || []) if (id !== baseCardId(id) && !C[id]) registerTrainedCard(baseCardId(id), id.split(":")[2]);

  /* ── 4. Captains ── */
  const CAPTAINS = {
    3: {
      passive: "Blood Rites: Your damaging rituals deal +1 damage. The first one each turn deals +2 instead.",
      active: "Blood Rite: Lose 3 health. Deal 3 damage to all enemies, boosted by Blood Rites (2 energy, once per battle).",
    },
    4: {
      passive: "Martyrdom: The first time an ally dies or is sacrificed each turn, your other allies gain +1 Attack.",
      active: "Last Offering: Sacrifice a chosen ally. Gain 2 energy and draw 2 cards (2 energy, once per battle).",
      pick: "ally",
    },
    5: {
      passive: "Rot: The first time an enemy unit takes damage each turn, it loses 1 Attack (to a minimum of 1).",
      active: "Withering Word: Choose an enemy unit. It loses 2 Attack and takes 2 damage (2 energy, once per battle).",
      pick: "foe",
    },
    6: {
      passive: "Iron Discipline: At the start of your turn, each Veteran gains 1 Armor.",
      active: "Brace: Choose an ally. It gains 4 Armor and Guard (2 energy, once per battle).",
      pick: "ally",
    },
    7: {
      passive: "Lone Blades: Allies with no adjacent ally have +1 Attack and gain 1 Armor at the start of your turn.",
      active: "Challenge: Choose an ally with no adjacent ally. Ready it and give it +2 Attack this turn (2 energy, once per battle).",
      pick: "lone",
    },
    8: {
      passive: "Refuse to Die: Wounded allies have +1 Attack. Once per turn, the first ally that would die survives with 1 health instead (not when sacrificed).",
      active: "Endure: Heal every ally for 3 (2 energy, once per battle).",
    },
    9: {
      passive: "Pack Tactics: Your Wolves have +1 Attack while you control another Wolf.",
      active: "Howl: Summon a Young March Wolf, then give all Wolves +1 Attack this turn (2 energy, once per battle).",
    },
    10: {
      passive: "Den Keeper: At the start of your turn, heal each Beast for 2.",
      active: "Tend: Choose a Beast. Fully heal it and give it 3 Armor (2 energy, once per battle).",
      pick: "beast",
    },
    11: {
      passive: "Call of the Wild: The first Beast you deploy each turn gains Charge and +1 Attack this turn.",
      active: "Stampede: Ready all Beasts and give them +1 Attack this turn (2 energy, once per battle).",
    },
  };
  for (const [k, v] of Object.entries(CAPTAINS)) CO[Math.floor(k / 3)].caps[k % 3][1] = v.passive + " Active: " + v.active;
  window.tsCaptainRework = CAPTAINS;
  const isCap = (k) => capIndex() === k;

  /* passive: attack modifiers */
  const priorAttack = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let n = priorAttack(u, foe);
    if (foe || !u || !B || !B.allies.includes(u)) return n;
    const rw = rwOf(u);
    if (rw.isolated && isolated(u)) n += rw.isolated;
    if (rw.wounded && u.hp < u.max) n += rw.wounded;
    if (rw.perArmor) n += Math.floor((u.armor || 0) / rw.perArmor);
    if (rw.withBeast && live().some((x) => x !== u && isBeast(x))) n += rw.withBeast;
    if (isWolf(u)) n += live().filter((x) => x !== u && rwOf(x).wolfAura).reduce((s, x) => s + rwOf(x).wolfAura, 0);
    if (isCap(7) && isolated(u)) n++;
    if (isCap(8) && u.hp < u.max) n++;
    if (isCap(9) && isWolf(u) && live().some((x) => x !== u && isWolf(x))) n++;
    return n;
  };

  /* deploy hooks */
  const priorSummon = summon;
  summon = function (id) {
    if (!B) return priorSummon.apply(this, arguments);
    const before = new Set(B.allies);
    const ok = priorSummon.apply(this, arguments);
    const u = B.allies.find((x) => !before.has(x));
    if (!ok || !u) return ok;
    if (card(u).hunt) u.hunt = true;
    const rw = rwOf(u);
    if (rw.deploy) run(rw.deploy, { self: u });
    if (isCap(11) && isBeast(u) && B.rwWildTurn !== B.turn) {
      B.rwWildTurn = B.turn;
      u.ready = true;
      tempAtk(u, 1);
      addLog("Call of the Wild: " + C[u.id].name + " charges in.");
    }
    return ok;
  };

  /* targeted damage hooks: vs wounded, kill-ready */
  const priorHit = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const rw = rwOf(attacker);
    if (rw.vsWounded && enemy && enemy.hp < enemy.max) amount += rw.vsWounded;
    const oldHp = enemy?.hp;
    const r = priorHit.call(this, attacker, enemy, amount);
    if (rw.killReady && oldHp > 0 && enemy.hp <= 0 && attacker.rwKillTurn !== B.turn) {
      attacker.rwKillTurn = B.turn;
      attacker.rwReadyPending = true;
    }
    return r;
  };

  /* Herald: rot */
  const priorDamage = tsDamageUnit;
  const damageWrap = function (u, n) {
    const r = priorDamage.apply(this, arguments);
    if (isCap(5) && u && n > 0 && B.foes.includes(u) && u.hp > 0 && u.rwRotTurn !== B.turn) {
      u.rwRotTurn = B.turn;
      if (u.atk > 1) u.atk--;
    }
    return r;
  };
  tsDamageUnit = damageWrap;
  window.tsDamageUnit = damageWrap;

  /* death hooks + Undying + Martyr */
  let cleaning = 0;
  const priorCleanup = cleanup;
  cleanup = function () {
    if (!B) return priorCleanup.apply(this, arguments);
    if (isCap(8) && B.rwUndyingTurn !== B.turn) {
      const u = B.allies.find((x) => x.hp <= 0 && !x.sacrificed && !x.rwDeathDone);
      if (u) {
        B.rwUndyingTurn = B.turn;
        u.hp = 1;
        addLog("Refuse to Die: " + C[u.id].name + " stays standing.");
      }
    }
    const dying = B.allies.filter((x) => x.hp <= 0 && !x.rwDeathDone);
    dying.forEach((x) => (x.rwDeathDone = true));
    const r = priorCleanup.apply(this, arguments);
    if (!B) return r;
    for (const u of B.allies) if (u.rwReadyPending) {
      u.rwReadyPending = false;
      if (u.hp > 0) u.ready = true;
    }
    if (!dying.length || cleaning > 3) return r;
    cleaning++;
    try {
      for (const u of dying) {
        const rw = rwOf(u);
        if (rw.death) run(rw.death, { self: u });
      }
      if (isCap(4) && B.rwMartyrTurn !== B.turn) {
        B.rwMartyrTurn = B.turn;
        live().forEach((x) => grow(x, 1));
        addLog("Martyrdom: your company gains +1 Attack.");
      }
      if (B.foes.some((f) => f.hp <= 0) || B.allies.some((a) => a.hp <= 0)) cleanup();
    } finally {
      cleaning--;
    }
    return r;
  };

  /* start of turn */
  const priorNewTurn = newTurn;
  newTurn = function () {
    const r = priorNewTurn.apply(this, arguments);
    if (!B) return r;
    for (const u of [...live()]) {
      const rw = rwOf(u);
      if (rw.turn)
        for (const op of rw.turn) {
          if (op[0] === "growSelf") grow(u, 1, 1);
          else run([op], { self: u });
        }
    }
    if (isCap(3)) B.ritualBonus = 2;
    if (isCap(6)) live().filter(filters.veteran).forEach((u) => armor(u, 1));
    if (isCap(7)) live().filter(isolated).forEach((u) => armor(u, 1));
    if (isCap(10)) live().filter(isBeast).forEach((u) => heal(u, 2));
    renderBattle();
    return r;
  };
  const priorAfterRitual = afterRitual;
  afterRitual = function () {
    const r = priorAfterRitual.apply(this, arguments);
    if (B && isCap(3) && !(Number(B.ritualBonus) > 0)) B.ritualBonus = 1;
    return r;
  };

  /* "this turn" attack ends with the turn */
  const clearTemp = () => {
    for (const u of B?.allies || []) if (u.rwTemp) {
      u.atk -= u.rwTemp;
      u.rwTemp = 0;
    }
  };
  const priorEnd = window.endTurn;
  window.endTurn = function () {
    if (B) {
      delete B.rwCapPick;
      clearTemp();
    }
    return priorEnd.apply(this, arguments);
  };

  /* rwSpell: playing, targeting */
  const needsMet = (c) => {
    if (c.needs === "handler" && !live().some((u) => C[u.id]?.handler))
      return toast("A living handler is needed. Cycle cards, or use Tracking or Handler’s Whistle to find one."), false;
    if ((c.needs === "ally" || c.target === "ally") && !live().length) return toast("Deploy an ally first."), false;
    if (c.target === "beast" && !live().some(isBeast)) return toast("Deploy a beast first."), false;
    if (c.target === "foeUnit" && !liveFoes().length) return toast("You need an enemy unit."), false;
    if ((c.rw?.ops || []).some((o) => o[0] === "summon" || o[0] === "summonEach" || o[0] === "summonBuffed") && B.allies.length >= 6)
      return toast("Your battlefield is full. Use Withdraw below a unit to make space."), false;
    return true;
  };
  const priorIsAlly = isAllyEffect;
  isAllyEffect = function (c) {
    return c?.effect === "rwSpell" ? c.target === "ally" || c.target === "beast" : priorIsAlly(c);
  };
  const priorIsEnemy = isEnemyEffect;
  isEnemyEffect = function (c) {
    return c?.effect === "rwSpell" ? c.target === "enemy" || c.target === "foeUnit" : priorIsEnemy(c);
  };
  function resolveSpell(handIndex, target) {
    const c = C[B.hand[handIndex]];
    spend(handIndex);
    targeting = null;
    const ctx = { target, fallbackDraw: c.fallbackDraw };
    if (c.damaging) ctx.bonus = ritualBonus();
    // summons from rituals use the game's own "choose a field" placement
    const place = [],
      rest = [];
    for (const op of c.rw.ops) {
      if (op[0] === "summon") {
        for (let n = 0; n < (op[2] || 1); n++) place.push(op[1]);
      } else if (op[0] === "summonEach") {
        place.push(...op[1]);
      } else if (op[0] === "deployFromPiles") {
        for (let n = 0; n < op[1]; n++) {
          const id = takeFromPiles((x) => !!x.beast);
          if (id) place.push(id);
        }
      } else if (op[0] === "returnUnits") {
        for (let n = 0; n < op[1]; n++) {
          const j = B.discard.findLastIndex((id) => C[id]?.type === "unit");
          if (j >= 0) place.push(B.discard.splice(j, 1)[0]);
        }
      } else rest.push(op);
    }
    if (place.length && window.tsOpenPlacement) {
      const room = 6 - B.allies.length;
      const extra = place.splice(Math.max(0, room));
      const fromPiles = c.rw.ops.some((o) => o[0] === "deployFromPiles" || o[0] === "returnUnits");
      if (fromPiles) B.discard.push(...extra);
      run(rest, ctx);
      cleanup();
      return window.tsOpenPlacement(place, c.name);
    }
    run(c.rw.ops, ctx);
    addLog("Played " + c.name);
    afterRitual();
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  const priorPlay = play;
  play = function (i) {
    const c = C[B?.hand?.[i]];
    if (!B || !c || c.effect !== "rwSpell") return priorPlay.apply(this, arguments);
    delete B.rwCapPick;
    if (battleCardCost(B.hand[i]) > B.energy) return toast("Not enough energy.");
    if (!needsMet(c)) return;
    if (c.target) {
      targeting = targeting?.i === i ? null : { i };
      attack = null;
      tsDeployChoice = null;
      return renderBattle();
    }
    resolveSpell(i, null);
  };

  /* captain actives */
  const priorPower = window.tsCaptainPower;
  window.tsCaptainPower = function () {
    const k = capIndex();
    if (!CAPTAINS[k]) return priorPower.apply(this, arguments);
    if (B.rwCapPick) {
      delete B.rwCapPick;
      return renderBattle();
    }
    if (B.tsCaptainUsed || B.energy < 2) return;
    const def = CAPTAINS[k];
    if (def.pick) {
      const any =
        def.pick === "foe" ? liveFoes().length : def.pick === "beast" ? live().some(isBeast) : def.pick === "lone" ? live().some(isolated) : live().length;
      if (!any)
        return toast(def.pick === "foe" ? "There is no enemy unit to target." : def.pick === "beast" ? "Deploy a beast first." : def.pick === "lone" ? "No ally stands alone." : "Deploy an ally first.");
      B.rwCapPick = def.pick;
      targeting = null;
      attack = null;
      tsDeployChoice = null;
      return renderBattle();
    }
    B.energy -= 2;
    B.tsCaptainUsed = true;
    if (k === 3) {
      loseHp(3);
      harmAll(3 + ritualBonus());
      if (Number(B.ritualBonus) === 0) B.ritualBonus = 1;
    }
    if (k === 8) live().forEach((u) => heal(u, 3));
    if (k === 9) {
      if (B.allies.length < 6) summon("pup");
      live().filter(isWolf).forEach((u) => tempAtk(u, 1));
    }
    if (k === 11) live().filter(isBeast).forEach((u) => {
      u.ready = true;
      tempAtk(u, 1);
    });
    addLog("Captain ability: " + def.active.split(":")[0] + ".");
    cleanup();
    if (!checkEnd()) renderBattle();
  };
  function finishPick(u) {
    const k = capIndex();
    delete B.rwCapPick;
    B.energy -= 2;
    B.tsCaptainUsed = true;
    if (k === 4) {
      sacrifice(u);
      B.energy += 2; // Last Offering: "Gain 2 energy"
      draw(2);
    }
    if (k === 5) {
      u.atk = Math.max(0, u.atk - 2);
      tsDamageUnit(u, 2);
    }
    if (k === 6) {
      armor(u, 4);
      u.guard = true;
    }
    if (k === 7) {
      u.ready = true;
      tempAtk(u, 2);
    }
    if (k === 10) {
      heal(u, 999);
      armor(u, 3);
    }
    addLog("Captain ability: " + CAPTAINS[k].active.split(":")[0] + ".");
    cleanup();
    if (!checkEnd()) renderBattle();
  }

  const priorAlly = allyTarget;
  allyTarget = function (i) {
    const u = B?.allies?.[i];
    if (B && B.rwCapPick && u && u.hp > 0) {
      const p = B.rwCapPick;
      if (p === "foe") return toast("Choose an enemy unit.");
      if (p === "beast" && !isBeast(u)) return toast("Choose a beast.");
      if (p === "lone" && !isolated(u)) return toast("Choose an ally with no adjacent ally.");
      return finishPick(u);
    }
    const c = targeting ? C[B?.hand?.[targeting.i]] : null;
    if (c?.effect === "rwSpell" && u) {
      if (c.target === "enemy" || c.target === "foeUnit") return toast("Choose an enemy.");
      if (c.target === "beast" && !isBeast(u)) return toast("Choose a beast.");
      if (u.hp <= 0) return;
      return resolveSpell(targeting.i, u);
    }
    return priorAlly.apply(this, arguments);
  };
  const priorEnemy = window.enemyTarget;
  window.enemyTarget = function (i) {
    if (B && B.rwCapPick) {
      if (B.rwCapPick !== "foe") return toast("Choose an allied unit.");
      const f = B.foes[i];
      if (!f || f.hp <= 0) return toast("Choose an enemy unit.");
      return finishPick(f);
    }
    const c = B && targeting ? C[B.hand[targeting.i]] : null;
    if (c?.effect === "rwSpell") {
      if (c.target === "ally" || c.target === "beast") return toast("Choose an allied unit.");
      if (i < 0) {
        if (c.target === "foeUnit") return toast("Choose an enemy unit.");
        return resolveSpell(targeting.i, "commander");
      }
      if (!B.foes[i] || B.foes[i].hp <= 0) return;
      return resolveSpell(targeting.i, B.foes[i]);
    }
    return priorEnemy.apply(this, arguments);
  };
  const priorPlayClear = play;
  play = function (i) {
    if (B && C[B.hand?.[i]]?.effect !== "rwSpell") delete B.rwCapPick;
    return priorPlayClear.apply(this, arguments);
  };

  /* battle panel text and targeting hint */
  const priorRender = renderBattle;
  renderBattle = function () {
    const r = priorRender.apply(this, arguments);
    const k = capIndex();
    const def = CAPTAINS[k];
    if (!def) return r;
    const btn = document.querySelector('.battle .ts-cap-panel button[onclick*="tsCaptainPower"]');
    if (btn && B.rwCapPick) {
      btn.textContent = "Cancel";
      btn.disabled = false;
      const note = document.createElement("span");
      note.className = "ts-recruit-rally-note";
      note.textContent =
        B.rwCapPick === "foe" ? "Choose an enemy unit." : B.rwCapPick === "beast" ? "Choose a beast." : B.rwCapPick === "lone" ? "Choose an ally with no adjacent ally." : "Choose an allied unit.";
      btn.after(note);
    }
    return r;
  };
})();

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
    return { cls: "", text: "Hits " + (C[t.id]?.name || "a unit") + " for " + dmg + extra };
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
    const danger = (spans.find((s) => /^Next danger:/i.test(s)) || "").replace(/^Next danger:\s*/i, "");
    const act = typeof R !== "undefined" && R && typeof ACTS !== "undefined" && ACTS[R.act] ? ACTS[R.act].name : "";
    const kind = typeof R !== "undefined" && R && R.active ? R.active.type : "";
    const phaseIx = B.tsBoss ? Number(B.tsBoss.phase) || 0 : -1;
    const mid = put(sec, "tsx-mid", () => el("div", "tsx-mid"));
    setHTML(
      mid,
      `<small>${esc(act)}${act ? " · " : ""}Turn ${esc(B.turn)}${kind === "boss" ? " · Boss" : kind === "elite" ? " · Elite" : ""}${typeof R !== "undefined" && R ? " · " + esc(R.gold) + " gold" : ""}</small>` +
        `<strong>versus</strong>` +
        (phaseIx >= 0 ? `<span class="tsx-pips">${[0, 1, 2].map((i) => `<i class="${i <= phaseIx ? "on" : ""}"></i>`).join("")}</span>` : "") +
        (phaseName ? `<span class="tsx-phase">${esc(phaseName)}</span>` : "") +
        (danger ? `<span class="tsx-danger">${esc(danger)}</span>` : ""),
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
        c.style.setProperty("--kz", Math.round(Math.abs(i - (n - 1) / 2)));
      }
    });

    // ── cards whose rules still do not fit get a slightly smaller font
    cards.forEach((c) => {
      const card = c.querySelector(".card"), info = card && card.querySelector(".ts-card-info");
      if (!info || card.classList.contains("tsx-dense")) return;
      if (info.scrollHeight > info.clientHeight + 2) card.classList.add("tsx-dense");
    });

    // ── hand size: shrink the fan to fit narrow or short windows
    const handBox = sec.querySelector(":scope > .hand");
    if (handBox && window.innerWidth > 900 && n) {
      const need = n * 104 + 70;
      const hz = Math.max(0.6, Math.min(1.25, handBox.clientWidth / need, window.innerHeight / 960)).toFixed(3);
      if (sec.style.getPropertyValue("--tsx-hand-zoom") !== hz) sec.style.setProperty("--tsx-hand-zoom", hz);
    }

    // ── unit size: scale cards to the height the board rows actually have
    const slot = sec.querySelector(".formation-slot");
    if (slot && window.innerWidth > 900) {
      const z = Math.max(0.55, Math.min(1.25, (slot.clientHeight - 6) / 256, (slot.clientWidth - 4) / 152)).toFixed(3);
      if (sec.style.getPropertyValue("--tsx-unit-zoom") !== z) sec.style.setProperty("--tsx-unit-zoom", z);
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
    if (open && !drawer) {
      drawer = el("div", "tsx-drawer");
      document.body.appendChild(drawer);
    }
    if (drawer) {
      if (!open) drawer.remove();
      else setHTML(drawer, `<h3>${open === "log" ? "Battle log" : "Menu"}</h3>`);
    }
  }

  function clear() {
    // Leaving battle: remove the battle-only pieces that live outside the board.
    document.querySelectorAll("body > .tsx-tabs, body > .tsx-drawer").forEach((e) => e.remove());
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
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open) {
      open = null;
      schedule();
    }
  });
  const app = document.getElementById("app");
  if (app) new MutationObserver(schedule).observe(app, { childList: true, subtree: true });
  schedule();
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
   ts-ui-woodcut-v1 block at the end of css/styles.css (classes tsu-). */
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

  function mainMenu() {
    const box = document.querySelector(".main-menu .menu-buttons");
    if (!box) return;
    const art = box.closest("article");
    const sec = box.closest(".main-menu");
    if (sec && !sec.querySelector(":scope > .tsu-frame")) {
      const fr = document.createElement("i");
      fr.className = "tsu-frame";
      fr.setAttribute("aria-hidden", "true");
      sec.appendChild(fr);
    }
    if (art && !art.dataset.tsu) {
      art.dataset.tsu = "1";
      const small = art.querySelector(":scope > small");
      if (small) small.textContent = "A dark fantasy mercenary chronicle";
      const h1 = art.querySelector("h1");
      if (h1) {
        h1.innerHTML = "<span>Tales of</span><span>Tsaragor</span>";
        const rule = document.createElement("div");
        rule.className = "tsu-rule";
        rule.setAttribute("aria-hidden", "true");
        rule.innerHTML = "<i></i>" + ICON.diamond + "<i></i>";
        h1.after(rule);
      }
      const cap = art.querySelector(".menu-caption");
      if (cap) cap.textContent = cap.innerHTML.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      const foot = art.querySelector(".menu-foot");
      if (foot) foot.textContent = "Four companies · twelve captains · three acts";
    }
    const r = run();
    const label = (b) => {
      const fn = (b.getAttribute("onclick") || "").replace(/\(.*$/, "");
      if (fn === "resume") return ["Continue the contract", r ? CO[r.company].name + " · Act " + ROMAN[r.act] + ", " + ACTS[r.act].name + " · " + r.hp + " health" : ""];
      if (fn === "newGame") return ["New contract", r ? "replaces your run" : "choose a company"];
      if (fn === "codex") return ["Codex", ""];
      if (fn === "options") return ["Options", ""];
      if (fn === "history") return ["Chronicles of the Fallen", ""];
      if (fn === "endGame") return ["Leave the road", ""];
      if (b.classList.contains("ts-profile-menu-button")) return ["Profile", ""];
      return [b.textContent.replace(/\s*[IVX]+\s*→\s*$/, "").replace(/→/g, "").trim(), ""];
    };
    [...box.querySelectorAll(":scope > button")].forEach((b, i) => {
      if (!b.dataset.tsu) {
        const [name, hint] = label(b);
        b.dataset.tsu = "1";
        b.classList.add("tsu-item");
        b.innerHTML = '<span class="tsu-num"></span><span class="tsu-nm-wrap"><span class="tsu-nm">' + esc(name) + "</span>" + (hint ? '<span class="tsu-hint">' + esc(hint) + "</span>" : "") + "</span>";
      }
      const num = b.querySelector(".tsu-num");
      const want = i === 0 ? '<span class="tsu-seal">' + ROMAN[i] + "</span>" : ROMAN[i] || "";
      if (num && num.innerHTML !== want) num.innerHTML = want;
      b.classList.toggle("tsu-first", i === 0);
    });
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
      mainMenu();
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
})();
/* ── end ts-ui-woodcut-v1 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-bosses-v2 — the Iron Castellan rework and three bosses each for
   Acts II and III, in the vein of the Matriarch and the Abbess
   ════════════════════════════════════════════════════════════════════
   Every boss has three named phases (by health), one signature mechanic
   on a visible countdown, a counterplay, and a final phase in which the
   boss takes the field as a legendary unit; while that unit stands the
   boss cannot fall below 1 health. After the win you claim one of four
   signature cards (they also fight for the boss in its waves).
   Act I bosses stay in ts-boss-rework-act-one-v1; this section adds the
   Castellan's mechanics there and runs Acts II and III itself, sharing the
   Act I reward flow (tsBossActOneDefinitions, tsClaimBossCard).
   State lives on B.tsBoss; nothing here runs outside a boss battle. */
(function () {
  const ROMAN = ["I", "II", "III"];
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || (typeof EMBEDDED_ASSETS !== "undefined" && EMBEDDED_ASSETS[k]))) || "";
  const legendary = (id) => Object.assign(C[id], { rarity: "legendary", rare: true, uncommon: false, eventOnly: true });
  function bossCard(id, name, cost, atk, hp, artKey, role, extra, lore) {
    troop(id, name, cost, atk, hp, "soldier", role, extra);
    legendary(id);
    CARD_ART[id] = art(artKey) || art("soldier");
    if (lore) CARD_LORE[id] = lore;
  }
  function bossTactic(id, name, cost, text, artKey, extra, lore) {
    spell(id, name, cost, text, "rwSpell", "rites", extra);
    legendary(id);
    CARD_ART[id] = art(artKey) || art("rites");
    if (lore) CARD_LORE[id] = lore;
  }
  function bossUnit(id, name, atk, hp, artSrc, extra, lore) {
    troop(id, name, 6, atk, hp, "soldier", "commander", { enemy: true, ...extra });
    legendary(id);
    CARD_ART[id] = artSrc;
    if (lore) CARD_LORE[id] = lore;
  }

  /* ── cards ─────────────────────────────────────────────────────────── */
  // Act I · the Iron Castellan takes the field
  bossUnit("ts_castellan_unit", "The Iron Castellan", 4, 18, "assets/3d21a1c87f71.jpg",
    { guard: true, text: "Guard. Enters with 6 Armor. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He has held the gate for nineteen winters. He means to hold it for one more.");

  // Act II · the Oath Collector
  bossCard("ts_col_scribe", "Ledger Scribe", 2, 1, 5, "surgeon", "support",
    { text: "Death or sacrifice: draw 2 cards.", rw: { death: [["draw", 2]] } },
    "Every name in the ledger was written in the same patient hand.");
  bossCard("ts_col_enforcer", "Sworn Enforcer", 3, 4, 5, "shieldwall", "infantry",
    { guard: true, text: "Guard. Deploy: gain 3 Armor.", rw: { deploy: [["armorSelf", 3]] } },
    "He swore an oath to collect. He has never once been asked to forgive.");
  bossCard("ts_col_hound", "Debt Hound", 2, 3, 3, "warhound", "beast",
    { beast: true, entry: "ready", text: "Charge." },
    "It knows the smell of an unpaid promise.");
  bossTactic("ts_col_call", "Call in the Debt", 2, "Deal 5 damage to an enemy. Heal your captain for the damage dealt.", "drain",
    { target: "enemy", damaging: true, rw: { ops: [["hitTarget", 5], ["healDealt"]] } },
    "Interest compounds. So does resentment.");
  bossUnit("ts_collector_unit", "The Oath Collector", 4, 20, "assets/6838cf8008b2.webp",
    { text: "Foreclose: units he kills join his side. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He has come for what remains of every oath your company ever broke.");

  // Act II · the Ash Marshal
  bossCard("ts_mar_bearer", "Torn Standard-Bearer", 3, 1, 6, "bannerman", "support",
    { enemyAura: true, text: "Deploy: give your other units +1 Attack. (For the Marshal: his other units deal +1 damage.)", rw: { deploy: [["atkAllies", 1]] } },
    "The banner is mostly holes now. They still follow it.");
  bossCard("ts_mar_lancer", "Ashen Lancer", 3, 4, 3, "marauder", "cavalry",
    { entry: "ready", text: "Charge." },
    "He rode out with the Marshal in the first retreat, and never stopped riding.");
  bossCard("ts_mar_marksman", "Oathless Marksman", 2, 3, 2, "asharcher", "archer",
    { text: "Deploy: deal 1 damage to all enemy units. (For the Marshal: strengthens his Volley.)", rw: { deploy: [["hitFoes", 1]] } },
    "Paid by the arrow, and never short of arrows.");
  bossTactic("ts_mar_raise", "Raise the Broken Standard", 2, "Give your units +1 Attack and 2 Armor.", "laststand",
    { target: "none", rw: { ops: [["atkAllies", 1], ["armorAllies", 2]] } },
    "A torn flag is still a flag.");
  bossUnit("ts_marshal_unit", "The Ash Marshal", 5, 18, art("ashen_sergeant") || art("bannerman"),
    { text: "Last Charge: attacks twice each enemy turn. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He lost a war, a king and an army. He has not yet lost his nerve.");

  // Act II · the Pitchmaster
  bossCard("ts_pit_sapper", "Pitch Sapper", 2, 2, 3, "sapper", "infantry",
    { text: "Deploy: deal 2 damage to the enemy captain.", rw: { deploy: [["hitCommander", 2]] } },
    "Smells of tar, sulphur and very old burns.");
  bossCard("ts_pit_arbalist", "Siege Arbalist", 3, 3, 4, "arbalest", "archer",
    { text: "At the start of your turn, deal 1 damage to all enemy units.", rw: { turn: [["hitFoes", 1]] } },
    "Crank, load, wait. The waiting is the part they teach.");
  bossCard("ts_pit_mantlet", "Mantlet Bearer", 2, 1, 6, "shieldwall", "infantry",
    { guard: true, text: "Guard. Deploy: adjacent allies gain 2 Armor.", rw: { deploy: [["armorAdj", 2]] } },
    "A wall of oak and wet hides, carried by a man who complains about it.");
  bossTactic("ts_pit_barrage", "Pitch Barrage", 2, "Deal 2 damage to every enemy, including their captain.", "volley",
    { target: "none", damaging: true, rw: { ops: [["hitAll", 2]] } },
    "The sky goes dark, then bright, then very loud.");
  bossUnit("ts_pitch_unit", "The Pitchmaster", 3, 16, art("arbalest"),
    { text: "Marks two fields each enemy turn. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He measures distance in heartbeats and mercy in barrels.");

  // Act III · the Saint Beneath the Bells
  bossCard("ts_sai_ringer", "Bell-Ringer", 3, 2, 4, "choir", "support",
    { text: "At the start of your turn, deal 1 damage to all enemy units. (For the Saint: each Silence hurts your units.)", rw: { turn: [["hitFoes", 1]] } },
    "The rope wore through his palms years ago. He still pulls.");
  bossCard("ts_sai_choir", "Choir of Ash", 2, 1, 4, "choir", "support",
    { choir: true, text: "At the start of your turn, heal your captain for 2. (For the Saint: heals him 2 each enemy turn.)", rw: { turn: [["healCaptain", 2]] } },
    "They sing the hymn the bells forgot.");
  bossCard("ts_sai_penitent", "Bellbound Penitent", 3, 3, 7, "penitent", "infantry",
    { guard: true, text: "Guard." },
    "Chained to the bell-frame by choice. Unchained by none.");
  bossTactic("ts_sai_toll", "The Last Toll", 2, "All enemy units lose 1 Attack. Deal 2 damage to every enemy, including their captain.", "blight",
    { target: "none", damaging: true, rw: { ops: [["weakenFoes", 1], ["hitAll", 2]] } },
    "After the last toll, nothing in the abbey moved for a year.");
  bossUnit("ts_saint_unit", "The Saint Beneath the Bells", 5, 22, "assets/679a579b9726.webp",
    { text: "Hymn of Ending: at the start of each enemy turn, all your units take 1 damage. Unbreakable: while it stands, the boss cannot fall below 1 health." },
    "The bells are broken. What waited beneath them has finished waiting.");

  // Act III · the Reliquary Warden
  bossCard("ts_rel_acolyte", "Bone Acolyte", 1, 1, 3, "hollow_novice", "follower",
    { text: "Death or sacrifice: draw a card.", rw: { death: [["draw", 1]] } },
    "He sorts the bones by size, then by sin.");
  bossCard("ts_rel_guard", "Reliquary Guard", 3, 2, 7, "abomination", "infantry",
    { guard: true, text: "Guard. Deploy: gain 3 Armor.", rw: { deploy: [["armorSelf", 3]] } },
    "Armour stitched from the reliquaries of eleven saints.");
  bossCard("ts_rel_knight", "Hollow Knight", 4, 5, 6, "silent_executioner", "infantry",
    { text: "Deals +2 damage to wounded enemy units.", rw: { vsWounded: 2 } },
    "Empty beneath the helm. Full of purpose.");
  bossTactic("ts_rel_claim", "Claim the Relics", 1, "Give an ally +2 Attack and +2 Health.", "bastion",
    { target: "ally", rw: { ops: [["growTarget", 2, 2]] } },
    "Holy bones make poor weapons and excellent luck.");
  bossUnit("ts_warden_unit", "The Reliquary Warden", 5, 20, art("reliquary_keeper"),
    { guard: true, text: "Guard. Bone Ward: takes 1 less damage for each Relic on the field. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He keeps the dead in order. He has a place in mind for you.");

  // Act III · the Silent Abbot
  bossCard("ts_abt_brother", "Silent Brother", 2, 2, 5, "confessor", "support",
    { text: "Deploy: all enemy units lose 1 Attack.", rw: { deploy: [["weakenFoes", 1]] } },
    "He took the vow at nine. He has not missed a word since.");
  bossCard("ts_abt_vowkeeper", "Vowkeeper", 3, 3, 6, "penitent", "infantry",
    { guard: true, text: "Guard." },
    "Whoever speaks in the cloister answers to him.");
  bossCard("ts_abt_herald", "Tongueless Herald", 1, 2, 2, "shade", "follower",
    { text: "Death or sacrifice: all enemy units lose 1 Attack.", rw: { death: [["weakenFoes", 1]] } },
    "It still carries the message. It simply cannot deliver it.");
  bossTactic("ts_abt_vow", "Vow of Silence", 1, "An enemy unit loses 3 Attack.", "ts_cap_17",
    { target: "foeUnit", rw: { ops: [["weakenTarget", 3]] } },
    "Silence is not the absence of sound. It is a weapon held very still.");
  bossUnit("ts_abbot_unit", "The Silent Abbot", 4, 22, art("confessor"),
    { text: "Silences two of your units each enemy turn. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "His last sermon lasted nine years and contained no words at all.");

  /* ── boss definitions ─────────────────────────────────────────────── */
  const live = (list) => (list || []).filter((u) => u.hp > 0);
  const alive = (id) => live(B?.foes).some((u) => u.id === id);
  const count = (id) => live(B?.foes).filter((u) => u.id === id).length;
  const freeFoeSlot = (pref = [2, 3, 1, 4, 0, 5]) => pref.find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
  const allyAt = (slot) => live(B.allies).find((u) => u.slot === slot);
  const strongest = (n, skip = () => false) =>
    live(B.allies).filter((u) => !skip(u)).sort((a, b) => effectiveAttack(b) - effectiveAttack(a) || b.hp - a.hp).slice(0, n);
  const every = (n) => B.turn % n === 0;
  const inTurns = (n) => {
    const r = n - (B.turn % n || n);
    return r === 0 ? "this enemy turn" : "in " + r + " enemy turn" + (r === 1 ? "" : "s");
  };
  const name = (u) => C[u.cardId || u.id]?.name || "a unit";

  const NEW = [
    {
      id: "collector", act: 2, name: "The Oath Collector", hp: 50, kind: "ts_boss",
      subtitle: "Every Promise Has a Price", unitId: "ts_collector_unit", portrait: "assets/6838cf8008b2.webp",
      rule: "Each of your fallen units is a Debt. Every third enemy turn he collects: 2 health plus 1 per Debt, and 8 gold per Ledger Scribe.",
      cards: ["ts_col_scribe", "ts_col_enforcer", "ts_col_hound", "ts_col_call"],
      phases: ["The Ledger Opens", "Interest Accrues", "Foreclosure"],
      notes: ["His clerks tally every fallen soldier.", "The enforcers come for payment.", "The Collector comes in person."],
      waves: [
        [["ts_col_scribe", "ashpike"], ["ts_col_hound", "bannerman"], ["ts_col_enforcer", "asharcher"]],
        [["ts_col_enforcer", "ts_col_hound"], ["ts_col_scribe", "shieldwall"], ["ts_col_hound", "asharcher"]],
        [["ts_col_hound", "ts_col_enforcer"], ["ts_col_scribe", "ashen_sergeant"], ["ts_col_hound", "warhound"]],
      ],
      pre() {
        const s = B.tsBoss;
        if (!every(3)) return;
        const debts = Math.min(6, s.debts || 0);
        const amount = 2 + debts;
        B.hp -= amount;
        B.enemy = Math.min(B.enemyMax, B.enemy + amount);
        const scribes = count("ts_col_scribe");
        const gold = Math.min(R.gold, scribes * 8);
        R.gold -= gold;
        s.debts = 0;
        addLog("COLLECTION: the Oath Collector takes " + amount + " health" + (debts ? " (" + debts + " Debts)" : "") + (gold ? " and " + gold + " gold" : "") + ".");
        fx(".enemy-commander", "Collection −" + amount);
      },
      danger() { return "Collection " + inTurns(3) + " · Debts " + Math.min(6, B.tsBoss.debts || 0); },
      lines() { return ["Debts: " + (B.tsBoss.debts || 0) + " (each fallen unit adds 1, max 6) · Ledger Scribes: " + count("ts_col_scribe")]; },
    },
    {
      id: "marshal", act: 2, name: "The Ash Marshal", hp: 52, kind: "ts_boss",
      subtitle: "The Banner Still Stands", unitId: "ts_marshal_unit", portrait: art("ashen_sergeant") || art("bannerman"),
      rule: "Every Torn Standard gives his other units +1 damage. Every second enemy turn his marksmen volley your two weakest units.",
      cards: ["ts_mar_bearer", "ts_mar_lancer", "ts_mar_marksman", "ts_mar_raise"],
      phases: ["Form the Line", "The Volley", "The Last Charge"],
      notes: ["Deserters rally beneath torn banners.", "The marksmen find their range.", "The Marshal rides at the head of his men."],
      waves: [
        [["ts_mar_bearer", "ashpike"], ["ts_mar_marksman", "ts_mar_lancer"], ["ashpike", "ts_mar_marksman"]],
        [["ts_mar_lancer", "ts_mar_bearer"], ["ts_mar_marksman", "shieldwall"], ["ts_mar_lancer", "war_drummer"]],
        [["ts_mar_lancer", "ts_mar_marksman"], ["ts_mar_bearer", "ts_mar_lancer"], ["ts_mar_marksman", "ashen_sergeant"]],
      ],
      pre() {
        const marshal = live(B.foes).find((u) => u.id === "ts_marshal_unit");
        if (marshal && marshal.tsArrived !== B.turn) {
          const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(marshal) : null;
          const a = enemyAttack(marshal);
          if (t) {
            const back = effectiveAttack(t);
            hitAllyFromEnemy(marshal, t, a);
            hitEnemyWithDevour(t, marshal, back);
            addLog("LAST CHARGE: the Ash Marshal strikes " + name(t) + " first.");
          } else {
            B.hp -= a;
            addLog("LAST CHARGE: the Ash Marshal strikes your captain for " + a + ".");
          }
          cleanup();
          if (!B) return;
        }
        if (!every(2)) return;
        const bonus = Math.min(2, count("ts_mar_marksman"));
        const targets = live(B.allies).sort((a, b) => a.hp - b.hp || a.slot - b.slot).slice(0, 2);
        targets.forEach((u) => tsDamageUnit(u, 2 + bonus));
        if (targets.length) addLog("VOLLEY: arrows strike " + targets.map(name).join(" and ") + " for " + (2 + bonus) + ".");
        targets.forEach((u) => fx(slotSel(true, u.slot), "Volley −" + (2 + bonus)));
      },
      danger() { return "Volley " + inTurns(2) + " · " + (2 + Math.min(2, count("ts_mar_marksman"))) + " damage to your two weakest"; },
      lines() { return ["Torn Standards: " + count("ts_mar_bearer") + " (each gives his other units +1 damage)"]; },
    },
    {
      id: "pitchmaster", act: 2, name: "The Pitchmaster", hp: 50, kind: "ts_boss",
      subtitle: "Fire from the Hill", unitId: "ts_pitch_unit", portrait: art("arbalest"),
      rule: "Each enemy turn he marks one of your fields; the shot lands next enemy turn (6 damage, 2 to neighbours). Withdraw or keep the field empty.",
      cards: ["ts_pit_sapper", "ts_pit_arbalist", "ts_pit_mantlet", "ts_pit_barrage"],
      phases: ["Ranging Shots", "The Bombardment", "Fire from the Hill"],
      notes: ["Spotters chalk your positions.", "The engines find their rhythm.", "The Pitchmaster lights the barrels himself."],
      waves: [
        [["ts_pit_mantlet", "sapper"], ["ts_pit_arbalist", "ashpike"], ["ts_pit_sapper", "ts_pit_mantlet"]],
        [["ts_pit_arbalist", "ts_pit_sapper"], ["ts_pit_mantlet", "arbalest"], ["ts_pit_sapper", "asharcher"]],
        [["ts_pit_sapper", "ts_pit_arbalist"], ["ts_pit_mantlet", "ts_pit_sapper"], ["arbalest", "ts_pit_arbalist"]],
      ],
      pre() {
        const s = B.tsBoss;
        for (const slot of s.marks || []) {
          const u = allyAt(slot);
          if (u) {
            tsDamageUnit(u, 6);
            addLog("PITCH SHOT lands on field " + (slot + 1) + ": " + name(u) + " takes 6.");
          } else addLog("PITCH SHOT lands on empty field " + (slot + 1) + ".");
          live(B.allies).filter((x) => Math.abs(x.slot - slot) === 1).forEach((x) => tsDamageUnit(x, 2));
          fx(slotSel(true, slot), "Pitch!");
        }
        cleanup();
        if (!B) return;
        const n = alive("ts_pitch_unit") ? 2 : 1;
        const picks = strongest(n).map((u) => u.slot);
        while (picks.length < n) {
          const empty = [2, 3, 1, 4, 0, 5].find((x) => !picks.includes(x));
          if (empty === undefined) break;
          picks.push(empty);
        }
        s.marks = picks;
        addLog("The Pitchmaster marks field" + (picks.length > 1 ? "s " : " ") + picks.map((x) => x + 1).join(" and ") + ".");
      },
      danger() {
        const m = B.tsBoss.marks || [];
        return m.length ? "Shot lands on field " + m.map((x) => x + 1).join(" & ") + " next enemy turn" : "He marks a field this enemy turn";
      },
      lines() { return ["Marked fields glow red on your side. A shot deals 6 to that field and 2 to its neighbours."]; },
    },
    {
      id: "saint", act: 3, name: "The Saint Beneath the Bells", hp: 56, kind: "ts_boss",
      subtitle: "The Bells Remember", unitId: "ts_saint_unit", portrait: "assets/679a579b9726.webp",
      rule: "The bell tolls each enemy turn; every third toll brings Silence (1 less energy next turn) and each Bell-Ringer hits all your units. Choirs heal the Saint.",
      cards: ["ts_sai_ringer", "ts_sai_choir", "ts_sai_penitent", "ts_sai_toll"],
      phases: ["The First Toll", "The Bells Remember", "The Hymn of Ending"],
      notes: ["The choir gathers beneath the broken bells.", "The tolling grows heavier.", "The Saint rises from beneath the bells."],
      waves: [
        [["ts_sai_choir", "penitent"], ["ts_sai_ringer", "choir"], ["ts_sai_penitent", "shade"]],
        [["ts_sai_ringer", "ts_sai_penitent"], ["ts_sai_choir", "wax_martyr"], ["ts_sai_ringer", "penitent"]],
        [["ts_sai_penitent", "ts_sai_ringer"], ["ts_sai_choir", "abomination"], ["ts_sai_ringer", "silent_executioner"]],
      ],
      pre() {
        const s = B.tsBoss;
        if (alive("ts_saint_unit")) {
          live(B.allies).forEach((u) => tsDamageUnit(u, 1));
          addLog("HYMN OF ENDING: all your units take 1 damage.");
          cleanup();
          if (!B) return;
        }
        s.toll = (s.toll || 0) + 1;
        if (s.toll % 3 !== 0) return;
        s.silenceTurn = B.turn + 1;
        const ringers = count("ts_sai_ringer");
        if (ringers) live(B.allies).forEach((u) => tsDamageUnit(u, ringers));
        addLog("THE BELL TOLLS THRICE: Silence falls (1 less energy next turn)" + (ringers ? "; the ringers deal " + ringers + " to all your units" : "") + ".");
        fx(".battle .allied-formation", "Silence");
      },
      danger() {
        const t = (B.tsBoss.toll || 0) % 3;
        return t === 2 ? "Silence this enemy turn (third toll)" : "Toll " + (t + 1) + " of 3 this enemy turn";
      },
      lines() { return ["Bell-Ringers: " + count("ts_sai_ringer") + " · Choirs heal the Saint each enemy turn. Kill them."]; },
    },
    {
      id: "warden", act: 3, name: "The Reliquary Warden", hp: 54, kind: "ts_boss",
      subtitle: "The Dead Are Kept in Order", unitId: "ts_warden_unit", portrait: art("reliquary_keeper"),
      rule: "His fallen soldiers leave Relics. Every third enemy turn he absorbs them: 3 health each, and +1 Attack to his army if two or more. Stand opposite a Relic to claim it (+1/+1).",
      cards: ["ts_rel_acolyte", "ts_rel_guard", "ts_rel_knight", "ts_rel_claim"],
      phases: ["The Ossuary", "The Reliquary Opens", "The Warden Walks"],
      notes: ["The acolytes sort the bones.", "Every death feeds the reliquary.", "The Warden takes the field among his relics."],
      waves: [
        [["ts_rel_acolyte", "reliquary_keeper"], ["ts_rel_guard", "hollow_novice"], ["ts_rel_acolyte", "flesh_stitcher"]],
        [["ts_rel_knight", "ts_rel_acolyte"], ["ts_rel_guard", "reliquary_keeper"], ["ts_rel_acolyte", "ts_rel_knight"]],
        [["ts_rel_knight", "ts_rel_guard"], ["ts_rel_acolyte", "ts_rel_knight"], ["reliquary_keeper", "ts_rel_acolyte"]],
      ],
      pre() {
        const s = B.tsBoss;
        if (!every(3) || !(s.relics || []).length) return;
        const n = s.relics.length;
        B.enemy = Math.min(B.enemyMax, B.enemy + 3 * n);
        if (n >= 2) live(B.foes).forEach((u) => u.atk++);
        addLog("THE RELIQUARY FEEDS: the Warden absorbs " + n + " Relic" + (n > 1 ? "s" : "") + " (+" + 3 * n + " health" + (n >= 2 ? ", his army gains +1 Attack" : "") + ").");
        fx(".enemy-commander", "+" + 3 * n);
        s.relics = [];
      },
      playerTurn() {
        const s = B.tsBoss;
        for (const slot of [...(s.relics || [])]) {
          const u = allyAt(slot);
          if (!u) continue;
          u.atk++;
          u.hp++;
          u.max++;
          s.relics = s.relics.filter((x) => x !== slot);
          addLog(name(u) + " claims the Relic in field " + (slot + 1) + " (+1/+1).");
        }
      },
      danger() { return "Reliquary feeds " + inTurns(3) + " · Relics " + (B.tsBoss.relics || []).length; },
      lines() { return ["Relics mark his fields. Put a unit opposite a Relic: it claims it at your turn start."]; },
    },
    {
      id: "abbot", act: 3, name: "The Silent Abbot", hp: 54, kind: "ts_boss",
      subtitle: "The Vow of Silence", unitId: "ts_abbot_unit", portrait: art("confessor"),
      rule: "Every second enemy turn he Silences your strongest unit: it cannot attack and loses Guard on your next turn.",
      cards: ["ts_abt_brother", "ts_abt_vowkeeper", "ts_abt_herald", "ts_abt_vow"],
      phases: ["Compline", "The Vow", "The Last Sermon"],
      notes: ["The brothers file into the cloister.", "The vow tightens around your company.", "The Abbot himself descends to keep the silence."],
      waves: [
        [["ts_abt_brother", "confessor"], ["ts_abt_herald", "ts_abt_vowkeeper"], ["ts_abt_herald", "choir"]],
        [["ts_abt_vowkeeper", "ts_abt_herald"], ["ts_abt_brother", "confessor"], ["ts_abt_herald", "silent_executioner"]],
        [["ts_abt_vowkeeper", "ts_abt_brother"], ["ts_abt_herald", "confessor"], ["silent_executioner", "ts_abt_herald"]],
      ],
      pre() {
        const final = alive("ts_abbot_unit");
        if (!final && !every(2)) return;
        const picks = strongest(final ? 2 : 1, (u) => u.tsSilenced === B.turn + 1);
        picks.forEach((u) => (u.tsSilenced = B.turn + 1));
        if (picks.length) addLog("VOW OF SILENCE: " + picks.map(name).join(" and ") + (picks.length > 1 ? " are" : " is") + " Silenced next turn.");
        picks.forEach((u) => fx(slotSel(true, u.slot), "Silenced"));
      },
      playerTurn() {
        for (const u of B.allies) {
          u.tsSilencedNow = u.tsSilenced === B.turn;
          if (u.tsSilencedNow) u.ready = false;
        }
      },
      danger() { return alive("ts_abbot_unit") ? "Silences two units this enemy turn" : "Silence " + inTurns(2); },
      lines() { return ["Silenced units cannot attack and lose Guard on your next turn."]; },
    },
  ];
  const castellan = {
    id: "castellan", act: 1, unitId: "ts_castellan_unit", name: "The Iron Castellan",
    rule: "Gate Armor: he gains 2 per Guard on his side each enemy turn and it absorbs damage to him. Every third enemy turn, Boiling Pitch hits your units standing opposite his.",
    pre() {
      const s = B.tsBoss;
      const guards = live(B.foes).filter((u) => unitGuard(u)).length;
      if (guards) {
        s.gate = Math.min(12, (s.gate || 0) + 2 * guards);
        addLog("GATE ARMOR: the Castellan raises his gate (" + s.gate + " armor).");
      }
      if (!every(3)) return;
      const hit = live(B.allies).filter((u) => live(B.foes).some((f) => f.slot === u.slot));
      hit.forEach((u) => tsDamageUnit(u, 3));
      addLog(hit.length ? "BOILING PITCH: " + hit.map(name).join(", ") + " take 3 damage." : "BOILING PITCH splashes on empty ground.");
      hit.forEach((u) => fx(slotSel(true, u.slot), "Pitch −3"));
    },
    danger() { return "Boiling Pitch " + inTurns(3) + " · don't stand opposite his soldiers"; },
    lines() { return ["Gate Armor: " + (B.tsBoss.gate || 0) + " (absorbs damage to him; 2 per Guard each enemy turn)"]; },
  };
  const ALL = Object.fromEntries([...NEW, castellan].map((d) => [d.id, d]));
  const isMine = () => !!(B && B.tsBoss && ALL[B.tsBoss.id] && R?.active?.type === "boss");
  const def = () => (isMine() ? ALL[B.tsBoss.id] : null);
  const actDefs = (act) => NEW.filter((d) => d.act === act);

  // share the Act I definitions list so the reward screens and claims work
  const shared = window.tsBossActOneDefinitions;
  if (Array.isArray(shared)) {
    for (const d of NEW) if (!shared.some((x) => x.id === d.id)) shared.push(d);
    const cast = shared.find((x) => x.id === "castellan");
    if (cast) cast.rule = castellan.rule;
  }
  if (window.tsActOneBossArt) for (const d of NEW) window.tsActOneBossArt[d.id] = d.portrait;

  /* ── little effects ───────────────────────────────────────────────── */
  const slotSel = (allied, slot) => ".battle " + (allied ? ".allied-formation" : ".enemy-formation") + " .formation-slot:nth-child(" + (slot + 1) + ")";
  function fx(selector, text) {
    setTimeout(() => {
      const el = document.querySelector(selector);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const n = document.createElement("div");
      n.className = "tsb-pop";
      n.textContent = text;
      n.style.left = r.left + r.width / 2 + "px";
      n.style.top = r.top + r.height * 0.4 + "px";
      document.body.appendChild(n);
      setTimeout(() => n.remove(), 1700);
    }, 30);
  }

  /* ── phases and the boss taking the field ─────────────────────────── */
  const phaseOf = () => (B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0);
  function phaseCheck(d) {
    const s = B.tsBoss;
    const ph = phaseOf();
    if (d.act !== 1 && s.phase !== ph && ph > (s.phase || 0)) {
      s.phase = ph;
      B.encounter.plan = d.waves[ph].map((w) => w.slice());
      addLog(d.name + ": " + d.phases[ph] + ".");
    }
    if (ph === 2 && !s.entered) {
      s.entered = true;
      if (live(B.foes).length >= 6) {
        const weakest = live(B.foes).sort((a, b) => a.hp - b.hp)[0];
        if (weakest) B.foes.splice(B.foes.indexOf(weakest), 1);
      }
      const u = unit(d.unitId);
      u.slot = freeFoeSlot();
      u.tsArrived = B.turn;
      if (d.id === "castellan") u.armor = 6;
      B.foes.push(u);
      addLog(d.name.toUpperCase() + " TAKES THE FIELD. While " + (d.id === "saint" ? "it stands" : "he stands") + ", the boss cannot fall below 1 health.");
      fx(slotSel(false, u.slot), "Takes the field");
    }
  }

  /* ── Gate Armor, Unbreakable, Debts, Relics ───────────────────────── */
  function sync() {
    if (!isMine()) return;
    const s = B.tsBoss, d = def();
    if (s.gate > 0 && Number.isFinite(s.lastEnemy) && B.enemy < s.lastEnemy) {
      const absorb = Math.min(s.gate, s.lastEnemy - B.enemy);
      B.enemy += absorb;
      s.gate -= absorb;
      if (absorb) addLog("Gate Armor absorbs " + absorb + " damage.");
    }
    if (d.unitId && alive(d.unitId) && B.enemy < 1) B.enemy = 1;
    s.lastEnemy = B.enemy;
  }
  const priorCleanup = window.cleanup;
  window.cleanup = cleanup = function () {
    if (isMine()) {
      const s = B.tsBoss;
      if (s.id === "collector")
        for (const u of B.allies) if (u.hp <= 0 && !u.tsDebt && u.id !== "free_recruit") { u.tsDebt = true; s.debts = Math.min(6, (s.debts || 0) + 1); }
      if (s.id === "warden")
        for (const f of B.foes)
          if (f.hp <= 0 && !f.tsRelic && f.id !== "ts_warden_unit" && Number.isInteger(f.slot)) {
            f.tsRelic = true;
            s.relics = [...new Set([...(s.relics || []), f.slot])];
          }
    }
    const r = priorCleanup.apply(this, arguments);
    sync();
    return r;
  };
  const priorCheck = checkEnd;
  checkEnd = function () {
    sync();
    return priorCheck.apply(this, arguments);
  };
  window.checkEnd = checkEnd;
  const priorDamage = window.tsDamageUnit;
  window.tsDamageUnit = tsDamageUnit = function (u, n) {
    if (u && u.id === "ts_warden_unit" && isMine() && B.tsBoss.id === "warden") n = Math.max(0, n - (B.tsBoss.relics || []).length);
    return priorDamage.call(this, u, n);
  };
  const priorGuard = unitGuard;
  unitGuard = function (u) {
    if (u && u.tsSilencedNow) return false;
    return priorGuard.apply(this, arguments);
  };
  const priorHit = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target, damage) {
    const r = priorHit.apply(this, arguments);
    if (attacker?.id === "ts_collector_unit" && target && target.hp <= 0 && isMine() && target.id !== "free_recruit") {
      const slot = freeFoeSlot();
      if (slot !== undefined && live(B.foes).length < 6) {
        const u = unit(target.cardId || target.id);
        u.slot = slot;
        u.tsForeclosed = true;
        B.foes.push(u);
        addLog("FORECLOSE: " + name(target) + " now fights for the Oath Collector.");
      }
    }
    return r;
  };

  /* ── battle start for Acts II and III ─────────────────────────────── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const act = R?.act;
    const mine = R?.active?.type === "boss" && (act === 1 || act === 2);
    let d = null;
    if (mine) {
      const pool = actDefs(act + 1);
      if (!R.active.tsBossId || !pool.some((x) => x.id === R.active.tsBossId)) R.active.tsBossId = pool[Math.floor(Math.random() * pool.length)].id;
      d = ALL[R.active.tsBossId];
      R.active.encounter = { name: d.name, hp: d.hp, kind: d.kind, rule: d.rule, plan: d.waves[0].map((w) => w.slice()), tsBossId: d.id };
    }
    const ret = priorBegin.apply(this, arguments);
    if (B && R?.active?.type === "boss") {
      if (d) {
        B.tsBoss = { id: d.id, phase: 0, phaseTurn: 0 };
        B.encounter = { ...B.encounter, name: d.name, hp: d.hp, kind: d.kind, rule: d.rule, plan: d.waves[0].map((w) => w.slice()) };
        B.name = d.name;
        B.enemy = d.hp;
        B.enemyMax = d.hp;
      }
      if (B.tsBoss && ALL[B.tsBoss.id]) {
        B.tsBoss.lastEnemy = B.enemy;
        renderBattle();
      }
    }
    return ret;
  };
  const priorIntent = window.intent;
  window.intent = intent = function () {
    const d = def();
    if (!d || d.act === 1) return priorIntent.apply(this, arguments);
    const w = d.waves[B.tsBoss.phase || 0], ix = (B.turn - 1) % w.length;
    return w[ix].filter((id) => C[id]).slice(0, Math.max(0, 6 - B.foes.length));
  };

  /* ── each enemy turn: phase, the boss's mechanic ──────────────────── */
  const blocked = () =>
    !B || targeting || (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) ||
    B.rwCapPick || B.commanderRedeploy || B.tsRecruitRallyPending || (B.archerShots > 0 && B.foes.some((f) => f.hp > 0));
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = function () {
    const d = def();
    if (d && !blocked() && B.tsBoss.preTurn !== B.turn) {
      B.tsBoss.preTurn = B.turn;
      try {
        phaseCheck(d);
        d.pre && d.pre(d);
      } catch (e) {
        console.warn("ts-bosses-v2", e);
      }
      if (!B) return;
      cleanup();
      if (checkEnd()) return;
      renderBattle();
    }
    return priorEnd.apply(this, arguments);
  };
  const priorNewTurn = newTurn;
  newTurn = function () {
    const r = priorNewTurn.apply(this, arguments);
    const d = def();
    if (d) {
      const s = B.tsBoss;
      if (s.silenceTurn === B.turn) {
        B.energy = Math.max(0, B.energy - 1);
        addLog("Silence: you have 1 less energy this turn.");
      }
      try {
        d.playerTurn && d.playerTurn(d);
      } catch (e) {
        console.warn("ts-bosses-v2", e);
      }
      if (!d.playerTurn || d.id !== "abbot") B.allies.forEach((u) => (u.tsSilencedNow = false));
    }
    return r;
  };

  /* ── victory: claim a signature card (Acts II and III) ────────────── */
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const d = def();
    const mineAct = d && d.act !== 1 ? d : null;
    const result = priorVictory.apply(this, arguments);
    if (mineAct && R) {
      R.tsBossReward = { id: mineAct.id, act: R.act, ids: mineAct.cards.slice() };
      if (R.reward) {
        R.reward.ids = mineAct.cards.slice(0, 3);
        R.reward.tsBoss = mineAct.id;
      }
      save();
      if (R.reward) rewards();
      else if (typeof window.tsBossFinalReward === "function") window.tsBossFinalReward();
    }
    return result;
  };

  /* ── the phase banner, marks, relics and silence on the board ─────── */
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    sync();
    const result = priorRender.apply(this, arguments);
    const d = def();
    if (!d) return result;
    const s = B.tsBoss;
    const head = document.querySelector(".battle-head") || document.querySelector("section.battle");
    let box = document.querySelector("#app .ts-boss-phase");
    if (!box && head) {
      box = document.createElement("div");
      box.className = "ts-boss-phase";
      head.appendChild(box);
    }
    if (box) {
      const phases = d.phases || ["The Shieldwall", "The Broken Line", "The Last Stand"];
      const notes = d.notes || ["", "", ""];
      const ph = d.act === 1 ? Number(s.phase) || 0 : s.phase || 0;
      const html =
        "<b>ACT " + ROMAN[d.act - 1] + " BOSS · " + phases[ph] + "</b>" +
        (notes[ph] ? "<span>" + notes[ph] + "</span>" : "") +
        "<span>Next danger: " + d.danger() + "</span>" +
        d.lines().map((l) => "<span>" + l + "</span>").join("") +
        (alive(d.unitId) ? "<span>Unbreakable: defeat " + C[d.unitId].name + " to finish the fight.</span>" : "");
      if (box.innerHTML !== html) box.innerHTML = html;
    }
    const allied = document.querySelectorAll(".battle .allied-formation .formation-slot");
    const enemy = document.querySelectorAll(".battle .enemy-formation .formation-slot");
    allied.forEach((el, i) => {
      const marked = s.id === "pitchmaster" && (s.marks || []).includes(i);
      el.classList.toggle("tsb-marked", marked);
      const u = allyAt(i);
      el.classList.toggle("tsb-silenced", !!(u && (u.tsSilencedNow || u.tsSilenced === B.turn + 1)));
    });
    enemy.forEach((el, i) => el.classList.toggle("tsb-relic", s.id === "warden" && (s.relics || []).includes(i) && !live(B.foes).some((f) => f.slot === i)));
    return result;
  };

  window.tsBossDefinitionsV2 = ALL;
})();
/* ── end ts-bosses-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-boss-art-v2 — art for the Act II and III bosses and their cards
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const CARDS = {
      "ts_abt_brother": "assets/1e3d9de73fe0.webp",
      "ts_abt_herald": "assets/3aa078ee4167.webp",
      "ts_abt_vow": "assets/119848800d91.webp",
      "ts_abt_vowkeeper": "assets/9b483796c937.webp",
      "ts_col_call": "assets/abcd88359098.webp",
      "ts_col_enforcer": "assets/ea9ac8a17c02.webp",
      "ts_col_hound": "assets/0e0fcc469e9a.webp",
      "ts_col_scribe": "assets/b22a976e3708.webp",
      "ts_mar_bearer": "assets/d36377d0c038.webp",
      "ts_mar_lancer": "assets/fca22ed40854.webp",
      "ts_mar_marksman": "assets/0317fa335d8d.webp",
      "ts_mar_raise": "assets/d5db0e286acb.webp",
      "ts_pit_arbalist": "assets/a5f3f561e89a.webp",
      "ts_pit_barrage": "assets/40de434258cd.webp",
      "ts_pit_mantlet": "assets/b6bb1c9b620b.webp",
      "ts_pit_sapper": "assets/b81f116732fc.webp",
      "ts_rel_acolyte": "assets/355e48030472.webp",
      "ts_rel_claim": "assets/9ca4ccb3ad23.webp",
      "ts_rel_guard": "assets/c6f15e44dc07.webp",
      "ts_rel_knight": "assets/230cda8dcb58.webp",
      "ts_sai_choir": "assets/49b954b69d5a.webp",
      "ts_sai_penitent": "assets/8eac4168744c.webp",
      "ts_sai_ringer": "assets/ea962bdfdf80.webp",
      "ts_sai_toll": "assets/de1c0fe84a6c.webp"
  };
  const PORTRAITS = {"abbot": "assets/9ac2c1926a5d.webp", "marshal": "assets/2020f0f9dac0.webp", "pitchmaster": "assets/5656289907f0.webp", "warden": "assets/cc2c844b36fc.webp"};
  const UNITS = {"abbot": "ts_abbot_unit", "marshal": "ts_marshal_unit", "pitchmaster": "ts_pitch_unit", "warden": "ts_warden_unit"};
  for (const [id, src] of Object.entries(CARDS)) if (C[id]) CARD_ART[id] = src;
  for (const [boss, src] of Object.entries(PORTRAITS)) {
    if (window.tsActOneBossArt) window.tsActOneBossArt[boss] = src;
    const d = window.tsBossDefinitionsV2?.[boss];
    if (d) d.portrait = src;
    if (UNITS[boss] && C[UNITS[boss]]) CARD_ART[UNITS[boss]] = src;
  }
})();
/* ── end ts-boss-art-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-monsters-v1 — monster hunts, special mercenaries, contract trinkets
   ════════════════════════════════════════════════════════════════════
   Monster hunts: a contract places a monster's lair on the map (a battle
   stop with node.monster). The monster fights as a unit; the enemy health
   bar is the monster's health, every hit aimed at the enemy captain lands on
   the monster, and the fight ends when it dies. Monsters are never
   recruited (no fate screen) and pay a rare card choice. Each has one
   mechanic on a visible countdown.
   Special mercenaries: four patrons who join you through their contracts.
   Contract trinkets: eight trinkets that only contracts give.
   Contracts themselves live in ts-contract-system-v1. */
(function () {
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || (typeof EMBEDDED_ASSETS !== "undefined" && EMBEDDED_ASSETS[k]))) || "";
  const live = (list) => (list || []).filter((u) => u.hp > 0);
  const name = (u) => C[u?.cardId || u?.id]?.name || "a unit";

  /* ── special mercenaries ──────────────────────────────────────────── */
  function merc(id, nm, cost, atk, hp, artKey, role, extra, lore) {
    troop(id, nm, cost, atk, hp, "soldier", role, { unique: true, eventOnly: true, ...extra });
    Object.assign(C[id], { rarity: "rare", rare: true, uncommon: false });
    CARD_ART[id] = art(artKey) || art("soldier");
    CARD_LORE[id] = lore;
  }
  merc("ts_merc_merra", "Merra the Pathfinder", 2, 2, 3, "scout", "archer",
    { text: "Deploy: draw 2 cards.", rw: { deploy: [["draw", 2]] } },
    "She has walked every road in Tsaragor twice, and some of them three times on purpose.");
  merc("ts_merc_brannoc", "Old Brannoc", 3, 2, 5, "sergeant", "support",
    { text: "At the start of your turn, your units gain +1 Attack this turn.", rw: { turn: [["tempAllies", 1]] } },
    "Retired, he says. Then he corrects your grip.");
  merc("ts_merc_hale", "Sister Hale", 2, 1, 5, "medic", "support",
    { text: "At the start of your turn, heal all your units for 2.", rw: { turn: [["healAllies", 2]] } },
    "She has buried more soldiers than most captains have led. She would rather not bury yours.");
  merc("ts_merc_gorm", "Gorm the Butcher", 4, 6, 6, "marauder", "infantry",
    { entry: "ready", text: "Charge. Deals +2 damage to wounded enemy units.", rw: { vsWounded: 2 } },
    "He settled his wager with you in coin. Then he asked if he could come along.");

  /* ── contract trinkets ────────────────────────────────────────────── */
  const TR = {
    ts_t_scale: ["Bog Wyrm Scale", "The first unit you deploy in each battle gains 4 Armor.", "t_pennant"],
    ts_t_tooth: ["Gallows Hound Tooth", "After each victory, heal 4 health.", "t_blackcoin"],
    ts_t_heart: ["Ash Golem Heart", "Begin every battle with +1 maximum energy, as if prepared for war.", "t_heirloom"],
    ts_t_clapper: ["The Bell-Eater's Clapper", "Every third turn, deal 2 damage to all enemy units.", "t_paybook"],
    ts_t_compass: ["Mapmaker's Compass", "Fog never hides your road, and every encounter pays 12 gold.", "t_paybook"],
    ts_t_hook: ["The Pit-Master's Hook", "Each enemy unit you defeat pays 1 gold.", "t_blackcoin"],
    ts_t_ring: ["Swift Blade Signet", "The first unit you deploy each turn gains +1 Attack.", "t_heirloom"],
    ts_t_satchel: ["Quartermaster's Satchel", "Gain 1 extra cycle every turn.", "t_pennant"],
  };
  for (const [id, [nm, text, artKey]] of Object.entries(TR)) {
    T[id] = { name: nm, text, rare: true, contract: true };
    if (typeof PORTRAIT_ART !== "undefined") PORTRAIT_ART["t_" + id] = PORTRAIT_ART[artKey] || PORTRAIT_ART.t_paybook;
  }
  window.tsContractTrinkets = Object.keys(TR);

  /* ── monster units ────────────────────────────────────────────────── */
  function monsterCard(id, nm, atk, hp, artKey, extra, lore) {
    troop(id, nm, 0, atk, hp, "soldier", "monster", { enemy: true, eventOnly: true, ...extra });
    Object.assign(C[id], { rarity: "legendary", rare: true });
    CARD_ART[id] = art(artKey) || art("abomination");
    CARD_LORE[id] = lore;
  }
  monsterCard("ts_mon_wyrm", "The Bog Wyrm", 4, 26, "abomination",
    { guard: true, text: "Guard. Regenerates 3 health each enemy turn. Every second enemy turn it swallows at your weakest unit (5 damage)." },
    "The reedfolk leave it a sheep at midsummer. This year, it did not wait.");
  monsterCard("ts_mon_hatchling", "Bog Hatchling", 2, 2, "raven", { text: "" }, "Small, wet and mostly teeth.");
  monsterCard("ts_mon_hound", "The Gallows Hound", 5, 22, "warhound",
    { text: "Attacks twice each enemy turn. Gains +1 Attack whenever it kills a unit. Every second enemy turn a war hound answers its howl." },
    "It was the hangman's dog. Now it is the hangman.");
  monsterCard("ts_mon_golem", "The Ash Golem", 3, 30, "abomination",
    { guard: true, text: "Guard. Gains 4 Armor each enemy turn. Every third enemy turn it slams the ground: 3 damage to all your units." },
    "Fennick built it to carry ash. It decided to carry more.");
  monsterCard("ts_mon_belleater", "The Bell-Eater", 6, 26, "shade",
    { text: "Every third enemy turn it swallows your weakest unit whole and heals 6." },
    "It ate the bells first. The ringers took a little longer.");

  const MONSTERS = {
    wyrm: {
      name: "The Bog Wyrm", unit: "ts_mon_wyrm", lair: "Hollowmere Fen",
      rule: "Slay the Wyrm to win. It regenerates 3 each turn and swallows at your weakest unit every second turn.",
      waves: [["ts_mon_hatchling"], ["ts_mon_hatchling", "ts_mon_hatchling"], []],
      pre(m) {
        m.hp = Math.min(m.max, m.hp + 3);
        if (B.turn % 2 === 0) {
          const t = live(B.allies).sort((a, b) => a.hp - b.hp)[0];
          if (t) { tsDamageUnit(t, 5); addLog("THE WYRM SWALLOWS at " + name(t) + " for 5."); pop(t, true, "Swallow −5"); }
        }
      },
      danger: () => (B.turn % 2 === 0 ? "Swallow this enemy turn (weakest unit, 5)" : "Swallow next enemy turn · regenerates 3"),
    },
    hound: {
      name: "The Gallows Hound", unit: "ts_mon_hound", lair: "Greyford Gallows",
      rule: "Slay the Hound to win. It attacks twice, grows on every kill, and howls for help every second turn.",
      waves: [["warhound"], [], ["poacher"]],
      pre(m) {
        const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(m) : null;
        if (t) {
          const back = effectiveAttack(t);
          hitAllyFromEnemy(m, t, enemyAttack(m));
          hitEnemyWithDevour(t, m, back);
          addLog("The Gallows Hound lunges at " + name(t) + ".");
        } else B.hp -= enemyAttack(m);
        if (B.turn % 2 === 0 && B.foes.length < 6) {
          const u = unit("warhound");
          u.slot = [0, 1, 3, 4, 5, 2].find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
          B.foes.push(u);
          addLog("HOWL: a war hound answers.");
        }
      },
      danger: () => (B.turn % 2 === 0 ? "Howl this enemy turn · attacks twice" : "Attacks twice · Howl next enemy turn"),
    },
    golem: {
      name: "The Ash Golem", unit: "ts_mon_golem", lair: "Fennick's Kiln",
      rule: "Slay the Golem to win. It gains 4 Armor every turn and slams all your units for 3 every third turn.",
      waves: [["ashpike"], ["asharcher"], []],
      pre(m) {
        m.armor = Math.min(20, (m.armor || 0) + 4);
        if (B.turn % 3 === 0) {
          live(B.allies).forEach((u) => tsDamageUnit(u, 3));
          addLog("THE GOLEM SLAMS: 3 damage to all your units.");
          pop(null, true, "Slam −3");
        }
      },
      danger: () => {
        const r = 3 - (B.turn % 3 || 3);
        return (r === 0 ? "Slam this enemy turn" : "Slam in " + r + " enemy turn" + (r > 1 ? "s" : "")) + " · Armor " + (mon()?.armor || 0);
      },
    },
    belleater: {
      name: "The Bell-Eater", unit: "ts_mon_belleater", lair: "The Drowned Belfry",
      rule: "Slay the Bell-Eater to win. Every third turn it swallows your weakest unit whole and heals 6.",
      waves: [["shade"], ["choir"], ["shade"]],
      pre(m) {
        if (B.turn % 3 !== 0) return;
        const t = live(B.allies).sort((a, b) => a.hp - b.hp)[0];
        if (t) {
          pop(t, true, "Swallowed");
          t.hp = 0;
          m.hp = Math.min(m.max, m.hp + 6);
          addLog("THE BELL-EATER swallows " + name(t) + " whole.");
        }
      },
      danger: () => {
        const r = 3 - (B.turn % 3 || 3);
        return r === 0 ? "Swallows your weakest unit this enemy turn" : "Swallow in " + r + " enemy turn" + (r > 1 ? "s" : "");
      },
    },
  };
  window.tsMonsters = MONSTERS;
  const mon = () => (B?.tsMonster ? B.foes.find((f) => f.id === MONSTERS[B.tsMonster.id]?.unit && f.hp > 0) : null);

  function pop(u, allied, text) {
    setTimeout(() => {
      const el = u ? document.querySelectorAll(".battle " + (allied ? ".allied-formation" : ".enemy-formation") + " .formation-slot")[u.slot] : document.querySelector(".battle .allied-formation");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const n = document.createElement("div");
      n.className = "tsb-pop";
      n.textContent = text;
      n.style.left = r.left + r.width / 2 + "px";
      n.style.top = r.top + r.height * 0.4 + "px";
      document.body.appendChild(n);
      setTimeout(() => n.remove(), 1700);
    }, 30);
  }

  /* ── placing a lair on the map (called by the contract module) ────── */
  window.tsPlaceMonster = function (id) {
    if (!R?.route || !MONSTERS[id]) return null;
    const rows = R.route;
    const row = rows[6] && rows[6].length === 3 ? 6 : Math.min(rows.length - 2, 5);
    const roadLane = rows[row].findIndex((n) => n.road === "wild");
    const node = rows[row][roadLane >= 0 ? roadLane : 1];
    if (!node || node.done) return null;
    Object.assign(node, { type: "battle", monster: id, mod: null, fog: false, mercenary: false });
    return node;
  };

  /* ── the fight ────────────────────────────────────────────────────── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const id = R?.active?.monster;
    const d = id && MONSTERS[id];
    if (d && !R.active.encounter) {
      R.active.encounter = { name: d.name, hp: C[d.unit].hp, kind: "ts_monster_" + id, rule: d.rule, plan: d.waves.map((w) => w.slice()) };
    }
    const r = priorBegin.apply(this, arguments);
    if (B && d && !B.tsMonster) {
      B.tsMonster = { id };
      const u = unit(d.unit);
      u.slot = 2;
      B.foes = B.foes.filter((f) => f.slot !== 2);
      B.foes.push(u);
      B.name = d.name;
      B.enemy = u.hp;
      B.enemyMax = u.max;
      B.tsMonster.last = B.enemy;
      addLog("THE HUNT: " + d.name + " — slay it to win.");
      renderBattle();
    }
    return r;
  };
  function msync() {
    if (!B?.tsMonster) return;
    const s = B.tsMonster, m = mon();
    if (m && Number.isFinite(s.last) && B.enemy < s.last) tsDamageUnit(m, s.last - B.enemy);
    const m2 = mon();
    B.enemy = m2 ? Math.max(1, m2.hp) : 0;
    if (m2) B.enemyMax = Math.max(m2.max, 1);
    s.last = B.enemy;
  }
  const priorCleanup = window.cleanup;
  window.cleanup = cleanup = function () {
    const r = priorCleanup.apply(this, arguments);
    msync();
    return r;
  };
  const priorCheck = checkEnd;
  checkEnd = window.checkEnd = function () {
    msync();
    return priorCheck.apply(this, arguments);
  };
  const priorTarget = enemyTarget;
  enemyTarget = window.enemyTarget = function (i) {
    if (B?.tsMonster && i === -1) {
      const m = mon();
      if (m) i = B.foes.indexOf(m);
    }
    return priorTarget.call(this, i);
  };
  const priorHit = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target) {
    const r = priorHit.apply(this, arguments);
    if (attacker?.id === "ts_mon_hound" && target && target.hp <= 0) {
      attacker.atk++;
      addLog("The Gallows Hound grows stronger (+1 Attack).");
    }
    return r;
  };
  const priorIntent = window.intent;
  window.intent = intent = function () {
    if (!B?.tsMonster) return priorIntent.apply(this, arguments);
    const w = MONSTERS[B.tsMonster.id].waves;
    return (w[(B.turn - 1) % w.length] || []).filter((id) => C[id]).slice(0, Math.max(0, 6 - B.foes.length));
  };
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = function () {
    if (B?.tsMonster && B.tsMonster.preTurn !== B.turn && !targeting && (typeof tsDeployChoice === "undefined" || tsDeployChoice === null) && !(B.archerShots > 0)) {
      B.tsMonster.preTurn = B.turn;
      const m = mon();
      try {
        if (m) MONSTERS[B.tsMonster.id].pre(m);
      } catch (e) {
        console.warn("ts-monsters-v1", e);
      }
      cleanup();
      if (checkEnd()) return;
      renderBattle();
    }
    return priorEnd.apply(this, arguments);
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const wasMonster = !!B?.tsMonster;
    const r = priorVictory.apply(this, arguments);
    if (wasMonster && R?.reward && R.reward.stage === "card") {
      const rare = cardChoices(true);
      if (rare.length) R.reward.ids = rare;
      R.journal.push("The hunt is over. The beast is dead.");
      save();
      rewards();
    }
    return r;
  };
  // the enemy portrait and banner
  const priorInfo = enemyCommanderInfo;
  enemyCommanderInfo = function (kind) {
    const id = String(kind || "").replace(/^ts_monster_/, "");
    const d = /^ts_monster_/.test(kind || "") && MONSTERS[id];
    if (!d) return priorInfo.apply(this, arguments);
    return { name: d.name, rule: d.rule, image: CARD_ART[d.unit], boss: false, lore: CARD_LORE[d.unit] || "" };
  };
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    msync();
    const r = priorRender.apply(this, arguments);
    if (B?.tsMonster) {
      const d = MONSTERS[B.tsMonster.id];
      const head = document.querySelector(".battle-head") || document.querySelector("section.battle");
      let box = document.querySelector("#app .ts-boss-phase");
      if (!box && head) {
        box = document.createElement("div");
        box.className = "ts-boss-phase";
        head.appendChild(box);
      }
      const html = "<b>MONSTER HUNT · " + d.lair + "</b><span>Next danger: " + d.danger() + "</span><span>" + d.rule + "</span>";
      if (box && box.innerHTML !== html) box.innerHTML = html;
    }
    return r;
  };

  /* ── contract trinket effects ─────────────────────────────────────── */
  const has = (id) => typeof hasT === "function" && hasT(id);
  const priorSummon = summon;
  summon = function () {
    const before = B ? new Set(B.allies) : null;
    const r = priorSummon.apply(this, arguments);
    if (B && before) {
      const u = B.allies.find((x) => !before.has(x));
      if (u) {
        if (has("ts_t_scale") && !B.tsScaleUsed) {
          B.tsScaleUsed = true;
          u.armor = (u.armor || 0) + 4;
          addLog("Bog Wyrm Scale: " + name(u) + " gains 4 Armor.");
        }
        if (has("ts_t_ring") && B.tsRingTurn !== B.turn) {
          B.tsRingTurn = B.turn;
          u.atk++;
        }
      }
    }
    return r;
  };
  const priorBegin2 = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin2.apply(this, arguments);
    if (B && has("ts_t_heart") && !B.tsHeart) {
      B.tsHeart = true;
      B.warPreparations = (B.warPreparations || 0) + 1;
      B.energy++;
      addLog("Ash Golem Heart: +1 maximum energy this battle.");
      renderBattle();
    }
    return r;
  };
  const priorNewTurn = newTurn;
  newTurn = function () {
    const r = priorNewTurn.apply(this, arguments);
    if (!B) return r;
    if (has("ts_t_satchel")) B.cycles = (B.cycles || 0) + 1;
    if (has("ts_t_clapper") && B.turn % 3 === 0 && live(B.foes).length) {
      live(B.foes).forEach((f) => tsDamageUnit(f, 2));
      addLog("The Bell-Eater's Clapper tolls: 2 damage to all enemy units.");
      cleanup();
    }
    return r;
  };
  const priorVictory2 = window.victory;
  window.victory = victory = function () {
    const r = priorVictory2.apply(this, arguments);
    if (R && has("ts_t_tooth")) R.hp = Math.min(R.max, R.hp + 4);
    return r;
  };
  const priorCleanup2 = window.cleanup;
  window.cleanup = cleanup = function () {
    if (B && R && has("ts_t_hook")) {
      const dead = B.foes.filter((f) => f.hp <= 0 && !f.tsHooked);
      dead.forEach((f) => (f.tsHooked = true));
      if (dead.length) R.gold += dead.length;
    }
    return priorCleanup2.apply(this, arguments);
  };
  const priorComplete = completeStop;
  completeStop = function () {
    if (R?.active?.type === "event" && has("ts_t_compass")) {
      R.gold += 12;
      R.journal.push("Mapmaker's Compass: 12 gold from the encounter.");
    }
    return priorComplete.apply(this, arguments);
  };
  const priorMap = window.map;
  window.map = map = function () {
    if (R?.route && has("ts_t_compass")) R.route.flat().forEach((n) => (n.fog = false));
    return priorMap.apply(this, arguments);
  };
})();
/* ── end ts-monsters-v1 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-hunt-fx — your Hunt units strike one by one at the end of your turn
   ════════════════════════════════════════════════════════════════════
   Hunt used to resolve instantly as you ended the turn, so it was easy to
   miss who was hit. This outermost endTurn wrapper plays each ready hunter
   in order: its target is marked, a red tracking line runs to it, the hunter
   lunges, then the blow lands (slash marks and damage numbers) before the
   next one. The rules are the same as before (same target: the weakest
   living enemy unit, else the enemy captain; same damage and counter-blow);
   when every hunter is done the normal end of turn runs. Skipped when
   effects or turn animations are off, or the device asks for reduced motion. */
(function () {
  const enabled = () =>
    !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) &&
    !(typeof O !== "undefined" && (O.motion || O.turnAnimations === false));
  let busy = false;
  let layer = null;
  const getLayer = () => {
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "tsh-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }
    return layer;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const slotEl = (allied, slot) => document.querySelectorAll(".battle " + (allied ? ".allied-formation" : ".enemy-formation") + " .formation-slot")[slot] || null;
  const rectOf = (el) => {
    if (!el) return null;
    const r = (el.querySelector(".card") || el).getBoundingClientRect();
    return r.width ? { l: r.left, t: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null;
  };
  const captainEl = () => document.querySelector(".battle .enemy-commander, .battle .enemy-plan .portrait, .battle .enemy-vitals");
  function el(cls, css, text) {
    const e = document.createElement("div");
    e.className = cls;
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    getLayer().appendChild(e);
    return e;
  }
  const box = (r) => `left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px`;
  function number(r, text, cls, delay = 0) {
    const n = el("tsh-num " + (cls || ""), `left:${r.cx}px;top:${r.t + r.h * 0.35}px;animation-delay:${delay}ms`, text);
    setTimeout(() => n.remove(), 1500 + delay);
  }
  function trackLine(a, b) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "tsh-line");
    svg.setAttribute("width", innerWidth);
    svg.setAttribute("height", innerHeight);
    const path = document.createElementNS(svgNS, "path");
    const mx = (a.cx + b.cx) / 2, my = Math.min(a.cy, b.cy) - Math.abs(a.cx - b.cx) * 0.18 - 30;
    path.setAttribute("d", `M ${a.cx} ${a.t + 8} Q ${mx} ${my} ${b.cx} ${b.t + b.h * 0.55}`);
    svg.appendChild(path);
    getLayer().appendChild(svg);
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    path.getBoundingClientRect();
    path.style.transition = "stroke-dashoffset .38s ease-out";
    path.style.strokeDashoffset = 0;
    return svg;
  }
  // the same rule the game uses for Hunt
  const pickPrey = () => B.foes.filter((f) => f.hp > 0).sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0] || null;

  async function huntOne(u) {
    const foe = pickPrey();
    const hunterEl = slotEl(true, u.slot);
    const a = rectOf(hunterEl);
    const targetEl = foe ? slotEl(false, foe.slot) : captainEl();
    const b = rectOf(targetEl);
    const show = a && b;
    let line = null, mark = null, tag = null;
    if (show) {
      tag = el("tsh-tag", `left:${a.cx}px;top:${a.t - 6}px`, "Hunt");
      hunterEl.classList.add("tsh-hunter");
      mark = el("tsh-mark", box(b));
      line = trackLine(a, b);
      await wait(520);
      const card = hunterEl.querySelector(".card") || hunterEl;
      const dx = (b.cx - a.cx) * 0.42, dy = (b.cy - a.cy) * 0.42;
      try {
        card.animate(
          [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx}px,${dy}px) scale(1.06)`, offset: 0.55 }, { transform: "translate(0,0) scale(1)" }],
          { duration: 420, easing: "cubic-bezier(.3,.7,.4,1)" },
        );
      } catch (e) {}
      await wait(230);
    }
    // the blow lands: identical to the game's own Hunt resolution
    const foeHp0 = foe ? foe.hp : B.enemy;
    const myHp0 = u.hp;
    const amount = effectiveAttack(u);
    u.ready = false;
    if (foe) {
      hitAllyFromEnemy(foe, u, enemyAttack(foe));
      hitEnemyWithDevour(u, foe, amount);
      addLog(C[u.id].name + " hunts " + C[foe.id].name + ".");
    } else {
      B.enemy -= amount;
      addLog(C[u.id].name + " hunts the enemy captain for " + amount + " damage.");
    }
    if (show) {
      const slash = el("tsh-slash", box(b));
      setTimeout(() => slash.remove(), 700);
      const dealt = foe ? foeHp0 - Math.max(0, foe.hp) : foeHp0 - B.enemy;
      number(b, dealt > 0 ? "−" + dealt : "0", "tsh-dealt");
      const taken = myHp0 - Math.max(0, u.hp);
      if (taken > 0) number(a, "−" + taken, "tsh-taken", 140);
      if (foe && foe.hp <= 0) number(b, "Slain", "tsh-slain", 260);
    }
    cleanup();
    const over = checkEnd();
    if (!over) renderBattle();
    if (show) {
      setTimeout(() => { line?.remove(); mark?.remove(); tag?.remove(); }, 260);
      await wait(520);
    }
    return over;
  }

  const priorEnd = window.endTurn;
  const wrapped = function () {
    if (busy) return;
    const blocked =
      !B || targeting || (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) ||
      B.rwCapPick || B.commanderRedeploy || B.tsRecruitRallyPending || (B.archerShots > 0 && B.foes.some((f) => f.hp > 0));
    const hunters = blocked ? [] : [...B.allies].sort((a, b) => a.slot - b.slot).filter((u) => unitHunts(u) && u.ready && u.hp > 0);
    if (!hunters.length || !enabled()) return priorEnd.apply(this, arguments);
    busy = true;
    document.body.classList.add("tsh-busy");
    attack = null;
    const self = this, args = arguments;
    (async () => {
      let over = false;
      try {
        for (const u of hunters) {
          if (!B || !B.allies.includes(u) || u.hp <= 0 || !u.ready) continue;
          over = await huntOne(u);
          if (over) break;
        }
      } catch (e) {
        console.warn("ts-hunt-fx", e);
      } finally {
        busy = false;
        document.body.classList.remove("tsh-busy");
        document.querySelectorAll(".tsh-hunter").forEach((x) => x.classList.remove("tsh-hunter"));
      }
      if (!over && B) priorEnd.apply(self, args);
    })();
  };
  window.endTurn = endTurn = wrapped;
})();
/* ── end ts-hunt-fx ── */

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
  const RECIPES = {
    safe: [
      [["battle", "mend"], ["shop"], ["battle", "mend"]],
      [["battle", "mend"], ["camp"], ["battle"], ["shop"]],
      [["battle", "mend"], ["camp"]],
    ],
    wild: [
      [["event"], ["battle", "fog"], ["event"]],
      [["event", "fog"], ["battle"], ["event"], ["battle", "fog"]],
      [["event"], ["camp"]],
    ],
    hard: [
      [["battle", "ambush"], ["elite"], ["battle", "bounty"]],
      [["battle", "bounty"], ["elite"], ["battle", "ambush"], ["battle", "bounty"]],
      [["battle", "ambush"], ["camp"]],
    ],
  };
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
  function bossName(id) {
    const d = (window.tsBossDefinitionsV2 || {})[id] || (window.tsBossActOneDefinitions || []).find((x) => x.id === id);
    return d ? d.name : "";
  }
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

/* ════════════════════════════════════════════════════════════════════
   ts-elites-v2 — elite rework: new base abilities, keywords, rites and
   three unique upgrades per elite (plus Isel, Torren and Nara).
   ════════════════════════════════════════════════════════════════════
   Card behaviour lives in FX, keyed by card id ("ts_elite_x" or
   "trained:ts_elite_x:path"). Rites (how each upgrade is earned) live in
   RITE, keyed by the base card. Upgrades use the existing trained-card
   system (cardUpgradePaths + registerTrainedCard), like Mara Vesk. */
(function () {
  const tk = (b, p) => (p ? "trained:" + b + ":" + p : b);
  const K = (u) => u?.cardId || u?.id;
  const BS = (u) => baseCardId(K(u));
  const alive = () => (B?.allies || []).filter((u) => u.hp > 0);
  const foesA = () => (B?.foes || []).filter((u) => u.hp > 0);
  const adj = (u) => alive().filter((x) => x !== u && Math.abs(x.slot - u.slot) === 1);
  const isKey = (u, b, p) => K(u) === tk(b, p);
  const keyAlive = (b, p) => alive().some((u) => isKey(u, b, p));
  const baseAlive = (b) => alive().some((u) => BS(u) === b);
  const nm = (u) => C[K(u)]?.name || C[u?.id]?.name || "a unit";
  const isRecruit = (u) => u && (u.id === "free_recruit" || baseCardId(K(u)) === "recruit");
  const isBeast = (u) => !!(C[u.id]?.beast || C[K(u)]?.beast);
  const isWolf = (u) => !!(C[u.id]?.wolf || C[K(u)]?.wolf);
  const grow = (u, a = 0, h = 0) => {
    if (!u) return;
    u.atk += a;
    u.hp += h;
    u.max += h;
  };
  const temp = (u, n) => {
    if (!u || !n) return;
    u.atk += n;
    u.rwTemp = (u.rwTemp || 0) + n;
  };
  const armor = (u, n) => {
    if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n));
  };
  const addHand = (id) => {
    if (B.hand.length < HAND_MAX) B.hand.push(id);
  };
  const shuffleIn = (id, n) => {
    for (let i = 0; i < n; i++) B.pile.splice(Math.floor(Math.random() * (B.pile.length + 1)), 0, id);
  };
  const log = (t) => typeof addLog === "function" && addLog(t);
  function pop(u, ally, text) {
    setTimeout(() => {
      const list = document.querySelectorAll(".battle " + (ally ? ".allied-formation" : ".enemy-formation") + " .formation-slot");
      const el = u ? list[u.slot] : document.querySelector(".battle .enemy-formation");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const n = document.createElement("div");
      n.className = "tsb-pop tsr-pop";
      n.textContent = text;
      n.style.left = r.left + r.width / 2 + "px";
      n.style.top = r.top + r.height * 0.35 + "px";
      document.body.appendChild(n);
      setTimeout(() => n.remove(), 1700);
    }, 40);
  }
  const C_ = (B) => (B.tsC ??= {});
  const bump = (k, n = 1) => {
    if (B) C_(B)[k] = (C_(B)[k] || 0) + n;
  };

  /* ── tokens ───────────────────────────────────────────────────────── */
  const sp = (id, name, cost, text, ops, target, img) => {
    spell(id, name, cost, text, "rwSpell", img || "supplies", { rw: { ops }, target, eventOnly: true, token: true });
    Object.assign(C[id], { rarity: "common", rare: false });
  };
  sp("ts_tok_ration", "Ration", 0, "Heal an allied unit for 3.", [["healTarget", 3]], "ally", "rations");
  sp("ts_tok_ration_f", "Faraday Ration", 0, "Heal an allied unit for 3. Draw a card.", [["healTarget", 3], ["draw", 1]], "ally", "rations");
  sp("ts_tok_ration_k", "Camp Ration", 0, "Heal an allied unit for 5. It gains +1 Attack.", [["healTarget", 5], ["growTarget", 1]], "ally", "rations");
  sp("ts_tok_provisions", "Stolen Provisions", 0, "Gain 1 energy. Draw a card.", [["energy", 1], ["draw", 1]], "none", "supplies");
  for (const id of ["ts_tok_ration", "ts_tok_ration_f", "ts_tok_ration_k", "ts_tok_provisions"]) CARD_ART[id] = CARD_ART.rations || CARD_ART.supplies || CARD_ART[id];
  troop("ts_tok_pup", "Wolf Pup", 0, 2, 1, "wolf", "beast", { beast: true, wolf: true, eventOnly: true, token: true, text: "" });
  troop("ts_tok_gravebound", "Gravebound", 0, 2, 2, "soldier", "infantry", { eventOnly: true, token: true, text: "" });
  CARD_ART.ts_tok_pup = CARD_ART.wolf;
  CARD_ART.ts_tok_gravebound = CARD_ART.veteran || CARD_ART.ts_elite_rhett;

  /* ── keyword glossary (codex + card tooltips) ─────────────────────── */
  window.tsEliteKeywords = {
    Toll: "An enemy unit that attacks this unit takes X damage first.",
    Snare: "The snared enemy unit skips its next attack.",
    Fuse: "Plants a charge on an enemy unit that explodes after X turns.",
    Rise: "The first time this unit dies each battle, it returns at the start of your next turn with 1 Health.",
    Bounty: "While this unit lives, every enemy unit you defeat pays X gold.",
    Kinship: "A bonus while the named character is also on the field.",
    Wages: "Costs X gold each time you deploy it. Without the gold, it stays in your hand.",
    "Last Stand": "Active only while this is your only unit on the field.",
    Desertion: "This unit leaves the battle if your captain falls below half health.",
    Stitch: "Deploy: you may sacrifice an adjacent ally; this unit gains its Attack and Health.",
    Penance: "At the start of your turn, this unit loses 1 Health to power its effect.",
    Rally: "Triggers when you deploy a unit next to this one.",
    Hymn: "Silences an enemy unit: it cannot attack this round.",
  };

  /* ════════════════════════════════════════════════════════════════
     1. CARDS — base reworks and upgrade paths
     ════════════════════════════════════════════════════════════════ */
  const E = {}; // base -> { name, rite:{path:text}, line:{path:text} }
  const DEFAULTS = { guard: false, entry: null, rw: null, death: undefined, tsToll: 0, tsSneak: false, tsRise: null, tsWages: 0, tsLS: 0, tsDesert: false, tsHunt: false, maraArmor: false };
  function base(id, short, stats, text, flags = {}) {
    const c = C[id];
    if (!c) return;
    Object.assign(c, stats, { text, tsV2Base: true, named: true, entry: null }, flags);
    E[id] = { short, paths: {}, rite: {}, line: {} };
    const e = window.tsEliteRoster?.find((x) => x.card === id);
    if (e) {
      e.effect = text;
      e.ability = short;
    }
  }
  function path(b, p, name, cost, atk, hp, text, flags, how, line) {
    if (!C[b]) return;
    cardUpgradePaths[b] = cardUpgradePaths[b] || {};
    cardUpgradePaths[b][p] = { name, cost, atk, hp, text, ...DEFAULTS, ...flags, tsV2Base: true, art: CARD_ART[b], lore: CARD_LORE[b] };
    E[b] = E[b] || { short: C[b].name, paths: {}, rite: {}, line: {} };
    E[b].paths[p] = name;
    E[b].rite[p] = how;
    E[b].line[p] = line;
  }

  // ── Act I ──
  base("garran_vale", "Garran", { cost: 4, atk: 1, hp: 7, guard: true }, "Guard. Toll (2). Kinship (Mara Vesk): +2 Attack.", { tsToll: 2 });
  path("garran_vale", "oath", "Garran, Oath Renewed", 4, 2, 8, "Guard. Toll (3). Allies next to Garran have Guard.", { guard: true, tsToll: 3 },
    "Rite · The Old Oath: Mara Vesk is also in your deck. At the next Inn they face each other and you keep one; the other leaves.", "“She walked away from the oath. I never did. Let me prove what it's worth.”");
  path("garran_vale", "paid", "Garran, Paid in Full", 4, 3, 8, "Guard. Toll (2). Whenever an allied Guard is hit, Garran gains +1 Attack for the battle.", { guard: true, tsToll: 2 },
    "Unpaid wages: pay him 50 gold at three different Inns.", "“Three years unpaid, and you settled it in three nights. I'm yours.”");
  path("garran_vale", "living", "Garran, the Living Toll", 4, 2, 8, "Guard. Toll (4). Enemies killed by his Toll pay 5 gold.", { guard: true, tsToll: 4 },
    "The toll unbroken: his Toll deals 40 damage in one act.", "“Every road has a price. Mine is paid in blood.”");

  base("ts_elite_maela", "Maela", { cost: 2, atk: 3, hp: 3 }, "Deploy: Snare the strongest enemy unit.");
  path("ts_elite_maela", "queen", "Maela, Queen of the Black Road", 2, 3, 4, "Deploy: Snare the two strongest enemy units. Add Stolen Provisions to your hand.", {},
    "Rite · The Black Road Run: next act she offers her own contract — reach and beat the act boss without stopping at an Inn.", "“No beds, no fires, no witnesses. That's how the Black Road is run.”");
  path("ts_elite_maela", "snare", "Maela, the Snare Queen", 3, 3, 4, "Deploy: Snare the strongest enemy unit. Snared enemy units take double damage.", {},
    "The snare tally: Snare 12 enemy units in one act.", "“Twelve in the wire. They never learn to look down.”");
  path("ts_elite_maela", "turncoat", "Maela, the Turncoat", 2, 3, 3, "Sneak. Deploy: Snare the strongest enemy unit and steal 8 gold.", { tsSneak: true },
    "Sell out the smugglers: at a merchant, sell her old contacts. Prices there drop by a quarter.", "“They'd have sold me first. I just got to the merchant sooner.”");

  // Orric keeps his base (Guard-granting deploy and kill growth from the earlier module).
  E.ts_elite_orric = { short: "Orric", paths: {}, rite: {}, line: {} };
  C.ts_elite_orric.text = "Deploy: another ally gains Guard and 2 Armor. Each kill gives Orric +1 Health for the run (up to +5).";
  C.ts_elite_orric.entry = null;
  path("ts_elite_orric", "gate", "Orric, the Unbroken Gate", 1, 1, 2, "Guard. Toll (1). Deploy: another ally gains Guard and 2 Armor. Each kill gives Orric +1/+1 for the run, with no cap.", { guard: true, tsToll: 1 },
    "Rite · Grows on his own: his kills push him to +5 Health.", "“The gate held. It will keep holding.”");
  path("ts_elite_orric", "keeper", "Orric, Garran's Gatekeeper", 2, 2, 5, "Guard. Deploy: another ally gains Guard and 2 Armor. Takes the hits aimed at the allies next to him.", { guard: true },
    "The disputed tolls: win a battle with Orric and Garran Vale on the field.", "“Garran and I argued over tolls for ten years. Today we stand the gate together.”");
  path("ts_elite_orric", "revenant", "Orric, Iron Revenant", 1, 1, 2, "Rise. Deploy: another ally gains Guard and 2 Armor. Each time he rises, he and the allies next to him gain 3 Armor.", { tsRise: "once" },
    "The iron revenant: Orric dies in 3 battles you win.", "“Third time I've woken in the mud. Iron doesn't stay down.”");

  base("ts_elite_rusk", "Rusk", { cost: 2, atk: 1, hp: 3 }, "Wages (2). Deploy: add 2 Recruits to your hand.", { tsWages: 2 });
  path("ts_elite_rusk", "paid", "Rusk, Paid at Last", 2, 2, 3, "Deploy: add 2 Recruits to your hand. Recruits cost 0 and gain +1 Attack while Rusk lives.", {},
    "Rite · The ledger: pay him 30 gold in wages. Fail to pay him twice in one act and he walks out for good.", "“Thirty gold. Every coin in the ledger. Now I fight for free.”");
  path("ts_elite_rusk", "sergeant", "Rusk, Levy Sergeant", 2, 2, 4, "Wages (1). Start of your turn: add a Recruit to your hand. Your Recruits have +1/+1.", { tsWages: 1 },
    "The old levy: beat an act boss as the Recruiter.", "“You raised the levy right, Captain. Let me drill them.”");
  path("ts_elite_rusk", "last", "Rusk, the Last Levy", 2, 1, 3, "Deploy: add 2 Recruits to your hand. Whenever an allied Recruit dies, Rusk gains +1/+1 and deals 1 damage to the enemy captain.", {},
    "Never paid: 6 of your Recruits fall in one battle you win.", "“Nobody paid them either. I'll carry them now.”");

  base("ts_elite_hessa", "Hessa", { cost: 2, atk: 3, hp: 3 }, "Sneak. Deploy: the enemy's next wave arrives with −1 Attack.", { tsSneak: true });
  path("ts_elite_hessa", "crows", "Hessa, Mistress of Crows", 2, 3, 3, "Sneak. Deploy: summon two Ravens and reveal every fog stop on the map.", { tsSneak: true },
    "Rite · Choose the hunt: at the start of the next act you pick its boss. Beat it with Hessa on the field.", "“My crows found it for you. My crows will feast on it.”");
  path("ts_elite_hessa", "trail", "Hessa, Trail-Sister", 2, 3, 3, "Sneak. Deploy: your beasts gain Sneak and +1 Attack this turn.", { tsSneak: true },
    "Hunting trails: win a battle with Hessa and Nara Fen on the field.", "“Nara showed me the old trails. The pack follows them now.”");
  path("ts_elite_hessa", "fog", "Hessa, the Fogwalker", 2, 3, 4, "Sneak. Whenever she attacks, draw a card.", { tsSneak: true },
    "Into the fog: visit 4 fog stops in one act.", "“Fog is just a map no one else can read.”");

  base("ts_elite_bram", "Bram", { cost: 3, atk: 4, hp: 4 }, "Last Stand: attacks twice. Desertion.", { tsLS: 1, tsDesert: true });
  path("ts_elite_bram", "sworn", "Bram, Sworn Blade", 3, 4, 5, "Charge. +2 Attack while another ally is on the field.", { entry: "ready" },
    "Rite · The wager: at the next Inn he bets you'll win your next elite fight within 5 turns. Lose and he deserts with 30 gold.", "“You won the bet. Fine. I'm not running anymore.”");
  path("ts_elite_bram", "bitter", "Bram, the Bitter", 3, 5, 4, "Last Stand: attacks three times. Desertion.", { tsLS: 2, tsDesert: true },
    "Bought back: after he deserts, pay 60 gold at an Inn to bring him back.", "“You paid to drag me back. Don't expect me to like it.”");
  path("ts_elite_bram", "lone", "Bram, the Lone Knife", 3, 4, 5, "Last Stand: attacks twice and gains +3 Attack.", { tsLS: 1 },
    "The lone knife: win an Ambush battle with Bram as your only survivor.", "“Everyone else fell. I didn't. That's what I'm for.”");

  base("ts_elite_ysolda", "Ysolda", { cost: 3, atk: 1, hp: 6 }, "Deploy: shuffle 2 Rations into your draw pile (0 cost: heal an ally for 3).");
  path("ts_elite_ysolda", "factor", "Ysolda, Faraday's Factor", 3, 2, 6, "Deploy: +1 maximum energy this battle. Shuffle 2 Faraday Rations into your draw pile (they also draw a card).", {},
    "Rite · Supply the Garrison: next act Faraday offers her contract — spend 150 gold at merchants.", "“Faraday's books are balanced. Now let me balance yours.”");
  path("ts_elite_ysolda", "hoard", "Ysolda, the Hoard-Keeper", 3, 1, 7, "Deploy: shuffle 2 Rations into your draw pile. All allies gain 1 Armor for every 50 gold you carry (up to 5).", {},
    "The hoard: carry 250 gold at once.", "“A full chest is the best armour there is.”");
  path("ts_elite_ysolda", "kitchen", "Ysolda, Mother of the Camp", 3, 1, 6, "Deploy: shuffle 2 Camp Rations into your draw pile (heal 5, +1 Attack). Resting at an Inn heals 10 more.", {},
    "The field kitchen: play 10 Rations in one act.", "“Ten pots a night. Nobody in this company goes hungry again.”");

  base("ts_elite_corven", "Corven", { cost: 2, atk: 3, hp: 6 }, "Rally: the deployed unit gains +1/+1.");
  path("ts_elite_corven", "lord", "Lord Marshal Corven", 3, 3, 6, "Rally: the deployed unit gains +1/+1 and can attack immediately.", {},
    "Rite · The drill: after each battle you win with Corven on the field, he trains a unit card of your choice. After three, he is promoted.", "“Three companies drilled. Call me Marshal.”");
  path("ts_elite_corven", "breaker", "Corven, Gate-Breaker", 2, 3, 6, "Rally: +1/+1. Deploy: every enemy unit loses Guard and all its Armor.", {},
    "His old commander: beat the Castellan with Corven on the field.", "“I served behind that gate. I know where it breaks.”");
  path("ts_elite_corven", "iron", "Corven, the Iron Marshal", 2, 3, 7, "Rally: +1/+1. Whenever an adjacent ally dies, Corven gains its Attack for the battle.", {},
    "The iron marshal: win 2 battles in which 3 or more of your units fall.", "“I carry the ones who fall. Their strength stays in the line.”");

  // ── Act II ──
  base("sereth_cinder", "Sereth", { cost: 2, atk: 1, hp: 4 }, "Once per turn, when you sacrifice an ally, all allies gain 1 Armor and +1 Attack this turn.");
  path("sereth_cinder", "sole", "Sereth, Sole Confessor", 2, 2, 5, "Once per turn, when you sacrifice an ally, all allies gain 1 Armor and +1 Attack this turn. Whenever you sacrifice an ally, draw a card.", {},
    "Rite · Contested Rites: Isel is also in your deck. At the next Inn the rites are settled: Sereth burns her, and Isel leaves.", "“There is one choir now, and one voice in it.”");
  path("sereth_cinder", "reconciled", "Sereth, the Reconciled", 2, 1, 5, "Once per turn, when you sacrifice an ally, all allies gain 1 Armor and +1 Attack this turn. Kinship (Isel): start of your turn, all allies gain 2 Armor.", {},
    "Reconciled: the same Inn reckoning, but Sereth and Isel make peace.", "“We sang different hymns to the same fire. No longer.”");
  path("sereth_cinder", "pyre", "Sereth, the Pyre", 2, 1, 4, "Death or sacrifice: 4 damage to every enemy unit.", {},
    "The pyre: sacrifice 6 units in one act.", "“Six went into the fire. Let me be the seventh.”");

  base("ts_elite_dorran", "Dorran", { cost: 2, atk: 2, hp: 5, guard: true }, "Guard. Start of your turn: gain 2 Armor. Deals extra damage equal to half his Armor.");
  path("ts_elite_dorran", "unmoving", "Dorran, the Unmoving", 3, 2, 6, "Guard. Start of your turn: gain 2 Armor. Damage his Armor absorbs is dealt back to the attacker.", { guard: true },
    "Rite · A shield against a shield: he drags the Reliquary Warden into Act III as its boss. Beat it with Dorran alive.", "“The Warden's ward broke on my shield. Nothing moves me now.”");
  path("ts_elite_dorran", "wall", "Dorran, the Pike-Square Wall", 3, 2, 6, "Guard. Start of your turn: gain 2 Armor, then allies next to him gain Armor equal to half of his.", { guard: true },
    "The shield wall: win a battle with 3 Guards on the field.", "“Shields locked. That's how Ashen Pike Square held.”");
  path("ts_elite_dorran", "bastion", "Dorran, the Ashen Bastion", 4, 2, 10, "Guard. Start of your turn: his Armor doubles (at least 2, up to 20). Deals extra damage equal to half his Armor.", { guard: true },
    "The ashen bastion: his Armor absorbs 30 damage in one act.", "“Hit me again. Every blow makes the wall thicker.”");

  base("ts_elite_kestrel", "Kestrel", { cost: 2, atk: 3, hp: 3 }, "Deploy: Fuse (2) on an enemy unit: 5 damage to it and 2 to its neighbours.");
  path("ts_elite_kestrel", "powder", "Kestrel, Black Powder", 2, 3, 3, "Deploy: Fuse (1) on an enemy unit: 6 damage to it and 3 to its neighbours.", {},
    "Rite · The lost workshop: her old workshop appears on the next map. Reach it.", "“The old powder was still dry. Stand back.”");
  path("ts_elite_kestrel", "tunnel", "Kestrel, Sapper's Tunnel", 2, 3, 3, "Sneak. Deploy: Fuse (2) on an enemy unit: 5 damage to it, 2 to its neighbours and 5 to the enemy captain.", { tsSneak: true },
    "The siege-master's lesson: beat the Pitchmaster with Kestrel on the field.", "“The Pitchmaster dug under walls. I dig under armies.”");
  path("ts_elite_kestrel", "fuse", "Kestrel, the Burning Fuse", 2, 4, 2, "Deploy: Fuse (2) on an enemy unit. Death: 6 damage to the enemy captain and 3 to every enemy unit.", {},
    "The burning fuse: Kestrel dies in 3 battles you win.", "“I've been blown up three times. Next time, I'm the bomb.”");

  base("ts_elite_mirelle", "Mirelle", { cost: 3, atk: 1, hp: 6 }, "Banner: all allies have +1 Attack while she lives. When she falls, every ally loses 1 Health.");
  path("ts_elite_mirelle", "standard", "Mirelle, Standard Reclaimed", 3, 2, 6, "Banner: all allies have +1 Attack. Once per battle, an ally that would die survives at 1 Health with 3 Armor.", {},
    "Rite · Raise the Last Banner: next act she offers her contract — win 4 battles in which none of your units fall.", "“Four fields and no one left behind. The banner flies again.”");
  path("ts_elite_mirelle", "twin", "Mirelle, Twin Standard", 3, 1, 6, "Banner: all allies have +1/+1. Enemies Mara Vesk marks lose 1 Attack.", {},
    "Two banners: win a battle with Mirelle and Mara Vesk on the field.", "“Two standards, Mara. Like the old days.”");
  path("ts_elite_mirelle", "black", "Mirelle, the Black Banner", 3, 2, 6, "Banner: all allies have +2 Attack, but each loses 1 Health at the start of your turn (not below 1).", {},
    "The black banner: win a battle after losing 20 or more health in it.", "“We bled for it. Now the banner is black, and so is our mercy.”");

  base("ts_elite_varric", "Rimefang", { cost: 2, atk: 3, hp: 4, beast: true, wolf: true }, "Hunt. +1 Attack for each other Wolf on the field.", { tsHunt: true });
  path("ts_elite_varric", "alpha", "Rimefang, Alpha of the Red-Maw", 3, 3, 5, "Hunt. Your other Wolves have +1/+1 and can attack immediately.", { tsHunt: true },
    "Rite · Alpha against alpha: the Gallows Hound's lair appears on the next map. Slay it with Rimefang alive.", "(Rimefang drops the Hound's collar at your feet and howls.)");
  path("ts_elite_varric", "father", "Rimefang, Pack-Father", 3, 3, 5, "Hunt. Deploy: summon two Wolves.", { tsHunt: true },
    "The pack: win a battle with 3 Wolves on the field.", "(The pack circles Rimefang and lowers their heads.)");
  path("ts_elite_varric", "maw", "Rimefang, the Maw-Breaker", 3, 3, 4, "Hunt, Devour (3). Every kill gives him +1 Attack for the battle.", { tsHunt: true },
    "The maw: Rimefang kills 10 enemy units.", "(Rimefang's muzzle is red to the eyes. He wants more.)");

  base("ts_elite_tamsin", "Tamsin", { cost: 2, atk: 1, hp: 3 }, "Deploy: spend 10 gold to give all allies +1 Attack this battle.");
  path("ts_elite_tamsin", "general", "Tamsin, Paymaster General", 2, 1, 4, "While you carry 100 or more gold, every unit you deploy gains +1/+1.", {},
    "Rite · The loan: when she joins she lends you 100 gold. Repay 150 at an Inn before the next act's boss, or she leaves and her debt collector joins that fight.", "“Paid back with interest. I knew you were good for it.”");
  path("ts_elite_tamsin", "levy", "Tamsin, Keeper of the Levy", 2, 2, 4, "Your Recruits have +1 Attack. Whenever one dies, gain 3 gold.", {},
    "The levy rolls: win a battle with 4 Recruits on the field.", "“Every name on the roll is worth something. Even the dead ones.”");
  path("ts_elite_tamsin", "ledger", "Tamsin, the Blood Ledger", 2, 1, 3, "Deploy: spend up to 30 gold; 1 damage to the enemy captain for every 3 gold spent.", {},
    "The blood ledger: spend 300 gold in one act.", "“Gold buys swords. Enough gold buys the enemy's death outright.”");

  base("ts_elite_halvek", "Grond", { cost: 4, atk: 4, hp: 9, guard: true, beast: true }, "Guard. Each time he is hit, +1 Attack this battle (up to +4).");
  path("ts_elite_halvek", "awake", "Grond, Awakened", 5, 7, 14, "Guard. Start of your turn: heal 3. Each time he is hit, +1 Attack this battle, with no cap.", { guard: true },
    "Rite · Hibernation: at an Inn in the first half of an act, let him sleep. He leaves your deck and wakes at the start of the next act.", "(Grond wakes, enormous and starving.)");
  path("ts_elite_halvek", "den", "Grond, Den Guardian", 4, 4, 10, "Guard. Beasts next to him take half damage. Each time he is hit, +1 Attack (up to +4).", { guard: true },
    "The old den: win a battle with Grond and a Handler on the field.", "(Grond settles beside the handler, guarding the young.)");
  path("ts_elite_halvek", "berserk", "Grond, Berserk", 4, 4, 9, "Charge. +1 Attack for every 2 Health he is missing.", { entry: "ready" },
    "Berserk: Grond survives a battle with 3 Health or less.", "(Grond's scars have opened. He no longer feels them.)");

  base("ts_elite_edris", "Edris", { cost: 2, atk: 3, hp: 6 }, "Pike Wall: allies next to Edris have Toll (2).");
  path("ts_elite_edris", "pass", "Edris, Warden of the Pass", 3, 3, 6, "Guard. Pike Wall: allies next to Edris have Toll (3). The first hit on each of them each turn is halved.", { guard: true },
    "Rite · Hold the Pass: a mountain pass appears on the next map — survive 6 turns there.", "“Six turns in the pass and not a step back. The pikes remember.”");
  path("ts_elite_edris", "doctrine", "Edris, Doctrine of the Pike", 3, 3, 6, "Pike Wall: allies next to Edris have Toll (2). Rally: the deployed unit gains Pike Wall.", {},
    "Disputed doctrine: beat an act boss as the Drillmaster.", "“Your drills were right, Drillmaster. Let me teach the pike your way.”");
  path("ts_elite_edris", "line", "Edris, the Bristling Line", 3, 3, 6, "All your units have Toll (2).", {},
    "The bristling line: Pike Wall kills 6 enemy units.", "“Every soldier a pike. Every pike a wall.”");

  // ── Act III ──
  base("veska_thorn", "Veska", { cost: 2, atk: 2, hp: 4 }, "Handler. Bounty (4) for kills by your beasts while Veska lives.");
  path("veska_thorn", "hunt", "Veska, the Old Hunt", 3, 2, 5, "Handler. Bounty (4) for beast kills. While Nara Fen is on the field, your beasts gain +1/+1 when deployed.", {},
    "Rite · The old hunt: Nara Fen is also in your deck. At the next Inn they reconcile.", "“Nara and I hunted these hills for six winters. Let's make it seven.”");
  path("veska_thorn", "coin", "Veska, the Coin-Hunter", 3, 3, 4, "Hunt. Bounty (8).", { tsHunt: true },
    "Sold to the abbey: the same reckoning, but Veska sells Nara to the abbey's collectors. Nara leaves; you gain 150 gold.", "“The abbey pays well for wolf-sisters. Business is business.”");
  path("veska_thorn", "bell", "Veska, the Bell-Hunter", 3, 3, 4, "Handler. Bounty (4) for beast kills. Every third turn the bell tolls: 3 damage to every enemy unit.", {},
    "The bell's sound: the Bell-Eater's lair appears on this map. Slay it with Veska alive.", "“I followed that bell for years. Now I ring it.”");

  base("ts_elite_motherwax", "Mother Wax", { cost: 2, atk: 3, hp: 5 }, "Lights a candle each turn (up to 3). Each unit you deploy snuffs one and gains +2 Health.");
  path("ts_elite_motherwax", "effigy", "Mother Wax, the Effigy-Maker", 3, 2, 5, "Candles (up to 3, +2 Health). Once per turn, when an ally dies, a 1/1 wax copy of it takes its place.", {},
    "Rite · Poured in wax: at an Inn she pours one unit card from your deck into wax. It is gone for good.", "“Hold still. The wax remembers what the flesh forgets.”");
  path("ts_elite_motherwax", "choir", "Mother of the Choir", 3, 3, 5, "Lights a candle each turn (up to 5). Each unit you deploy snuffs one and gains +2/+2.", {},
    "The Waxen Choir: win a battle with Mother Wax and Alwen on the field.", "“Five candles for five voices. Sing.”");
  path("ts_elite_motherwax", "wick", "Mother Wax, the Wick", 3, 3, 5, "Candles (up to 3, +2 Health). Death: all allies gain +2/+2 for each lit candle.", {},
    "The wick: win 3 battles with all 3 candles lit at the end.", "“When I burn out, I burn for all of you.”");

  base("ts_elite_othren", "Othren", { cost: 5, atk: 8, hp: 9 }, "Stitch: on Deploy you may sacrifice an adjacent ally; Othren gains its Attack and Health.");
  path("ts_elite_othren", "colossus", "Othren, the Stitched Colossus", 5, 8, 9, "Guard. Stitch.", { guard: true },
    "Rite · The great stitching: at an Inn he stitches two unit cards from your deck into himself. Both are gone; he keeps their stats.", "“Two lives, one body. The procession grows.”");
  path("ts_elite_othren", "procession", "Othren, Master of the Procession", 5, 8, 10, "Stitch. Whenever another ally dies, Othren gains +1/+2.", {},
    "The procession: stitch 5 units in one act.", "“Every death adds a thread.”");
  path("ts_elite_othren", "surgeon", "Othren, the Penitent Surgeon", 5, 6, 9, "Deploy: fully heal all allies.", {},
    "Mercy for the stitched: his victims' procession appears on this map. Reach it and free them.", "“I sewed them together. Let me spend my life sewing people back up.”");

  base("ts_elite_sistervale", "Sister Vale", { cost: 3, atk: 2, hp: 6 }, "Start of your turn: Hymn on the enemy unit opposite her.");
  path("ts_elite_sistervale", "hymn", "Sister Vale, the Hollow Hymn", 3, 2, 6, "Start of your turn: Hymn on the strongest enemy unit. Enemy units have −1 Attack.", {},
    "Rite · The vow of silence: win 3 battles in a row without playing a tactic.", "“…” (She has not spoken since. The enemy hears her anyway.)");
  path("ts_elite_sistervale", "cantor", "Sister Vale, Cantor of the Procession", 3, 2, 7, "Start of your turn: Hymn on the enemy unit opposite her, and all allies gain 1 Armor.", {},
    "The Bellbound Procession: win a battle with Sister Vale and the Last Penitent on the field.", "“The procession walks again. I'll lead the hymn.”");
  path("ts_elite_sistervale", "unsung", "Sister Vale, the Unsung", 3, 2, 6, "Your units cannot be silenced. Start of your turn: Hymn on the two strongest enemy units.", {},
    "Silence against silence: beat the Ashen Abbot with Sister Vale on the field.", "“His silence broke. Mine never will.”");

  base("ts_elite_pale", "The Pale Confessor", { cost: 2, atk: 3, hp: 5 }, "Deploy: destroy an enemy unit with 2 Health or less, and heal your captain by its Attack.");
  path("ts_elite_pale", "absolver", "The Pale Absolver", 3, 3, 5, "Deploy: destroy an enemy unit with 5 Health or less, and heal your captain by its Attack.", {},
    "Rite · The heresy trial: he drags the Saint Beneath the Bells in as this act's boss. Beat it with him on the field.", "“The Saint confessed at the end. They always do.”");
  path("ts_elite_pale", "due", "The Confessor, Heretic's Due", 3, 3, 5, "Deploy: destroy an enemy unit with 2 Health or less. Whenever an enemy unit dies, 2 damage to the enemy captain.", {},
    "Isel's heresy: win a battle with the Confessor and Isel on the field.", "“Isel taught me every sin has a price. I collect.”");
  path("ts_elite_pale", "inquisitor", "The Pale Inquisitor", 3, 3, 5, "Deploy: destroy an enemy unit with 2 Health or less. Start of your turn: destroy an enemy unit with 2 Health or less.", {},
    "The confessions: his Deploy destroys 6 enemy units.", "“Six confessions. The seventh is already kneeling.”");

  base("ts_elite_rhett", "Rhett", { cost: 2, atk: 4, hp: 6 }, "Rise.", { tsRise: "once" });
  path("ts_elite_rhett", "peace", "Rhett, at Peace", 3, 4, 7, "Guard. Rise. Your other allies have Rise.", { guard: true, tsRise: "once" },
    "Rite · The fallen comrades: his old company's grave appears on this map. Reach it and lay them to rest.", "“They're at rest now. I'll stand watch for the living.”");
  path("ts_elite_rhett", "lord", "Rhett, the Grave-Lord", 3, 4, 6, "Rise. Whenever he rises, two 2/2 Gravebound rise with him.", { tsRise: "once" },
    "Raise them: at the same grave, raise his comrades instead.", "“Up, brothers. The watch isn't over.”");
  path("ts_elite_rhett", "risen", "Rhett, the Grave-Risen", 3, 4, 6, "Rise every time he dies, not just once, with +2 Attack each time.", { tsRise: "always" },
    "Again and again: Rhett rises 4 times in one act.", "“The grave keeps sending me back. I've stopped arguing.”");

  base("ts_elite_alwen", "Alwen", { cost: 2, atk: 3, hp: 5 }, "Deploy: choose a relic — +1 energy, heal your captain 4, or 2 Armor to all allies.");
  path("ts_elite_alwen", "saint", "Alwen, Relic-Saint", 3, 3, 5, "Deploy: choose two relics. While she lives, the first tactic you play each turn costs 0.", {},
    "Rite · The offering: at an Inn, give her one of your trinkets. It is gone for good.", "“A true relic is given, never kept.”");
  path("ts_elite_alwen", "keeper", "Alwen, Keeper of Relics", 3, 3, 6, "Choose a relic on Deploy and again at the start of each of your turns.", {},
    "The Waxen Choir: win a battle with Alwen and Mother Wax on the field.", "“Mother Wax lit the reliquary for me. It never goes dark now.”");
  path("ts_elite_alwen", "thief", "Alwen, the Relic-Thief", 3, 3, 5, "Deploy: choose a relic, and gain a random trinket you don't own for this battle.", {},
    "The hoard of relics: carry 6 trinkets.", "“Six relics? You have a collector's eye. So do I.”");

  base("ts_elite_penitent", "The Last Penitent", { cost: 2, atk: 2, hp: 3 }, "Penance: all allies gain +1 Attack this turn.");
  path("ts_elite_penitent", "aldric", "The Penitent, Ser Aldric", 2, 3, 7, "Guard. Penance: all allies gain +1 Attack this turn and +1 Health.", { guard: true },
    "Rite · The lost name: each encounter you finish with him gives a fragment of his name. On the third, he remembers — a knight.", "“Ser Aldric of the Bellward. I remember the oath now.”");
  path("ts_elite_penitent", "hask", "The Penitent, Brother Hask", 2, 2, 4, "Penance: 2 damage to every enemy unit.", {},
    "A different name: on the third fragment, he remembers he was a monk.", "“Brother Hask. I rang the bells. I'll ring them for you.”");
  path("ts_elite_penitent", "nameless", "The Nameless", 2, 3, 4, "Penance (costs 2 Health): all allies gain +2 Attack this turn.", {},
    "Forget it: on the third fragment, tell him to forget.", "“Then I am no one. No one has nothing to lose.”");

  // ── Named mercenaries ──
  E.isel_ash = { short: "Isel", paths: {}, rite: {}, line: {} };
  C.isel_ash.text = "Deploy: draw 1. Death or sacrifice: draw 2.";
  path("isel_ash", "voice", "Isel, Voice of the Choir", 2, 1, 3, "Deploy: draw 1. When sacrificed: draw 2, gain 1 energy and return to your hand.", { death: undefined, tsRole: "named" },
    "Rite · The choir's voice: sacrifice her in 3 battles.", "“Every time I burn, the choir sings louder.”");
  path("isel_ash", "reconciled", "Isel, the Reconciled", 2, 1, 3, "Deploy: draw 2. Kinship (Sereth): when sacrificed, gain 1 energy and ready an ally.", { death: undefined },
    "Reconciled: Sereth's Contested Rites end in peace.", "“Sereth and I share the fire now.”");
  path("isel_ash", "heretic", "Isel, the Ash Heretic", 2, 1, 4, "Deploy: draw 1. You may sacrifice another ally to draw 3.", { death: undefined },
    "The heresy: win a battle with Isel and the Pale Confessor on the field.", "“The Confessor showed me the heresy. It burns beautifully.”");
  E.torren_grey = { short: "Torren", paths: {}, rite: {}, line: {} };
  C.torren_grey.text = "Guard. While Torren lives, your captain takes 2 less damage from every hit.";
  path("torren_grey", "shield", "Torren, the Captain's Shield", 3, 2, 7, "Guard. Toll (2). While Torren lives, your captain takes 3 less damage from every hit.", { guard: true, tsToll: 2 },
    "Rite · Guard the captain: beat an act boss without your captain dropping below half health, Torren in your deck.", "“Not a scratch on you, Captain. That's my job.”");
  path("torren_grey", "last", "Torren, the Last Standing", 3, 2, 6, "Guard. Captain takes 2 less damage. Whenever another ally dies, Torren gains 2 Armor and +1 Attack.", { guard: true },
    "The last standing: Torren is your last unit standing in 2 battles you win.", "“Last one standing. Again. It's getting to be a habit.”");
  path("torren_grey", "sold", "Torren, the Sold Shield", 3, 4, 9, "Guard. Toll (2). Captain takes 2 less damage.", { guard: true, tsToll: 2 },
    "A sold oath: a rich patron at an Inn buys his oath for you — 150 gold.", "“Bought and paid for. I keep my bargains.”");
  E.nara_fen = { short: "Nara", paths: {}, rite: {}, line: {} };
  path("nara_fen", "mother", "Nara, the Wolf-Mother", 2, 1, 5, "Handler. Deploy: your beasts gain +1 Attack. Once per turn, when an allied beast dies, a 2/1 Wolf pup takes its place.", {},
    "Rite · Grows on her own: lose 5 beasts in one act.", "“Five gone. I'll raise five more.”");
  path("nara_fen", "hunt", "Nara, the Old Hunt", 3, 2, 5, "Handler. Deploy: your beasts gain +1 Attack. Your Hunt units strike twice as hard.", {},
    "The old hunt: Veska's reckoning ends in reconciliation.", "“Veska and I hunt together again. Pity the prey.”");
  path("nara_fen", "pack", "Nara, Pack-Speaker", 2, 1, 4, "Handler. Deploy: your beasts gain +1 Attack. Wolves you deploy gain +1/+1 and Hunt.", {},
    "The pack-speaker: win a battle with Nara and Rimefang on the field.", "“Rimefang accepted me. The whole pack listens now.”");
  // Mara Vesk stays as designed; the Old Oath can still end with her keeping the field.

  // register every path as a trained card
  for (const b of Object.keys(E)) for (const p of Object.keys(E[b].paths)) {
    const key = registerTrainedCard(b, p);
    if (key && C[key]) {
      Object.assign(C[key], { rarity: "legendary", rare: true, uncommon: false });
      if (!CARD_ART[key]) CARD_ART[key] = CARD_ART[b];
    }
  }
  for (const id of R?.deck || []) if (id !== baseCardId(id)) registerTrainedCard(baseCardId(id), id.split(":")[2]);
  window.tsEliteV2 = E;
  const ELITE_BASES = new Set(Object.keys(E));

  // elites and named mercenaries only upgrade through their rites
  const priorCanTrain = canTrainCard;
  canTrainCard = function (id) {
    if (ELITE_BASES.has(baseCardId(id)) || NAMED.includes(baseCardId(id))) return false;
    return priorCanTrain.apply(this, arguments);
  };
  window.canTrainCard = canTrainCard;

  /* ════════════════════════════════════════════════════════════════
     2. FX — what each card does in battle
     ════════════════════════════════════════════════════════════════ */
  const FX = {};
  const fx = (b, p, o) => (FX[tk(b, p)] = o);
  const all = (b, o) => {
    fx(b, null, { ...(FX[b] || {}), ...o });
    for (const p of Object.keys(E[b]?.paths || {})) FX[tk(b, p)] = { ...o, ...(FX[tk(b, p)] || {}) };
  };
  const fxOf = (u) => FX[K(u)] || {};
  const strongest = (n, skip) =>
    foesA()
      .filter((f) => !skip || !skip(f))
      .sort((a, b) => enemyAttack(b) - enemyAttack(a) || b.hp - a.hp)
      .slice(0, n);
  function snare(f) {
    if (!f) return;
    f.tsSnared = true;
    bump("snares");
    log("SNARE: " + nm(f) + " skips its next attack.");
    pop(f, false, "Snared");
  }
  function hymn(f) {
    if (!f) return;
    f.tsHymn = true;
    pop(f, false, "Hymn");
  }
  function opposite(u) {
    const list = foesA();
    return list.find((f) => f.slot === u.slot) || list.sort((a, b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
  }
  function fuse(f, turns, dmg, splash, cap) {
    if (!f) return;
    (B.tsFuses ??= []).push({ uid: f.uid, slot: f.slot, at: B.turn + turns, dmg, splash, cap });
    f.tsFuse = B.turn + turns;
    log("FUSE: a charge is planted on " + nm(f) + " (" + turns + " turn" + (turns > 1 ? "s" : "") + ").");
    pop(f, false, "Fuse " + turns);
  }
  function destroyWeak(u, limit) {
    const t = foesA()
      .filter((f) => f.hp <= limit && !f.unbreakable && !/_unit$/.test(f.id))
      .sort((a, b) => enemyAttack(b) - enemyAttack(a))[0];
    if (!t) return false;
    const heal = Math.max(0, enemyAttack(t));
    t.hp = 0;
    B.hp = Math.min(R.max, B.hp + heal);
    log(nm(u) + " absolves " + nm(t) + "; your captain heals " + heal + ".");
    pop(t, false, "Absolved");
    return true;
  }
  const relicOpts = [
    ["energy", "+1 energy"],
    ["heal", "Heal captain 4"],
    ["armor", "2 Armor to all allies"],
  ];
  function relic(kind) {
    if (kind === "energy") B.energy++;
    if (kind === "heal") B.hp = Math.min(R.max, B.hp + 4);
    if (kind === "armor") alive().forEach((a) => armor(a, 2));
    log("Alwen's relic: " + (relicOpts.find((o) => o[0] === kind)?.[1] || kind) + ".");
  }

  // Garran
  fx("garran_vale", null, { atk: () => (baseAlive("mara_vesk") ? 2 : 0) });
  // Maela
  fx("ts_elite_maela", null, { deploy: () => strongest(1).forEach(snare) });
  fx("ts_elite_maela", "queen", { deploy: () => (strongest(2).forEach(snare), addHand("ts_tok_provisions")) });
  fx("ts_elite_maela", "snare", { deploy: () => strongest(1).forEach(snare) });
  fx("ts_elite_maela", "turncoat", { deploy: () => (strongest(1).forEach(snare), (R.gold += 8), log("Maela steals 8 gold.")) });
  // Orric
  fx("ts_elite_orric", "gate", {
    deploy: (u) => (u.atk += R.tsOrricAtk || 0),
    kill: (u, f, before) => {
      R.tsOrricAtk = (R.tsOrricAtk || 0) + 1;
      u.atk++;
      if (before >= 5) {
        R.orricHealthBonus = (R.orricHealthBonus || 0) + 1;
        u.max++;
        u.hp++;
      }
    },
  });
  fx("ts_elite_orric", "revenant", { rise: (u) => [u, ...adj(u)].forEach((a) => armor(a, 3)) });
  // Rusk
  const ruskDeploy = () => (addHand("recruit"), addHand("recruit"));
  fx("ts_elite_rusk", null, { deploy: ruskDeploy });
  fx("ts_elite_rusk", "paid", { deploy: (u) => (ruskDeploy(), alive().filter(isRecruit).forEach((r) => r.atk++)), allyDeploy: (u, n) => isRecruit(n) && n.atk++ });
  fx("ts_elite_rusk", "sergeant", { turn: () => addHand("recruit"), deploy: () => alive().filter(isRecruit).forEach((r) => grow(r, 1, 1)), allyDeploy: (u, n) => isRecruit(n) && grow(n, 1, 1) });
  fx("ts_elite_rusk", "last", { deploy: ruskDeploy, allyDeath: (u, d) => isRecruit(d) && (grow(u, 1, 1), (B.enemy -= 1)) });
  // Hessa
  fx("ts_elite_hessa", null, { deploy: () => (B.tsHessa = foesA().map((f) => f.uid)) });
  fx("ts_elite_hessa", "crows", { deploy: () => { for (let i = 0; i < 2; i++) if (B.allies.length < 6) summon("raven"); R.route?.flat().forEach((n) => (n.fog = false)); } });
  fx("ts_elite_hessa", "trail", { deploy: () => alive().filter(isBeast).forEach((b) => ((b.sneakTurn = B.turn), temp(b, 1))) });
  fx("ts_elite_hessa", "fog", { attacked: () => draw(1) });
  // Bram
  fx("ts_elite_bram", "sworn", { atk: (u) => (alive().some((a) => a !== u) ? 2 : 0) });
  fx("ts_elite_bram", "lone", { atk: (u) => (alive().length === 1 && alive()[0] === u ? 3 : 0) });
  // Ysolda
  fx("ts_elite_ysolda", null, { deploy: () => shuffleIn("ts_tok_ration", 2) });
  fx("ts_elite_ysolda", "factor", { deploy: () => (shuffleIn("ts_tok_ration_f", 2), (B.warPreparations = (B.warPreparations || 0) + 1), B.energy++) });
  fx("ts_elite_ysolda", "hoard", { deploy: () => { shuffleIn("ts_tok_ration", 2); const n = Math.min(5, Math.floor(R.gold / 50)); alive().forEach((a) => armor(a, n)); log("The hoard: all allies gain " + n + " Armor."); } });
  fx("ts_elite_ysolda", "kitchen", { deploy: () => shuffleIn("ts_tok_ration_k", 2) });
  // Corven
  const rally = (extra) => (u, n) => {
    if (Math.abs(n.slot - u.slot) !== 1) return;
    grow(n, 1, 1);
    if (extra) extra(n);
    pop(n, true, "Rally +1/+1");
  };
  fx("ts_elite_corven", null, { allyDeploy: rally() });
  fx("ts_elite_corven", "lord", { allyDeploy: rally((n) => (n.ready = true)) });
  fx("ts_elite_corven", "breaker", { allyDeploy: rally(), deploy: () => foesA().forEach((f) => ((f.tsNoGuard = true), (f.armor = 0))) });
  fx("ts_elite_corven", "iron", { allyDeploy: rally(), allyDeath: (u, d) => Math.abs(d.slot - u.slot) === 1 && (u.atk += Math.max(0, d.atk)) });
  // Sereth
  all("sereth_cinder", { sacrifice: (u) => { if (u.tsSerethTurn === B.turn) return; u.tsSerethTurn = B.turn; alive().forEach((a) => (armor(a, 1), temp(a, 1))); log("Sereth's confession: all allies gain 1 Armor and +1 Attack."); } });
  fx("sereth_cinder", "sole", { ...FX[tk("sereth_cinder", "sole")], sacrificeAny: () => draw(1) });
  fx("sereth_cinder", "reconciled", { ...FX[tk("sereth_cinder", "reconciled")], turn: () => baseAlive("isel_ash") && alive().forEach((a) => armor(a, 2)) });
  fx("sereth_cinder", "pyre", { death: () => { foesA().forEach((f) => tsDamageUnit(f, 4)); log("THE PYRE: 4 damage to every enemy unit."); } });
  delete FX[tk("sereth_cinder", "pyre")].sacrifice;
  // Dorran
  all("ts_elite_dorran", { atk: (u) => Math.floor((u.armor || 0) / 2), turn: (u) => armor(u, 2) });
  fx("ts_elite_dorran", "wall", { atk: (u) => Math.floor((u.armor || 0) / 2), turn: (u) => { armor(u, 2); adj(u).forEach((a) => armor(a, Math.floor((u.armor || 0) / 2))); } });
  fx("ts_elite_dorran", "bastion", { atk: (u) => Math.floor((u.armor || 0) / 2), turn: (u) => (u.armor = Math.min(20, Math.max(2, (u.armor || 0) * 2))) });
  fx("ts_elite_dorran", "unmoving", { turn: (u) => armor(u, 2) });
  // Kestrel
  const fusePick = (turns, dmg, splash, cap) => (u) => foesA().length && pick("fuse", u, { turns, dmg, splash, cap });
  fx("ts_elite_kestrel", null, { deploy: fusePick(2, 5, 2, 0) });
  fx("ts_elite_kestrel", "powder", { deploy: fusePick(1, 6, 3, 0) });
  fx("ts_elite_kestrel", "tunnel", { deploy: fusePick(2, 5, 2, 5) });
  fx("ts_elite_kestrel", "fuse", { deploy: fusePick(2, 5, 2, 0), death: () => { B.enemy -= 6; foesA().forEach((f) => tsDamageUnit(f, 3)); log("THE BURNING FUSE: 6 to the enemy captain and 3 to every enemy unit."); } });
  // Mirelle
  fx("ts_elite_mirelle", null, { aura: () => 1, death: () => { alive().forEach((a) => (a.hp -= 1)); log("Mirelle's banner falls: every ally loses 1 Health."); } });
  fx("ts_elite_mirelle", "standard", { aura: () => 1 });
  fx("ts_elite_mirelle", "twin", { aura: () => 1, deploy: (u) => alive().forEach((a) => a !== u && grow(a, 0, 1)), allyDeploy: (u, n) => grow(n, 0, 1) });
  fx("ts_elite_mirelle", "black", { aura: () => 2, turn: () => alive().forEach((a) => (a.hp = Math.max(1, a.hp - 1))) });
  // Rimefang
  all("ts_elite_varric", { deploy: (u) => (u.hunt = true) });
  fx("ts_elite_varric", null, { deploy: (u) => (u.hunt = true), atk: (u) => alive().filter((a) => a !== u && isWolf(a)).length });
  fx("ts_elite_varric", "alpha", { deploy: (u) => { u.hunt = true; alive().filter((a) => a !== u && isWolf(a)).forEach((w) => grow(w, 1, 1)); }, allyDeploy: (u, n) => isWolf(n) && (grow(n, 1, 1), (n.ready = true)) });
  fx("ts_elite_varric", "father", { deploy: (u) => { u.hunt = true; for (let i = 0; i < 2; i++) if (B.allies.length < 6) summon("wolf"); } });
  fx("ts_elite_varric", "maw", { deploy: (u) => ((u.hunt = true), (u.devour = 3)), kill: (u) => u.atk++ });
  // Tamsin
  fx("ts_elite_tamsin", null, { deploy: () => { if (R.gold < 10) return log("Tamsin finds your purse too light."); R.gold -= 10; spent(10); alive().forEach((a) => a.atk++); log("Tamsin pays 10 gold: all allies +1 Attack."); } });
  fx("ts_elite_tamsin", "general", { allyDeploy: (u, n) => R.gold >= 100 && grow(n, 1, 1) });
  fx("ts_elite_tamsin", "levy", { deploy: () => alive().filter(isRecruit).forEach((r) => r.atk++), allyDeploy: (u, n) => isRecruit(n) && n.atk++, allyDeath: (u, d) => isRecruit(d) && (R.gold += 3) });
  fx("ts_elite_tamsin", "ledger", { deploy: () => { const n = Math.floor(Math.min(30, R.gold) / 3); if (!n) return; R.gold -= n * 3; spent(n * 3); B.enemy -= n; log("The blood ledger: " + n * 3 + " gold becomes " + n + " damage."); } });
  // Grond
  fx("ts_elite_halvek", null, { hit: (u) => (u.tsHits || 0) < 4 && (u.tsHits = (u.tsHits || 0) + 1) && u.atk++ });
  fx("ts_elite_halvek", "den", { hit: (u) => (u.tsHits || 0) < 4 && (u.tsHits = (u.tsHits || 0) + 1) && u.atk++ });
  fx("ts_elite_halvek", "awake", { hit: (u) => u.atk++, turn: (u) => (u.hp = Math.min(u.max, u.hp + 3)) });
  fx("ts_elite_halvek", "berserk", { atk: (u) => Math.floor((u.max - u.hp) / 2) });
  // Edris
  fx("ts_elite_edris", "doctrine", { allyDeploy: (u, n) => Math.abs(n.slot - u.slot) === 1 && (n.tsPikeWall = 2) });
  // Veska
  fx("veska_thorn", "hunt", { deploy: () => baseAlive("nara_fen") && alive().filter(isBeast).forEach((b) => grow(b, 1, 1)), allyDeploy: (u, n) => isBeast(n) && baseAlive("nara_fen") && grow(n, 1, 1) });
  fx("veska_thorn", "coin", { deploy: (u) => (u.hunt = true) });
  fx("veska_thorn", "bell", { turn: () => { if (B.turn % 3) return; foesA().forEach((f) => tsDamageUnit(f, 3)); log("THE BELL TOLLS: 3 damage to every enemy unit."); pop(null, false, "Bell −3"); } });
  // Mother Wax
  const candleCap = (u) => (isKey(u, "ts_elite_motherwax", "choir") ? 5 : 3);
  all("ts_elite_motherwax", {
    turn: (u) => (B.tsCandles = Math.min(candleCap(u), (B.tsCandles || 0) + 1)),
    allyDeploy: (u, n) => { if (!(B.tsCandles > 0) || B.tsCandleUid === n.uid) return; B.tsCandleUid = n.uid; B.tsCandles--; isKey(u, "ts_elite_motherwax", "choir") ? grow(n, 2, 2) : grow(n, 0, 2); pop(n, true, "Candle"); },
    chip: () => "Candles " + (B.tsCandles || 0),
  });
  fx("ts_elite_motherwax", "effigy", { ...FX[tk("ts_elite_motherwax", "effigy")], allyDeath: (u, d) => {
    if (B.tsEffigyTurn === B.turn || d.tsToken || B.allies.length >= 6) return;
    B.tsEffigyTurn = B.turn;
    (B.tsWaxQueue ??= []).push({ card: K(d), slot: d.slot });
  } });
  fx("ts_elite_motherwax", "wick", { ...FX[tk("ts_elite_motherwax", "wick")], death: () => { const n = B.tsCandles || 0; if (n) alive().forEach((a) => grow(a, 2 * n, 2 * n)); log("The wick burns out: all allies +" + 2 * n + "/+" + 2 * n + "."); } });
  // Othren
  const stitchPick = (u) => adj(u).length && pick("stitch", u, {});
  fx("ts_elite_othren", null, { deploy: stitchPick });
  fx("ts_elite_othren", "colossus", { deploy: stitchPick });
  fx("ts_elite_othren", "procession", { deploy: stitchPick, allyDeath: (u) => grow(u, 1, 2) });
  fx("ts_elite_othren", "surgeon", { deploy: () => alive().forEach((a) => (a.hp = a.max)) });
  // Sister Vale
  fx("ts_elite_sistervale", null, { turn: (u) => hymn(opposite(u)) });
  fx("ts_elite_sistervale", "hymn", { turn: () => strongest(1).forEach(hymn), foeAtk: () => -1 });
  fx("ts_elite_sistervale", "cantor", { turn: (u) => (hymn(opposite(u)), alive().forEach((a) => armor(a, 1))) });
  fx("ts_elite_sistervale", "unsung", { turn: () => strongest(2).forEach(hymn) });
  // Pale Confessor
  const confess = (limit) => (u) => destroyWeak(u, limit) && bump("paleKills");
  fx("ts_elite_pale", null, { deploy: confess(2) });
  fx("ts_elite_pale", "absolver", { deploy: confess(5) });
  fx("ts_elite_pale", "due", { deploy: confess(2), foeDeath: () => (B.enemy -= 2) });
  fx("ts_elite_pale", "inquisitor", { deploy: confess(2), turn: (u) => destroyWeak(u, 2) });
  // Rhett
  fx("ts_elite_rhett", "lord", { rise: () => { for (let i = 0; i < 2; i++) if (B.allies.length < 6) silentSummon("ts_tok_gravebound"); log("Two Gravebound rise with Rhett."); } });
  fx("ts_elite_rhett", "risen", { rise: (u, n) => (u.atk += 2 * n) });
  // Alwen
  fx("ts_elite_alwen", null, { deploy: (u) => pick("relic", u, { n: 1 }) });
  fx("ts_elite_alwen", "saint", { deploy: (u) => pick("relic", u, { n: 2 }) });
  fx("ts_elite_alwen", "keeper", { deploy: (u) => pick("relic", u, { n: 1 }), turn: (u) => pick("relic", u, { n: 1 }) });
  fx("ts_elite_alwen", "thief", {
    deploy: (u) => {
      pick("relic", u, { n: 1 });
      const pool = Object.keys(T).filter((id) => !R.trinkets.includes(id) && T[id].v2 && !T[id].retired && !T[id].boss && !T[id].company && !T[id].contract && !/^ts_token_|_chain$|_censer$|_bell$/.test(id));
      const id = pool[Math.floor(Math.random() * pool.length)];
      if (id) {
        R.trinkets.push(id);
        (B.tsBorrowed ??= []).push(id);
        log("Alwen lifts " + T[id].name + " for this battle.");
      }
    },
  });
  // Penitent
  fx("ts_elite_penitent", null, { turn: (u) => { u.hp -= 1; alive().forEach((a) => temp(a, 1)); pop(u, true, "Penance"); } });
  fx("ts_elite_penitent", "aldric", { turn: (u) => { u.hp -= 1; alive().forEach((a) => (temp(a, 1), grow(a, 0, 1))); pop(u, true, "Penance"); } });
  fx("ts_elite_penitent", "hask", { turn: (u) => { u.hp -= 1; foesA().forEach((f) => tsDamageUnit(f, 2)); pop(u, true, "Penance"); } });
  fx("ts_elite_penitent", "nameless", { turn: (u) => { u.hp -= 2; alive().forEach((a) => temp(a, 2)); pop(u, true, "Penance"); } });
  // Isel (her old deploy draw of 1 and base death draw still run)
  fx("isel_ash", null, { death: () => draw(1) });
  fx("isel_ash", "voice", { sacrificed: (u) => { draw(2); B.energy++; (B.tsReturnHand ??= []).push(K(u)); } });
  fx("isel_ash", "reconciled", { deploy: () => draw(1), sacrificed: () => { if (!baseAlive("sereth_cinder")) return; B.energy++; const r = alive().find((a) => !a.ready); if (r) r.ready = true; } });
  fx("isel_ash", "heretic", { deploy: (u) => alive().some((a) => a !== u) && pick("heresy", u, {}) });
  // Torren
  fx("torren_grey", "last", { allyDeath: (u) => (armor(u, 2), u.atk++) });
  // Nara
  fx("nara_fen", "mother", { allyDeath: (u, d) => { if (!isBeast(d) || B.tsPupTurn === B.turn || d.tsToken) return; B.tsPupTurn = B.turn; (B.tsPupQueue ??= []).push(d.slot); } });
  fx("nara_fen", "pack", { allyDeploy: (u, n) => isWolf(n) && (grow(n, 1, 1), (n.hunt = true)) });
  window.tsEliteFX = FX;

  /* ── helpers that depend on FX ── */
  const captainShield = () => Math.max(0, ...alive().map((u) => (isKey(u, "torren_grey", "shield") ? 3 : BS(u) === "torren_grey" ? 2 : 0)));
  function pikeFrom(a) {
    if (a.tsPikeWall) return a.tsPikeWall;
    const k = K(a);
    if (k === "ts_elite_edris" || k === tk("ts_elite_edris", "doctrine")) return 2;
    if (k === tk("ts_elite_edris", "pass")) return 3;
    return 0;
  }
  function tollFor(t) {
    let amt = C[K(t)]?.tsToll || 0,
      src = amt ? t : null,
      pike = false;
    for (const a of adj(t)) {
      const p = pikeFrom(a);
      if (p > amt) (amt = p), (src = a), (pike = true);
    }
    const extra = window.tsExtraToll?.(t) || 0;
    if (extra > amt) (amt = extra), (src = null), (pike = false);
    if (keyAlive("ts_elite_edris", "line") && amt < 2) {
      amt = 2;
      src = alive().find((a) => isKey(a, "ts_elite_edris", "line"));
      pike = true;
    }
    return { amt, src, pike };
  }
  function silentSummon(id, slot) {
    B.tsSilent = (B.tsSilent || 0) + 1;
    const before = new Set(B.allies);
    if (Number.isInteger(slot) && !B.allies.some((x) => x.slot === slot && x.hp > 0)) tsRequestedSlot = slot;
    try {
      summon(id);
    } finally {
      B.tsSilent--;
    }
    return B.allies.find((x) => !before.has(x));
  }

  /* ── pickers (Fuse target, Stitch, Isel's heresy, Alwen's relics) ── */
  function pick(kind, src, data) {
    (B.tsPicks ??= []).push({ kind, src: src.uid, ...data });
  }
  const PICK = {
    fuse: { side: "enemy", prompt: "Kestrel: choose an enemy unit for the charge." },
    stitch: { side: "ally", optional: true, prompt: "Othren: choose an adjacent ally to stitch, or skip.", ok: (s, t) => Math.abs(t.slot - s.slot) === 1 },
    heresy: { side: "ally", optional: true, prompt: "Isel: sacrifice another ally to draw 3, or skip.", ok: (s, t) => t !== s },
    relic: { side: "option", prompt: "Alwen: choose a relic." },
  };
  function curPick() {
    while (B?.tsPicks?.length) {
      const p = B.tsPicks[0];
      const s = B.allies.find((u) => u.uid === p.src);
      const valid = s && s.hp > 0 && (PICK[p.kind].side !== "enemy" || foesA().length) && (PICK[p.kind].side !== "ally" || alive().some((t) => t !== s && PICK[p.kind].ok(s, t)));
      if (valid) return { p, s };
      B.tsPicks.shift();
    }
    return null;
  }
  function resolvePick(target, option) {
    const c = curPick();
    if (!c) return;
    const { p, s } = c;
    if (p.kind === "fuse") fuse(target, p.turns, p.dmg, p.splash, p.cap);
    if (p.kind === "stitch") {
      const gain = [Math.max(0, target.atk), target.hp];
      sacrifice(target);
      target.hp = 0;
      grow(s, gain[0], gain[1]);
      bump("stitches");
      log("STITCH: Othren takes " + nm(target) + " into himself (+" + gain[0] + "/+" + gain[1] + ").");
    }
    if (p.kind === "heresy") {
      sacrifice(target);
      target.hp = 0;
      draw(3);
      log("Isel's heresy: " + nm(target) + " burns; draw 3.");
    }
    if (p.kind === "relic") {
      relic(option);
      if (--p.n > 0) return renderBattle();
    }
    B.tsPicks.shift();
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  window.tsRitePick = function (opt) {
    const c = curPick();
    if (!c) return;
    if (opt === "skip") {
      if (!PICK[c.p.kind].optional) return;
      B.tsPicks.shift();
      return renderBattle();
    }
    resolvePick(null, opt);
  };
  const block = (fn) =>
    function () {
      const c = curPick();
      if (c) return toast(PICK[c.p.kind].prompt);
      return fn.apply(this, arguments);
    };

  /* ════════════════════════════════════════════════════════════════
     3. ENGINE — hooks into the battle
     ════════════════════════════════════════════════════════════════ */
  // deploy
  const priorSummon = summon;
  summon = function (id) {
    if (!B) return priorSummon.apply(this, arguments);
    const before = new Set(B.allies);
    const ok = priorSummon.apply(this, arguments);
    const u = B.allies.find((x) => !before.has(x));
    if (!u) return ok;
    if (B.tsSilent) return ok;
    const c = C[K(u)] || {};
    if (c.tsWages) {
      R.gold = Math.max(0, R.gold - c.tsWages);
      spent(c.tsWages);
      if (BS(u) === "ts_elite_rusk") rs("ts_elite_rusk").wagesPaid = (rs("ts_elite_rusk").wagesPaid || 0) + c.tsWages;
      log(nm(u) + " takes " + c.tsWages + " gold in wages.");
    }
    if (c.tsHunt) u.hunt = true;
    try {
      fxOf(u).deploy?.(u);
      for (const a of alive()) if (a !== u) fxOf(a).allyDeploy?.(a, u);
    } catch (e) {
      console.warn("ts-elites-v2 deploy", e);
    }
    return ok;
  };
  // wages: no gold, no deploy
  const priorPlay = play;
  play = function (i) {
    const id = B?.hand?.[i];
    const w = id && C[id]?.tsWages;
    if (w && R.gold < w) {
      if (baseCardId(id) === "ts_elite_rusk") {
        const s = rs("ts_elite_rusk"),
          a = actC(s);
        if (B.tsRuskFail !== B.turn) {
          B.tsRuskFail = B.turn;
          a.fails = (a.fails || 0) + 1;
        }
        if (a.fails >= 2) {
          const di = R.deck.indexOf(id);
          if (di >= 0) R.deck.splice(di, 1);
          B.hand.splice(i, 1);
          R.journal.push("Rusk the Unpaid walked out. Twice unpaid is once too many.");
          toast("Rusk walks out: twice unpaid in one act.");
          return renderBattle();
        }
      }
      return toast(C[id].name + " wants " + w + " gold in wages.");
    }
    return priorPlay.apply(this, arguments);
  };
  play = block(play);
  // costs: Rusk makes Recruits free, Alwen makes the first tactic free
  const priorCost = battleCardCost;
  battleCardCost = function (id) {
    const c = priorCost.apply(this, arguments);
    if (!B || !C[id]) return c;
    if (baseCardId(id) === "recruit" && keyAlive("ts_elite_rusk", "paid")) return 0;
    if (C[id].type !== "unit" && keyAlive("ts_elite_alwen", "saint") && B.tsAlwenFree !== B.turn) return 0;
    return c;
  };
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const freeAlwen = id && C[id]?.type !== "unit" && battleCardCost(id) === 0 && keyAlive("ts_elite_alwen", "saint") && B.tsAlwenFree !== B.turn && C[id].cost > 0;
    const r = priorPay.apply(this, arguments);
    if (id && C[id]?.type !== "unit") {
      bump("tactics");
      if (freeAlwen) B.tsAlwenFree = B.turn;
      if (/^ts_tok_ration/.test(id)) bump("rations");
    }
    return r;
  };
  // sneak, guard
  const priorSneak = unitSneaks;
  unitSneaks = function (u) {
    return priorSneak.apply(this, arguments) || (!!u && B?.allies?.includes(u) && !!C[K(u)]?.tsSneak);
  };
  const priorGuard = unitGuard;
  unitGuard = function (u) {
    if (u?.tsNoGuard) return false;
    if (priorGuard.apply(this, arguments)) return true;
    return !!(u && B?.allies?.includes(u) && adj(u).some((a) => isKey(a, "garran_vale", "oath")));
  };
  window.unitGuard = unitGuard;
  // attack values
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!u || foe || !B || !B.allies.includes(u)) return a;
    a += fxOf(u).atk?.(u) || 0;
    for (const s of alive()) a += fxOf(s).aura?.(s, u) || 0;
    if (unitHunts(u) && keyAlive("nara_fen", "hunt")) a *= 2;
    return a;
  };
  window.effectiveAttack = effectiveAttack;
  const priorEnemyAtk = enemyAttack;
  enemyAttack = function (f) {
    let a = priorEnemyAtk.apply(this, arguments);
    if (!B || !f) return a;
    for (const s of alive()) a += fxOf(s).foeAtk?.(s, f) || 0;
    if (f.maraVulnerable && keyAlive("ts_elite_mirelle", "twin")) a -= 1;
    return Math.max(0, a);
  };
  // snare and hymn: the enemy waits. Also used to know which enemy is acting.
  const priorWait = abbessWaiting;
  abbessWaiting = function (f) {
    if (B && B.tsEnemyPhase && B.allies) {
      // settle the captain's shield for the hit before this one
      if (Number.isFinite(B.tsHpMark) && B.hp < B.tsHpMark) {
        const back = Math.min(B.tsHpMark - B.hp, B.tsShieldNow || 0);
        if (back) {
          B.hp += back;
          log("Torren shields your captain (" + back + ").");
        }
      }
      B.tsHpMark = B.hp;
      B.tsShieldNow = captainShield();
      B.tsActing = f;
    }
    if (f && (f.tsSnared || f.tsHymn)) return true;
    return priorWait.apply(this, arguments);
  };
  // enemy hits: Toll, Orric's interception, Grond, Garran
  const priorHit = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target, damage) {
    const enemyTurn = B?.tsEnemyPhase && attacker && B.tsActing === attacker;
    if (enemyTurn && target && B.allies.includes(target)) {
      const keeper = adj(target).find((a) => isKey(a, "ts_elite_orric", "keeper"));
      if (keeper && !isKey(target, "ts_elite_orric", "keeper")) {
        log("Orric steps in front of " + nm(target) + ".");
        target = keeper;
      }
      const toll = tollFor(target);
      if (toll.amt > 0 && attacker.hp > 0) {
        const before = attacker.hp;
        tsDamageUnit(attacker, toll.amt);
        const dealt = before - Math.max(0, attacker.hp);
        pop(attacker, false, "Toll −" + toll.amt);
        if (toll.src && BS(toll.src) === "garran_vale" && toll.src === target) bump("garranToll", dealt);
        if (attacker.hp <= 0) {
          if (toll.pike) bump("pikeKills");
          if (toll.src && isKey(toll.src, "garran_vale", "living")) {
            R.gold += 5;
            log("The Living Toll collects 5 gold.");
          }
          log(nm(attacker) + " dies paying the toll.");
          return;
        }
      }
    }
    B && (B.tsCurAttacker = attacker);
    const oldHp = target?.hp;
    const r = priorHit.call(this, attacker, target, damage);
    if (B) B.tsCurAttacker = null;
    if (target && B?.allies?.includes(target) && target.hp < oldHp) {
      fxOf(target).hit?.(target);
      if (unitGuard(target)) alive().filter((a) => isKey(a, "garran_vale", "paid")).forEach((g) => g.atk++);
    }
    return r;
  };
  // damage taken: snared double, Grond's den, Edris' pass, Dorran's reflection
  const priorDmg = tsDamageUnit;
  const dmgWrap = function (u, n) {
    if (!B || !u || !(n > 0)) return priorDmg.apply(this, arguments);
    if (B.foes.includes(u)) {
      if (u.tsSnared && keyAlive("ts_elite_maela", "snare")) n *= 2;
      return priorDmg.call(this, u, n);
    }
    if (B.allies.includes(u)) {
      if (isBeast(u) && adj(u).some((a) => isKey(a, "ts_elite_halvek", "den"))) n = Math.ceil(n / 2);
      if (u.tsEdris !== B.turn && adj(u).some((a) => isKey(a, "ts_elite_edris", "pass"))) {
        u.tsEdris = B.turn;
        n = Math.ceil(n / 2);
      }
      const absorbed = Math.min(u.armor || 0, n);
      const r = priorDmg.call(this, u, n);
      if (absorbed && BS(u) === "ts_elite_dorran") {
        bump("dorranAbsorb", absorbed);
        const atk = B.tsCurAttacker;
        if (isKey(u, "ts_elite_dorran", "unmoving") && atk && atk.hp > 0 && B.foes.includes(atk)) {
          B.tsCurAttacker = null;
          priorDmg.call(this, atk, absorbed);
          pop(atk, false, "Reflect −" + absorbed);
        }
      }
      return r;
    }
    return priorDmg.apply(this, arguments);
  };
  tsDamageUnit = dmgWrap;
  window.tsDamageUnit = dmgWrap;
  // kills: who struck the blow
  const priorDevour = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const old = enemy?.hp;
    const orricBefore = R?.orricHealthBonus || 0;
    const r = priorDevour.apply(this, arguments);
    if (B && enemy && old > 0 && enemy.hp <= 0 && attacker && B.allies.includes(attacker)) {
      enemy.tsKiller = attacker;
      fxOf(attacker).kill?.(attacker, enemy, orricBefore);
      if (BS(attacker) === "ts_elite_varric") bump("rimeKills");
    }
    return r;
  };
  // sacrifices
  const priorSac = sacrifice;
  sacrifice = function (u) {
    const r = priorSac.apply(this, arguments);
    if (!B || !u) return r;
    u.tsSacrificed = true;
    bump("sacs");
    if (BS(u) === "isel_ash") (B.tsC ??= {}).iselSac = 1;
    for (const s of alive()) if (s !== u) {
      fxOf(s).sacrifice?.(s, u);
      fxOf(s).sacrificeAny?.(s, u);
    }
    fxOf(u).sacrificed?.(u);
    return r;
  };
  // deaths, rises, banners, wax and pups
  let cleaning = 0;
  const priorCleanup = cleanup;
  cleanup = function () {
    if (!B || cleaning > 3) return priorCleanup.apply(this, arguments);
    cleaning++;
    try {
      // Mirelle's reclaimed standard
      const std = alive().find((a) => isKey(a, "ts_elite_mirelle", "standard"));
      if (!B.tsStandardUsed) {
        const dying = B.allies.find((a) => a.hp <= 0 && !a.tsSacrificed && a !== std && (std || false));
        if (dying && std) {
          B.tsStandardUsed = true;
          dying.hp = 1;
          armor(dying, 3);
          log("The reclaimed standard holds " + nm(dying) + " on their feet.");
        }
      }
      const beforeA = [...B.allies],
        beforeF = [...B.foes];
      const r = priorCleanup.apply(this, arguments);
      if (!B) return r;
      const goneA = beforeA.filter((u) => !B.allies.includes(u) && u.hp <= 0);
      const goneF = beforeF.filter((u) => !B.foes.includes(u) && u.hp <= 0);
      let again = false;
      for (const d of goneA) {
        const base = BS(d);
        (B.tsDead ??= []).push(base);
        if (isRecruit(d)) bump("recruitDeaths");
        if (isBeast(d)) bump("beastDeaths");
        if (d.tsToken || d.tsRisenCopy) {
          const at = B.discard.lastIndexOf(K(d));
          if (at >= 0 && d.tsToken) B.discard.splice(at, 1);
        }
        const f = fxOf(d);
        try {
          f.death?.(d);
        } catch (e) {
          console.warn(e);
        }
        for (const a of alive()) fxOf(a).allyDeath?.(a, d);
        // Rise
        const c = C[K(d)] || {};
        const peace = alive().some((a) => isKey(a, "ts_elite_rhett", "peace"));
        const uses = (B.tsRiseUses ??= {});
        const tag = K(d) + "@" + (d.tsOrigin || d.uid);
        const can = c.tsRise === "always" || ((c.tsRise === "once" || peace) && !uses[tag]);
        if (can && !d.tsToken) {
          uses[tag] = (uses[tag] || 0) + 1;
          (B.tsRising ??= []).push({ card: K(d), slot: d.slot, origin: d.tsOrigin || d.uid, n: (d.tsRiseN || 0) + 1 });
          log(nm(d) + " will rise again.");
        }
        if (base === "ts_elite_mirelle" || f.death) again = true;
      }
      for (const f of goneF) {
        for (const a of alive()) fxOf(a).foeDeath?.(a, f);
        const killer = f.tsKiller;
        if (killer) {
          if (isBeast(killer) && alive().some((a) => BS(a) === "veska_thorn" && !isKey(a, "veska_thorn", "coin"))) R.gold += 4;
        }
        if (keyAlive("veska_thorn", "coin")) R.gold += 8;
      }
      if (B.tsReturnHand?.length) {
        for (const k of B.tsReturnHand.splice(0)) {
          const at = B.discard.lastIndexOf(k);
          if (at >= 0) B.discard.splice(at, 1);
          addHand(k);
        }
      }
      if (B.tsWaxQueue?.length) {
        for (const w of B.tsWaxQueue.splice(0)) {
          const u = silentSummon(w.card, w.slot);
          if (u) {
            u.atk = 1;
            u.hp = 1;
            u.max = 1;
            u.tsToken = true;
            log("A wax copy of " + nm(u) + " takes its place.");
          }
        }
      }
      if (B.tsPupQueue?.length) {
        for (const s of B.tsPupQueue.splice(0)) {
          const u = silentSummon("ts_tok_pup", s);
          if (u) u.tsToken = true;
        }
      }
      // Desertion
      if (B.hp < R.max / 2) {
        for (const u of alive()) if (C[K(u)]?.tsDesert) {
          B.allies.splice(B.allies.indexOf(u), 1);
          B.discard.push(K(u));
          log(nm(u) + " deserts the battle.");
        }
      }
      if ((again || goneA.length) && B.allies.some((u) => u.hp <= 0)) priorCleanup.apply(this, arguments);
      B.tsMinHp = Math.min(B.tsMinHp ?? B.hp, B.hp);
      return r;
    } finally {
      cleaning--;
    }
  };
  // player attacks: Last Stand extra attacks, Hessa draws
  const priorEnemyTarget = enemyTarget;
  enemyTarget = function (i) {
    if (B) B.tsEnemyPhase = false;
    const a = !targeting && attack !== null ? B?.allies?.[attack] : null;
    const wasReady = a?.ready;
    const r = priorEnemyTarget.apply(this, arguments);
    if (a && wasReady && !a.ready && a.hp > 0 && B) {
      fxOf(a).attacked?.(a);
      const ls = C[K(a)]?.tsLS || 0;
      if (ls && alive().length === 1) {
        B.tsLS = B.tsLS || {};
        const used = B.tsLS[a.uid + ":" + B.turn] || 0;
        if (used < ls) {
          B.tsLS[a.uid + ":" + B.turn] = used + 1;
          a.ready = true;
          log("LAST STAND: " + nm(a) + " attacks again.");
          renderBattle();
        }
      }
    }
    return r;
  };
  enemyTarget = block(enemyTarget);
  window.enemyTarget = enemyTarget;
  const priorAllyTarget = allyTarget;
  allyTarget = function (i) {
    const c = curPick();
    if (c && PICK[c.p.kind].side === "ally") {
      const t = B.allies[i];
      if (!t || t.hp <= 0 || t === c.s || !PICK[c.p.kind].ok(c.s, t)) return toast(PICK[c.p.kind].prompt);
      return resolvePick(t);
    }
    if (c) return toast(PICK[c.p.kind].prompt);
    return priorAllyTarget.apply(this, arguments);
  };
  const enemyTargetWithPick = enemyTarget;
  enemyTarget = function (i) {
    const c = curPick();
    if (c && PICK[c.p.kind].side === "enemy") {
      const t = B.foes[i];
      if (!t || t.hp <= 0) return toast(PICK[c.p.kind].prompt);
      return resolvePick(t);
    }
    return enemyTargetWithPick.apply(this, arguments);
  };
  window.enemyTarget = enemyTarget;
  if (typeof withdraw === "function") withdraw = block(withdraw);
  if (typeof cycleCard === "function") cycleCard = block(cycleCard);
  // battle start / turn flow
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const node = R?.active;
    if (node?.tsRite?.kind === "pass" && !node.encounter) {
      node.encounter = null;
    }
    const r = priorBegin.apply(this, arguments);
    if (B && !B.tsInit) {
      B.tsInit = true;
      B.tsHpStart = B.hp;
      B.tsMinHp = B.hp;
      B.tsC = B.tsC || {};
      if (node?.tsRite?.kind === "pass") {
        B.tsPass = true;
        log("HOLD THE PASS: survive 6 turns.");
      }
      // Tamsin's debt collector
      if (node?.type === "boss" && R.tsCollector && B.foes.length < 6 && C.ts_col_enforcer) {
        const u = unit("ts_col_enforcer");
        u.slot = [0, 1, 3, 4, 5, 2].find((s) => !B.foes.some((f) => f.slot === s));
        u.atk += 2;
        u.hp += 6;
        u.max += 6;
        B.foes.push(u);
        delete R.tsCollector;
        log("Tamsin's debt collector has come for what you owe.");
      }
      renderBattle();
    }
    return r;
  };
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = block(function () {
    if (B && !targeting && (typeof tsDeployChoice === "undefined" || tsDeployChoice === null) && !(B.archerShots > 0)) {
      B.tsEnemyPhase = true;
      B.tsHpMark = B.hp;
      B.tsShieldNow = captainShield();
    }
    return priorEnd.apply(this, arguments);
  });
  const priorTurn = newTurn;
  newTurn = function () {
    if (B && B.tsEnemyPhase) {
      if (Number.isFinite(B.tsHpMark) && B.hp < B.tsHpMark) B.hp += Math.min(B.tsHpMark - B.hp, B.tsShieldNow || 0);
      B.tsEnemyPhase = false;
      B.tsHpMark = null;
      B.tsActing = null;
    }
    const r = priorTurn.apply(this, arguments);
    if (!B) return r;
    try {
      B.foes.forEach((f) => {
        delete f.tsSnared;
        delete f.tsHymn;
      });
      // Hessa's scouting
      if (B.tsHessa) {
        for (const f of foesA()) if (!B.tsHessa.includes(f.uid)) f.atk = Math.max(0, f.atk - 1);
        delete B.tsHessa;
      }
      // Fuses
      if (B.tsFuses?.length) {
        const keep = [];
        for (const fz of B.tsFuses) {
          if (fz.at > B.turn) {
            keep.push(fz);
            continue;
          }
          const t = B.foes.find((f) => f.uid === fz.uid && f.hp > 0);
          const slot = t ? t.slot : fz.slot;
          if (t) tsDamageUnit(t, fz.dmg);
          foesA().filter((f) => f !== t && Math.abs(f.slot - slot) === 1).forEach((f) => tsDamageUnit(f, fz.splash));
          if (fz.cap) B.enemy -= fz.cap;
          log("BOOM: Kestrel's charge explodes.");
          pop(t || null, false, "BOOM −" + fz.dmg);
        }
        B.tsFuses = keep;
      }
      // Rise
      if (B.tsRising?.length) {
        for (const r0 of B.tsRising.splice(0)) {
          if (B.allies.length >= 6) continue;
          const at = B.discard.lastIndexOf(r0.card);
          if (at >= 0) B.discard.splice(at, 1);
          const u = silentSummon(r0.card, r0.slot);
          if (!u) continue;
          u.hp = 1;
          u.tsOrigin = r0.origin;
          u.tsRiseN = r0.n;
          bump("rises");
          if (BS(u) === "ts_elite_rhett") bump("rhettRises");
          fxOf(u).rise?.(u, r0.n);
          log(nm(u) + " RISES.");
          pop(u, true, "Rise");
        }
      }
      // Vale the Unsung: no silence
      if (keyAlive("ts_elite_sistervale", "unsung"))
        alive().forEach((u) => {
          if (u.tsSilencedNow) u.ready = true;
          u.tsSilencedNow = false;
          u.tsSilenced = 0;
        });
      for (const u of alive()) fxOf(u).turn?.(u);
      cleanup();
      // Hold the Pass
      if (B.tsPass && B.turn > 6) {
        log("The pass is held.");
        B.enemy = 0;
      }
      checkEnd() || renderBattle();
    } catch (e) {
      console.warn("ts-elites-v2 turn", e);
    }
    return r;
  };
  // render: picker banner, candle chips, rite badges
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    const r = priorRender.apply(this, arguments);
    if (!B) return r;
    B.tsMinHp = Math.min(B.tsMinHp ?? B.hp, B.hp);
    document.querySelector("#app .tsr-pick")?.remove();
    const c = curPick();
    if (c) {
      const d = PICK[c.p.kind];
      const box = document.createElement("div");
      box.className = "tsr-pick";
      box.innerHTML =
        "<b>" + d.prompt + "</b>" +
        (d.side === "option" ? relicOpts.map(([k, t]) => `<button onclick="tsRitePick('${k}')">${t}</button>`).join("") : "") +
        (d.optional ? `<button onclick="tsRitePick('skip')">Skip</button>` : "");
      (document.querySelector(".battle") || document.querySelector("#app")).appendChild(box);
    }
    const slots = document.querySelectorAll(".battle .allied-formation .formation-slot");
    for (const u of alive()) {
      const chips = [];
      const ch = fxOf(u).chip?.(u);
      if (ch) chips.push(ch);
      const t = tollFor(u).amt;
      if (t) chips.push("Toll " + t);
      if (C[K(u)]?.tsRise && !(B.tsRiseUses || {})[K(u) + "@" + (u.tsOrigin || u.uid)]) chips.push("Rise");
      if (!chips.length) continue;
      const el = slots[u.slot];
      if (el && !el.querySelector(".tsr-chip")) el.insertAdjacentHTML("beforeend", `<span class="tsr-chip">${chips.join(" · ")}</span>`);
    }
    const fslots = document.querySelectorAll(".battle .enemy-formation .formation-slot");
    for (const f of foesA()) {
      const tags = [f.tsSnared && "Snared", f.tsHymn && "Hymn", f.tsFuse && "Fuse"].filter(Boolean);
      const el = fslots[f.slot];
      if (tags.length && el && !el.querySelector(".tsr-chip")) el.insertAdjacentHTML("beforeend", `<span class="tsr-chip tsr-foe">${tags.join(" · ")}</span>`);
    }
    if (B.tsPass) {
      const head = document.querySelector(".battle-head") || document.querySelector("section.battle");
      let box = document.querySelector("#app .ts-boss-phase");
      if (!box && head) {
        box = document.createElement("div");
        box.className = "ts-boss-phase";
        head.appendChild(box);
      }
      if (box) box.innerHTML = "<b>HOLD THE PASS</b><span>Survive " + Math.max(0, 7 - B.turn) + " more enemy turn" + (7 - B.turn === 1 ? "" : "s") + ". Edris is watching.</span>";
    }
    return r;
  };

  /* ════════════════════════════════════════════════════════════════
     4. RITES — earning upgrades
     ════════════════════════════════════════════════════════════════ */
  function rs(b) {
    R.tsR = R.tsR || {};
    return (R.tsR[b] = R.tsR[b] || { joined: R.act, declined: {} });
  }
  function actC(s) {
    if (!s.ac || s.ac.act !== R.act) s.ac = { act: R.act };
    return s.ac;
  }
  function spent(n) {
    if (!R) return;
    R.tsSpend = R.tsSpend?.act === R.act ? R.tsSpend : { act: R.act, all: 0, shop: 0 };
    R.tsSpend.all += n;
  }
  const inDeck = (b) => R.deck.includes(b);
  const anyForm = (b) => R.deck.some((id) => baseCardId(id) === b);
  const capName = () => CO[R.company]?.caps?.[R.captain]?.[0] || "";
  function offer(b, p, note) {
    if (!inDeck(b)) return;
    const s = rs(b);
    if (s.done || s.declined[p]) return;
    R.tsRiteQueue = R.tsRiteQueue || [];
    if (R.tsRiteQueue.some((q) => q.b === b)) return;
    R.tsRiteQueue.push({ b, p, note });
    save();
  }
  function showOffer() {
    const q = R?.tsRiteQueue?.[0];
    if (!q) return false;
    if (!inDeck(q.b) || rs(q.b).done) {
      R.tsRiteQueue.shift();
      return showOffer();
    }
    const key = tk(q.b, q.p);
    modal(
      `<small>AN ELITE STEPS FORWARD</small><h2>${C[key].name}</h2><p class="tsr-line">${E[q.b].line[q.p]}</p>${q.note ? `<p class="tsr-note">${q.note}</p>` : ""}<div class="ts-codex-upgrade-paths">${card(key)}</div><p class="tsr-note">${E[q.b].rite[q.p]}</p><div class="actions"><button class="primary" onclick="tsRiteAnswer(true)">Take the upgrade</button><button onclick="tsRiteAnswer(false)">Keep ${E[q.b].short} unchanged</button></div>`,
      true,
    );
    document.querySelector("#modal .close")?.setAttribute("onclick", "tsRiteAnswer(false)");
    return true;
  }
  window.tsRiteAnswer = function (yes) {
    const q = R?.tsRiteQueue?.shift();
    if (!q) return closeModal();
    const s = rs(q.b);
    if (yes) upgrade(q.b, q.p);
    else s.declined[q.p] = true;
    save();
    closeModal();
    if (!showOffer() && screen === "map") map();
  };
  function upgrade(b, p) {
    const i = R.deck.indexOf(b);
    if (i < 0) return false;
    const key = tk(b, p);
    registerTrainedCard(b, p);
    R.deck[i] = key;
    rs(b).done = p;
    discover?.(key);
    R.journal.push(C[key].name + ": " + E[b].short + " took a new path.");
    if (b === "ts_elite_othren" && p === "colossus") syncColossus();
    return true;
  }
  function leave(b, why) {
    const i = R.deck.findIndex((id) => baseCardId(id) === b);
    if (i >= 0) R.deck.splice(i, 1);
    rs(b).gone = true;
    R.journal.push(why);
  }
  function syncColossus() {
    const key = tk("ts_elite_othren", "colossus");
    const s = R?.tsR?.ts_elite_othren;
    if (!C[key] || !s?.stitched) return;
    C[key].atk = 8 + s.stitched.atk;
    C[key].hp = 9 + s.stitched.hp;
    C[key].text = "Guard. Stitch. Carries " + s.stitched.names.join(" and ") + " (+" + s.stitched.atk + "/+" + s.stitched.hp + ").";
  }

  // which next-act/this-act setups each elite needs when they join or when an act starts
  function onJoin(b) {
    const s = rs(b);
    if (b === "ts_elite_tamsin" && !s.loan) {
      s.loan = { due: R.act + 1, open: true };
      R.gold += 100;
      R.journal.push("Tamsin Bloodledger lends you 100 gold. Repay 150 at an Inn before the next act's boss.");
    }
    if (b === "veska_thorn" && !anyForm("nara_fen")) s.wantLair = R.act;
    if (b === "ts_elite_othren") s.wantStop = { kind: "victims", act: R.act };
    if (b === "ts_elite_rhett") s.wantStop = { kind: "grave", act: R.act };
    if (b === "ts_elite_pale") s.forceBoss = { id: "saint", act: R.act };
    if (["ts_elite_kestrel"].includes(b)) s.wantStop = { kind: "workshop", act: R.act + 1 };
    if (["ts_elite_edris"].includes(b)) s.wantStop = { kind: "pass", act: R.act + 1 };
    if (b === "ts_elite_varric") s.wantLair = R.act + 1;
    if (b === "ts_elite_dorran") s.forceBoss = { id: "warden", act: R.act + 1 };
    if (b === "ts_elite_hessa") s.chooseBoss = R.act + 1;
    if (["ts_elite_maela", "ts_elite_ysolda", "ts_elite_mirelle"].includes(b)) s.contract = { act: R.act + 1 };
  }
  function bossNode() {
    const rows = R.route || [];
    return rows[rows.length - 1]?.[0];
  }
  function bossPool(act) {
    return act === 0
      ? (window.tsBossActOneDefinitions || []).filter((d) => !d.act || d.act === 1)
      : Object.values(window.tsBossDefinitionsV2 || {}).filter((d) => d.act === act + 1);
  }
  function placeStop(kind, b, extra = {}) {
    const rows = R.route || [];
    const from = Math.max(R.row + 2, 1),
      to = rows.length - 2;
    const cand = [];
    for (let r = from; r <= to; r++)
      for (const n of rows[r] || []) if (!n.done && !n.tsRite && !n.monster && ["battle", "event"].includes(n.type)) cand.push(n);
    const pref = cand.filter((n) => n.row >= from + 1);
    const n = (pref.length ? pref : cand)[Math.floor(Math.random() * (pref.length ? pref : cand).length)];
    if (!n) return null;
    Object.assign(n, { tsRite: { kind, b }, mod: null, fog: false, mercenary: false, ...extra });
    if (kind === "pass") n.type = "battle";
    else if (kind !== "lair") n.type = "event";
    return n;
  }
  function placeLair(id, b) {
    const n = placeStop("lair", b, { type: "battle", monster: id });
    if (n) R.journal.push("The lair of " + (window.tsMonsters?.[id]?.name || "a monster") + " is marked on your map.");
    return n;
  }
  function setupAct() {
    // called on the first map of every act and right after someone joins
    for (const b of Object.keys(R.tsR || {})) {
      const s = R.tsR[b];
      if (s.done || s.gone || !anyForm(b)) continue;
      if (s.wantStop && s.wantStop.act === R.act && !s.wantStop.placed) {
        const n = placeStop(s.wantStop.kind, b);
        s.wantStop.placed = !!n || "none";
        if (n) R.journal.push({ workshop: "Kestrel's old workshop", pass: "A mountain pass for Edris", grave: "Rhett's old company's grave", victims: "Othren's stitched procession" }[s.wantStop.kind] + " is marked on your map.");
      }
      if (Number.isInteger(s.wantLair) && s.wantLair === R.act && !s.lairPlaced) {
        s.lairPlaced = true;
        placeLair(b === "veska_thorn" ? "belleater" : "hound", b);
      }
      if (s.forceBoss && s.forceBoss.act === R.act && !s.forceBoss.set) {
        const bn = bossNode();
        if (bn && !bn.done && bossPool(R.act).some((d) => d.id === s.forceBoss.id)) {
          bn.tsBossId = s.forceBoss.id;
          s.forceBoss.set = true;
          R.journal.push(E[b].short + " has drawn " + (bossPool(R.act).find((d) => d.id === s.forceBoss.id)?.name || "a boss") + " onto your road.");
        }
      }
    }
  }

  // ── victory: the battle summary every rite reads ──
  function summary() {
    const al = alive();
    return {
      type: R.active?.type,
      mod: R.active?.mod,
      boss: B.encounter?.tsBossId,
      monster: B.tsMonster?.id,
      turn: B.turn,
      alive: al.map(BS),
      aliveUnits: al,
      dead: B.tsDead || [],
      c: B.tsC || {},
      hpLost: (B.tsHpStart || B.hp) - B.hp,
      minHp: B.tsMinHp ?? B.hp,
      candles: B.tsCandles || 0,
      guards: al.filter(unitGuard).length,
      wolves: al.filter(isWolf).length,
      recruits: al.filter(isRecruit).length,
      handler: al.some((u) => C[u.id]?.handler || C[u.id]?.role === "handler"),
    };
  }
  const has = (S, b) => S.alive.includes(b);
  const RITE = {
    garran_vale: {
      victory: (s, S) => { const a = actC(s); a.toll = (a.toll || 0) + (S.c.garranToll || 0); if (a.toll >= 40) offer("garran_vale", "living"); },
      prog: (s) => ({ oath: anyForm("mara_vesk") ? "Mara is with you — next Inn" : "Needs Mara Vesk in your deck", paid: (s.paid || []).length + "/3 Inns", living: (actC(s).toll || 0) + "/40 Toll damage this act" }),
    },
    ts_elite_maela: {
      victory: (s, S) => {
        const a = actC(s);
        a.snares = (a.snares || 0) + (S.c.snares || 0);
        if (a.snares >= 12) offer("ts_elite_maela", "snare");
        if (S.type === "boss" && s.contract?.act === R.act && !s.contract.failed) offer("ts_elite_maela", "queen", "The Black Road Run is done.");
      },
      camp: (s) => s.contract?.act === R.act && (s.contract.failed = true),
      prog: (s) => ({ queen: s.contract ? (s.contract.act > R.act ? "Contract offered next act" : s.contract.act === R.act ? (s.contract.failed ? "Failed: you stopped at an Inn" : "No Inns so far — beat the boss") : "Expired") : "—", snare: (actC(s).snares || 0) + "/12 snares this act", turncoat: "At any merchant" }),
    },
    ts_elite_orric: {
      victory: (s, S) => {
        if ((R.orricHealthBonus || 0) >= 5) offer("ts_elite_orric", "gate");
        if (has(S, "ts_elite_orric") && has(S, "garran_vale")) offer("ts_elite_orric", "keeper");
        if (S.dead.includes("ts_elite_orric")) s.died = (s.died || 0) + 1;
        if (s.died >= 3) offer("ts_elite_orric", "revenant");
      },
      prog: (s) => ({ gate: (R.orricHealthBonus || 0) + "/5 Health from kills", keeper: "Win with Garran Vale on the field", revenant: (s.died || 0) + "/3 won battles where he fell" }),
    },
    ts_elite_rusk: {
      victory: (s, S) => {
        if ((s.wagesPaid || 0) >= 30) offer("ts_elite_rusk", "paid");
        if (S.type === "boss" && R.company === 0 && R.captain === 1) offer("ts_elite_rusk", "sergeant");
        if ((S.c.recruitDeaths || 0) >= 6) offer("ts_elite_rusk", "last");
      },
      prog: (s) => ({ paid: (s.wagesPaid || 0) + "/30 gold paid · " + (actC(s).fails || 0) + "/2 missed this act", sergeant: capName() === "The Recruiter" ? "Beat an act boss" : "Only as the Recruiter", last: "6 Recruits fall in one battle you win" }),
    },
    ts_elite_hessa: {
      victory: (s, S) => {
        if (S.type === "boss" && s.chosen && s.chosen.act === R.act && has(S, "ts_elite_hessa")) offer("ts_elite_hessa", "crows");
        if (has(S, "ts_elite_hessa") && has(S, "nara_fen")) offer("ts_elite_hessa", "trail");
      },
      stop: (s, n) => { if (n.fog) { const a = actC(s); a.fog = (a.fog || 0) + 1; if (a.fog >= 4) offer("ts_elite_hessa", "fog"); } },
      prog: (s) => ({ crows: s.chosen ? "Beat " + (s.chosen.name || "the boss you chose") + " with Hessa on the field" : s.chooseBoss > R.act ? "You pick next act's boss" : "—", trail: "Win with Nara Fen on the field", fog: (actC(s).fog || 0) + "/4 fog stops this act" }),
    },
    ts_elite_bram: {
      victory: (s, S) => {
        if (s.wager === "on" && S.type === "elite") {
          if (S.turn <= 5) {
            s.wager = "won";
            offer("ts_elite_bram", "sworn", "He won his bet — or rather, you did.");
          } else {
            s.wager = "lost";
            leave("ts_elite_bram", "Bram Redknife lost his wager and deserted with 30 of your gold.");
            R.gold = Math.max(0, R.gold - 30);
            s.buyback = true;
          }
        }
        if (S.mod === "ambush" && S.alive.length === 1 && S.alive[0] === "ts_elite_bram") offer("ts_elite_bram", "lone");
      },
      prog: (s) => ({ sworn: s.wager === "on" ? "Win your next elite fight by turn 5" : s.wager === "lost" ? "Lost" : s.wager === "declined" ? "Declined" : "He'll bet you at the next Inn", bitter: s.buyback ? "Pay 60 gold at an Inn" : "Only after he deserts", lone: "Win an Ambush battle as the only survivor" }),
    },
    ts_elite_ysolda: {
      victory: (s, S) => { const a = actC(s); a.rations = (a.rations || 0) + (S.c.rations || 0); if (a.rations >= 10) offer("ts_elite_ysolda", "kitchen"); },
      buy: (s) => s.contract?.act === R.act && (R.tsSpend?.shop || 0) >= 150 && offer("ts_elite_ysolda", "factor", "The garrison is supplied."),
      tick: () => R.gold >= 250 && offer("ts_elite_ysolda", "hoard"),
      prog: (s) => ({ factor: s.contract ? (s.contract.act > R.act ? "Contract offered next act" : s.contract.act === R.act ? (R.tsSpend?.act === R.act ? R.tsSpend.shop || 0 : 0) + "/150 gold at merchants" : "Expired") : "—", hoard: R.gold + "/250 gold carried", kitchen: (actC(s).rations || 0) + "/10 Rations this act" }),
    },
    ts_elite_corven: {
      victory: (s, S) => {
        if (has(S, "ts_elite_corven") && (s.drilled || 0) < 3) s.drillNow = true;
        if (S.boss === "castellan" && has(S, "ts_elite_corven")) offer("ts_elite_corven", "breaker");
        if (S.dead.length >= 3) s.iron = (s.iron || 0) + 1;
        if (s.iron >= 2) offer("ts_elite_corven", "iron");
      },
      prog: (s) => ({ lord: (s.drilled || 0) + "/3 cards trained", breaker: "Beat the Castellan with Corven on the field", iron: (s.iron || 0) + "/2 battles with 3+ fallen" }),
    },
    sereth_cinder: {
      victory: (s, S) => { const a = actC(s); a.sacs = (a.sacs || 0) + (S.c.sacs || 0); if (a.sacs >= 6) offer("sereth_cinder", "pyre"); },
      prog: (s) => ({ sole: anyForm("isel_ash") ? "Isel is with you — next Inn" : "Needs Isel in your deck", reconciled: anyForm("isel_ash") ? "Isel is with you — next Inn" : "Needs Isel in your deck", pyre: (actC(s).sacs || 0) + "/6 sacrifices this act" }),
    },
    ts_elite_dorran: {
      victory: (s, S) => {
        if (S.boss === "warden" && has(S, "ts_elite_dorran")) offer("ts_elite_dorran", "unmoving");
        if (S.guards >= 3) offer("ts_elite_dorran", "wall");
        const a = actC(s);
        a.abs = (a.abs || 0) + (S.c.dorranAbsorb || 0);
        if (a.abs >= 30) offer("ts_elite_dorran", "bastion");
      },
      prog: (s) => ({ unmoving: s.forceBoss?.set ? "The Warden waits at the finale" : "The Warden comes in Act III", wall: "Win with 3 Guards on the field", bastion: (actC(s).abs || 0) + "/30 damage absorbed this act" }),
    },
    ts_elite_kestrel: {
      victory: (s, S) => {
        if (S.boss === "pitchmaster" && has(S, "ts_elite_kestrel")) offer("ts_elite_kestrel", "tunnel");
        if (S.dead.includes("ts_elite_kestrel")) s.died = (s.died || 0) + 1;
        if (s.died >= 3) offer("ts_elite_kestrel", "fuse");
      },
      prog: (s) => ({ powder: s.wantStop?.placed === true ? "Reach the workshop on your map" : "Her workshop appears next act", tunnel: "Beat the Pitchmaster with her on the field", fuse: (s.died || 0) + "/3 won battles where she fell" }),
    },
    ts_elite_mirelle: {
      victory: (s, S) => {
        if (s.contract?.act === R.act && !S.dead.length) {
          s.contract.n = (s.contract.n || 0) + 1;
          if (s.contract.n >= 4) offer("ts_elite_mirelle", "standard", "Four fields, and no one left behind.");
        }
        if (has(S, "ts_elite_mirelle") && has(S, "mara_vesk")) offer("ts_elite_mirelle", "twin");
        if (S.hpLost >= 20) offer("ts_elite_mirelle", "black");
      },
      prog: (s) => ({ standard: s.contract ? (s.contract.act > R.act ? "Contract offered next act" : s.contract.act === R.act ? (s.contract.n || 0) + "/4 flawless wins" : "Expired") : "—", twin: "Win with Mara Vesk on the field", black: "Win after losing 20+ health in one battle" }),
    },
    ts_elite_varric: {
      victory: (s, S) => {
        if (S.monster === "hound" && has(S, "ts_elite_varric")) offer("ts_elite_varric", "alpha");
        if (S.wolves >= 3) offer("ts_elite_varric", "father");
        s.kills = (s.kills || 0) + (S.c.rimeKills || 0);
        if (s.kills >= 10) offer("ts_elite_varric", "maw");
      },
      prog: (s) => ({ alpha: s.lairPlaced ? "Slay the Gallows Hound in its lair" : "The Hound's lair appears next act", father: "Win with 3 Wolves on the field", maw: (s.kills || 0) + "/10 kills" }),
    },
    ts_elite_tamsin: {
      victory: (s, S) => {
        if (S.recruits >= 4) offer("ts_elite_tamsin", "levy");
      },
      tick: () => (R.tsSpend?.act === R.act ? R.tsSpend.all : 0) >= 300 && offer("ts_elite_tamsin", "ledger"),
      prog: (s) => ({ general: s.loan?.open ? "Repay 150 at an Inn before Act " + (s.loan.due + 1) + "'s boss" : s.loan?.repaid ? "Repaid" : "—", levy: "Win with 4 Recruits on the field", ledger: (R.tsSpend?.act === R.act ? R.tsSpend.all : 0) + "/300 gold spent this act" }),
    },
    ts_elite_halvek: {
      victory: (s, S) => {
        if (has(S, "ts_elite_halvek") && S.handler) offer("ts_elite_halvek", "den");
        const g = S.aliveUnits.find((u) => BS(u) === "ts_elite_halvek");
        if (g && g.hp <= 3) offer("ts_elite_halvek", "berserk");
      },
      prog: (s) => ({ awake: s.sleep ? "Sleeping until Act " + (s.sleep + 1) : R.row <= 5 ? "Let him sleep at an Inn" : "Only in the first half of an act", den: "Win with a Handler on the field", berserk: "Survive a battle with 3 Health or less" }),
    },
    ts_elite_edris: {
      victory: (s, S) => {
        if (S.type === "boss" && R.company === 0 && R.captain === 2) offer("ts_elite_edris", "doctrine");
        s.pike = (s.pike || 0) + (S.c.pikeKills || 0);
        if (s.pike >= 6) offer("ts_elite_edris", "line");
        if (R.active?.tsRite?.kind === "pass") offer("ts_elite_edris", "pass", "The pass held.");
      },
      prog: (s) => ({ pass: s.wantStop?.placed === true ? "Hold the pass on your map" : "The pass appears next act", doctrine: capName() === "The Drillmaster" ? "Beat an act boss" : "Only as the Drillmaster", line: (s.pike || 0) + "/6 Pike Wall kills" }),
    },
    veska_thorn: {
      victory: (s, S) => S.monster === "belleater" && has(S, "veska_thorn") && offer("veska_thorn", "bell"),
      prog: (s) => ({ hunt: anyForm("nara_fen") ? "Nara is with you — next Inn" : "Needs Nara Fen in your deck", coin: anyForm("nara_fen") ? "Nara is with you — next Inn" : "Needs Nara Fen in your deck", bell: s.lairPlaced ? "Slay the Bell-Eater in its lair" : "Without Nara, she hunts the Bell-Eater" }),
    },
    ts_elite_motherwax: {
      victory: (s, S) => {
        if (has(S, "ts_elite_motherwax") && has(S, "ts_elite_alwen")) offer("ts_elite_motherwax", "choir");
        if (S.candles >= 3) s.wick = (s.wick || 0) + 1;
        if (s.wick >= 3) offer("ts_elite_motherwax", "wick");
      },
      prog: (s) => ({ effigy: "Pour a unit card into wax at an Inn", choir: "Win with Alwen on the field", wick: (s.wick || 0) + "/3 wins with 3 candles lit" }),
    },
    ts_elite_othren: {
      victory: (s, S) => { const a = actC(s); a.st = (a.st || 0) + (S.c.stitches || 0); if (a.st >= 5) offer("ts_elite_othren", "procession"); },
      prog: (s) => ({ colossus: "Stitch two unit cards into him at an Inn", procession: (actC(s).st || 0) + "/5 stitches this act", surgeon: s.wantStop?.placed === true ? "Reach the procession on your map" : "No room left on this map" }),
    },
    ts_elite_sistervale: {
      victory: (s, S) => {
        s.vow = (S.c.tactics || 0) ? 0 : (s.vow || 0) + 1;
        if (s.vow >= 3) offer("ts_elite_sistervale", "hymn");
        if (has(S, "ts_elite_sistervale") && has(S, "ts_elite_penitent")) offer("ts_elite_sistervale", "cantor");
        if (S.boss === "abbot" && has(S, "ts_elite_sistervale")) offer("ts_elite_sistervale", "unsung");
      },
      prog: (s) => ({ hymn: (s.vow || 0) + "/3 wins in a row without tactics", cantor: "Win with the Last Penitent on the field", unsung: "Beat the Ashen Abbot with her on the field" }),
    },
    ts_elite_pale: {
      victory: (s, S) => {
        if (S.boss === "saint" && has(S, "ts_elite_pale")) offer("ts_elite_pale", "absolver");
        if (has(S, "ts_elite_pale") && has(S, "isel_ash")) offer("ts_elite_pale", "due");
        s.kills = (s.kills || 0) + (S.c.paleKills || 0);
        if (s.kills >= 6) offer("ts_elite_pale", "inquisitor");
      },
      prog: (s) => ({ absolver: s.forceBoss?.set ? "The Saint waits at the finale" : "The Saint comes as this act's boss", due: "Win with Isel on the field", inquisitor: (s.kills || 0) + "/6 confessions" }),
    },
    ts_elite_rhett: {
      victory: (s, S) => { const a = actC(s); a.rises = (a.rises || 0) + (S.c.rhettRises || 0); if (a.rises >= 4) offer("ts_elite_rhett", "risen"); },
      prog: (s) => ({ peace: s.wantStop?.placed === true ? "Reach the grave on your map" : "No room left on this map", lord: s.wantStop?.placed === true ? "Reach the grave on your map" : "No room left on this map", risen: (actC(s).rises || 0) + "/4 rises this act" }),
    },
    ts_elite_alwen: {
      victory: (s, S) => has(S, "ts_elite_alwen") && has(S, "ts_elite_motherwax") && offer("ts_elite_alwen", "keeper"),
      tick: () => R.trinkets.length >= 6 && offer("ts_elite_alwen", "thief"),
      prog: () => ({ saint: "Offer her a trinket at an Inn", keeper: "Win with Mother Wax on the field", thief: R.trinkets.length + "/6 trinkets" }),
    },
    ts_elite_penitent: {
      stop: (s, n) => { if (n.type === "event" && !n.tsRite) s.frag = (s.frag || 0) + 1; },
      prog: (s) => ({ aldric: Math.min(3, s.frag || 0) + "/3 fragments of his name", hask: Math.min(3, s.frag || 0) + "/3 fragments", nameless: Math.min(3, s.frag || 0) + "/3 fragments" }),
    },
    isel_ash: {
      victory: (s, S) => {
        if (S.c.iselSac) s.sac = (s.sac || 0) + 1;
        if (s.sac >= 3) offer("isel_ash", "voice");
        if (has(S, "isel_ash") && has(S, "ts_elite_pale")) offer("isel_ash", "heretic");
      },
      prog: (s) => ({ voice: (s.sac || 0) + "/3 battles sacrificed", reconciled: anyForm("sereth_cinder") ? "Sereth is with you — next Inn" : "Needs Sereth in your deck", heretic: "Win with the Pale Confessor on the field" }),
    },
    torren_grey: {
      victory: (s, S) => {
        if (S.type === "boss" && S.minHp >= R.max / 2) offer("torren_grey", "shield");
        if (S.alive.length === 1 && S.alive[0] === "torren_grey") s.last = (s.last || 0) + 1;
        if (s.last >= 2) offer("torren_grey", "last");
      },
      prog: (s) => ({ shield: "Beat an act boss above half health", last: (s.last || 0) + "/2 wins as the last unit standing", sold: "150 gold at an Inn" }),
    },
    nara_fen: {
      victory: (s, S) => {
        const a = actC(s);
        a.beasts = (a.beasts || 0) + (S.c.beastDeaths || 0);
        if (a.beasts >= 5) offer("nara_fen", "mother");
        if (has(S, "nara_fen") && has(S, "ts_elite_varric")) offer("nara_fen", "pack");
      },
      prog: (s) => ({ mother: (actC(s).beasts || 0) + "/5 beasts lost this act", hunt: anyForm("veska_thorn") ? "Veska is with you — next Inn" : "Needs Veska Thorn", pack: "Win with Rimefang on the field" }),
    },
  };
  window.tsEliteRites = RITE;
  const activeRites = () => Object.keys(RITE).filter((b) => inDeck(b) && !rs(b).done);
  function riteEvent(type, ...args) {
    for (const b of activeRites()) {
      try {
        RITE[b][type]?.(rs(b), ...args);
      } catch (e) {
        console.warn("rite", b, type, e);
      }
    }
  }

  // ── joins and act changes ──
  function scanJoins() {
    R.tsR = R.tsR || {};
    for (const b of Object.keys(E)) {
      if (!inDeck(b) || R.tsR[b]) continue;
      rs(b);
      onJoin(b);
    }
  }
  function actChange() {
    if (R.tsRAct === R.act) return;
    const prev = R.tsRAct;
    R.tsRAct = R.act;
    if (!Number.isInteger(prev)) return;
    // Grond wakes
    const g = R.tsR?.ts_elite_halvek;
    if (g?.sleep && R.act >= g.sleep) {
      g.sleep = null;
      g.done = "awake";
      registerTrainedCard("ts_elite_halvek", "awake");
      R.deck.push(tk("ts_elite_halvek", "awake"));
      R.tsRiteWake = true;
      R.journal.push("Grond wakes from his long sleep — Grond, Awakened, rejoins the company.");
    }
  }
  // Tamsin's loan comes due at the next act's boss
  const priorShowStop = showStop;
  showStop = function () {
    const n = R?.active;
    if (n && n.type === "boss") {
      const t = R.tsR?.ts_elite_tamsin;
      if (t?.loan?.open && R.act >= t.loan.due) {
        t.loan.open = false;
        leave("ts_elite_tamsin", "Tamsin Bloodledger left over the unpaid loan — and sold the debt to a collector.");
        R.tsCollector = true;
      }
    }
    if (n && n.tsRite && n.type === "event" && !n.done) return riteScene(n);
    if (n && n.type === "camp") {
      const r = priorShowStop.apply(this, arguments);
      innExtras();
      return r;
    }
    if (n && n.type === "shop") {
      const r = priorShowStop.apply(this, arguments);
      shopExtras();
      return r;
    }
    return priorShowStop.apply(this, arguments);
  };
  window.showStop = showStop;
  const priorShop = shop;
  shop = function () {
    const r = priorShop.apply(this, arguments);
    shopExtras();
    return r;
  };
  window.shop = shop;

  // ── special map stops ──
  const SCENES = {
    workshop: { title: "Kestrel's Lost Workshop", label: "Workshop", mark: "⚒", text: "Under the ash, the workshop is just as she left it: barrels, fuses, a bench black with powder. Kestrel runs a hand over it and grins." },
    grave: { title: "The Grave of the Watch", label: "Grave", mark: "✝", text: "Rhett's old company lies under a row of rusted helmets. The ground is restless. Rhett kneels. “I can let them sleep, Captain. Or I can wake them.”" },
    victims: { title: "The Stitched Procession", label: "Procession", mark: "☩", text: "They shamble out of the fog: the people Othren sewed together, still walking. Othren goes pale. “I could unpick them. It would cost me everything I made of myself.”" },
  };
  function riteScene(n) {
    screen = "stop";
    header();
    const sc = SCENES[n.tsRite.kind];
    const b = n.tsRite.b;
    const ok = inDeck(b) && !rs(b).done;
    let choices = "";
    if (ok && n.tsRite.kind === "workshop") choices = `<button class="primary" onclick="tsRiteStop('powder')">Let her rebuild</button>`;
    if (ok && n.tsRite.kind === "grave") choices = `<button class="primary" onclick="tsRiteStop('peace')">Lay them to rest</button><button onclick="tsRiteStop('lord')">Raise them</button>`;
    if (ok && n.tsRite.kind === "victims") choices = `<button class="primary" onclick="tsRiteStop('surgeon')">Free them</button>`;
    $("#app").innerHTML = stopHTML("A PLACE FROM THE PAST", sc.title, ok ? sc.text : "The place is quiet. Whoever it mattered to is no longer with you.", choices + `<button onclick="tsRiteStop(null)">Move on</button>`, "road-stop-scene act-" + (R.act + 1) + " tsr-scene");
  }
  window.tsRiteStop = function (p) {
    const n = R?.active;
    if (!n?.tsRite) return;
    const b = n.tsRite.b;
    if (p) offer(b, p);
    n.tsRite.used = true;
    completeStop();
  };
  // Inn: reckonings, wagers and services
  function innExtras() {
    const box = document.querySelector("#app .journey-stop .actions");
    if (!box) return;
    const btn = [];
    const s = (b) => rs(b);
    const nid = R.active?.id;
    if (inDeck("garran_vale") && !s("garran_vale").done && !(s("garran_vale").paid || []).includes(nid) && (s("garran_vale").paid || []).length < 3)
      btn.push(`<button onclick="tsInn('garran')" ${R.gold < 50 ? "disabled" : ""}>Pay Garran's wages · 50 gold (${(s("garran_vale").paid || []).length}/3)</button>`);
    const t = R.tsR?.ts_elite_tamsin;
    if (t?.loan?.open) btn.push(`<button onclick="tsInn('tamsin')" ${R.gold < 150 ? "disabled" : ""}>Repay Tamsin · 150 gold</button>`);
    if (R.tsR?.ts_elite_bram?.buyback && !anyForm("ts_elite_bram")) btn.push(`<button onclick="tsInn('bram')" ${R.gold < 60 ? "disabled" : ""}>Buy Bram back · 60 gold</button>`);
    if (inDeck("torren_grey") && !s("torren_grey").done && !s("torren_grey").declined.sold) btn.push(`<button onclick="tsInn('torren')" ${R.gold < 150 ? "disabled" : ""}>Buy Torren's oath · 150 gold</button>`);
    if (inDeck("ts_elite_halvek") && !s("ts_elite_halvek").done && R.row <= 5 && R.act < 2) btn.push(`<button onclick="tsInn('grond')">Let Grond hibernate until next act</button>`);
    if (inDeck("ts_elite_motherwax") && !s("ts_elite_motherwax").done && !s("ts_elite_motherwax").declined.effigy) btn.push(`<button onclick="tsInn('wax')">Mother Wax: pour a unit into wax</button>`);
    if (inDeck("ts_elite_othren") && !s("ts_elite_othren").done && !s("ts_elite_othren").declined.colossus) btn.push(`<button onclick="tsInn('othren')">Othren: the great stitching</button>`);
    if (inDeck("ts_elite_alwen") && !s("ts_elite_alwen").done && R.trinkets.length && !s("ts_elite_alwen").declined.saint) btn.push(`<button onclick="tsInn('alwen')">Alwen: offer a trinket</button>`);
    if (btn.length) box.insertAdjacentHTML("afterbegin", `<div class="tsr-inn"><small>YOUR ELITES</small>${btn.join("")}</div>`);
    // Maela's run fails at any Inn
    riteEvent("camp");
    // reckonings, one per visit
    setTimeout(innScene, 60);
  }
  function innScene() {
    if (R.active?.type !== "camp" || R.active.tsSceneShown) return;
    const reck = [
      ["garran_vale", "mara_vesk", "The Old Oath", "Garran and Mara meet across the inn's long table. Old comrades, older grudges. One of them leaves tonight."],
      ["sereth_cinder", "isel_ash", "Contested Rites", "Sereth and Isel argue over the rites until the candles gutter. The choir can't hold both of them."],
      ["veska_thorn", "nara_fen", "The Old Hunt", "Veska and Nara sit at opposite ends of the fire. Six winters of hunting, and one sold wolf between them."],
    ].find(([a, b]) => inDeck(a) && !rs(a).done && anyForm(b));
    const bram = inDeck("ts_elite_bram") && !rs("ts_elite_bram").done && !rs("ts_elite_bram").wager;
    if (!reck && !bram) return;
    R.active.tsSceneShown = true;
    if (reck) {
      const [a, b, title, text] = reck;
      const opts =
        a === "garran_vale"
          ? `<button class="primary" onclick="tsReckon('garran')">Keep Garran — Mara leaves</button><button onclick="tsReckon('mara')">Keep Mara — Garran leaves</button>`
          : a === "sereth_cinder"
            ? `<button class="primary" onclick="tsReckon('burn')">Let Sereth burn Isel — she leaves</button><button onclick="tsReckon('reconcile')">Make them reconcile</button>`
            : `<button class="primary" onclick="tsReckon('reconcile2')">Make them reconcile</button><button onclick="tsReckon('sell')">Let Veska sell Nara · +150 gold</button>`;
      modal(`<small>A RECKONING AT THE INN</small><h2>${title}</h2><p>${text}</p><div class="actions">${opts}<button onclick="closeModal()">Not tonight</button></div>`, true);
      return;
    }
    modal(`<small>A WAGER AT THE INN</small><h2>Bram's Bet</h2><p class="tsr-line">“Here's a wager, Captain. Your next elite fight — win it by your fifth turn and I'm yours for good. Take longer and I walk, with thirty of your gold.”</p><div class="actions"><button class="primary" onclick="tsReckon('wager')">Take the bet</button><button onclick="tsReckon('nowager')">Refuse</button></div>`, true);
  }
  window.tsReckon = function (c) {
    closeModal();
    if (c === "garran") {
      leave("mara_vesk", "Mara Vesk walked out of the inn and out of the company. Garran stayed.");
      offer("garran_vale", "oath");
    }
    if (c === "mara") {
      leave("garran_vale", "Garran Vale left the company. Mara stayed.");
      rs("garran_vale").gone = true;
      const i = R.deck.indexOf("mara_vesk");
      if (i >= 0) {
        R.deck[i] = "trained:mara_vesk:standard";
        R.journal.push("Mara Vesk raised her old standard: Mara Vesk, the Standard Bearer.");
      }
    }
    if (c === "burn") {
      leave("isel_ash", "Sereth burned Isel's rites. Isel left the company.");
      offer("sereth_cinder", "sole");
    }
    if (c === "reconcile") {
      offer("sereth_cinder", "reconciled");
      if (inDeck("isel_ash")) {
        rs("isel_ash").declined = rs("isel_ash").declined || {};
        upgradeLater("isel_ash", "reconciled");
      }
    }
    if (c === "reconcile2") {
      offer("veska_thorn", "hunt");
      if (inDeck("nara_fen")) upgradeLater("nara_fen", "hunt");
    }
    if (c === "sell") {
      leave("nara_fen", "Veska sold Nara Fen to the abbey's collectors.");
      R.gold += 150;
      offer("veska_thorn", "coin");
    }
    if (c === "wager") rs("ts_elite_bram").wager = "on";
    if (c === "nowager") rs("ts_elite_bram").wager = "declined";
    save();
    showOffer() || showStop();
  };
  function upgradeLater(b, p) {
    R.tsRiteQueue = R.tsRiteQueue || [];
    R.tsRiteQueue.push({ b, p });
  }
  window.tsInn = function (what) {
    if (R?.active?.type !== "camp") return;
    if (what === "garran" && R.gold >= 50) {
      R.gold -= 50;
      spent(50);
      const s = rs("garran_vale");
      (s.paid = s.paid || []).push(R.active.id);
      R.journal.push("Paid Garran 50 gold of his old wages (" + s.paid.length + "/3).");
      if (s.paid.length >= 3) offer("garran_vale", "paid");
    }
    if (what === "tamsin" && R.gold >= 150) {
      R.gold -= 150;
      spent(150);
      const t = rs("ts_elite_tamsin");
      t.loan.open = false;
      t.loan.repaid = true;
      offer("ts_elite_tamsin", "general");
    }
    if (what === "bram" && R.gold >= 60) {
      R.gold -= 60;
      spent(60);
      const s = rs("ts_elite_bram");
      s.buyback = false;
      s.gone = false;
      s.done = "bitter";
      registerTrainedCard("ts_elite_bram", "bitter");
      R.deck.push(tk("ts_elite_bram", "bitter"));
      R.journal.push("You bought Bram back. He's bitter about it: Bram, the Bitter.");
    }
    if (what === "torren" && R.gold >= 150) {
      R.gold -= 150;
      spent(150);
      offer("torren_grey", "sold");
    }
    if (what === "grond") {
      const s = rs("ts_elite_halvek");
      leave("ts_elite_halvek", "Grond settled into a cave to hibernate. He'll wake when the next act begins.");
      s.gone = false;
      s.sleep = R.act + 1;
    }
    if (what === "wax") return chooseCards(1, "Mother Wax: choose a unit card to pour into wax. It is gone for good.", (ids) => {
      R.journal.push("Mother Wax poured " + C[ids[0]].name + " into wax.");
      offer("ts_elite_motherwax", "effigy");
    });
    if (what === "othren") return chooseCards(2, "Othren: choose two unit cards to stitch into him. Both are gone for good.", (ids) => {
      const s = rs("ts_elite_othren");
      s.stitched = { atk: ids.reduce((n, id) => n + (C[id].atk || 0), 0), hp: ids.reduce((n, id) => n + (C[id].hp || 0), 0), names: ids.map((id) => C[id].name) };
      syncColossus();
      offer("ts_elite_othren", "colossus");
    });
    if (what === "alwen") {
      modal(`<h2>Offer Alwen a trinket</h2><p>It is gone for good.</p><div class="trinket-grid">${R.trinkets.map((id) => `<div>${typeof trinketCard === "function" ? trinketCard(id) : T[id].name}<button onclick="tsAlwenTake('${id}')">Offer</button></div>`).join("")}</div><button onclick="closeModal()">Not now</button>`, true);
      return;
    }
    save();
    showOffer() || showStop();
  };
  window.tsAlwenTake = function (id) {
    const i = R.trinkets.indexOf(id);
    if (i < 0) return;
    R.trinkets.splice(i, 1);
    R.journal.push("Offered " + (T[id]?.name || id) + " to Alwen's reliquary.");
    closeModal();
    offer("ts_elite_alwen", "saint");
    save();
    showOffer() || showStop();
  };
  let chooseCb = null,
    chooseN = 0,
    chosen = [];
  function chooseCards(n, text, cb) {
    chooseCb = cb;
    chooseN = n;
    chosen = [];
    const opts = R.deck
      .map((id, i) => (C[id]?.type === "unit" && !ELITE_BASES.has(baseCardId(id)) && !NAMED.includes(baseCardId(id)) && !C[id].tsCap ? `<button type="button" class="unit-button" data-i="${i}" onclick="tsChooseCard(${i},this)">${card(id)}</button>` : ""))
      .join("");
    modal(`<h2>${text}</h2><div class="grid">${opts || "<p>No unit cards to choose.</p>"}</div><button onclick="closeModal()">Not now</button>`, true);
  }
  window.tsChooseCard = function (i, el) {
    if (chosen.includes(i)) return;
    chosen.push(i);
    el?.classList.add("chosen");
    if (chosen.length < chooseN) return;
    const ids = chosen.map((j) => R.deck[j]);
    chosen
      .sort((a, b) => b - a)
      .forEach((j) => R.deck.splice(j, 1));
    closeModal();
    chooseCb?.(ids);
    save();
    showOffer() || showStop();
  };
  function shopExtras() {
    if (R?.active?.type !== "shop") return;
    const box = document.querySelector("#app .road-stop-merchant .actions");
    if (!box || box.querySelector(".tsr-inn")) return;
    if (inDeck("ts_elite_maela") && !rs("ts_elite_maela").done && !rs("ts_elite_maela").declined.turncoat && !R.active.tsSold)
      box.insertAdjacentHTML("afterbegin", `<div class="tsr-inn"><small>YOUR ELITES</small><button onclick="tsSellOut()">Maela: sell out the smugglers</button></div>`);
  }
  window.tsSellOut = function () {
    if (R?.active?.type !== "shop") return;
    R.active.tsSold = true;
    R.active.tsDiscount = true;
    offer("ts_elite_maela", "turncoat", "The merchant's prices drop by a quarter.");
    save();
    showOffer();
    shop();
  };
  const priorShopCost = shopCost;
  shopCost = function (n) {
    const c = priorShopCost.apply(this, arguments);
    return R?.active?.tsDiscount ? Math.ceil(c * 0.75) : c;
  };
  const priorBuy = buy;
  buy = function () {
    const g = R?.gold;
    const r = priorBuy.apply(this, arguments);
    if (R && g > R.gold) {
      spent(g - R.gold);
      R.tsSpend.shop += g - R.gold;
      riteEvent("buy");
    }
    return r;
  };
  if (typeof buyTrinket === "function") {
    const priorBuyT = buyTrinket;
    buyTrinket = function () {
      const g = R?.gold;
      const r = priorBuyT.apply(this, arguments);
      if (R && g > R.gold) {
        spent(g - R.gold);
        R.tsSpend.shop += g - R.gold;
        riteEvent("buy");
      }
      return r;
    };
  }
  const priorCamp = camp;
  camp = function (kind) {
    const r = priorCamp.apply(this, arguments);
    if (kind === "rest" && R && anyForm("ts_elite_ysolda") && R.deck.includes(tk("ts_elite_ysolda", "kitchen"))) R.hp = Math.min(R.max, R.hp + 10);
    return r;
  };

  // ── victory / stops / map ──
  const priorVictory = window.victory;
  window.victory = victory = function () {
    let S = null;
    try {
      if (B && R) S = summary();
    } catch (e) {
      console.warn(e);
    }
    if (B?.tsBorrowed?.length) R.trinkets = R.trinkets.filter((id) => !B.tsBorrowed.includes(id));
    const r = priorVictory.apply(this, arguments);
    if (S && R) {
      riteEvent("victory", S);
      const cv = R.tsR?.ts_elite_corven;
      if (cv?.drillNow) {
        cv.drillNow = false;
        R.tsDrill = true;
      }
      save();
    }
    return r;
  };
  const priorComplete = completeStop;
  completeStop = function () {
    const n = R?.active;
    if (n) {
      riteEvent("stop", n);
      const pen = R.tsR?.ts_elite_penitent;
      if (pen && inDeck("ts_elite_penitent") && !pen.done && (pen.frag || 0) >= 3 && !pen.named) {
        pen.named = true;
        R.tsPenitent = true;
      }
    }
    return priorComplete.apply(this, arguments);
  };
  function drillModal() {
    R.tsDrill = false;
    const opts = R.deck
      .map((id, i) => (priorCanTrain(id) && C[id]?.type === "unit" && !ELITE_BASES.has(baseCardId(id)) ? `<button type="button" class="unit-button" onclick="tsDrill(${i})">${card(id)}<span>+1 Attack · +1 Health</span></button>` : ""))
      .join("");
    if (!opts) return false;
    modal(`<small>CORVEN'S DRILL</small><h2>Corven drills the company</h2><p class="tsr-line">“Give me one of them for the evening. They'll come back sharper.”</p><div class="grid">${opts}</div><button onclick="closeModal()">Skip tonight</button>`, true);
    return true;
  }
  window.tsDrill = function (i) {
    const id = R.deck[i];
    if (!priorCanTrain(id)) return;
    const key = registerTrainedCard(id);
    if (!key) return;
    R.deck[i] = key;
    const s = rs("ts_elite_corven");
    s.drilled = (s.drilled || 0) + 1;
    R.journal.push("Corven drilled " + C[id].name + " (" + s.drilled + "/3).");
    if (s.drilled >= 3) offer("ts_elite_corven", "lord");
    closeModal();
    save();
    showOffer() || map();
  };
  function penitentModal() {
    R.tsPenitent = false;
    modal(`<small>THE LOST NAME</small><h2>The Last Penitent remembers</h2><p class="tsr-line">Three fragments, three nights. Tonight he sits up with the whole name on his lips. Who was he?</p><div class="ts-codex-upgrade-paths">${["aldric", "hask", "nameless"].map((p) => `<div>${card(tk("ts_elite_penitent", p))}<button onclick="tsPenitent('${p}')">${p === "nameless" ? "Tell him to forget" : "This is who he was"}</button></div>`).join("")}</div><button onclick="tsPenitent(null)">Leave him nameless and unchanged</button>`, true);
  }
  window.tsPenitent = function (p) {
    if (p) upgrade("ts_elite_penitent", p);
    else rs("ts_elite_penitent").declined = { aldric: 1, hask: 1, nameless: 1 };
    closeModal();
    save();
    showOffer() || map();
  };
  function hessaModal() {
    const s = rs("ts_elite_hessa");
    s.chooseBoss = null;
    const pool = bossPool(R.act);
    if (!pool.length) return false;
    modal(`<small>HESSA'S CROWS</small><h2>Choose the hunt</h2><p class="tsr-line">“My crows have seen all three. Pick the one you want to kill.”</p><div class="tsr-bosses">${pool.map((d) => `<button onclick="tsHessaBoss('${d.id}')"><b>${d.name}</b><span>${d.rule || ""}</span></button>`).join("")}</div>`, true);
    return true;
  }
  window.tsHessaBoss = function (id) {
    const bn = bossNode();
    if (bn && !bn.done) bn.tsBossId = id;
    const d = bossPool(R.act).find((x) => x.id === id);
    rs("ts_elite_hessa").chosen = { act: R.act, id, name: d?.name };
    R.journal.push("Hessa's crows mark " + (d?.name || "the boss") + " as your prey.");
    closeModal();
    save();
    map();
  };
  const priorMap = window.map;
  window.map = map = function () {
    if (R && !B) {
      try {
        scanJoins();
        actChange();
        setupAct();
        riteEvent("tick");
        if (R.tsR?.ts_elite_othren?.stitched) syncColossus();
      } catch (e) {
        console.warn("ts-elites-v2 map", e);
      }
    }
    const r = priorMap.apply(this, arguments);
    if (!R || B || screen !== "map") return r;
    decorateMap();
    const modalOpen = () => !document.querySelector("#modal")?.classList.contains("hidden");
    if (modalOpen()) return r;
    setTimeout(() => {
      if (screen !== "map" || modalOpen()) return;
      const h = R.tsR?.ts_elite_hessa;
      if (h && Number.isInteger(h.chooseBoss) && h.chooseBoss === R.act && inDeck("ts_elite_hessa") && !h.done && hessaModal()) return;
      if (R.tsDrill && drillModal()) return;
      if (R.tsPenitent) return penitentModal();
      showOffer();
    }, 80);
    return r;
  };
  function decorateMap() {
    for (const n of (R.route || []).flat()) {
      if (!n.tsRite || n.done) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      const sc = SCENES[n.tsRite.kind];
      const mark = btn.querySelector(".campaign-marker"),
        name = btn.querySelector(".campaign-node-name");
      if (n.tsRite.kind === "pass") {
        if (mark) mark.textContent = "⛰";
        if (name) name.textContent = "The Pass";
      } else if (sc) {
        if (mark) mark.textContent = sc.mark;
        if (name) name.textContent = sc.label;
      }
      btn.classList.add("tsr-node");
    }
    // the rites panel in the sidebar
    const side = document.querySelector(".campaign-sidebar");
    const list = activeRites();
    if (!side || !list.length || side.querySelector(".tsr-panel")) return;
    const html = list
      .map((b) => {
        const pr = RITE[b].prog?.(rs(b)) || {};
        return `<div class="tsr-elite"><b>${C[b].name}</b>${Object.keys(E[b].paths)
          .map((p, i) => `<p class="${rs(b).declined[p] ? "tsr-declined" : ""}"><span>${i === 0 ? "Rite" : "Road"} · ${E[b].paths[p]}</span><em>${pr[p] || ""}</em></p>`)
          .join("")}</div>`;
      })
      .join("");
    const deckBtn = side.querySelector("button");
    (deckBtn || side.lastElementChild)?.insertAdjacentHTML("afterend", `<div class="rule"></div><div class="tsr-panel"><small>ELITE RITES</small>${html}</div>`);
  }
  // codex: show how each upgrade is earned
  const priorPaths = openCardUpgradePaths;
  openCardUpgradePaths = function (id) {
    if (!E[id]) return priorPaths.apply(this, arguments);
    upgradeCodexCard = id;
    upgradeCodexScroll = document.querySelector("#modal .dialog")?.scrollTop || 0;
    modal(
      '<button type="button" onclick="returnToUpgradeCodex()">Back to Cards</button><h2>' + C[id].name + ' upgrade paths</h2><p>Each elite upgrades only through their own rite and roads. One upgrade per run.</p><div class="ts-codex-upgrade-paths">' +
        Object.keys(E[id].paths).map((p) => "<div>" + card(tk(id, p)) + "<p>" + E[id].rite[p] + "</p></div>").join("") + "</div>",
      true,
    );
  };
  window.openCardUpgradePaths = openCardUpgradePaths;
})();
/* ── end ts-elites-v2 ── */

/* ── ts-elite-upgrade-art: images for the elite upgrade paths ── */
(function () {
  const ART = {
    "garran_vale:living": "assets/5916cf523168.webp",
    "garran_vale:oath": "assets/10f616f626e1.webp",
    "garran_vale:paid": "assets/20bc163be737.webp",
    "ts_elite_maela:queen": "assets/24f7e9fb1cef.webp",
    "ts_elite_maela:snare": "assets/f47cd2e0170c.webp",
    "ts_elite_maela:turncoat": "assets/3b0265bf2e58.webp",
    "ts_elite_orric:gate": "assets/915b88c6f1fd.webp",
    "ts_elite_orric:keeper": "assets/73f9ef2c1b44.webp",
    "ts_elite_orric:revenant": "assets/2780e71ba9c6.webp",
    "ts_elite_bram:bitter": "assets/65721485bfd9.webp",
    "ts_elite_bram:lone": "assets/fdd5c526d5b6.webp",
    "ts_elite_bram:sworn": "assets/8dc31b978b24.webp",
    "ts_elite_hessa:crows": "assets/6a137da752a2.webp",
    "ts_elite_hessa:fog": "assets/97d0df269ce1.webp",
    "ts_elite_hessa:trail": "assets/eb7d237615c0.webp",
    "ts_elite_rusk:last": "assets/91fac4ae3c2d.webp",
    "ts_elite_rusk:paid": "assets/90c07e43333c.webp",
    "ts_elite_rusk:sergeant": "assets/fa4b7d268d3a.webp",
    "sereth_cinder:pyre": "assets/bea2d26d7db2.webp",
    "sereth_cinder:reconciled": "assets/cf499c5695e2.webp",
    "sereth_cinder:sole": "assets/d1ce12d6ce78.webp",
    "ts_elite_corven:breaker": "assets/8f86c457511a.webp",
    "ts_elite_corven:iron": "assets/c1a687cd7b53.webp",
    "ts_elite_corven:lord": "assets/0a720571b294.webp",
    "ts_elite_ysolda:factor": "assets/1eca589c079d.webp",
    "ts_elite_ysolda:hoard": "assets/288cb92d1346.webp",
    "ts_elite_ysolda:kitchen": "assets/33b16fc1db7e.webp",
    "ts_elite_dorran:bastion": "assets/98ffc0f63d56.webp",
    "ts_elite_dorran:unmoving": "assets/13432c85f967.webp",
    "ts_elite_dorran:wall": "assets/97d4e10d466d.webp",
    "ts_elite_kestrel:fuse": "assets/c2efb0b52759.webp",
    "ts_elite_kestrel:powder": "assets/7e85f2b220cf.webp",
    "ts_elite_kestrel:tunnel": "assets/34619b255e02.webp",
    "ts_elite_mirelle:black": "assets/72af1d65f8aa.webp",
    "ts_elite_mirelle:standard": "assets/faaf28b7ddf1.webp",
    "ts_elite_mirelle:twin": "assets/c8d0005a8cf0.webp",
    "ts_elite_halvek:awake": "assets/d57f2b68fa46.webp",
    "ts_elite_halvek:berserk": "assets/154d8f2ad769.webp",
    "ts_elite_halvek:den": "assets/982118a838ce.webp",
    "ts_elite_tamsin:general": "assets/3c412cbc6878.webp",
    "ts_elite_tamsin:ledger": "assets/a5198e800881.webp",
    "ts_elite_tamsin:levy": "assets/083f89771e01.webp",
    "ts_elite_varric:alpha": "assets/6e20bde8f51e.webp",
    "ts_elite_varric:father": "assets/a0594af7d304.webp",
    "ts_elite_varric:maw": "assets/782768afac04.webp",
    "ts_elite_edris:doctrine": "assets/57f469543eef.webp",
    "ts_elite_edris:line": "assets/2805032e86c6.webp",
    "ts_elite_edris:pass": "assets/8ec03cc2b5bb.webp",
    "ts_elite_motherwax:choir": "assets/2acc7e455bb5.webp",
    "ts_elite_motherwax:effigy": "assets/3653d274d1cf.webp",
    "ts_elite_motherwax:wick": "assets/e6dd75e3823c.webp",
    "veska_thorn:bell": "assets/3d98a570e8bf.webp",
    "veska_thorn:coin": "assets/e966c051bffc.webp",
    "veska_thorn:hunt": "assets/bc32e945289b.webp",
    "ts_elite_othren:colossus": "assets/7ab43f3e11c2.webp",
    "ts_elite_othren:procession": "assets/ebe84cdb55f7.webp",
    "ts_elite_othren:surgeon": "assets/35f5873a0b70.webp",
    "ts_elite_pale:absolver": "assets/52deb208e484.webp",
    "ts_elite_pale:due": "assets/2ea9cd01a746.webp",
    "ts_elite_pale:inquisitor": "assets/62c77e8998df.webp",
    "ts_elite_sistervale:cantor": "assets/b4ec88a3391b.webp",
    "ts_elite_sistervale:hymn": "assets/ee9f4f646cd8.webp",
    "ts_elite_sistervale:unsung": "assets/3aae775017df.webp",
    "ts_elite_alwen:keeper": "assets/ce7d2d2c5d7f.webp",
    "ts_elite_alwen:saint": "assets/fe750ae9fded.webp",
    "ts_elite_alwen:thief": "assets/bb2ed1afe84b.webp",
    "ts_elite_penitent:aldric": "assets/e00f684a5ccd.webp",
    "ts_elite_penitent:hask": "assets/4f27bb577c32.webp",
    "ts_elite_penitent:nameless": "assets/05ec7ef75a39.webp",
    "ts_elite_rhett:lord": "assets/abc244f0d02b.webp",
    "ts_elite_rhett:peace": "assets/af86dabc6b10.webp",
    "ts_elite_rhett:risen": "assets/b48865b760ee.webp"
,
    "isel_ash:heretic": "assets/35f9573284d1.webp",
    "isel_ash:reconciled": "assets/b847798a7504.webp",
    "isel_ash:voice": "assets/150f49b345ec.webp",
    "nara_fen:hunt": "assets/3fa260099542.webp",
    "nara_fen:mother": "assets/03fd88109951.webp",
    "nara_fen:pack": "assets/185bdac0a3a4.webp",
    "torren_grey:last": "assets/280227be13af.webp",
    "torren_grey:shield": "assets/d3db932a97ac.webp",
    "torren_grey:sold": "assets/1a9600c975f4.webp"
  };
  for (const [k, src] of Object.entries(ART)) {
    const [base, key] = k.split(":");
    const p = cardUpgradePaths[base]?.[key];
    if (!p) continue;
    p.art = src;
    CARD_ART["trained:" + base + ":" + key] = src;
  }
})();
/* ── end ts-elite-upgrade-art ── */


/* ════════════════════════════════════════════════════════════════════
   ts-keyword-seals — every keyword is a coloured wax seal of its own colour
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const slug = (k) => String(k).toLowerCase().replace(/\(.*$/, "").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "").replace(/^snared$/, "snare");
  const WORD = /\b(Guard|Toll \(\d+\)|Toll|Pike Wall|Sneak|Charge|Hunt|Devour \(\d+\)|Devour|Snared?|Hymn|Fuse \(\d+\)|Fuse|Rise|Rally|Kinship(?: \([^)]*\))?|Bounty \(\d+\)|Bounty|Wages \(\d+\)|Wages|Last Stand|Desertion|Stitch|Penance|Banner|Deploy|Retain)(?![A-Za-z])/g;
  const LEAD = /^\s*(Guard|Charge|Hunt|Sneak|Pike Wall|Rise|Retain|Banner|Last Stand|Desertion|Stitch|Penance|Rally|Toll \(\d+\)|Devour \(\d+\)|Fuse \(\d+\)|Bounty \(\d+\)|Wages \(\d+\))\s*[.,]\s*/;
  function seal(html) {
    if (!html || html.indexOf("ts-card-info") < 0) return html;
    // keywords that open the rules text on their own ("Charge. Hunt.") live in the badge row only
    html = html.replace(/(<div class="ts-card-info">)((?:<div class="ts-keywords">[\s\S]*?<\/div>)?)<p class="ts-card-rules">([\s\S]*?)<\/p>/, (m, info, row, text) => {
      const have = [...row.matchAll(/class="ts-keyword ts-keyword-[^"]*">([^<]+)</g)].map((x) => x[1].replace(/:$/, "").trim());
      const add = [];
      let t = text, k;
      while ((k = t.match(LEAD))) {
        if (!have.includes(k[1]) && !add.includes(k[1])) add.push(k[1]);
        t = t.slice(k[0].length);
      }
      if (t === text) return m;
      const extra = add.map((w) => `<span class="ts-keyword ts-keyword-${slug(w)}">${w}</span>`).join(" ");
      if (extra) row = row ? row.replace(/<\/div>$/, " " + extra + "</div>") : '<div class="ts-keywords">' + extra + "</div>";
      return info + row + (t.trim() ? '<p class="ts-card-rules">' + t + "</p>" : "");
    });
    // badges: add the keyword's own colour class
    html = html.replace(/class="ts-keyword ts-keyword-([a-z-]+)/g, (m, k) => m + " ts-kw-" + slug(k));
    // a Deploy badge sits at the start of the rules text instead of on its own row
    html = html.replace(/(<div class="ts-keywords">)([\s\S]*?)(<\/div>)(<p class="ts-card-rules">)/, (m, open, inner, close, p) => {
      const dep = inner.match(/<span class="ts-keyword ts-keyword-deploy[^"]*">Deploy:?<\/span>/);
      if (!dep) return m;
      const rest = inner.replace(dep[0], "").trim();
      return (rest ? open + rest + close : "") + p + '<span class="ts-kwref ts-kw-deploy">Deploy</span> ';
    });
    // keywords named inside the rules text
    const parts = html.split(/(<[^>]+>)/);
    let inInfo = false, depth = 0, skip = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p) continue;
      if (p[0] === "<") {
        if (!inInfo && /class="ts-card-info"/.test(p)) {
          inInfo = true;
          depth = 1;
          continue;
        }
        if (!inInfo) continue;
        if (/^<div\b/.test(p)) depth++;
        else if (/^<\/div>/.test(p) && --depth === 0) inInfo = false;
        if (/^<span\b[^>]*\bts-(keyword|kwref)\b/.test(p)) skip++;
        else if (skip && /^<\/span>/.test(p)) skip--;
        continue;
      }
      if (!inInfo || skip) continue;
      parts[i] = p.replace(WORD, (w) => `<span class="ts-kwref ts-kw-${slug(w)}">${w}</span>`);
    }
    return parts.join("");
  }
  const prior = window.card;
  window.card = card = function () {
    return seal(prior.apply(this, arguments));
  };
})();
/* ── end ts-keyword-seals ── */

/* ════════════════════════════════════════════════════════════════════
   ts-trinkets-v2 — every trinket reworked and handled in one place
   ════════════════════════════════════════════════════════════════════
   Pools: road (common / rare), company, shop (merchant only), boss
   (trophies, strong with a drawback), heirloom (killed elites), event,
   contract and monster. Old per-trinket checks are switched off (tsOldT);
   everything below reads R.trinkets directly. */
(function () {
  const own = (id) => !!R?.trinkets?.includes(id);
  const alive = () => (B?.allies || []).filter((u) => u.hp > 0);
  const foesA = () => (B?.foes || []).filter((u) => u.hp > 0);
  const K = (u) => u?.cardId || u?.id;
  const card = (u) => C[K(u)] || C[u?.id] || {};
  const isBeast = (u) => !!(C[u.id]?.beast || card(u).beast);
  const isWolf = (u) => !!(C[u.id]?.wolf || card(u).wolf);
  const isRecruit = (u) => u && (u.id === "free_recruit" || baseCardId(K(u)) === "recruit");
  const log = (t) => typeof addLog === "function" && addLog(t);
  const addHand = (id) => B.hand.length < HAND_MAX && B.hand.push(id);
  const armor = (u, n) => u && n > 0 && (u.armor = Math.min(20, (u.armor || 0) + n));
  const temp = (u, n) => {
    u.atk += n;
    u.rwTemp = (u.rwTemp || 0) + n;
  };
  const strongest = () => foesA().sort((a, b) => enemyAttack(b) - enemyAttack(a) || b.hp - a.hp)[0];
  const S = () => (B.tsTr ??= { deployedTurn: 0, turn: 0 });

  /* ── the catalogue ────────────────────────────────────────────────
     [id, name, text, pool, extra]   pool: common | rare | company:N | shop | boss:<bossId> | heirloom | event */
  const LIST = [
    // road · common
    ["paybook", "Quartermaster’s Paybook", "Every victory pays 8 extra gold.", "common"],
    ["bedroll", "Dry Bedroll", "Resting at an Inn heals 8 more health.", "common"],
    ["signet", "Traveller’s Signet", "Draw 2 extra cards at the start of your second turn in each battle.", "common"],
    ["boots", "Boots of the Vanguard", "The first unit you deploy each battle has Charge.", "common"],
    ["emberlantern", "Lantern of Borrowed Embers", "The first enemy unit you defeat each turn draws you a card.", "common"],
    ["purse", "Merchant’s Scale", "Merchants charge 15% less.", "common"],
    ["tr_flask", "Field Surgeon’s Flask", "Win a battle without losing a unit: heal 6 health.", "common"],
    ["tr_warhorn", "Cracked War Horn", "At the start of turn 3, all allies gain +2 Attack this turn.", "common"],
    // road · rare
    ["charm", "Cracked Gate Charm", "Once per battle, survive a killing blow at 1 health.", "rare"],
    ["mapseal", "Compass of the First Step", "Gain 1 extra energy on the first turn of each battle.", "rare"],
    ["hourglass", "The Stolen Moment", "At the start of turn 4, gain 2 energy and draw 2 cards.", "rare"],
    ["blackcoin", "The Employer’s Black Coin", "Every victory pays 15 extra gold, but costs 3 health (never below 1).", "rare"],
    ["tr_chest", "Iron-Bound Field Chest", "At the end of your turn you may keep up to 3 cards instead of 2.", "rare"],
    ["tr_whiteflag", "Torn White Flag", "The first time each battle your captain falls below half health, heal 10.", "rare"],
    // Murrow's Wings
    ["pennant", "Tattered Wing Pennant", "The first unit you deploy each turn gains +1 Health.", "company:0"],
    ["musterdrum", "Drum of the Third Rank", "The third unit you deploy in a turn refunds 1 energy.", "company:0"],
    ["formation", "Clasps of the Three Arms", "At the start of your turn, if three different unit roles stand, draw a card.", "company:0", { rare: true }],
    ["casualty", "Roll of the Missing", "The first unit that falls each battle is replaced by a Recruit in its slot.", "company:0", { rare: true }],
    // Ash Choir
    ["bowl", "Copper Offering Bowl", "Every sacrifice gives 2 Armor to each other ally.", "company:1"],
    ["candle", "Red Tallow Candle", "The first tactic costing 2 or more each turn draws you a card.", "company:1"],
    ["censer", "Censer of Hungry Prayers", "Your first sacrifice each turn draws 2 cards.", "company:1", { rare: true }],
    ["ashglass", "Hourglass of Red Ash", "Your third tactic each turn deals 3 damage to every enemy unit and their captain.", "company:1", { rare: true }],
    ["redmirror", "Mirror of the Next Vessel", "Each sacrifice stores +1/+1 for the next unit you deploy (up to +3/+3).", "company:1", { rare: true }],
    // Unbroken Oath
    ["whetstone", "Whetstone of the Exile", "The first unit you deploy each battle gains +2/+2.", "company:2"],
    ["badge", "Broken Service Badge", "At the start of your turn, if you have one or two units, the weakest gains 3 Armor.", "company:2"],
    ["duelmedal", "Medal of the Last Duel", "Last Stand: your only unit gains +3 Attack.", "company:2", { rare: true }],
    ["gravebell", "The Bell That Waits", "Once per battle, the first ally that would die survives at 1 Health.", "company:2", { rare: true }],
    // Beastmasters
    ["tag", "Carved Antler Token", "The first beast you deploy each battle gains +2/+2.", "company:3"],
    ["collar", "Pack Collar", "At the start of your turn, if two or more beasts stand, draw a card.", "company:3"],
    ["twinfang", "Fangs of the Running Pack", "Wolves you deploy while another Wolf stands can attack immediately.", "company:3", { rare: true }],
    ["oakheart", "Heartwood of the Old Den", "At the start of your turn, if exactly one beast stands, it heals 3 and gains +1 Attack.", "company:3", { rare: true }],
    // merchants only
    ["tr_lens", "Appraiser’s Lens", "Card rewards offer 4 cards instead of 3.", "shop"],
    ["tr_ledger", "Moneylender’s Ledger", "After each victory, gain 10% of the gold you carry (up to 20).", "shop"],
    ["tr_pack", "Peddler’s Pack", "Merchants stock 2 more cards and 1 more trinket.", "shop"],
    ["tr_rotgut", "Cheap Rotgut", "Gain 1 extra energy on your first two turns, but your captain starts each battle 5 health lower.", "shop"],
    ["tr_bribe", "Sealed Bribe", "Elite battles start with every enemy unit Snared.", "shop"],
    ["tr_sack", "The Hoarder’s Sack", "Keep every card at the end of your turn, but draw 1 fewer card each turn.", "shop"],
    // boss trophies — strong, with a cost
    ["tr_crown", "The Castellan’s Iron Crown", "Gain 1 extra energy every turn. Draw 1 fewer card each turn.", "boss:castellan"],
    ["tr_maw", "Black-Maw Fang Necklace", "Your units deal +1 damage. Resting at an Inn heals half as much.", "boss:matriarch"],
    ["tr_veil", "The Ashen Abbess’s Veil", "The first tactic you play each turn costs 0. Your maximum health is 10 lower.", "boss:abbess", { onGain: () => ((R.max -= 10), (R.hp = Math.min(R.hp, R.max))) }],
    ["tr_collector", "The Collector’s Ledger", "Every victory pays 25 extra gold. Merchants charge 25% more.", "boss:collector"],
    ["tr_marshal", "The Marshal’s Banner", "All your units have +2 Attack. Enemy units have +1 Attack.", "boss:marshal"],
    ["tr_kettle", "The Pitchmaster’s Kettle", "At the start of your turn, deal 2 damage to every enemy unit and 1 to every allied unit.", "boss:pitchmaster"],
    // event prizes
    ["ts_crowsign", "Crow-Signed Contract", "Elite battles pay 20 extra gold.", "event"],
    ["ts_bonewhistle", "Bone Whistle", "The first beast you deploy each battle gains +2 Attack and Charge.", "event"],
    ["ts_votive", "Votive of the Nameless", "Your first sacrifice each battle draws 2 cards and gains 1 energy.", "event"],
    ["ts_ironseal", "Seal of the Unbroken", "The first unit you deploy each battle gains 5 Armor.", "event"],
    ["ts_roadtithe", "Tollkeeper’s Purse", "Every merchant you visit pays you 15 gold.", "event"],
    ["ts_wolfglass", "Wolfglass Charm", "At the start of your turn, your Wolves heal 2.", "event"],
  ];
  // heirlooms: claimed by killing an elite; they carry the elite's style, some with a price
  const HEIR = {
    garran: ["garran_chain", "Broken Toll Chain", "All your units have Toll (1)."],
    maela: ["ts_token_maela", "Snare Kit", "At the start of each battle, Snare the strongest enemy unit."],
    orric: ["ts_token_orric", "Gatekeeper’s Iron Seal", "The first unit you deploy each battle gains Guard and 4 Armor."],
    rusk: ["ts_token_rusk", "Rusk’s Unpaid Ledger", "Recruits you deploy gain +1/+1. Each time a Recruit dies, lose 1 gold."],
    hessa: ["ts_token_hessa", "Scout’s Compass", "Fog never hides your road. Enemy units in the first wave of each battle have −1 Attack."],
    bram: ["ts_token_bram", "The Red Knife", "Last Stand: your only unit attacks twice each turn."],
    ysolda: ["ts_token_ysolda", "Supply Satchel", "Each battle, shuffle a Ration into your draw pile. Resting at an Inn heals 5 more."],
    corven: ["ts_token_corven", "Marshal’s Baton", "Rally: a unit you deploy next to another ally gains +1 Attack."],
    sereth: ["sereth_censer", "Cinder Confessor’s Censer", "Whenever you sacrifice an ally, deal 2 damage to every enemy unit."],
    dorran: ["ts_token_dorran", "Ashen Bulwark", "At the start of your turn, your Guard units gain 1 Armor."],
    kestrel: ["ts_token_kestrel", "Sapper’s Last Fuse", "At the start of each battle, plant Fuse (2) on the strongest enemy unit: 5 damage, 2 to its neighbours."],
    mirelle: ["ts_token_mirelle", "Torn Standard", "All your units have +1 Attack. Whenever an ally dies, your captain loses 2 health."],
    varric: ["ts_token_varric", "Rimefang’s Fang", "Wolves you deploy gain +1 Attack and Hunt."],
    tamsin: ["ts_token_tamsin", "Blood Ledger", "At the start of each battle: with 100 or more gold, gain 1 energy; otherwise lose 3 health."],
    halvek: ["ts_token_halvek", "Grond’s Claw", "Beasts you deploy gain +1/+2."],
    edris: ["ts_token_edris", "Pikewarden’s Pin", "Your Guard units have Toll (2)."],
    veska: ["veska_bell", "Cracked Hunter’s Bell", "Bounty (3): every enemy unit you defeat pays 3 gold."],
    motherwax: ["ts_token_motherwax", "Waxen Reliquary", "The first ally that dies each battle returns as a 1/1 wax copy."],
    othren: ["ts_token_othren", "Stitching Needle", "Once per turn, when an ally dies, your weakest other ally gains its Attack."],
    sistervale: ["ts_token_sistervale", "Choir Mask", "On your first turn and every third turn, Hymn the strongest enemy unit."],
    pale: ["ts_token_pale", "Confessor’s Seal", "At the start of your turn, destroy an enemy unit with 1 Health or less... or 2 if it is alone."],
    rhett: ["ts_token_rhett", "Grave Iron", "The first ally that dies each battle Rises."],
    alwen: ["ts_token_alwen", "Reliquary Key", "Merchant trinkets cost 30% less, and elites offer an extra trinket."],
    penitent: ["ts_token_penitent", "Penitent’s Cord", "At the start of your turn, your captain loses 1 health and all allies gain +1 Attack this turn."],
  };
  HEIR.pale[2] = "At the start of your turn, destroy an enemy unit with 2 Health or less.";
  const DEF = {};
  for (const [id, name, text, pool, extra] of LIST) DEF[id] = { name, text, pool, ...(extra || {}) };
  for (const [eid, [id, name, text]] of Object.entries(HEIR)) DEF[id] = { name, text, pool: "heirloom", elite: eid, rare: true };
  // write them into T (keeping existing art keys), retire anything not listed
  const KEEP = new Set(["ts_missing_pages", ...Object.keys(T).filter((id) => /^ts_t_/.test(id))]);
  for (const id of Object.keys(T)) if (!DEF[id] && !KEEP.has(id)) T[id].retired = true;
  for (const [id, d] of Object.entries(DEF)) {
    const company = /^company:/.test(d.pool) ? +d.pool.split(":")[1] : undefined;
    T[id] = Object.assign(T[id] || {}, {
      name: d.name,
      text: d.text,
      rare: !!(d.rare || ["rare", "boss", "heirloom", "shop"].includes(d.pool.split(":")[0])),
      company,
      eventOnly: d.pool !== "common" && d.pool !== "rare" && !/^company:/.test(d.pool),
      pool: d.pool,
      v2: true,
    });
    if (company === undefined) delete T[id].company;
    if (d.pool.startsWith("boss")) T[id].boss = d.pool.split(":")[1];
  }
  const FALLBACK = { tr_flask: "bedroll", tr_chest: "purse", tr_sack: "purse", tr_warhorn: "musterdrum", tr_whiteflag: "charm", tr_lens: "hourglass", tr_ledger: "paybook", tr_pack: "purse", tr_rotgut: "candle", tr_bribe: "blackcoin", tr_crown: "heirloom", tr_maw: "twinfang", tr_veil: "censer", tr_collector: "paybook", tr_marshal: "pennant", tr_kettle: "ashglass" };
  if (typeof PORTRAIT_ART !== "undefined") {
    const fb = { tr_flask: "t_bedroll", tr_warhorn: "t_musterdrum", tr_whiteflag: "t_charm", tr_lens: "t_hourglass", tr_ledger: "t_paybook", tr_pack: "t_purse", tr_rotgut: "t_candle", tr_bribe: "t_blackcoin", tr_crown: "t_heirloom", tr_maw: "t_twinfang", tr_veil: "t_censer", tr_collector: "t_paybook", tr_marshal: "t_pennant", tr_kettle: "t_ashglass" };
    for (const [id, k] of Object.entries(fb)) if (!PORTRAIT_ART["t_" + id]) PORTRAIT_ART["t_" + id] = PORTRAIT_ART[k];
  }
  // elite roster: heirloom names and texts for the fate screen and codex
  for (const e of window.tsEliteRoster || []) {
    const h = HEIR[e.id];
    if (!h) continue;
    e.relic = h[0];
    e.heirloom = h[1];
    e.heirloomEffect = h[2];
  }
  window.tsTrinketsV2 = DEF;

  /* ── pools ───────────────────────────────────────────────────────── */
  const poolOf = (id) => T[id]?.pool || "";
  trinketPool = function () {
    return Object.keys(T).filter((id) => {
      const t = T[id];
      if (!t.v2 || t.retired || own(id)) return false;
      if (t.pool === "common" || t.pool === "rare") return true;
      return t.pool === "company:" + R.company;
    });
  };
  window.trinketPool = trinketPool;
  const shopPool = () => Object.keys(DEF).filter((id) => poolOf(id) === "shop" && !own(id));
  // merchants: one merchant-only trinket plus road trinkets
  const priorShop = shop;
  shop = function () {
    if (R?.active?.type === "shop" && !R.active.stock) {
      R.active.tsTrStocked = true;
      const r = priorShop.apply(this, arguments);
      const extra = own("tr_pack") ? 1 : 0;
      const sp = shuffle(shopPool()).slice(0, 1);
      R.active.relicStock = [...new Set([...sp, ...shuffle(trinketPool()).slice(0, 1 + extra)])];
      if (own("tr_pack")) R.active.stock = [...R.active.stock, ...cardChoices(false).slice(0, 2)];
      if (own("ts_roadtithe")) {
        R.gold += 15;
        R.journal.push("The Tollkeeper’s Purse: 15 gold from the merchant.");
      }
      save();
      return priorShop.apply(this, arguments);
    }
    return priorShop.apply(this, arguments);
  };
  window.shop = shop;
  const trinketPrice = (id) => {
    let p = poolOf(id) === "shop" ? 60 : T[id]?.rare ? 55 : 40;
    if (own("ts_token_alwen")) p = Math.round(p * 0.7);
    return shopCost(p);
  };
  window.tsTrinketPrice = trinketPrice;
  const priorBuyT = buyTrinket;
  buyTrinket = function (id) {
    if (!R.active || R.active.type !== "shop" || !R.active.relicStock?.includes(id) || own(id)) return;
    const c = trinketPrice(id);
    if (R.gold < c) return;
    R.gold -= c;
    gain(id);
    save();
    shop();
  };
  window.buyTrinket = buyTrinket;
  // prices on the merchant page follow trinketPrice
  const priorShop2 = shop;
  shop = function () {
    const r = priorShop2.apply(this, arguments);
    document.querySelectorAll("#app .road-stop-merchant .trinket-grid > div").forEach((d) => {
      const b = d.querySelector("button[onclick^=buyTrinket]");
      const id = b?.getAttribute("onclick").match(/'([^']+)'/)?.[1];
      if (!id) return;
      const c = trinketPrice(id);
      b.textContent = "Buy · " + c + " gold";
      b.disabled = R.gold < c;
      if (poolOf(id) === "shop") d.classList.add("tsr-shop-only");
    });
    return r;
  };
  window.shop = shop;
  const priorShopCost = shopCost;
  shopCost = function (n) {
    let c = priorShopCost.apply(this, arguments);
    if (own("purse")) c = Math.ceil(c * 0.85);
    if (own("tr_collector")) c = Math.ceil(c * 1.25);
    return c;
  };
  window.shopCost = shopCost;
  function gain(id) {
    if (!T[id] || own(id)) return;
    R.trinkets.push(id);
    M.seenTrinkets = M.seenTrinkets || [];
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
    DEF[id]?.onGain?.();
  }
  window.tsGainTrinket = gain;
  const priorChooseT = chooseTrinket;
  chooseTrinket = function (id) {
    const had = id && own(id);
    const r = priorChooseT.apply(this, arguments);
    if (id && !had && own(id)) DEF[id]?.onGain?.();
    return r;
  };
  window.chooseTrinket = chooseTrinket;

  /* ── battle hooks ────────────────────────────────────────────────── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin.apply(this, arguments);
    if (!B || B.tsTrInit) return r;
    B.tsTrInit = true;
    const s = S();
    try {
      if (own("ts_token_hessa")) {
        foesA().forEach((f) => (f.atk = Math.max(0, f.atk - 1)));
        s.compass = foesA().map((f) => f.uid);
      }
      if (own("mapseal")) B.energy++;
      if (own("tr_rotgut")) {
        B.energy++;
        B.hp = Math.max(1, B.hp - 5);
      }
      if (own("ts_token_tamsin")) {
        if (R.gold >= 100) B.energy++;
        else {
          B.hp = Math.max(1, B.hp - 3);
          log("The Blood Ledger takes 3 health: your purse is light.");
        }
      }
      if (own("ts_token_ysolda")) B.pile.splice(Math.floor(Math.random() * (B.pile.length + 1)), 0, "ts_tok_ration");
      if (own("ts_token_maela")) {
        const f = strongest();
        if (f) {
          f.tsSnared = true;
          log("Snare Kit: " + (C[f.id]?.name || "an enemy") + " is snared.");
        }
      }
      if (own("tr_bribe") && R.active?.type === "elite") foesA().forEach((f) => (f.tsSnared = true));
      if (own("ts_token_kestrel")) {
        const f = strongest();
        if (f) (B.tsFuses ??= []).push({ uid: f.uid, slot: f.slot, at: B.turn + 2, dmg: 5, splash: 2, cap: 0 }), (f.tsFuse = B.turn + 2);
      }
      if (own("ts_token_sistervale")) {
        const f = strongest();
        if (f) f.tsHymn = true;
      }
      s.hpStart = B.hp;
      renderBattle();
    } catch (e) {
      console.warn("ts-trinkets-v2 start", e);
    }
    return r;
  };
  // deploy
  const priorSummon = summon;
  summon = function () {
    if (!B) return priorSummon.apply(this, arguments);
    const before = new Set(B.allies);
    const r = priorSummon.apply(this, arguments);
    const u = B.allies.find((x) => !before.has(x));
    if (!u || B.tsSilent) return r;
    const s = S();
    try {
      const firstBattle = !s.firstDone;
      s.firstDone = true;
      if (s.turn !== B.turn) (s.turn = B.turn), (s.deployedTurn = 0);
      s.deployedTurn++;
      if (firstBattle) {
        if (own("boots")) u.ready = true;
        if (own("whetstone")) (u.atk += 2), (u.hp += 2), (u.max += 2);
        if (own("ts_ironseal")) armor(u, 5);
        if (own("ts_token_orric")) (u.guard = true), armor(u, 4);
      }
      if (s.deployedTurn === 1 && own("pennant")) (u.hp += 1), (u.max += 1);
      if (s.deployedTurn === 3 && own("musterdrum")) {
        B.energy++;
        log("Drum of the Third Rank: +1 energy.");
      }
      if (isBeast(u)) {
        if (!s.beastDone) {
          s.beastDone = true;
          if (own("tag")) (u.atk += 2), (u.hp += 2), (u.max += 2);
          if (own("ts_bonewhistle")) (u.atk += 2), (u.ready = true);
        }
        if (own("ts_token_halvek")) (u.atk += 1), (u.hp += 2), (u.max += 2);
      }
      if (isWolf(u)) {
        if (own("twinfang") && alive().some((a) => a !== u && isWolf(a))) u.ready = true;
        if (own("ts_token_varric")) (u.atk += 1), (u.hunt = true);
      }
      if (isRecruit(u) && own("ts_token_rusk")) (u.atk += 1), (u.hp += 1), (u.max += 1);
      if (own("ts_token_corven") && alive().some((a) => a !== u && Math.abs(a.slot - u.slot) === 1)) u.atk += 1;
      if (own("redmirror") && s.mirror) {
        u.atk += s.mirror;
        u.hp += s.mirror;
        u.max += s.mirror;
        log("Mirror of the Next Vessel: +" + s.mirror + "/+" + s.mirror + ".");
        s.mirror = 0;
      }
    } catch (e) {
      console.warn("ts-trinkets-v2 deploy", e);
    }
    return r;
  };
  // tactics
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const cost = id ? battleCardCost(id) : 0;
    const r = priorPay.apply(this, arguments);
    if (!B || !id || C[id]?.type === "unit") return r;
    const s = S();
    if (s.tacTurn !== B.turn) (s.tacTurn = B.turn), (s.tactics = 0), (s.candle = false), (s.veil = false);
    s.tactics++;
    if (own("tr_veil") && !s.veil) s.veil = true;
    if (own("candle") && !s.candle && cost >= 2) {
      s.candle = true;
      draw(1);
    }
    if (own("ashglass") && s.tactics === 3) {
      foesA().forEach((f) => tsDamageUnit(f, 3));
      B.enemy -= 3;
      log("Hourglass of Red Ash: 3 damage to every enemy.");
      cleanup();
    }
    return r;
  };
  const priorCost = battleCardCost;
  battleCardCost = function (id) {
    const c = priorCost.apply(this, arguments);
    if (B && own("tr_veil") && C[id] && C[id].type !== "unit") {
      const s = S();
      if (!(s.tacTurn === B.turn && s.veil)) return 0;
    }
    return c;
  };
  // sacrifice
  const priorSac = sacrifice;
  sacrifice = function (u) {
    const r = priorSac.apply(this, arguments);
    if (!B || !u) return r;
    const s = S();
    if (own("bowl")) alive().forEach((a) => a !== u && armor(a, 2));
    if (own("censer") && s.censer !== B.turn) {
      s.censer = B.turn;
      draw(2);
    }
    if (own("ts_votive") && !s.votive) {
      s.votive = true;
      draw(2);
      B.energy++;
    }
    if (own("redmirror")) s.mirror = Math.min(3, (s.mirror || 0) + 1);
    if (own("sereth_censer")) {
      foesA().forEach((f) => tsDamageUnit(f, 2));
      log("Cinder Confessor’s Censer: 2 damage to every enemy unit.");
    }
    return r;
  };
  // attack values
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!B || !u || foe || !B.allies.includes(u)) return a;
    if (own("tr_maw")) a += 1;
    if (own("tr_marshal")) a += 2;
    if (own("ts_token_mirelle")) a += 1;
    if (alive().length === 1 && alive()[0] === u && own("duelmedal")) a += 3;
    return a;
  };
  window.effectiveAttack = effectiveAttack;
  const priorEnemyAtk = enemyAttack;
  enemyAttack = function (f) {
    let a = priorEnemyAtk.apply(this, arguments);
    if (B && own("tr_marshal")) a += 1;
    return a;
  };
  window.tsExtraToll = (t) => Math.max(own("garran_chain") ? 1 : 0, own("ts_token_edris") && unitGuard(t) ? 2 : 0);
  // Last Stand from the Red Knife: the lone unit attacks twice
  const priorTarget = enemyTarget;
  enemyTarget = function (i) {
    const a = !targeting && attack !== null ? B?.allies?.[attack] : null;
    const was = a?.ready;
    const r = priorTarget.apply(this, arguments);
    if (a && was && !a.ready && a.hp > 0 && own("ts_token_bram") && alive().length === 1 && !C[K(a)]?.tsLS) {
      const s = S();
      if (s.knife !== B.turn) {
        s.knife = B.turn;
        a.ready = true;
        log("The Red Knife: " + (C[a.id]?.name || "your unit") + " attacks again.");
        renderBattle();
      }
    }
    return r;
  };
  window.enemyTarget = enemyTarget;
  // deaths
  let depth = 0;
  const priorCleanup = cleanup;
  cleanup = function () {
    if (!B || depth > 2) return priorCleanup.apply(this, arguments);
    depth++;
    try {
      const s = S();
      // the Bell That Waits / Gate Charm style saves happen before anyone is removed
      if (own("gravebell") && !s.bell) {
        const d = B.allies.find((a) => a.hp <= 0 && !a.tsSacrificed && !a.sacrificed);
        if (d) {
          s.bell = true;
          d.hp = 1;
          log("The Bell That Waits holds " + (C[d.id]?.name || "an ally") + " at 1 Health.");
        }
      }
      const bA = [...B.allies],
        bF = [...B.foes];
      const r = priorCleanup.apply(this, arguments);
      if (!B) return r;
      const goneA = bA.filter((u) => !B.allies.includes(u) && u.hp <= 0);
      const goneF = bF.filter((u) => !B.foes.includes(u) && u.hp <= 0);
      for (const d of goneA) {
        if (!d.tsToken) s.lost = (s.lost || 0) + 1;
        if (own("ts_token_mirelle")) B.hp = Math.max(1, B.hp - 2);
        if (isRecruit(d) && own("ts_token_rusk")) R.gold = Math.max(0, R.gold - 1);
        if (own("ts_token_othren") && s.needle !== B.turn) {
          const w = alive().sort((a, b) => effectiveAttack(a) - effectiveAttack(b))[0];
          if (w) {
            s.needle = B.turn;
            w.atk += Math.max(0, d.atk);
            log("Stitching Needle: " + (C[w.id]?.name || "an ally") + " takes +" + Math.max(0, d.atk) + " Attack.");
          }
        }
        if (!s.firstDeath && !d.tsToken) {
          s.firstDeath = true;
          if (own("casualty") && B.allies.length < 6) {
            B.tsSilent = (B.tsSilent || 0) + 1;
            tsRequestedSlot = d.slot;
            try {
              summon("free_recruit");
            } finally {
              B.tsSilent--;
            }
            log("Roll of the Missing: a Recruit steps into the gap.");
          }
          if (own("ts_token_rhett") && !(B.tsRising || []).some((x) => x.origin === (d.tsOrigin || d.uid))) {
            (B.tsRising ??= []).push({ card: K(d), slot: d.slot, origin: d.tsOrigin || d.uid, n: 1 });
            log("Grave Iron: " + (C[d.id]?.name || "the fallen") + " will rise.");
          }
          if (own("ts_token_motherwax") && B.allies.length < 6) {
            B.tsSilent = (B.tsSilent || 0) + 1;
            const before = new Set(B.allies);
            if (!B.allies.some((x) => x.slot === d.slot)) tsRequestedSlot = d.slot;
            try {
              summon(K(d));
            } finally {
              B.tsSilent--;
            }
            const w = B.allies.find((x) => !before.has(x));
            if (w) Object.assign(w, { atk: 1, hp: 1, max: 1, tsToken: true });
            log("Waxen Reliquary: a wax copy takes the fallen one's place.");
          }
        }
      }
      for (const f of goneF) {
        if (own("veska_bell")) R.gold += 3;
        if (own("emberlantern") && s.ember !== B.turn) {
          s.ember = B.turn;
          draw(1);
        }
      }
      // white flag
      if (own("tr_whiteflag") && !s.flag && B.hp > 0 && B.hp < R.max / 2) {
        s.flag = true;
        B.hp = Math.min(R.max, B.hp + 10);
        log("Torn White Flag: your captain recovers 10 health.");
      }
      return r;
    } finally {
      depth--;
    }
  };
  // a killing blow on the captain
  const priorCheck = checkEnd;
  checkEnd = window.checkEnd = function () {
    if (B && B.hp <= 0 && own("charm") && !S().charm && B.enemy > 0) {
      S().charm = true;
      B.hp = 1;
      log("The Cracked Gate Charm holds: your captain survives at 1 health.");
    }
    return priorCheck.apply(this, arguments);
  };
  // turn start
  const priorTurn = newTurn;
  newTurn = function () {
    const handBefore = B ? B.hand.length : 0;
    const r = priorTurn.apply(this, arguments);
    if (!B) return r;
    try {
      const s = S();
      const al = alive();
      if (own("tr_crown")) {
        B.energy++;
        if (B.turn > 1 && B.hand.length > handBefore) B.pile.unshift(B.hand.pop());
      }
      if (own("tr_rotgut") && B.turn === 2) B.energy++;
      if (own("signet") && B.turn === 2) draw(2);
      if (own("ts_token_hessa") && B.turn === 2 && s.compass) {
        foesA().filter((f) => !s.compass.includes(f.uid)).forEach((f) => (f.atk = Math.max(0, f.atk - 1)));
        s.compass = null;
      }
      if (own("tr_warhorn") && B.turn === 3) {
        al.forEach((u) => temp(u, 2));
        log("Cracked War Horn: all allies +2 Attack this turn.");
      }
      if (own("hourglass") && B.turn === 4) {
        B.energy += 2;
        draw(2);
      }
      if (own("formation") && new Set(al.map((u) => card(u).role || C[u.id]?.role)).size >= 3) draw(1);
      if (own("badge") && (al.length === 1 || al.length === 2)) armor(al.sort((a, b) => a.hp - b.hp)[0], 3);
      const beasts = al.filter(isBeast);
      if (own("collar") && beasts.length >= 2) draw(1);
      if (own("oakheart") && beasts.length === 1) {
        beasts[0].hp = Math.min(beasts[0].max, beasts[0].hp + 3);
        beasts[0].atk++;
      }
      if (own("ts_wolfglass")) al.filter(isWolf).forEach((w) => (w.hp = Math.min(w.max, w.hp + 2)));
      if (own("ts_token_dorran")) al.filter(unitGuard).forEach((u) => armor(u, 1));
      if (own("ts_token_penitent")) {
        B.hp = Math.max(1, B.hp - 1);
        al.forEach((u) => temp(u, 1));
      }
      if (own("ts_token_sistervale") && B.turn > 1 && B.turn % 3 === 0) {
        const f = strongest();
        if (f) f.tsHymn = true;
      }
      if (own("ts_token_pale")) {
        const t = foesA().filter((f) => f.hp <= 2 && !/_unit$/.test(f.id))[0];
        if (t) {
          t.hp = 0;
          log("Confessor’s Seal: " + (C[t.id]?.name || "an enemy") + " is absolved.");
        }
      }
      if (own("tr_kettle")) {
        foesA().forEach((f) => tsDamageUnit(f, 2));
        al.forEach((u) => tsDamageUnit(u, 1));
        log("The Pitchmaster’s Kettle boils over.");
      }
      cleanup();
      checkEnd() || renderBattle();
    } catch (e) {
      console.warn("ts-trinkets-v2 turn", e);
    }
    return r;
  };

  /* ── between battles ─────────────────────────────────────────────── */
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const info = B ? { type: R.active?.type, boss: B.encounter?.tsBossId || R.active?.tsBossId, lost: S().lost || 0, elite: R.active?.type === "elite" } : null;
    const r = priorVictory.apply(this, arguments);
    if (!info || !R) return r;
    let g = 0;
    if (own("paybook")) g += 8;
    if (own("blackcoin")) {
      g += 15;
      R.hp = Math.max(1, R.hp - 3);
    }
    if (own("tr_collector")) g += 25;
    if (own("ts_crowsign") && info.elite) g += 20;
    if (own("tr_ledger")) g += Math.min(20, Math.floor(R.gold / 10));
    if (own("tr_flask") && !info.lost) R.hp = Math.min(R.max, R.hp + 6);
    if (g) {
      R.gold += g;
      R.journal.push("Trinkets paid " + g + " extra gold.");
    }
    if (R.reward) {
      if (own("tr_lens") && R.reward.ids && R.reward.ids.length < 4) {
        const more = cardChoices(info.elite || info.type === "boss").filter((id) => !R.reward.ids.includes(id));
        if (more[0]) R.reward.ids.push(more[0]);
      }
      if (info.type === "boss" && info.boss) {
        const trophy = Object.keys(DEF).find((id) => DEF[id].pool === "boss:" + info.boss && !own(id));
        const rest = (R.reward.trinkets || []).filter((id) => id !== trophy).slice(0, 2);
        if (trophy) R.reward.trinkets = [trophy, ...rest];
      }
      if (info.elite && own("ts_token_alwen") && R.reward.trinkets) {
        const more = trinketPool().filter((id) => !R.reward.trinkets.includes(id));
        if (more.length) R.reward.trinkets.push(more[Math.floor(Math.random() * more.length)]);
      }
    }
    save();
    return r;
  };
  const priorCamp = camp;
  camp = function (kind) {
    const hp = R?.hp;
    const r = priorCamp.apply(this, arguments);
    if (kind === "rest" && R && R.hp > hp) {
      let healed = R.hp - hp;
      let extra = (own("bedroll") ? 8 : 0) + (own("ts_token_ysolda") ? 5 : 0);
      if (own("tr_maw")) {
        const lose = Math.floor((healed + extra) / 2);
        R.hp -= Math.min(healed, lose);
        extra = Math.max(0, extra - Math.max(0, lose - healed));
      }
      R.hp = Math.min(R.max, R.hp + extra);
    }
    return r;
  };
  const priorMap = window.map;
  window.map = map = function () {
    if (R && (own("ts_token_hessa") || own("ts_t_compass"))) R.route?.flat().forEach((n) => (n.fog = false));
    // old saves: drop retired trinkets, keep the rest
    if (R?.trinkets?.some((id) => T[id]?.retired)) R.trinkets = R.trinkets.filter((id) => !T[id]?.retired);
    return priorMap.apply(this, arguments);
  };
  // trinket cards show where they come from
  const priorTC = trinketCard;
  trinketCard = function (id) {
    let h = priorTC.apply(this, arguments);
    const fbk = FALLBACK[id];
    if (fbk && h.indexOf("<b>◇</b>") >= 0) {
      const src = priorTC(fbk).match(/class="ts-trinket-art" src="([^"]+)"/)?.[1];
      if (src) h = h.replace("<b>◇</b>", '<img class="ts-trinket-art" src="' + src + '" alt="" loading="lazy">');
    }
    const p = poolOf(id);
    const tag = p.startsWith("boss") ? "Boss trophy" : p === "shop" ? "Merchant only" : p === "heirloom" ? "Heirloom" : p === "event" ? "Encounter" : "";
    if (tag && h.indexOf("tsr-tr-tag") < 0) h = h.replace(/(<\/[a-z0-9]+>\s*)$/, `<span class="tsr-tr-tag">${tag}</span>$1`);
    return h;
  };
  window.trinketCard = trinketCard;
})();
/* ── end ts-trinkets-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-hand-v2 — draw 3, open with 5, hand limit 7, keep up to 2 cards
   at the end of your turn (the rest go to the discard pile)
   ════════════════════════════════════════════════════════════════════ */
(function () {
  window.tsKeepLimit = () => HAND_KEEP;
  const blocked = () =>
    !B ||
    targeting ||
    (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) ||
    B.archerShots > 0 ||
    B.fieldVolley ||
    B.tsPicks?.length;
  const retained = (id) => !!C[id]?.retain;
  window.tsRetained = retained;
  function settle(keepIdx) {
    const keep = B.hand.filter((id, i) => keepIdx.includes(i) || retained(id));
    const gone = B.hand.filter((id, i) => !keepIdx.includes(i) && !retained(id));
    B.discard.push(...gone);
    B.hand = keep;
    if (gone.length) addLog("End of turn: kept " + keep.length + ", discarded " + gone.length + ".");
  }
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = function () {
    if (blocked() || B.tsKeepDone === B.turn) return priorEnd.apply(this, arguments);
    const lim = window.tsKeepLimit();
    if (B.hand.filter((id) => !retained(id)).length <= lim) {
      B.tsKeepDone = B.turn;
      return priorEnd.apply(this, arguments);
    }
    if (window.__autoKeep) {
      const order = B.hand.map((id, i) => [battleCardCost(id), i]).filter(([, i]) => !retained(B.hand[i])).sort((a, b) => a[0] - b[0]);
      settle(order.slice(0, lim).map((x) => x[1]));
      B.tsKeepDone = B.turn;
      return priorEnd.apply(this, arguments);
    }
    if (!B.tsKeepMode) {
      B.tsKeepMode = true;
      B.tsKeepSel = [];
      return renderBattle();
    }
    settle(B.tsKeepSel || []);
    B.tsKeepMode = false;
    B.tsKeepSel = [];
    B.tsKeepDone = B.turn;
    return priorEnd.apply(this, arguments);
  };
  window.tsKeepCancel = function () {
    if (!B) return;
    B.tsKeepMode = false;
    B.tsKeepSel = [];
    renderBattle();
  };
  // clicking anywhere but the hand or the End Turn button (or pressing Escape) leaves keep mode
  document.addEventListener("click", (e) => {
    if (!B?.tsKeepMode) return;
    if (e.target.closest?.(".hand-card, .battle-actions .primary, .tsr-keep-bar, #modal")) return;
    window.tsKeepCancel();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && B?.tsKeepMode) window.tsKeepCancel();
  });
  const priorPlay = play;
  play = function (i) {
    if (B?.tsKeepMode) {
      if (retained(B.hand[i])) return toast("Retain: this card stays in your hand anyway.");
      const sel = (B.tsKeepSel ||= []);
      const at = sel.indexOf(i);
      if (at >= 0) sel.splice(at, 1);
      else if (sel.length < window.tsKeepLimit()) sel.push(i);
      else toast("You can keep " + window.tsKeepLimit() + " cards. Tap a kept card to let it go.");
      return renderBattle();
    }
    return priorPlay.apply(this, arguments);
  };
  const priorCycle = cycleCard;
  cycleCard = function () {
    if (B?.tsKeepMode) return;
    return priorCycle.apply(this, arguments);
  };
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    const r = priorRender.apply(this, arguments);
    if (!B) return r;
    document.querySelector("#app .tsr-keep-bar")?.remove();
    document.querySelector("#app .hand")?.classList.toggle("ts-seven-card-hand", B.hand.length >= 7);
    if (!B.tsKeepMode) return r;
    const lim = window.tsKeepLimit();
    const sel = B.tsKeepSel || [];
    document.querySelectorAll("#app .hand .hand-card").forEach((el, i) => {
      el.classList.add(retained(B.hand[i]) ? "tsr-retained" : sel.includes(i) ? "tsr-kept" : "tsr-letgo");
    });
    const bar = document.createElement("div");
    bar.className = "tsr-keep-bar";
    bar.innerHTML = `<b>End of turn · keep up to ${lim} card${lim === 1 ? "" : "s"}</b><span>${lim >= 99 ? "The Hoarder's Sack keeps every card." : "Tap cards to keep them. The rest go to your discard pile. Kept: " + sel.length + "/" + lim + "."}${B.hand.some(retained) ? " Retain cards stay on their own." : ""}</span><i>Click anywhere else to go back.</i>`;
    (document.querySelector(".battle") || document.querySelector("#app")).appendChild(bar);
    const endBtn = document.querySelector(".battle-actions .primary");
    if (endBtn) endBtn.textContent = "Keep " + sel.length + " · End Turn →";
    return r;
  };
})();
(function () {
  // Retain: big or situational tactics worth holding for the right turn
  for (const id of ["volley", "laststand", "nova", "blight", "duel", "bastion", "beastcall", "feralchant"]) {
    if (!C[id]) continue;
    C[id].retain = true;
    if (!/^Retain\./.test(C[id].text || "")) C[id].text = "Retain. " + C[id].text;
  }
})();
/* ── end ts-hand-v2 ── */

/* ── ts-hand-trinkets: the keep limit and the trinkets that change it ── */
(function () {
  const own = (id) => !!R?.trinkets?.includes(id);
  window.tsKeepLimit = () => (own("tr_sack") ? 99 : HAND_KEEP + (own("tr_chest") ? 1 : 0));
  const prior = newTurn;
  newTurn = function () {
    const before = B ? B.hand.length : 0;
    const r = prior.apply(this, arguments);
    if (B && B.turn > 1 && own("tr_sack") && B.hand.length - before > 2) B.pile.push(B.hand.pop());
    return r;
  };
})();
/* ── end ts-hand-trinkets ── */

/* ── every trinket has a picture (borrowed until its own art arrives) ── */
(function () {
  if (typeof PORTRAIT_ART === "undefined") return;
  const ART = window.TSARAGOR_TRINKET_ART || {};
  const FB = { tr_flask: "bedroll", tr_chest: "purse", tr_sack: "purse", tr_warhorn: "musterdrum", tr_whiteflag: "charm", tr_lens: "hourglass", tr_ledger: "paybook", tr_pack: "purse", tr_rotgut: "candle", tr_bribe: "blackcoin", tr_crown: "heirloom", tr_maw: "twinfang", tr_veil: "censer", tr_collector: "paybook", tr_marshal: "pennant", tr_kettle: "ashglass", ts_missing_pages: "paybook" };
  const src = (id) => PORTRAIT_ART["t_" + id] || ART[id];
  for (const id of Object.keys(T)) {
    if (src(id)) continue;
    const f = FB[id] && src(FB[id]);
    PORTRAIT_ART["t_" + id] = f || src("paybook") || src("charm");
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-records-v2 — richer Chronicles of the Fallen, a fuller profile and
   an achievements page
   ════════════════════════════════════════════════════════════════════
   Lifetime records live in localStorage "tsaragor_records_v2", apart from
   run saves. Developer Mode does not count (window.__recordsForce = true
   overrides that for testing). Each finished run also stores a detailed
   record on its Chronicles entry (M.history[i].rec). */
(function () {
  "use strict";
  const KEY = "tsaragor_records_v2";
  const testing = () => !window.__recordsForce && (document.body.classList.contains("ts-dev-active") || !!window.tsDevActive || !!window.tsDeveloperMode);
  const blank = () => ({
    battles: 0, battlesLost: 0, bosses: {}, monsters: {}, elites: { recruit: {}, spare: {}, kill: {} }, upgrades: {}, gold: 0,
    contracts: 0, pages: 0, captains: {}, killers: {}, bestAct: 0, flawless: 0, fastest: 0, endings: {}, ach: {}, trophies: 0,
    maxGold: 0, maxTrinkets: 0, fullFormation: 0, fullHand: 0, lastBreath: 0, cardsAtWin: [],
  });
  let S = (() => {
    try {
      return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "null") || {});
    } catch (e) {
      return blank();
    }
  })();
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  };
  const oldStats = () => {
    try {
      return JSON.parse(localStorage.getItem("tsaragor_player_profile_v1") || "{}") || {};
    } catch (e) {
      return {};
    }
  };
  window.tsRecords = () => S;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const capName = (co, cap) => CO[co]?.caps?.[cap]?.[0] || "A captain";
  const BOSSES = {
    castellan: "The Castellan", matriarch: "The Black-Maw Matriarch", abbess: "The Ashen Abbess",
    collector: "The Collector", marshal: "The Ash Marshal", pitchmaster: "The Pitchmaster",
    saint: "The Saint Beneath the Bells", warden: "The Reliquary Warden", abbot: "The Ashen Abbot",
  };
  const bossName = (id) => window.tsBossDefinitionsV2?.[id]?.name || (window.tsBossActOneDefinitions || []).find((d) => d.id === id)?.name || BOSSES[id] || id;
  const MONSTERS = { wyrm: "The Bog Wyrm", hound: "The Gallows Hound", golem: "The Ash Golem", belleater: "The Bell-Eater" };
  const count = (o) => Object.keys(o || {}).length;
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);

  /* ── achievements ─────────────────────────────────────────────────
     [id, category, name, text, test(S, old, ctx), symbol, progress?] */
  const ACH = [
    ["first", "Campaign", "First Contract", "Begin your first run.", (s, o) => (o.runs || 0) >= 1, "⚑"],
    ["act2", "Campaign", "Into the Ash", "Reach Act II.", (s) => s.bestAct >= 2, "◈"],
    ["act3", "Campaign", "Beneath the Bells", "Reach Act III.", (s) => s.bestAct >= 3, "◈"],
    ["victory", "Campaign", "The Road Endures", "Win a campaign.", (s, o) => (o.wins || 0) >= 1, "♛"],
    ["champion", "Campaign", "Conqueror of Tsaragor", "Win 5 campaigns.", (s, o) => (o.wins || 0) >= 5, "♜", (s, o) => [o.wins || 0, 5]],
    ["banners", "Campaign", "Every Banner", "Win a campaign with each of the four companies.", (s) => [0, 1, 2, 3].every((c) => Object.keys(s.captains).some((k) => k.startsWith(c + ":") && s.captains[k].wins)), "❖", (s) => [[0, 1, 2, 3].filter((c) => Object.keys(s.captains).some((k) => k.startsWith(c + ":") && s.captains[k].wins)).length, 4]],
    ["twelve", "Campaign", "Twelve Captains", "Win a campaign with all twelve captains.", (s) => Object.values(s.captains).filter((c) => c.wins).length >= 12, "♔", (s) => [Object.values(s.captains).filter((c) => c.wins).length, 12]],
    ["expose", "Campaign", "The Truth Told", "End a campaign by exposing the contract.", (s) => s.endings.expose > 0, "✒"],
    ["sell", "Campaign", "Silence Bought", "End a campaign by selling your silence.", (s) => s.endings.sell > 0, "⛁"],
    ["light", "Campaign", "Travel Light", "Win a campaign with 15 or fewer cards.", (s) => s.cardsAtWin.some((n) => n <= 15), "✧"],
    ["baggage", "Campaign", "The Baggage Train", "Win a campaign with 35 or more cards.", (s) => s.cardsAtWin.some((n) => n >= 35), "✥"],
    ["seasoned", "Campaign", "Seasoned Commander", "Finish 5 runs.", (s, o) => (o.completed || 0) >= 5, "⚔", (s, o) => [o.completed || 0, 5]],
    ["roadworn", "Campaign", "Road-Worn", "Finish 20 runs.", (s, o) => (o.completed || 0) >= 20, "✦", (s, o) => [o.completed || 0, 20]],
    ["battles25", "Battle", "Battle-Hardened", "Win 25 battles.", (s) => s.battles >= 25, "⚒", (s) => [s.battles, 25]],
    ["battles100", "Battle", "A Hundred Fields", "Win 100 battles.", (s) => s.battles >= 100, "⚒", (s) => [s.battles, 100]],
    ["flawless", "Battle", "Not a Scratch", "Win a battle without your captain taking damage.", (s) => s.flawless > 0, "⛨"],
    ["blitz", "Battle", "Swift Steel", "Win a battle by your third turn.", (s) => s.fastest > 0 && s.fastest <= 3, "➶"],
    ["breath", "Battle", "Last Breath", "Win a battle with 5 or less health left.", (s) => s.lastBreath > 0, "♥"],
    ["formation", "Battle", "Full Formation", "Have six units on the field at once.", (s) => s.fullFormation > 0, "▦"],
    ["hand", "Battle", "Overflowing Hand", "Hold seven cards at once.", (s) => s.fullHand > 0, "✋"],
    ["cards100", "Battle", "A Hand Well Played", "Play 100 cards.", (s, o) => (o.cardsPlayed || 0) >= 100, "✧", (s, o) => [o.cardsPlayed || 0, 100]],
    ["cards1000", "Battle", "Master Tactician", "Play 1000 cards.", (s, o) => (o.cardsPlayed || 0) >= 1000, "✥", (s, o) => [o.cardsPlayed || 0, 1000]],
    ...Object.entries(BOSSES).map(([id, nm], i) => [
      "boss_" + id, "Bosses",
      ["Gatebreaker", "The Maw Silenced", "Ash Settles", "Debts Cleared", "The Standard Broken", "Pitch Extinguished", "The Bells Fall Silent", "Relics Shattered", "The Vow Broken"][i],
      "Defeat " + bossName(id) + ".", (s) => (s.bosses[id] || 0) > 0, "♜",
    ]),
    ["allbosses", "Bosses", "Kingslayer", "Defeat all nine bosses.", (s) => Object.keys(BOSSES).every((id) => s.bosses[id]), "♚", (s) => [Object.keys(BOSSES).filter((id) => s.bosses[id]).length, 9]],
    ["trophy", "Bosses", "Trophy Hunter", "Claim a boss trophy.", (s) => s.trophies > 0, "⚜"],
    ["recruit1", "Elites", "Hired Blade", "Recruit an elite.", (s) => count(s.elites.recruit) >= 1, "✠"],
    ["recruit10", "Elites", "A Company of Legends", "Recruit 10 different elites.", (s) => count(s.elites.recruit) >= 10, "✠", (s) => [count(s.elites.recruit), 10]],
    ["spare", "Elites", "Mercy on the Road", "Spare an elite.", (s) => count(s.elites.spare) >= 1, "☩"],
    ["kill", "Elites", "Heirloom Taker", "Kill an elite and claim their heirloom.", (s) => count(s.elites.kill) >= 1, "☠"],
    ["kill10", "Elites", "Collector of Heirlooms", "Claim 10 different heirlooms.", (s) => count(s.elites.kill) >= 10, "☠", (s) => [count(s.elites.kill), 10]],
    ["upgrade1", "Elites", "A New Path", "Take an elite upgrade.", (s) => count(s.upgrades) >= 1, "⇮"],
    ["upgrade15", "Elites", "Many Roads", "Take 15 different elite upgrades.", (s) => count(s.upgrades) >= 15, "⇮", (s) => [count(s.upgrades), 15]],
    ...Object.entries(MONSTERS).map(([id, nm]) => ["mon_" + id, "Monsters", "Slayer of " + nm.replace(/^The /, ""), "Slay " + nm + ".", (s) => (s.monsters[id] || 0) > 0, "🜏"]),
    ["allmonsters", "Monsters", "Monster Hunter", "Slay all four monsters.", (s) => Object.keys(MONSTERS).every((id) => s.monsters[id]), "🜏", (s) => [Object.keys(MONSTERS).filter((id) => s.monsters[id]).length, 4]],
    ["contract", "Contracts", "A Job Well Done", "Complete a contract.", (s) => s.contracts >= 1, "✎"],
    ["contract10", "Contracts", "Reliable Company", "Complete 10 contracts.", (s) => s.contracts >= 10, "✎", (s) => [s.contracts, 10]],
    ["pages", "Contracts", "The Missing Pages", "Complete the Sealed Account Book across all three acts.", (s) => s.pages > 0, "📜"],
    ["rich", "Collection", "Heavy Purse", "Carry 500 gold at once.", (s) => s.maxGold >= 500, "⛁", (s) => [Math.min(s.maxGold, 500), 500]],
    ["trinkets8", "Collection", "Magpie", "Own 8 trinkets in one run.", (s) => s.maxTrinkets >= 8, "◇", (s) => [Math.min(s.maxTrinkets, 8), 8]],
    ["codex", "Collection", "Well-Read", "Discover 100 cards in the Codex.", () => (M.seen || []).length >= 100, "❦", () => [Math.min((M.seen || []).length, 100), 100]],
    ["gold1000", "Collection", "War Chest", "Earn 1000 gold over all runs.", (s) => s.gold >= 1000, "⛁", (s) => [Math.min(s.gold, 1000), 1000]],
  ];
  window.tsAchievements = ACH;
  const queue = [];
  function checkAch() {
    if (testing()) return;
    const o = oldStats();
    for (const a of ACH) {
      if (S.ach[a[0]]) continue;
      let ok = false;
      try {
        ok = !!a[4](S, o);
      } catch (e) {}
      if (ok) {
        S.ach[a[0]] = Date.now();
        queue.push(a);
      }
    }
    store();
    showUnlock();
  }
  window.tsCheckAchievements = checkAch;
  let showing = false;
  function showUnlock() {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift();
    const el = document.createElement("div");
    el.className = "tsr-ach-toast";
    el.innerHTML = `<span>${a[5]}</span><div><small>ACHIEVEMENT UNLOCKED</small><b>${esc(a[2])}</b><p>${esc(a[3])}</p></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("out"), 3600);
    setTimeout(() => {
      el.remove();
      showing = false;
      showUnlock();
    }, 4200);
  }

  /* ── tracking ────────────────────────────────────────────────────── */
  const runRec = () => (R.tsRec ??= { started: Date.now(), gold: 0, played: 0, bosses: [], monsters: [], fates: {}, upgrades: [] });
  const priorVictory = window.victory;
  window.victory = victory = function () {
    let info = null;
    if (B && R) {
      info = {
        type: R.active?.type, boss: B.encounter?.tsBossId || R.active?.tsBossId, monster: B.tsMonster?.id, turn: B.turn,
        hpStart: B.tsHpStart ?? B.hp, hp: B.hp, minHp: B.tsMinHp ?? B.hp, name: B.name,
      };
    }
    const g = R?.gold;
    const r = priorVictory.apply(this, arguments);
    if (info && R && !testing()) {
      const rec = runRec();
      S.battles++;
      if (R.gold > g) {
        S.gold += R.gold - g;
        rec.gold += R.gold - g;
      }
      if (info.minHp >= info.hpStart) S.flawless++;
      if (!S.fastest || info.turn < S.fastest) S.fastest = info.turn;
      if (info.hp <= 5) S.lastBreath++;
      if (info.type === "boss" && info.boss) {
        S.bosses[info.boss] = (S.bosses[info.boss] || 0) + 1;
        rec.bosses.push(info.boss);
      }
      if (info.monster) {
        S.monsters[info.monster] = (S.monsters[info.monster] || 0) + 1;
        rec.monsters.push(info.monster);
      }
      S.bestAct = Math.max(S.bestAct, R.act + 1);
      checkAch();
    } else if (info && R) {
      const rec = runRec();
      if (info.type === "boss" && info.boss) rec.bosses.push(info.boss);
      if (info.monster) rec.monsters.push(info.monster);
    }
    return r;
  };
  const priorFate = window.tsChooseEliteFate;
  if (priorFate)
    window.tsChooseEliteFate = function (choice) {
      const before = { ...(R?.tsEliteFates || {}) };
      const r = priorFate.apply(this, arguments);
      for (const [id, f] of Object.entries(R?.tsEliteFates || {})) {
        if (before[id]) continue;
        runRec().fates[id] = f;
        if (!testing() && S.elites[f]) {
          S.elites[f][id] = (S.elites[f][id] || 0) + 1;
          checkAch();
        }
      }
      return r;
    };
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const r = priorPay.apply(this, arguments);
    if (id && R) runRec().played++;
    return r;
  };
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    const r = priorRender.apply(this, arguments);
    if (B && !testing()) {
      if (B.allies.filter((u) => u.hp > 0).length >= 6 && !S.fullFormation) {
        S.fullFormation = 1;
        checkAch();
      }
      if (B.hand.length >= 7 && !S.fullHand) {
        S.fullHand = 1;
        checkAch();
      }
    }
    return r;
  };
  const priorChooseT = chooseTrinket;
  chooseTrinket = function (id) {
    const r = priorChooseT.apply(this, arguments);
    if (id && R?.trinkets?.includes(id) && T[id]?.boss && !testing()) {
      S.trophies++;
      checkAch();
    }
    return r;
  };
  window.chooseTrinket = chooseTrinket;
  // on every map: upgrades, contracts, purse and trinkets
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    if (R && !B) {
      const rec = runRec();
      for (const id of R.deck) {
        const m = /^trained:([^:]+):([^:]+)$/.exec(id);
        if (!m || !window.tsEliteV2?.[m[1]] && m[1] !== "mara_vesk") continue;
        if (!rec.upgrades.includes(id)) {
          rec.upgrades.push(id);
          if (!testing()) S.upgrades[id] = (S.upgrades[id] || 0) + 1;
        }
      }
      const c = R.tsContract;
      if (c && c.done && !c.tsCounted) {
        c.tsCounted = true;
        rec.contracts = (rec.contracts || 0) + 1;
        if (!testing()) S.contracts++;
      }
      if (R.trinkets?.includes("ts_missing_pages") && !rec.pages) {
        rec.pages = 1;
        if (!testing()) S.pages++;
      }
      if (!testing()) {
        S.maxGold = Math.max(S.maxGold, R.gold);
        S.maxTrinkets = Math.max(S.maxTrinkets, (R.trinkets || []).length);
        S.bestAct = Math.max(S.bestAct, R.act + 1);
        checkAch();
      }
    }
    return r;
  };
  // the end of a run: write a full record onto the Chronicles entry
  const priorFinish = finishRun;
  finishRun = function (win, ending = "") {
    let rec = null;
    if (R && !R.over) {
      const t = runRec();
      const a = R.active || {};
      rec = {
        captainName: capName(R.company, R.captain),
        deck: R.deck.slice(),
        trinkets: (R.trinkets || []).slice(),
        gold: R.gold,
        hp: B ? Math.max(0, B.hp) : R.hp,
        max: R.max,
        goldEarned: t.gold,
        played: t.played,
        bosses: t.bosses.slice(),
        monsters: t.monsters.slice(),
        fates: { ...(R.tsEliteFates || t.fates || {}) },
        upgrades: R.deck.filter((id) => /^trained:/.test(id) && (window.tsEliteV2?.[id.split(":")[1]] || id.split(":")[1] === "mara_vesk")),
        contracts: t.contracts || 0,
        minutes: Math.round((Date.now() - (t.started || Date.now())) / 60000),
        where: win
          ? null
          : B
            ? { enemy: B.name, turn: B.turn, type: a.type, boss: B.encounter?.tsBossId || a.tsBossId, monster: B.tsMonster?.id, stop: (a.row ?? R.row) + 1, act: R.act + 1 }
            : { abandoned: true, act: R.act + 1, stop: (R.row ?? 0) + 1 },
      };
    }
    const wasOver = R?.over;
    const r = priorFinish.apply(this, arguments);
    if (rec && M.history?.[0] && !wasOver) {
      M.history[0].rec = rec;
      try {
        save();
      } catch (e) {}
      if (!testing()) {
        const key = M.history[0].company + ":" + M.history[0].captain;
        const c = (S.captains[key] ??= { runs: 0, wins: 0, bestAct: 0 });
        c.runs++;
        if (win) c.wins++;
        c.bestAct = Math.max(c.bestAct, M.history[0].act);
        if (win) S.cardsAtWin.push(rec.deck.length);
        if (ending) S.endings[ending] = (S.endings[ending] || 0) + 1;
        if (rec.where?.enemy) S.killers[rec.where.enemy] = (S.killers[rec.where.enemy] || 0) + 1;
        S.bestAct = Math.max(S.bestAct, M.history[0].act);
        checkAch();
      }
    }
    return r;
  };
  window.finishRun = finishRun;
  const priorBegin = beginRun;
  beginRun = function () {
    const r = priorBegin.apply(this, arguments);
    if (R && !R.over) R.tsRec = { started: Date.now(), gold: 0, played: 0, bosses: [], monsters: [], fates: {}, upgrades: [] };
    setTimeout(checkAch, 200);
    return r;
  };
  window.beginRun = beginRun;

  /* ── Chronicles of the Fallen ────────────────────────────────────── */
  const thumb = (id) => {
    const src = CARD_ART[id] || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";
    return src ? `<img src="${src}" alt="" loading="lazy">` : "";
  };
  function deckList(deck) {
    const counts = {};
    for (const id of deck) counts[id] = (counts[id] || 0) + 1;
    return Object.entries(counts)
      .filter(([id]) => C[id])
      .sort((a, b) => (C[b[0]].rarity === "legendary") - (C[a[0]].rarity === "legendary") || (C[a[0]].cost || 0) - (C[b[0]].cost || 0))
      .map(([id, n]) => `<span class="tsr-chip-card r-${C[id].rarity || "common"}">${thumb(id)}<em>${C[id].cost ?? ""}</em><b>${esc(C[id].name)}</b>${n > 1 ? `<i>×${n}</i>` : ""}</span>`)
      .join("");
  }
  const date = (t) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
  function whereText(r) {
    const w = r.rec?.where;
    if (r.win) return r.ending === "expose" ? "Completed the contract and exposed the evidence." : r.ending === "sell" ? "Completed the contract and sold their silence." : "Completed the contract.";
    if (!w) return "Fell in Act " + r.act + ".";
    if (w.abandoned) return "Abandoned the contract in Act " + w.act + ".";
    const what = w.boss ? "the act boss, " + bossName(w.boss) : w.monster ? "the monster hunt, " + (MONSTERS[w.monster] || w.enemy) : w.type === "elite" ? "an elite fight against " + w.enemy : w.enemy;
    return `Fell to ${esc(what)} on turn ${w.turn} · Act ${w.act}, stop ${w.stop}.`;
  }
  history = function () {
    const list = Array.isArray(M.history) ? M.history : [];
    const wins = list.filter((r) => r.win).length;
    const items = list
      .map((r, i) => {
        const rec = r.rec;
        const cap = rec?.captainName || capName(r.company, r.captain);
        const fates = rec ? Object.entries(rec.fates || {}) : [];
        const fateLine = fates.length
          ? fates.map(([id, f]) => `${esc((window.tsEliteRoster || []).find((e) => e.id === id)?.short || id)} <small>${f === "recruit" ? "recruited" : f === "spare" ? "spared" : f === "kill" ? "killed" : f}</small>`).join(" · ")
          : "";
        const details = rec
          ? `<details${i === 0 ? " open" : ""}><summary>The company's last muster · ${rec.deck.length} cards</summary><div class="tsr-deck">${deckList(rec.deck)}</div>${
              rec.trinkets.length ? `<h4>Trinkets</h4><p class="tsr-trinkets">${rec.trinkets.filter((id) => T[id]).map((id) => esc(T[id].name)).join(" · ")}</p>` : ""
            }${rec.upgrades.length ? `<h4>Elite upgrades</h4><p>${rec.upgrades.map((id) => esc(C[id]?.name || id)).join(" · ")}</p>` : ""}${fateLine ? `<h4>Elites met</h4><p>${fateLine}</p>` : ""}${
              rec.bosses.length || rec.monsters.length ? `<h4>Defeated</h4><p>${[...rec.bosses.map(bossName), ...rec.monsters.map((m) => MONSTERS[m] || m)].map(esc).join(" · ")}</p>` : ""
            }</details>`
          : `<p class="muted">Recorded before detailed chronicles were kept.</p>`;
        return `<article class="tsr-chron ${r.win ? "win" : "loss"}"><header>${CO[r.company] && window.tsCompanyHeraldry?.[r.company] ? `<img class="tsr-herald" src="${window.tsCompanyHeraldry[r.company]}" alt="">` : ""}<div><small>${r.win ? "VICTORY" : "DEFEAT"} · ACT ${r.act} · ${date(r.date)}</small><h3>${esc(cap)} <span>· ${esc(CO[r.company]?.name || "")}</span></h3><p class="tsr-where">${whereText(r)}</p></div></header><div class="tsr-stats"><span><b>${r.wins}</b> battles won</span>${rec ? `<span><b>${rec.goldEarned}</b> gold earned</span><span><b>${rec.played}</b> cards played</span><span><b>${rec.trinkets.length}</b> trinkets</span><span><b>${rec.hp}/${rec.max}</b> health at the end</span>${rec.minutes ? `<span><b>${rec.minutes}</b> min</span>` : ""}` : ""}</div>${details}</article>`;
      })
      .join("");
    modal(
      `<small>THE MERCENARY'S RECORD</small><h2>Chronicles of the Fallen</h2><p class="tsr-sub">${list.length} expedition${list.length === 1 ? "" : "s"} recorded · ${wins} victor${wins === 1 ? "y" : "ies"} · the last 30 are kept.</p>${items || "<p>Your completed expeditions will appear here.</p>"}`,
      true,
    );
    document.querySelector("#modal .dialog")?.classList.add("tsr-chronicles");
  };

  /* ── Profile with a Record and an Achievements page ──────────────── */
  let tab = "record";
  window.tsProfileTab = (t) => {
    tab = t;
    window.tsProfile();
  };
  window.tsProfile = function () {
    screen = "profile";
    closeModal();
    header();
    const o = oldStats();
    const hist = Array.isArray(M.history) ? M.history : [];
    const runs = Math.max(o.runs || 0, hist.length);
    const wins = Math.max(o.wins || 0, hist.filter((h) => h.win).length);
    const unlocked = ACH.filter((a) => S.ach[a[0]]).length;
    const tabs = `<div class="tsr-tabs"><button class="${tab === "record" ? "on" : ""}" onclick="tsProfileTab('record')">The Record</button><button class="${tab === "ach" ? "on" : ""}" onclick="tsProfileTab('ach')">Achievements <small>${unlocked}/${ACH.length}</small></button></div>`;
    let body = "";
    if (tab === "record") {
      const tiles = [
        ["Runs started", runs], ["Campaigns won", wins], ["Battles won", Math.max(S.battles, o.battles || 0)], ["Cards played", o.cardsPlayed || 0],
        ["Bosses defeated", sum(S.bosses)], ["Monsters slain", sum(S.monsters)], ["Elites recruited", sum(S.elites.recruit)], ["Gold earned", S.gold],
        ["Contracts done", S.contracts], ["Elite upgrades", sum(S.upgrades)], ["Furthest act", S.bestAct ? "Act " + ["I", "II", "III"][Math.min(2, S.bestAct - 1)] : "—"], ["Fastest win", S.fastest ? "Turn " + S.fastest : "—"],
      ].map(([k, v]) => `<div class="ts-profile-stat"><small>${k.toUpperCase()}</small><strong>${v}</strong></div>`).join("");
      const caps = [];
      for (let co = 0; co < 4; co++)
        for (let cap = 0; cap < 3; cap++) {
          const c = S.captains[co + ":" + cap] || {};
          const started = o.captains?.[co + ":" + cap] || 0;
          caps.push(`<tr class="${started || c.runs ? "" : "muted"}"><td>${esc(capName(co, cap))}<small>${esc(CO[co].name)}</small></td><td>${Math.max(started, c.runs || 0)}</td><td>${c.wins || 0}</td><td>${c.bestAct ? "Act " + ["I", "II", "III"][Math.min(2, c.bestAct - 1)] : "—"}</td></tr>`);
        }
      const killers = Object.entries(S.killers).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const bosses = Object.keys(BOSSES).map((id) => `<li class="${S.bosses[id] ? "" : "muted"}"><span>${esc(bossName(id))}</span><b>${S.bosses[id] || 0}</b></li>`).join("");
      const fav = Object.entries(o.cards || {}).filter(([id]) => C[id]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const companyCounts = CO.map((c, i) => Math.max(o.companies?.[i] || 0, hist.filter((h) => h.company === i).length));
      const top = Math.max(1, ...companyCounts);
      const bars = CO.map((c, i) => `<div class="ts-profile-bar-row"><span>${esc(c.name)}</span><div class="ts-profile-bar"><span style="width:${Math.round((companyCounts[i] / top) * 100)}%"></span></div><b>${companyCounts[i]}</b></div>`).join("");
      body = `<div class="ts-profile-stats tsr-tiles">${tiles}</div><div class="ts-profile-grid"><div class="ts-profile-panel"><h2>Captains</h2><table class="tsr-table"><thead><tr><th>Captain</th><th>Runs</th><th>Wins</th><th>Best</th></tr></thead><tbody>${caps.join("")}</tbody></table></div><div class="ts-profile-panel"><h2>Company allegiance</h2>${bars}<h2 style="margin-top:20px">Favourite cards</h2>${
        fav.length ? `<ol class="tsr-fav">${fav.map(([id, n]) => `<li>${thumb(id)}<span>${esc(C[id].name)}</span><b>${n}</b></li>`).join("")}</ol>` : '<p class="muted">Play cards in battle to fill this in.</p>'
      }</div><div class="ts-profile-panel"><h2>Bosses</h2><ul class="tsr-list">${bosses}</ul></div><div class="ts-profile-panel"><h2>Nemeses</h2>${
        killers.length ? `<ul class="tsr-list">${killers.map(([n, c]) => `<li><span>${esc(n)}</span><b>${c} run${c > 1 ? "s" : ""}</b></li>`).join("")}</ul>` : '<p class="muted">No one has ended one of your runs yet — that is being tracked from now on.</p>'
      }<h2 style="margin-top:20px">Elites</h2><ul class="tsr-list"><li><span>Recruited</span><b>${sum(S.elites.recruit)}</b></li><li><span>Spared</span><b>${sum(S.elites.spare)}</b></li><li><span>Killed</span><b>${sum(S.elites.kill)}</b></li></ul></div></div><p class="muted">Detailed records are kept from this update on. Developer Mode does not count.</p>`;
    } else {
      const cats = [...new Set(ACH.map((a) => a[1]))];
      body = cats
        .map((cat) => {
          const list = ACH.filter((a) => a[1] === cat);
          const got = list.filter((a) => S.ach[a[0]]).length;
          return `<div class="ts-profile-panel tsr-ach-cat"><div class="ts-profile-top"><h2>${cat}</h2><small>${got} / ${list.length}</small></div><div class="ts-profile-achievements">${list
            .map((a) => {
              const on = !!S.ach[a[0]];
              let pr = "";
              if (!on && a[6]) {
                try {
                  const [n, m] = a[6](S, o);
                  pr = `<div class="tsr-prog"><span style="width:${Math.min(100, Math.round((n / m) * 100))}%"></span></div><em>${n} / ${m}</em>`;
                } catch (e) {}
              }
              return `<div class="ts-profile-achievement ${on ? "" : "locked"}"><span class="symbol">${on ? a[5] : "◇"}</span><div><b>${esc(a[2])}</b><p>${esc(a[3])}</p>${pr}<small>${on ? "UNLOCKED · " + date(S.ach[a[0]]) : "LOCKED"}</small></div></div>`;
            })
            .join("")}</div></div>`;
        })
        .join("");
    }
    $("#app").innerHTML = `<section class="ts-profile tsr-profile"><div class="ts-profile-top"><div><small>THE MERCENARY'S RECORD</small><h1>Player Profile</h1><p class="lead">Your history across the roads of Tsaragor.</p></div><button onclick="menu()">← Main Menu</button></div>${tabs}${body}</section>`;
  };
  // past achievements from the old profile count
  setTimeout(checkAch, 1500);
})();
/* ── end ts-records-v2 ── */

/* ── ts-drag-play: drag a card from the hand onto the battlefield ──
   Units drop on an open field of your formation, targeted tactics on a
   unit or commander, other tactics anywhere above the hand. Clicking
   still works exactly as before. */
(function () {
  const VALID = /^(tsSelectDeployment|enemyTarget|allyTarget)\(/;
  let d = null, eatClick = false;
  const idxOf = (hc) => {
    const m = /play\((\d+)\)/.exec(hc?.querySelector(".unit-button")?.getAttribute("onclick") || "");
    return m ? +m[1] : -1;
  };
  const cardEl = (i) => [...document.querySelectorAll("#app .hand .hand-card")].find((hc) => idxOf(hc) === i);
  const dropAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.closest(".hand, #modal")) return null;
      const t = el.closest("[onclick]");
      if (t && VALID.test(t.getAttribute("onclick"))) return t;
    }
    return null;
  };
  function mark() {
    cardEl(d.i)?.classList.add("tsr-dragging");
  }
  function start() {
    const c = C[d.id];
    if (battleCardCost(d.id) > B.energy) {
      toast("Not enough energy.");
      d = null;
      return false;
    }
    const src = d.el.querySelector(".card") || d.el;
    const r = src.getBoundingClientRect();
    const g = src.cloneNode(true);
    d.mode = c.type === "unit" ? "unit" : isAllyEffect(c) || isEnemyEffect(c) ? "target" : "free";
    if (d.mode === "unit" && tsDeployChoice !== d.i) play(d.i);
    if (d.mode === "target" && targeting?.i !== d.i) play(d.i);
    if ((d.mode === "unit" && tsDeployChoice !== d.i) || (d.mode === "target" && targeting?.i !== d.i)) {
      d = null; // play() refused and already said why
      return false;
    }
    d.on = true;
    g.classList.add("tsr-drag-ghost");
    g.removeAttribute("data-inspect");
    const set = (k, v) => g.style.setProperty(k, v, "important");
    set("position", "fixed");
    set("width", r.width + "px");
    set("height", r.height + "px");
    set("max-width", "none");
    set("left", d.x + "px");
    set("top", d.y + "px");
    set("margin", "0");
    (document.getElementById("app") || document.body).appendChild(g);
    d.g = g;
    document.body.classList.add("tsr-drag-active");
    if (typeof hideArtPreview === "function") hideArtPreview();
    mark();
    return true;
  }
  function move(x, y) {
    d.g.style.setProperty("left", x + "px", "important");
    d.g.style.setProperty("top", y + "px", "important");
    const t = d.mode === "free" ? null : dropAt(x, y);
    if (t !== d.hover) {
      d.hover?.classList.remove("tsr-drop-hover");
      t?.classList.add("tsr-drop-hover");
      d.hover = t;
    }
    if (d.mode === "free") {
      const hand = document.querySelector("#app .hand")?.getBoundingClientRect();
      document.body.classList.toggle("tsr-drop-free", !!hand && y < hand.top - 10);
    }
  }
  function finish(x, y, cancelled) {
    const s = d;
    d = null;
    s.g?.remove();
    s.hover?.classList.remove("tsr-drop-hover");
    document.body.classList.remove("tsr-drag-active", "tsr-drop-free");
    if (!B) return;
    if (!cancelled) {
      if (s.mode === "free") {
        const hand = document.querySelector("#app .hand")?.getBoundingClientRect();
        if (hand && y < hand.top - 10) return play(s.i);
      } else {
        const t = dropAt(x, y);
        if (t) return t.click();
      }
    }
    // dropped somewhere that does nothing: put the card back
    if (s.mode === "unit" && tsDeployChoice === s.i) tsCancelDeployment();
    else if (s.mode === "target" && targeting?.i === s.i) cancelTarget();
    else renderBattle();
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !B || B.tsKeepMode || d) return;
      const hc = e.target.closest?.("#app .hand .hand-card");
      if (!hc || e.target.closest(".cycle")) return;
      const i = idxOf(hc);
      if (i < 0 || !B.hand[i]) return;
      d = { i, id: B.hand[i], x: e.clientX, y: e.clientY, el: hc, on: false, pid: e.pointerId };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) return;
        if (!start()) return;
      }
      e.preventDefault();
      move(e.clientX, e.clientY);
    },
    { capture: true, passive: false },
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) {
        d = null;
        return;
      }
      finish(e.clientX, e.clientY, false);
      eatClick = true;
      setTimeout(() => (eatClick = false), 0);
    },
    true,
  );
  document.addEventListener(
    "pointercancel",
    (e) => {
      if (d && e.pointerId === d.pid) d.on ? finish(0, 0, true) : (d = null);
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      if (!eatClick) return;
      eatClick = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  // images inside cards must not start the browser's own drag
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest?.("#app .hand")) e.preventDefault();
  });
  // keep the dragged card marked when the battle redraws mid-drag
  const prior = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    const r = prior.apply(this, arguments);
    if (d?.on) mark();
    return r;
  };
})();
/* ── end ts-drag-play ── */

/* ── ts-trinket-art-v2: the trinkets' own pictures (replace the borrowed ones) ── */
(function () {
  if (typeof PORTRAIT_ART === "undefined") return;
  const ART = {
    t_sereth_censer: "assets/003f8ef10d9e.webp",
    t_tr_bribe: "assets/4a7b7fd432e9.webp",
    t_tr_chest: "assets/328183b86f7d.webp",
    t_tr_collector: "assets/d5a2e5ce6f96.webp",
    t_tr_crown: "assets/1bd614380b67.webp",
    t_tr_flask: "assets/f9cb51233042.webp",
    t_tr_kettle: "assets/a806d4abc9ce.webp",
    t_tr_ledger: "assets/301864bb65d9.webp",
    t_tr_lens: "assets/33da8338f445.webp",
    t_tr_marshal: "assets/492c77f3704d.webp",
    t_tr_maw: "assets/5e525728ef42.webp",
    t_tr_pack: "assets/382c028c24ec.webp",
    t_tr_rotgut: "assets/8a8ecfb442b6.webp",
    t_tr_sack: "assets/bdafc73fdc41.webp",
    t_tr_veil: "assets/9a0c66fb47eb.webp",
    t_tr_warhorn: "assets/7267a4c59ec2.webp",
    t_tr_whiteflag: "assets/485b396b33f3.webp",
    t_ts_missing_pages: "assets/22492936e8de.webp",
    t_veska_bell: "assets/9c024dc64df1.webp"
  };
  Object.assign(PORTRAIT_ART, ART);
})();
/* ── end ts-trinket-art-v2 ── */

/* ── ts-drag-attack: drag from a ready unit to an enemy to attack ── */
(function () {
  let d = null, eatClick = false;
  const NS = "http://www.w3.org/2000/svg";
  const targetAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.closest(".hand, #modal, .allied-formation")) return null;
      const t = el.closest("[onclick]");
      if (t && /^enemyTarget\(/.test(t.getAttribute("onclick"))) return t;
    }
    return null;
  };
  function arrow() {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "tsr-attack-arrow");
    svg.innerHTML = '<defs><marker id="tsr-arrowhead" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#e7c873"/></marker></defs><line marker-end="url(#tsr-arrowhead)"/>';
    (document.getElementById("app") || document.body).appendChild(svg);
    return svg;
  }
  function start() {
    const u = B.allies[d.i];
    if (!u || !u.ready || targeting || tsDeployChoice != null) {
      if (u && !u.ready && !targeting) toast("This unit can attack next turn.");
      d = null;
      return false;
    }
    d.on = true;
    attack = d.i;
    renderBattle();
    d.svg = arrow();
    document.body.classList.add("tsr-drag-active");
    if (typeof hideArtPreview === "function") hideArtPreview();
    return true;
  }
  function move(x, y) {
    const l = d.svg.querySelector("line");
    l.setAttribute("x1", d.ox);
    l.setAttribute("y1", d.oy);
    l.setAttribute("x2", x);
    l.setAttribute("y2", y);
    const t = targetAt(x, y);
    if (t !== d.hover) {
      d.hover?.classList.remove("tsr-drop-hover");
      t?.classList.add("tsr-drop-hover");
      d.hover = t;
    }
    d.svg.classList.toggle("on-target", !!t);
  }
  function finish(x, y, cancelled) {
    const s = d;
    d = null;
    s.svg?.remove();
    s.hover?.classList.remove("tsr-drop-hover");
    document.body.classList.remove("tsr-drag-active");
    if (!B) return;
    const t = cancelled ? null : targetAt(x, y);
    if (t && attack === s.i) return t.click();
    if (attack === s.i) {
      attack = null;
      renderBattle();
    }
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !B || B.tsKeepMode || d) return;
      const btn = e.target.closest?.('#app .allied-formation [onclick^="allyTarget("]');
      if (!btn || e.target.closest(".withdraw")) return;
      const i = +/allyTarget\((\d+)\)/.exec(btn.getAttribute("onclick"))[1];
      if (!B.allies[i]) return;
      const r = btn.getBoundingClientRect();
      d = { i, x: e.clientX, y: e.clientY, ox: r.left + r.width / 2, oy: r.top + r.height / 2, on: false, pid: e.pointerId };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) return;
        if (!start()) return;
      }
      e.preventDefault();
      move(e.clientX, e.clientY);
    },
    { capture: true, passive: false },
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) return void (d = null);
      finish(e.clientX, e.clientY, false);
      eatClick = true;
      setTimeout(() => (eatClick = false), 0);
    },
    true,
  );
  document.addEventListener(
    "pointercancel",
    (e) => {
      if (d && e.pointerId === d.pid) d.on ? finish(0, 0, true) : (d = null);
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      if (!eatClick) return;
      eatClick = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest?.("#app .allied-formation")) e.preventDefault();
  });
})();
/* ── end ts-drag-attack ── */

/* ── ts-road-stops: decision stops on the road (roads v3) ──
   Each is a small trade-off. A stop can turn into a fight (forcing the toll
   bridge, getting caught cheating, the wagon's owners coming back). */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const A = () => R?.active;
  const live = () => A() && A().dstop && A().type === "event" && !A().tsRite && !A().monster;
  const btn = (label, js, off) => `<button onclick="${js}" ${off ? "disabled" : ""}>${label}</button>`;
  const hurt = (n) => (R.hp = Math.max(1, R.hp - n));
  const canPay = (g) => R.gold >= g;
  function view(label, title, text, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML = stopHTML(label, title, text, actions, "road-stop-scene tsr-dstop tsr-ds-" + (R.active?.dstop || "") + " act-" + (R.act + 1));
  }
  function done(text) {
    A().dstopDone = text;
    save();
    render();
  }
  function fight(mod, extra = {}) {
    Object.assign(A(), { type: "battle", mod, fog: false, dstopFight: A().dstop }, extra);
    save();
    beginBattle();
  }
  function picker(title, ids, onpick, note = "") {
    window.__tsRoadPick = onpick;
    modal(
      "<h2>" + esc(title) + "</h2>" + (note ? "<p>" + esc(note) + "</p>" : "") + '<div class="grid">' +
        ids.map((id) => `<button type="button" class="unit-button" onclick="tsRoadPick('${id}')">${card(id)}</button>`).join("") +
        "</div>",
      true,
    );
  }
  window.tsRoadPick = (id) => {
    const f = window.__tsRoadPick;
    window.__tsRoadPick = null;
    closeModal();
    if (f) f(id);
  };
  function addCard(id) {
    R.deck.push(id);
    if (typeof discover === "function") discover(id);
  }
  function removePicker(title, onpick) {
    window.__tsRoadPick = null;
    modal(
      "<h2>" + esc(title) + '</h2><div class="grid">' +
        R.deck.map((id, i) => `<button type="button" class="unit-button" onclick="tsRoadRemove(${i})">${card(id)}</button>`).join("") +
        "</div>",
      true,
    );
    window.__tsRoadRemove = onpick;
  }
  window.tsRoadRemove = (i) => {
    const f = window.__tsRoadRemove;
    window.__tsRoadRemove = null;
    closeModal();
    if (f && R.deck[i]) f(i);
  };

  const STOPS = {
    shrine: {
      title: "A wayside shrine",
      text: "A moss-eaten saint holds out empty hands. Pilgrims have left candles, coins and, on the stone, older stains.",
      actions: () =>
        btn("Light a candle · 15 gold: heal 15", "tsRoad('shrine','candle')", !canPay(15)) +
        btn("Bleed on the stone · lose 8 health: choose a rare card", "tsRoad('shrine','bleed')") +
        btn("Leave an offering of steel · remove a card from your deck", "tsRoad('shrine','offer')", R.deck.length <= 8) +
        btn("Walk on", "tsRoad('shrine','leave')"),
      act: {
        candle() { R.gold -= 15; R.hp = Math.min(R.max, R.hp + 15); done("The candle gutters, and the ache in your bones eases. (+15 health)"); },
        bleed() {
          const ids = cardChoices(true);
          if (!ids.length) return toast("The saint has nothing to give.");
          picker("The saint answers", ids, (id) => { hurt(8); addCard(id); done("Your blood darkens the stone. " + C[id].name + " joins the company. (−8 health)"); }, "Choose one. The blood is paid when you choose.");
        },
        offer() { removePicker("Lay a card at the saint's feet", (i) => { const id = R.deck.splice(i, 1)[0]; done(C[id].name + " is left at the shrine."); }); },
        leave() { done("You leave the saint to the moss."); },
      },
    },
    gamble: {
      title: "Dice at the fire",
      text: "Off-duty soldiers crouch over a game of knucklebones. The pot is real; so is the knife on the log.",
      actions: () =>
        btn("Bet 20 gold · even odds to win 20", "tsRoad('gamble','bet')", !canPay(20)) +
        btn("Bet 50 gold · even odds to win 50", "tsRoad('gamble','big')", !canPay(50)) +
        btn("Cheat · 70% to win 40 gold, or they draw steel", "tsRoad('gamble','cheat')") +
        btn("Keep walking", "tsRoad('gamble','leave')"),
      act: {
        bet() { const w = Math.random() < 0.5; R.gold += w ? 20 : -20; done(w ? "The bones fall your way. (+20 gold)" : "Snake eyes. (−20 gold)"); },
        big() { const w = Math.random() < 0.5; R.gold += w ? 50 : -50; done(w ? "You sweep the pot. (+50 gold)" : "The pot is theirs, and the laughter too. (−50 gold)"); },
        cheat() {
          if (Math.random() < 0.7) { R.gold += 40; return done("Nobody sees the loaded bone. (+40 gold)"); }
          R.journal.push("Caught cheating at dice.");
          fight("ambush");
        },
        leave() { done("You leave them to their game."); },
      },
    },
    toll: {
      title: "The toll bridge",
      text: "A chain across the bridge, a hut, and men with crossbows who have clearly done this before.",
      actions: () =>
        btn("Pay the toll · 30 gold", "tsRoad('toll','pay')", !canPay(30)) +
        btn("Force the bridge · an ambush fight, +25 gold if you win", "tsRoad('toll','force')") +
        btn("Wade the ford downstream · lose 10 health", "tsRoad('toll','wade')"),
      act: {
        pay() { R.gold -= 30; done("The chain drops. Nobody meets your eye. (−30 gold)"); },
        force() { R.journal.push("Forced the toll bridge."); fight("ambush", { dstopGold: 25 }); },
        wade() { hurt(10); done("The ford is colder and deeper than it looked. (−10 health)"); },
      },
    },
    wagon: {
      title: "A wrecked wagon",
      text: "Overturned in the ditch, one wheel still turning. Whoever drove it left in a hurry, and may come back.",
      actions: () =>
        btn("Search the cargo · +18 gold", "tsRoad('wagon','search')") +
        btn("Break open the strongbox · a trinket, but its owners return (a fight)", "tsRoad('wagon','box')") +
        btn("Leave it", "tsRoad('wagon','leave')"),
      act: {
        search() { R.gold += 18; done("Salt, rope, and a purse sewn into a sack. (+18 gold)"); },
        box() { R.journal.push("Broke open a strongbox on the road."); fight(null, { dstopTrinket: true }); },
        leave() { done("Some things are better left in ditches."); },
      },
    },
    messenger: {
      title: "A wounded messenger",
      text: "A rider in torn livery, an arrow in the shoulder and a satchel he won't let go of.",
      actions: () =>
        btn("Tend his wounds · lose 6 health: he tells you what lies ahead", "tsRoad('messenger','tend')") +
        btn("Take his satchel · +35 gold, but his friends ambush your next battle", "tsRoad('messenger','rob')") +
        btn("Ride past", "tsRoad('messenger','leave')"),
      act: {
        tend() {
          hurt(6);
          R.route.flat().forEach((n) => (n.fog = false));
          const boss = R.route[R.route.length - 1]?.[0];
          const pool = R.act === 0 ? (window.tsBossActOneDefinitions || []).filter((d) => !d.act || d.act === 1) : Object.values(window.tsBossDefinitionsV2 || {}).filter((d) => d.act === R.act + 1);
          if (boss && !boss.tsBossId && pool.length) boss.tsBossId = pool[Math.floor(Math.random() * pool.length)].id;
          done("He talks while you bind the wound: every road ahead, and who waits at the end of them. The fog lifts from your map. (−6 health)");
        },
        rob() { R.gold += 35; R.tsNextAmbush = true; done("You take the satchel and ride. Someone will want it back. (+35 gold)"); },
        leave() { done("You ride past. He doesn't call after you."); },
      },
    },
    drill: {
      title: "An empty drill yard",
      text: "Straw dummies, a sergeant with no company left, and a long afternoon.",
      actions: () =>
        btn("Drill until they drop · lose 8 health: train a card", "tsRoad('drill','train')", !R.deck.some(canTrainCard)) +
        btn("Hire his last recruits · 20 gold: choose 1 of 4 cards", "tsRoad('drill','hire')", !canPay(20)) +
        btn("Let the company rest · heal 5", "tsRoad('drill','rest')"),
      act: {
        train() {
          A().type = "camp";
          A().tsDrillCost = 8;
          save();
          showInnTraining();
        },
        hire() {
          const ids = [...new Set([...cardChoices(false), ...cardChoices(false)])].slice(0, 4);
          picker("The sergeant's last recruits", ids, (id) => { R.gold -= 20; addCard(id); done(C[id].name + " joins the company. (−20 gold)"); });
        },
        rest() { R.hp = Math.min(R.max, R.hp + 5); done("An afternoon in the shade. (+5 health)"); },
      },
    },
    market: {
      title: "A black market",
      text: "Under a tarp: weapons with the marks filed off, and a trader who doesn't ask where you got your gold.",
      actions: () =>
        btn("Buy a rare card · 45 gold (choose 1 of 3)", "tsRoad('market','buy')", !canPay(45)) +
        btn("Sell a card · remove it, +20 gold", "tsRoad('market','sell')", R.deck.length <= 8) +
        btn("Move on", "tsRoad('market','leave')"),
      act: {
        buy() {
          const ids = cardChoices(true);
          if (!ids.length) return toast("Nothing rare today.");
          picker("Under the tarp", ids, (id) => { R.gold -= 45; addCard(id); done(C[id].name + " changes hands. (−45 gold)"); });
        },
        sell() { removePicker("Sell a card", (i) => { const id = R.deck.splice(i, 1)[0]; R.gold += 20; done(C[id].name + " sold, no questions asked. (+20 gold)"); }); },
        leave() { done("You leave the trader to his tarp."); },
      },
    },
  };

  function render() {
    const a = A(), d = STOPS[a.dstop];
    const info = window.tsDStopInfo?.[a.dstop] || ["", d.title];
    if (a.dstopDone) return view(info[1].toUpperCase(), d.title, a.dstopDone, btn("Continue →", "tsRoadDone()"));
    view(info[1].toUpperCase(), d.title, d.text, d.actions());
  }
  window.tsRoad = (kind, opt) => {
    if (!live() || A().dstop !== kind || A().dstopDone) return;
    STOPS[kind].act[opt]();
  };
  window.tsRoadDone = () => {
    if (A()?.dstopDone) completeStop();
  };

  // show decision stops instead of a normal encounter
  const priorShow = showStop;
  window.showStop = showStop = function () {
    if (live() && STOPS[A().dstop]) return render();
    if (A()?.tsDrillCost && A().type === "camp" && A().dstop) {
      // came back to a drill yard mid-training (reload): show the yard again
      A().type = "event";
      delete A().tsDrillCost;
      return render();
    }
    return priorShow.apply(this, arguments);
  };
  // the drill yard's training costs health once a card is actually trained
  const priorTrain = trainInnCard;
  window.trainInnCard = trainInnCard = function (index, path) {
    const a = A();
    if (!a?.tsDrillCost) return priorTrain.apply(this, arguments);
    const id = R.deck[index];
    if (hasUpgradePaths(id) && !path) return priorTrain.apply(this, arguments);
    hurt(a.tsDrillCost);
    delete a.tsDrillCost;
    return priorTrain.apply(this, arguments);
  };
  const priorClose = closeModal;
  window.closeModal = closeModal = function () {
    const r = priorClose.apply(this, arguments);
    const a = A();
    if (a?.tsDrillCost && a.type === "camp" && screen === "stop") {
      a.type = "event";
      delete a.tsDrillCost;
      save();
    }
    return r;
  };

  // fights that started at a stop, and the messenger's friends
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const a = A();
    if (a && a.type === "battle" && R.tsNextAmbush && !a.monster && !a.tsRite && !B) {
      R.tsNextAmbush = false;
      a.mod = "ambush";
      R.journal.push("The messenger's friends caught up.");
    }
    return priorBegin.apply(this, arguments);
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const a = A() && { ...A() };
    const r = priorVictory.apply(this, arguments);
    if (!R || !a) return r;
    if (a.dstopGold) {
      R.gold += a.dstopGold;
      if (R.reward) R.reward.gold = (R.reward.gold || 0) + a.dstopGold;
    }
    if (a.dstopTrinket && R.reward && !R.reward.trinkets?.length) {
      R.reward.trinkets = trinketChoices(3);
      R.journal.push("The strongbox held a trinket.");
    }
    if (a.dstopGold || a.dstopTrinket) {
      save();
      if (R.reward) rewards();
    }
    return r;
  };

  // road traits that act away from battles
  const priorCost = window.shopCost || shopCost;
  window.shopCost = shopCost = function () {
    const c = priorCost.apply(this, arguments);
    return A()?.trait === "market" && A().type === "shop" ? Math.ceil(c * 0.85) : c;
  };
  const priorCamp = camp;
  window.camp = camp = function (kind) {
    if (kind === "rest" && A()?.type === "camp" && A().trait === "pilgrim") {
      R.hp = Math.min(R.max, R.hp + 6);
      R.journal.push("Pilgrims shared their bread (+6 health).");
    }
    return priorCamp.apply(this, arguments);
  };
})();
/* ── end ts-road-stops ── */

/* ── ts-shop-v2: the travelling merchant, reworked ──
   Wares (5 cards: one on offer at half price, one seasoned card that is
   already trained), curios (trinkets, unchanged) and services that turn
   gold into deck control: remove a card (price rises each time), train a
   card, a surgeon's tonic, and a restock. Each service once per visit. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const A = () => (R?.active?.type === "shop" || R?.active?.tsShopTrain ? R.active : null);
  const rarity = (id) => { const c = C[id]; return c?.rare || c?.rarity === "rare" || c?.rarity === "legendary" ? "rare" : c?.uncommon || c?.rarity === "uncommon" ? "uncommon" : "common"; };
  const BASE = { common: 25, uncommon: 35, rare: 50 };
  window.cardPrice = cardPrice = function (id) {
    let p = BASE[rarity(id)];
    if (String(id).startsWith("trained:")) p = BASE[rarity(baseCardId(id))] + 22;
    if (A()?.tsSale === id) p = Math.ceil(p / 2);
    return p;
  };
  const removeCost = () => 50 + 25 * (R.tsRemovals || 0);
  const TRAIN = 70, TONIC = 25, TONIC_HEAL = 12, RESTOCK = 15;

  function seasoned() {
    // a trained copy of a company card, as if a veteran sold their kit
    const bases = shuffle(REWARDS[R.company].filter((id) => C[id] && canTrainCard(id) && hasUpgradePaths(id) && !tsNamedOwned?.(id)));
    for (const b of bases) {
      const path = shuffle(Object.keys(cardUpgradePaths[b]))[0];
      const k = registerTrainedCard(b, path);
      if (k) return k;
    }
    return null;
  }
  function stockUp(a) {
    const base = (a.stock || []).filter((id) => C[id] && !String(id).startsWith("trained:"));
    const s = seasoned();
    a.stock = [...base.slice(0, s ? 4 : 5), ...(s ? [s] : [])];
    const plain = a.stock.filter((id) => !String(id).startsWith("trained:"));
    a.tsSale = plain.length ? shuffle(plain)[0] : null;
  }

  const priorShop = shop;
  window.shop = shop = function () {
    const a = R?.active;
    if (!a || a.type !== "shop") return priorShop.apply(this, arguments);
    priorShop.apply(this, arguments); // stocks cards and trinkets, adds elite extras
    if (!a.tsShopV2) {
      a.tsShopV2 = true;
      stockUp(a);
      save();
    }
    render();
  };

  function render() {
    const a = A();
    if (!a) return;
    const extras = document.querySelector("#app .road-stop-merchant .tsr-inn")?.outerHTML || "";
    const wares = (a.stock || [])
      .map((id) => {
        const cost = shopCost(cardPrice(id));
        const tag = a.tsSale === id ? '<span class="tss-tag tss-sale">On offer · half price</span>' : String(id).startsWith("trained:") ? '<span class="tss-tag tss-seasoned">Seasoned · already trained</span>' : "";
        return `<div class="tss-ware">${tag}${card(id)}<button onclick="buy('${id}')" ${R.gold < cost ? "disabled" : ""}>Buy · ${cost} gold</button></div>`;
      })
      .join("") || '<p class="tss-empty">Sold out.</p>';
    const curios = (a.relicStock || [])
      .filter((id) => !hasT(id))
      .map((id) => {
        const cost = window.tsTrinketPrice ? window.tsTrinketPrice(id) : shopCost(45);
        return `<div class="tss-ware">${trinketCard(id)}<button onclick="buyTrinket('${id}')" ${R.gold < cost ? "disabled" : ""}>Buy · ${cost} gold</button></div>`;
      })
      .join("") || '<p class="tss-empty">No curios left.</p>';
    const svc = (key, title, text, cost, used, can) =>
      `<div class="tss-service ${used ? "tss-used" : ""}"><b>${title}</b><p>${text}</p><button onclick="tsShopService('${key}')" ${used || !can || R.gold < cost ? "disabled" : ""}>${used ? "Done this visit" : cost + " gold"}</button></div>`;
    const services =
      svc("remove", "Burn a card", "Remove a card from your deck. The price rises by 25 each time you do this in a run.", shopCost(removeCost()), a.tsRemoved, R.deck.length > 8) +
      svc("train", "Hire a drillmaster", "Train a card, as at an inn.", shopCost(TRAIN), a.tsTrained, R.deck.some((id) => canTrainCard(id))) +
      svc("tonic", "Surgeon's tonic", "Heal " + TONIC_HEAL + " health.", shopCost(TONIC), a.tsTonic, R.hp < R.max) +
      svc("restock", "Show me the back room", "Replace the cards on offer with new ones.", shopCost(RESTOCK), a.tsRestocked, true);
    $("#app").innerHTML =
      `<section class="road-stop-scene road-stop-merchant tss-shop act-${R.act + 1}"><div class="selection">` +
      `<small>TRAVELLING MERCHANT · ACT ${R.act + 1}${a.trait === "market" ? " · MARKET ROAD (15% OFF)" : ""}</small>` +
      `<h1>Pay before the next battle.</h1><p class="tss-purse">◈ <b>${R.gold}</b> gold · ♥ ${R.hp}/${R.max} · ▧ ${R.deck.length} cards</p>` +
      `<h2>Wares</h2><div class="grid tss-wares">${wares}</div>` +
      `<h2>Curios</h2><div class="trinket-grid tss-curios">${curios}</div>` +
      `<h2>Services</h2><div class="tss-services">${services}</div>` +
      `<div class="actions">${extras}<button class="primary" onclick="completeStop()">Return to the road →</button></div></div></section>`;
    // the trinket wrapper marks merchant-only trinkets; keep that look
    document.querySelectorAll("#app .tss-curios > div").forEach((d) => {
      const id = d.querySelector("button")?.getAttribute("onclick").match(/'([^']+)'/)?.[1];
      if (id && !T[id]?.pool && /MERCHANT ONLY/i.test(d.textContent)) d.classList.add("tsr-shop-only");
    });
  }

  function pay(n) {
    R.gold -= n;
    R.journal.push("Paid the merchant " + n + " gold.");
  }
  window.tsShopService = function (key) {
    const a = A();
    if (!a || a.type !== "shop") return;
    if (key === "remove") {
      const cost = shopCost(removeCost());
      if (a.tsRemoved || R.gold < cost || R.deck.length <= 8) return;
      modal(
        '<h2>Burn a card</h2><p>' + cost + ' gold. The card is gone for the rest of the run.</p><div class="grid">' +
          R.deck.map((id, i) => `<button type="button" class="unit-button" onclick="tsShopRemove(${i})">${card(id)}</button>`).join("") +
          "</div>",
        true,
      );
    }
    if (key === "train") {
      if (a.tsTrained || R.gold < shopCost(TRAIN)) return;
      a.tsShopTrain = true;
      a.type = "camp"; // reuse the inn's training screens
      save();
      showInnTraining();
    }
    if (key === "tonic") {
      if (a.tsTonic || R.gold < shopCost(TONIC)) return;
      pay(shopCost(TONIC));
      a.tsTonic = true;
      R.hp = Math.min(R.max, R.hp + TONIC_HEAL);
      save();
      render();
    }
    if (key === "restock") {
      if (a.tsRestocked || R.gold < shopCost(RESTOCK)) return;
      pay(shopCost(RESTOCK));
      a.tsRestocked = true;
      a.stock = shuffle(tsNamedAvailable([...new Set(REWARDS[R.company].concat(["rethink", "recon", "mend", "rations"]))]).filter((id) => !(a.stock || []).includes(id) && !C[id]?.eventOnly)).slice(0, 6);
      stockUp(a);
      save();
      render();
    }
  };
  window.tsShopRemove = function (i) {
    const a = A();
    const cost = shopCost(removeCost());
    if (!a || a.tsRemoved || R.gold < cost || !R.deck[i] || R.deck.length <= 8) return;
    const id = R.deck.splice(i, 1)[0];
    pay(cost);
    R.tsRemovals = (R.tsRemovals || 0) + 1;
    a.tsRemoved = true;
    R.journal.push("Burned " + C[id].name + " at the merchant's fire.");
    closeModal();
    save();
    render();
  };

  // training bought at the merchant: train without leaving the shop
  const priorTrain = trainInnCard;
  window.trainInnCard = trainInnCard = function (index, path) {
    const a = R?.active;
    if (!a?.tsShopTrain) return priorTrain.apply(this, arguments);
    const id = R.deck[index];
    if (!canTrainCard(id)) return;
    if (hasUpgradePaths(id) && !path) return chooseInnUpgrade(index, id);
    const trained = registerTrainedCard(id, path);
    if (!trained) return;
    R.deck[index] = trained;
    pay(shopCost(TRAIN));
    a.tsTrained = true;
    delete a.tsShopTrain;
    a.type = "shop";
    R.journal.push("Trained " + C[id].name + " as " + C[trained].name + " with the merchant's drillmaster.");
    closeModal();
    save();
    shop();
  };
  const priorClose = closeModal;
  window.closeModal = closeModal = function () {
    const r = priorClose.apply(this, arguments);
    const a = R?.active;
    if (a?.tsShopTrain && a.type === "camp") {
      delete a.tsShopTrain;
      a.type = "shop";
      save();
      if (screen === "stop") render();
    }
    return r;
  };
  // a reload in the middle of shop training: back to the shop
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsShopTrain && a.type === "camp") {
      delete a.tsShopTrain;
      a.type = "shop";
    }
    return priorShow.apply(this, arguments);
  };
})();
/* ── end ts-shop-v2 ── */

/* ── ts-horned-boar: the hub between runs (story v1) ──
   Every new contract starts at the Horned Boar in Faraday and every run
   ends there. The keeper (the narrator) sells you the story of your last
   company; Reiner laughs; Stravos complains; Factor Wren offers the
   contract; elites you have recruited before drink at the tables. Story
   chapters unlock from lifetime records and are revealed in short scenes
   the first time you walk in after unlocking them. */
(function () {
  const KEY = "tsaragor_story_v1";
  const load = () => { try { return Object.assign({ seen: {}, visits: 0, talked: {} }, JSON.parse(localStorage.getItem(KEY) || "null") || {}); } catch (e) { return { seen: {}, visits: 0, talked: {} }; } };
  let ST = load();
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  /* ── captain names (story bible) ── */
  const CAPTAIN_NAMES = [
    ["Edric Murrow", "Mother Hettie Pratt", "Sergeant Ober Kael"],
    ["Vessa Morn", "Brother Holloway", "Ilse Varro"],
    ["Greta Marl", "Tariq al-Sahir", "Old Mercy"],
    ["Tova Halden", "Abram Odell", "Sef"],
  ];
  window.tsCaptainName = (co, cap) => CAPTAIN_NAMES[co]?.[cap] || CO[co]?.caps?.[cap]?.[0] || "a captain";

  /* ── what the company knows: chapters from lifetime records ── */
  const rec = () => (window.tsRecords ? window.tsRecords() : {});
  const hist = () => (M.history || []).filter((h) => h && typeof h.company === "number");
  const winsCount = () => hist().filter((h) => h.win).length;
  const beat = (ids) => ids.some((id) => (rec().bosses || {})[id]);
  const CHAPTERS = [
    { n: 1, title: "The Road", test: () => true,
      text: "A caravan factor named Silas Wren pays well for a company to reopen the road to Riverside. Nobody else will take it: Stravos of Riverside has told every tavern in Faraday about a man with axes for hands." },
    { n: 2, title: "The Count", test: () => beat(["castellan", "matriarch", "abbess"]) || (rec().bestAct || 0) >= 2,
      text: "The toll fort's books don't count coin. They count people: so many from this caravan, so many from that, each with a small mark beside the name. An ear. Every page carries Wren's seal." },
    { n: 3, title: "The Escort", test: () => (rec().bestAct || 0) >= 2 || hist().some((h) => h.act >= 2),
      text: "Wren's missing escort carried people, not goods: debtors, orphans, deserters, their ears stopped with wax. The sealed account book went with them, beyond the trade road, towards an abbey nobody remembers." },
    { n: 4, title: "Paid to Enter", test: () => beat(["collector", "marshal", "pitchmaster"]) || (rec().bestAct || 0) >= 3,
      text: "The Oath Collector buys the debts of deserters and sells the debtors on. His ledger matches the account book: names, prices, and one destination. The Abbey." },
    { n: 5, title: "The Bells Came Down", test: () => (rec().bestAct || 0) >= 3 || hist().some((h) => h.act >= 3),
      text: "The abbey has no bells and its monks have no tongues. The prayer cut into its walls is not to any saint. It is to Ca'lestra, the exiled goddess of silence. Mother Wax keeps a candle for every voice she has taken." },
    { n: 6, title: "The Missing Pages", test: () => winsCount() >= 1,
      text: "The missing pages name Faraday's council as the sellers. Faraday stays clean of the plague because it pays the goddess in other people. Every company that walks out of the Horned Boar is part of the price." },
  ];
  const unlocked = () => CHAPTERS.filter((c) => c.test());
  window.tsStoryChapter = () => unlocked().length;

  /* ── people ── */
  const PEOPLE = {
    keeper: { name: "The Keeper", sub: "of the Horned Boar", mark: "⚱", tone: "#6b4a2a" },
    reiner: { name: "Reiner", sub: "at the bar, as always", mark: "⛁", tone: "#5a3d36" },
    stravos: { name: "Stravos of Riverside", sub: "carpet and tapestry merchant", mark: "❦", tone: "#4c3a5e" },
    wren: { name: "Factor Silas Wren", sub: "your employer", mark: "✒", tone: "#2f4a44" },
  };
  const EXTRA = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  function portrait(who) {
    if (EXTRA[who]) return EXTRA[who].img ? (EXTRA[who].zoom ? `<span class="tsb-face tsb-zoom" style="background-image:url('${EXTRA[who].img}')"></span>` : `<img class="tsb-face" src="${EXTRA[who].img}" alt="">`) : `<span class="tsb-face tsb-mono" style="--tone:${EXTRA[who].tone || "#3a2a2a"}">${EXTRA[who].mark || "✦"}</span>`;
    if (who && who.startsWith("elite:")) {
      const e = (window.tsEliteRoster || []).find((x) => x.id === who.slice(6));
      const src = e && (CARD_ART[e.card] || PORTRAIT_ART?.[e.portrait]);
      if (src) return `<img class="tsb-face" src="${src}" alt="">`;
    }
    if (who === "captain" && R) return `<span class="tsb-face tsb-capface">${captainPortrait(R.company, R.captain)}</span>`;
    const p = PEOPLE[who] || { mark: "?", tone: "#333" };
    return `<span class="tsb-face tsb-mono" style="--tone:${p.tone}">${p.mark}</span>`;
  }
  const nameOf = (who) => {
    if (EXTRA[who]) return EXTRA[who].name;
    if (who === "captain" && R) return window.tsCaptainName(R.company, R.captain);
    if (who.startsWith("elite:")) return (window.tsEliteRoster || []).find((x) => x.id === who.slice(6))?.name?.split(",")[0] || "An old hand";
    return PEOPLE[who]?.name || who;
  };

  /* ── the keeper's story of your last company ── */
  function lastStory() {
    const h = hist()[0];
    if (!h) return null;
    const name = window.tsCaptainName(h.company, h.captain);
    const comp = CO[h.company]?.name || "a company";
    const r = h.rec || {};
    const deck = r.deck?.length ? r.deck.length + " cards" : "too few cards";
    if (h.win && h.ending === "sell")
      return `${name} brought ${comp} home richer. They drank here for a week and never once said what was in those pages. Wren paid for every round.`;
    if (h.win)
      return `${name} carried the pages into the council hall with ${comp} at their back. The council thanked them warmly, and hired the next company the same afternoon.`;
    const w = r.where;
    const foe = w?.enemy || (h.act === 1 ? "the Riverside road" : h.act === 2 ? "the Ashen March" : "the abbey");
    const when = w?.turn ? ` on the ${w.turn}${["th", "st", "nd", "rd"][w.turn % 10 > 3 || [11, 12, 13].includes(w.turn % 100) ? 0 : w.turn % 10]} turn` : "";
    return rnd([
      `${name} took ${comp} up the road with ${deck} and a good deal of hope. ${foe} ended it${when}, in Act ${h.act}. I wrote the name in my book. Somebody else wrote it in theirs.`,
      `${comp}, under ${name}. Act ${h.act}, against ${foe}${when}. They fought well, which is what everyone says, and nobody can check.`,
      `${name}. ${comp}. Act ${h.act}. ${foe}. That's the whole story, and it cost them more than five silver.`,
    ]);
  }

  /* ── what each person says, by how far the story has come ── */
  function lines(who) {
    const ch = unlocked().length, runs = hist().length, h = hist()[0];
    const L = {
      keeper: [
        ...(runs === 0 ? [["keeper", "What can I do for you, weary traveller? Can't say I've seen you in my establishment before."], ["keeper", "A room, an ale, or some talk. Talk is five silver. Everything else is cheaper."]] : []),
        ...(runs > 0 && lastStory() ? [["keeper", lastStory()], ["keeper", rnd(["That's five silver. I'll put it on your tab. Everyone's on a tab here.", "I tell it better when I'm paid. Most of it's even true.", "Sit. Drink. The road will still be there tomorrow, and so will Wren."])]] : []),
        ...(ch >= 2 ? [["keeper", rnd(["Tollbooks that count heads. I've heard worse stories. Not many.", "You've seen the marks in those books. Small ones, like a coin bitten in half. Or an ear."])]] : []),
        ...(ch >= 5 ? [["keeper", "Say her name quietly in here. Ca'lestra. Some of my regulars don't come back after they hear it said aloud."]] : []),
        ...(ch >= 6 ? [["keeper", "You read the pages, then. Now you know why the Boar has so many empty chairs. And why I'm the one who fills them."]] : []),
      ],
      reiner: [
        ["reiner", rnd(runs === 0
          ? ["You wanna get killed, boy? Just jump down the next well you find. No need to travel that far.", "Another one for the Riverside road! Somebody start a collection for the widows."]
          : [`That's ${runs} compan${runs === 1 ? "y" : "ies"} I've watched walk out that door. ${runs === 1 ? "It" : "Not one of them"} came back the same.`, "Back again? The well's still there, you know. Cheaper and quicker.", "I'd buy you a drink, but I've learned not to get attached."])],
        ...(ch >= 3 ? [["reiner", "Wax in their ears, they say. Like cattle that mustn't hear the slaughter."]] : []),
        ...(runs >= 5 ? [["reiner", "I keep a list, you know. Of the companies. Somebody ought to remember them for free."]] : []),
      ],
      stravos: [
        ["stravos", rnd(["You! Did you find my goods? A carpet, Thorian silk, worth more than everything you own. If you find it, it is mine.", "I go out with every company now. Someone has to sell you bandages at a fair price.", "Do not look at me like that. I am a merchant, not a coward. The two are often confused."])],
        ...(ch >= 1 ? [["stravos", "He walked towards us down the road, an old fool, I thought. Then his hands were axes. I still see Adam's face. He wanted to be a merchant like me."]] : []),
        ...(ch >= 4 ? [["stravos", "The Collector buys people. People! There is no dignity in it. No craftsmanship."]] : []),
        ...(ch >= 6 ? [["stravos", "I found my carpet, you know. In the abbey. Someone had wrapped a body in it. I could not even bring myself to sell it."]] : []),
      ],
      wren: [
        ["wren", rnd(runs === 0
          ? ["You'll be the new company. Silas Wren. I need the road to Riverside open and an escort's account book recovered. The pay is good, and paid on time."]
          : ["Back at my table. Good. The road still needs opening, and I still pay on time.", "Another contract, captain. Same road, same terms. My terms don't change; only my companies do."])],
        ...(ch >= 2 ? [["wren", "You've seen the tollbooks. Faraday is a careful town, captain. Careful towns keep counts."]] : []),
        ...(ch >= 4 ? [["wren", "Debts are owed. Somebody collects them. You'd rather it was me than him, I promise you."]] : []),
        ...(ch >= 6 ? [["wren", "The plague takes someone, captain. Better strangers than Faraday's children. You'd make the same choice. You've made worse ones on my road."]] : []),
      ],
    };
    if (who.startsWith("elite:")) {
      const id = who.slice(6);
      const SAY = {
        garran: ["Mara's still out there with my ear. I'd like it back. Attached or not."],
        maela: ["I sell to whoever pays. Today that's you. Tomorrow, who knows."],
        rusk: ["Still waiting on my wages, captain. I'm a patient man. My knife isn't."],
        hessa: ["My crows saw the abbey road last night. Quiet up there. Too quiet for birds."],
        bram: ["Deserter's an ugly word. I prefer 'early leaver'."],
        ysolda: ["Rations, rope and receipts. Keep all three and you'll outlive most heroes."],
        corven: ["A road is only as safe as the last man hanged on it."],
        orric: ["I held a gate once while men died outside it. I check every gate twice now."],
        sereth: ["Fire cleans. Ask Isel; she has opinions."],
        mirelle: ["The Marshal still carries my banner. I'll have it back."],
        veska: ["Bells, captain. Somebody buried bells near that abbey. I'm going to find out who, and why."],
        alwen: ["Every relic was somebody's bone once. I keep that in mind when I sell them."],
      };
      return [[who, rnd(SAY[id] || ["Back at the Boar. Better than the alternative.", "Buy me a drink and I'll tell you how I nearly died. Twice.", "The road remembers you, captain. So do I."])]];
    }
    return L[who] || [];
  }

  /* ── chapter reveal scenes (first visit after unlocking) ── */
  const REVEAL = {
    2: [["keeper", "Your company brought back something heavier than coin. A tollbook from the Riverside fort."], ["stravos", "I read it! I can read, you know. It does not count money. It counts heads. Mine would have been worth, what, four silver?"], ["keeper", "And every page with the factor's seal at the bottom. Drink up. Wren will be in soon, and he'll smile at you."]],
    3: [["reiner", "Heard your lot got past the river. Further than most."], ["keeper", "They found the escort's tracks. Chains in the wagon beds. Wax in the dead men's ears."], ["wren", "A tragedy. Bandits, I expect. The account book is what matters, captain. Bring it back and we'll say no more about it."]],
    4: [["keeper", "The Oath Collector kept a ledger. Your company brought me a page of it."], ["keeper", "Debts bought, debtors sold, and one place at the bottom of every line: the Abbey."], ["stravos", "There is no dignity in it! A man should be robbed for his carpets, not for himself."]],
    5: [["keeper", "So you've seen the abbey. No bells. No tongues. No names spoken."], ["keeper", "There's a name on those walls, though. I'll say it once, quietly. Ca'lestra."], ["reiner", "…don't."], ["keeper", "The goddess of silence. Thrown out of heaven for wanting the world quiet. Somebody up there let her back in."]],
    6: [["keeper", "You've read the missing pages. Faraday's council, all of them, signing for heads like they're buying grain."], ["keeper", "The plague never comes here. You know why now. Every company that leaves my inn is part of the payment. So was yours."], ["wren", "Sit down, captain. You know what this town is. The question is what you'll do about it, and how much you'll want paying."]],
  };

  /* ── dialogue overlay ── */
  let Q = [], after = null;
  function say(queue, then) {
    Q = queue.slice();
    after = then || null;
    next();
  }
  function next() {
    let box = document.querySelector(".tsb-talk");
    if (!Q.length) {
      box?.remove();
      const f = after;
      after = null;
      if (f) f();
      return;
    }
    const [who, text] = Q.shift();
    if (!box) {
      box = document.createElement("div");
      box.className = "tsb-talk";
      box.onclick = (e) => { if (!e.target.closest(".tsb-skip")) next(); };
      (document.getElementById("app") || document.body).appendChild(box);
    }
    box.innerHTML = `${portrait(who)}<div class="tsb-say"><b>${esc(nameOf(who))}</b><p>${esc(text)}</p><small>${Q.length ? "Click to continue" : "Click to close"}</small></div><button class="tsb-skip" onclick="tsBoarSkip()">Skip</button>`;
  }
  window.tsBoarSkip = () => { Q = []; next(); };
  window.tsStorySay = say;
  window.tsBoarTalk = (who) => {
    ST.talked[who] = (ST.talked[who] || 0) + 1;
    store();
    const l = lines(who);
    say(l.length ? l : [[who, "…"]]);
  };

  /* ── the hub screen ── */
  window.tsBoar = function () {
    ST = load();
    screen = "boar";
    B = null;
    try { header(); } catch (e) {}
    const ch = unlocked();
    const runs = hist().length;
    const people = ["keeper", "reiner", ...(runs >= 1 ? ["stravos"] : [])];
    const lastWren = hist()[0];
    const wrenGone = lastWren?.win && lastWren.ending === "expose";
    const regulars = Object.keys(rec().elites?.recruit || {}).slice(-4).map((id) => "elite:" + id);
    const seat = (who, doing) => `<button class="tsb-seat" onclick="tsBoarTalk('${who}')">${portrait(who)}<span><b>${esc(nameOf(who))}</b><i>${esc(doing)}</i></span></button>`;
    const DOING = { keeper: "polishing a glass that won't get clean", reiner: "laughing at the newcomers", stravos: "guarding a wine bottle with his life", wren: "waiting at the corner table" };
    const story = lastStory();
    const last = ch[ch.length - 1];
    $("#app").innerHTML =
      `<section class="tsb-boar road-stop-scene road-stop-inn act-1"><div class="tsb-wrap">` +
      `<div class="tsb-head"><small>FARADAY · AT THE HEAD OF THE TRADE ROAD</small><h1>The Horned Boar</h1><p>Rundown enough that nobody asks questions; not so rundown that somebody shanks you for your face.</p></div>` +
      `<div class="tsb-grid"><div class="tsb-col">` +
      `<article class="tsb-card tsb-story"><small>${story ? "THE KEEPER'S STORY · FIVE SILVER" : "THE KEEPER"}</small><p>${esc(story || "\"What can I do for you, weary traveller? A room, an ale, or some talk.\"")}</p></article>` +
      `<article class="tsb-card tsb-chapter"><small>WHAT THE COMPANY KNOWS · CHAPTER ${last.n} OF 8</small><h3>${esc(last.title)}</h3><p>${esc(last.text)}</p><button onclick="tsBoarKnows()">Everything so far →</button></article>` +
      `</div><div class="tsb-col"><h2>At the tables</h2><div class="tsb-seats">${people.map((p) => seat(p, DOING[p])).join("")}${regulars.map((p) => seat(p, "an old hand from your companies")).join("")}</div>` +
      `<article class="tsb-card tsb-wren"><div class="tsb-wrenrow">${portrait(wrenGone ? "keeper" : "wren")}<div><small>${wrenGone ? "THE CORNER TABLE · EMPTY" : "THE CORNER TABLE"}</small><p>${wrenGone ? "Wren's chair is empty since you exposed the council. Somebody else has left a contract on the table, in the same handwriting." : "Factor Silas Wren is waiting, with a contract and a pen."}</p></div></div>` +
      `<div class="actions"><button class="primary" onclick="tsBoarContract()">Take the contract →</button>${wrenGone ? "" : `<button onclick="tsBoarTalk('wren')">Talk to Wren</button>`}<button onclick="menu()">Leave</button></div></article>` +
      `</div></div></div></section>`;
    // first visit ever: the prologue; later visits: reveal any chapter not yet told
    ST.visits++;
    const todo = ch.map((c) => c.n).filter((n) => REVEAL[n] && !ST.seen[n]);
    if (!ST.seen.prologue) {
      ST.seen.prologue = true;
      store();
      return say([
        ["keeper", "What can I do for you, weary traveller? Can't say I've seen you in my establishment before."],
        ["reiner", "Another one for the Riverside road! You wanna get killed? Just jump down the next well. Cheaper."],
        ["keeper", "Ignore him. You'll be the company Wren sent for. There's a man in the woods towards Riverside with axes where his hands should be. Stravos of Riverside saw him."],
        ["keeper", "Nobody else would take Wren's contract after that story. So he's paying double. He's in the corner, when you're ready."],
      ]);
    }
    if (todo.length) {
      const n = todo[0];
      ST.seen[n] = true;
      store();
      return say([["keeper", `Chapter ${n}: ${CHAPTERS[n - 1].title}.`], ...REVEAL[n]]);
    }
    store();
  };
  window.tsBoarKnows = function () {
    modal(
      '<small>WHAT THE COMPANY KNOWS</small><h2>The story so far</h2>' +
        unlocked().map((c) => `<h3>${c.n}. ${esc(c.title)}</h3><p>${esc(c.text)}</p>`).join("") +
        `<p class="muted">${8 - unlocked().length} chapters remain. Some of them only open after more than one company has paid for them.</p>`,
    );
  };
  window.tsBoarContract = function () {
    const go = () => { window.__tsBoarPass = true; newGame(); };
    const h = hist()[0];
    if (h?.win && h.ending === "expose") return go();
    say([["wren", hist().length ? "Same road, same terms. Choose your company, captain." : "Reopen the road to Riverside. Recover my escort's account book. Choose your company, captain."]], go);
  };

  // New contract from the menu goes through the inn
  const priorNew = newGame;
  window.newGame = newGame = function () {
    if (window.__tsBoarPass || !document.getElementById("app")) {
      window.__tsBoarPass = false;
      return priorNew.apply(this, arguments);
    }
    return window.tsBoar();
  };
  // a finished run returns to the inn
  const priorFinish = finishRun;
  window.finishRun = finishRun = function () {
    const r = priorFinish.apply(this, arguments);
    const box = document.querySelector("#app .journey-stop .actions");
    if (box) {
      const name = R ? window.tsCaptainName(R.company, R.captain) : "";
      box.innerHTML = `<button class="primary" onclick="tsBoar()">Return to the Horned Boar →</button><button onclick="menu()">Main menu</button>`;
      const p = document.querySelector("#app .journey-stop article > p");
      if (p && name) p.insertAdjacentHTML("afterend", `<p class="tsb-epitaph">${esc(arguments[0] ? `"${name} came back. Most don't. I'll tell it for half price." — the keeper` : `"Write it in the book. ${name}. Someone will be paid for this." — the keeper`)}</p>`);
    }
    return r;
  };
})();
/* ── end ts-horned-boar ── */

/* ── ts-story-road: the story on the road (story v1, part 2) ──
   The keeper narrates key moments in battle; bosses speak before and after
   their fights; chapters 2–6 are discovered on the road the first time a
   company reaches each milestone; Stravos runs the merchant's stall; the
   captains carry their names. */
(function () {
  const KEY = "tsaragor_story_v1";
  const load = () => { try { return Object.assign({ seen: {}, found: {} }, JSON.parse(localStorage.getItem(KEY) || "null") || {}); } catch (e) { return { seen: {}, found: {} }; } };
  const mark = (k) => { const s = load(); s.found = s.found || {}; s.found[k] = true; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const found = (k) => !!(load().found || {})[k];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.narrator = { name: "The Keeper", mark: "⚱", tone: "#6b4a2a" };

  /* ── the keeper's narration: a caption that fades ── */
  function caption(text) {
    if (!text) return;
    document.querySelector(".tsn-caption")?.remove();
    const el = document.createElement("div");
    el.className = "tsn-caption";
    el.innerHTML = `<i>“${esc(text)}”</i><span>— the keeper</span>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("tsn-out"), 4200);
    setTimeout(() => el.remove(), 5200);
    try { addLog("“" + text + "”"); } catch (e) {}
  }
  window.tsNarrate = caption;
  const LINES = {
    start: [
      ["Another road, another ambush. The road doesn't care which company it eats.", "Steel out. Coin later, if there is a later.", "Somebody's paying for this fight. Make sure it isn't you."],
      ["The deserters fight like men with nothing left to sell.", "Ash in the air, ash in the mouth. The March was a farm once.", "Every man here owes somebody. Most of them owe the Collector."],
      ["Quiet now. In the abbey, even the screams are rationed.", "Wax and incense. Somebody is praying for you to lose.", "No bells. Remember that. Nothing here is allowed to make a sound."],
    ],
    elite: ["This one has a name. Names cost more to kill.", "A captain of their own. They'll want to know your price before they ask your name."],
    lair: ["Some things on this road were never men.", "Bring a story back from this one. I'll pay double."],
    low: ["Here is where the coin starts to feel light.", "Blood on the ledger. Yours.", "They'll want to know how it ended. Make it a good one."],
    death: ["One fewer to pay. Wren would approve.", "Write the name down. Someone should.", "The road takes its toll. It always rounds up."],
    win: ["Still breathing. That's the only wage that matters.", "The crows eat tonight, and your company doesn't have to be the meal.", "A good day. Don't get used to it."],
  };

  /* ── bosses speak ── */
  const BOSS = {
    castellan: { before: [["boss", "Cargo, cargo, cargo. And you. What are you carrying, captain?"]], after: [["narrator", "His tollbook falls open at your company's name. Already written."]] },
    matriarch: { before: [["narrator", "She was somebody's once. So were the bones in her den."]], after: [["narrator", "There's an old handler's collar around her neck. Somebody raised her. Somebody sold her pups."]] },
    abbess: { before: [["boss", "I offered the hunger my own flock. It wanted better meat."]], after: [["narrator", "She tried to serve two gods. Neither of them came for her at the end."]] },
    collector: { before: [["boss", "Every fallen soldier is a promise. I am here to collect."]], after: [["narrator", "His ledger is heavier than his purse. Read it."]] },
    marshal: { before: [["boss", "The banner still stands. The men under it are paid for."]], after: [["narrator", "The banner's yours if you want it. It's seen enough owners."]] },
    pitchmaster: { before: [["boss", "Every fire has a buyer."]], after: [["narrator", "Chalk marks all over the hill. One for every field he burned, and somebody paid for each."]] },
    abbot: { before: [["narrator", "He hasn't spoken in thirty years. He won't start for you."]], after: [["narrator", "He says one word as he falls. A woman's name. Then nothing at all."]] },
    warden: { before: [["boss", "Everything here has a place. Yours is ready."]], after: [["narrator", "His shelves go on further than the light does. Some of the relics have labels you recognise."]] },
    saint: { before: [["narrator", "Listen. No. That's the point. Listen."], ["boss", "Hush. Hush now. I know your name, captain. I know all of them."]], after: [] },
  };
  function bossSpeaker() {
    const id = B?.tsBoss?.id;
    const img = document.querySelector(".enemy-leader-portrait img")?.getAttribute("src");
    SPK.boss = { name: B?.name || "The enemy", img, mark: "♜", tone: "#4a1f1f" };
    return id;
  }

  /* ── chapters discovered on the road ── */
  const FOUND = {
    2: [["narrator", "Among the fort's ledgers, your company finds a tollbook."], ["captain", "These aren't tolls. They're heads. So many from this caravan, so many from that one."], ["narrator", "Each name has a small mark beside it, like a coin bitten in half. Or an ear. And at the bottom of every page is a seal you've seen before: Factor Wren's."]],
    3: [["narrator", "Beyond the trade road, the escort's wagons lie in a ditch, stripped bare."], ["captain", "Chains in the wagon beds. Not cargo chains."], ["narrator", "The dead men's ears are stopped with wax, the way you'd calm cattle before the slaughter. The account book is gone. The tracks lead towards an abbey nobody remembers."]],
    4: [["narrator", "Your company takes a ledger from the Collector's clerks."], ["captain", "Debts bought. Debtors sold. There's a price here for a child."], ["narrator", "And one destination written at the end of every line. The Abbey."]],
    5: [["narrator", "The Bellless Abbey. The towers stand empty where the bells should hang."], ["captain", "The monks won't speak to us. They can't. Someone took their tongues."], ["narrator", "Cut into the wall above the gate is a prayer, and it isn't to any saint. It's to Ca'lestra, the goddess of silence. Mother Wax lights a candle as you pass. One more for her collection."]],
    6: [["narrator", "The missing pages, at last."], ["captain", "Faraday's council. Every one of them, signing for people like they're buying grain."], ["narrator", "Faraday stays clean because it pays the goddess in other people. Every company that leaves my inn is part of the price. So was yours. Now choose what it's worth."]],
  };
  const OPEN = {
    2: { castellan: "Among the fort's ledgers, your company finds a tollbook.", matriarch: "In the wolves' den, among the bones, lies a toll-rider's satchel. Inside it is a tollbook.", abbess: "On the Abbess's altar, under the ash, lies a tollbook from the Riverside fort." },
    4: { collector: "Your company takes a ledger from the Collector's clerks.", marshal: "In the Marshal's baggage, wrapped in a torn banner, is a ledger with the Collector's mark.", pitchmaster: "In the Pitchmaster's tent, under the chalk maps, is a ledger with the Collector's mark." },
  };
  function discover(n, then) {
    if (found("ch" + n)) return then && then();
    mark("ch" + n);
    const lines = FOUND[n].slice();
    const open = OPEN[n]?.[window.__tsLastBoss];
    if (open) lines[0] = ["narrator", open];
    say([["narrator", "Chapter " + n + "."], ...lines], then);
  }
  // act starts: wait until the contract board and act modal are gone, then tell the chapter
  function whenMapClear(fn) {
    let tries = 0;
    const t = setInterval(() => {
      if (++tries > 240 || !R) return clearInterval(t);
      const modalOpen = !document.getElementById("modal")?.classList.contains("hidden");
      const board = !!document.querySelector("#app [onclick*='Accept'], #app .tsc-board, #app .contract-board");
      if (screen === "map" && !modalOpen && !board && !document.querySelector(".tsb-talk")) {
        clearInterval(t);
        fn();
      }
    }, 500);
  }
  const priorIntro = actIntro;
  window.actIntro = actIntro = function () {
    const r = priorIntro.apply(this, arguments);
    const act = R?.act;
    if (act === 1 && !found("ch3")) whenMapClear(() => discover(3));
    else if (act === 2 && !found("ch5")) whenMapClear(() => discover(5));
    else whenMapClear(() => caption(rnd(LINES.start[act] || LINES.start[0])));
    return r;
  };

  /* ── battle hooks ── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin.apply(this, arguments);
    try {
      if (B && !B.tsNarrStart) {
        B.tsNarrStart = true;
        const t = R?.active?.type;
        setTimeout(() => {
          if (!B) return;
          const id = bossSpeaker();
          if (t === "boss" && BOSS[id]) say(BOSS[id].before);
          else if (R?.active?.monster) caption(rnd(LINES.lair));
          else if (t === "elite") caption(rnd(LINES.elite));
          else caption(rnd(LINES.start[R.act] || LINES.start[0]));
        }, 900);
      }
    } catch (e) { console.warn("ts-story-road begin", e); }
    return r;
  };
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    const r = priorRender.apply(this, arguments);
    if (B && !B.tsNarrLow && B.hp > 0 && B.hp <= (R?.max || 0) / 2) {
      B.tsNarrLow = true;
      caption(rnd(LINES.low));
    }
    return r;
  };
  const priorCleanup = cleanup;
  window.cleanup = cleanup = function () {
    const before = B ? B.allies.filter((u) => u.hp > 0).length : 0;
    const r = priorCleanup.apply(this, arguments);
    if (B && !B.tsNarrDeath && B.allies.filter((u) => u.hp > 0).length < before && !B.allies.some((u) => u.tsSacrificed && u.hp <= 0)) {
      B.tsNarrDeath = true;
      caption(rnd(LINES.death));
    }
    return r;
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const act = R?.act, type = R?.active?.type, id = B?.tsBoss?.id;
    if (type === "boss") { bossSpeaker(); window.__tsLastBoss = id; }
    const r = priorVictory.apply(this, arguments);
    try {
      if (type === "boss" && act < 2) {
        const after = BOSS[id]?.after || [];
        const n = act === 0 ? 2 : 4;
        const chain = () => discover(n);
        if (after.length) say(after, chain);
        else chain();
      } else if (type !== "boss") setTimeout(() => caption(rnd(LINES.win)), 400);
    } catch (e) { console.warn("ts-story-road victory", e); }
    return r;
  };
  const priorFinal = finalChoice;
  window.finalChoice = finalChoice = function () {
    const r = priorFinal.apply(this, arguments);
    const after = BOSS[window.__tsLastBoss]?.after || [];
    setTimeout(() => (after.length ? say(after, () => discover(6)) : discover(6)), 300);
    return r;
  };

  /* ── Stravos keeps the merchant's stall ── */
  const STRAVOS = [
    "Stravos of Riverside, at your service. Fair prices, for a road this dangerous.",
    "Do not touch the silk unless you are buying the silk.",
    "I follow the companies now. Someone must sell you bandages before the axes come.",
    "If you find a Thorian carpet out there, it is mine. I will pay a finder's fee. A small one.",
    "Everything here is honestly stolen from people who no longer need it.",
  ];
  const priorShop = window.shop;
  window.shop = shop = function () {
    const r = priorShop.apply(this, arguments);
    const small = document.querySelector("#app .road-stop-merchant .selection > small");
    if (small && !small.dataset.tsn) {
      small.dataset.tsn = "1";
      small.textContent = small.textContent.replace(/TRAVELL?ING MERCHANT/, "STRAVOS OF RIVERSIDE · TRAVELLING MERCHANT");
      const h1 = document.querySelector("#app .road-stop-merchant h1");
      if (h1) h1.insertAdjacentHTML("afterend", `<p class="tsn-stravos">“${esc(R.active.tsStravos || (R.active.tsStravos = rnd(STRAVOS)))}”</p>`);
    }
    return r;
  };

  /* ── captains carry their names ── */
  const nm = (co, cap) => (window.tsCaptainName ? window.tsCaptainName(co, cap) : "");
  const priorHeader = header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    if (R) {
      const title = CO[R.company]?.caps?.[R.captain]?.[0];
      const name = nm(R.company, R.captain);
      if (title && name) {
        const walk = document.createTreeWalker(document.querySelector("header") || document.body, NodeFilter.SHOW_TEXT);
        let t;
        while ((t = walk.nextNode())) if (t.nodeValue.includes(title) && !t.nodeValue.includes(name)) t.nodeValue = t.nodeValue.replace(title, name + ", " + title);
      }
    }
    return r;
  };
  const priorSel = selection;
  window.selection = selection = function () {
    const r = priorSel.apply(this, arguments);
    document.querySelectorAll(".captain-tile").forEach((el, k) => {
      const h3 = el.querySelector("h3");
      if (!h3 || el.querySelector(".tsn-name")) return;
      h3.insertAdjacentHTML("beforebegin", `<b class="tsn-name">${esc(nm(choice.company, k))}</b>`);
    });
    return r;
  };
})();
/* ── end ts-story-road ── */

/* ── ts-draghul-helion: the exiled god of iron, the Golden Captain, Skrall
   and Brakkus (story v1, part 3) ──
   Draghul offers pacts at the lowest moments of a battle; every pact adds
   Corruption. Helion waits at the finale with a fourth ending, Helion's
   Bargain. On the Act I road a rune-armed stranger, Brakkus, hunts Skrall
   the Ravager; Brakkus is an elite any company can recruit, with three
   upgrades: Skrall's Pupil (spare Skrall), the Waterboy Avenged (kill him)
   and Draghul's Own (take a pact while he marches with you). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.draghul = { name: "A voice in the iron", mark: "✠", tone: "#5c1414" };
  SPK.helion = { name: "Helion, the Golden Captain", mark: "☀", tone: "#8a6a1e" };
  SPK.brakkus = { name: "Brakkus", mark: "ᛉ", tone: "#2a2f3a" };
  SPK.skrall = { name: "Skrall the Ravager", mark: "⚔", tone: "#4a2a1a" };
  SPK.narrator = SPK.narrator || { name: "The Keeper", mark: "⚱", tone: "#6b4a2a" };
  const KEY = "tsaragor_story_v1";
  const story = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
  const storySet = (k, v) => { const s = story(); s.found = s.found || {}; s.found[k] = v; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const live = (arr) => (arr || []).filter((u) => u.hp > 0);

  /* ══ Brakkus, the Rune-Axe ══ */
  const ART_BRAKKUS = CARD_ART.veteran || CARD_ART.ts_cap_18 || CARD_ART.guard;
  troop("ts_brakkus", "Brakkus, the Rune-Axe", 3, 4, 6, "soldier", "veteran", {
    rarity: "legendary", hunt: true, eventOnly: true, tsElite: true,
    text: "Hunt. Whenever an enemy unit dies, he gains +1 Attack this battle (up to +3).",
  });
  CARD_ART.ts_brakkus = ART_BRAKKUS;
  CARD_LORE.ts_brakkus = "Once the waterboy of Helion's company. Now Draghul's runes bleed into a black axe on his right arm, and he is hunting the people who were his family.";
  cardUpgradePaths.ts_brakkus = {
    pupil: { name: "Brakkus, Skrall's Pupil", cost: 3, atk: 5, hp: 7, entry: "ready", hunt: true, text: "Hunt. Charge. Whenever an enemy unit dies, he gains +1 Attack this battle, with no limit.", art: ART_BRAKKUS, lore: "\"Not ready yet,\" the old man said. He is now." },
    avenged: { name: "Brakkus, the Waterboy Avenged", cost: 3, atk: 5, hp: 8, guard: true, hunt: true, text: "Hunt. Guard. Whenever an enemy unit dies, heal your captain for 2.", art: ART_BRAKKUS, lore: "One name crossed off. Three to go." },
    draghul: { name: "Brakkus, Draghul's Own", cost: 2, atk: 7, hp: 5, entry: "ready", hunt: true, text: "Hunt. Charge. At the start of your turn he loses 1 Health (not below 1) and gains +1 Attack.", art: ART_BRAKKUS, lore: "The runes reached his shoulder in the night. He has stopped scratching at them." },
  };
  for (const p of Object.keys(cardUpgradePaths.ts_brakkus)) registerTrainedCard("ts_brakkus", p);
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (baseCardId(id) === "ts_brakkus" || id === "ts_draghul_iron" ? false : priorCanTrain(id));
  const brakkusPath = (u) => (u?.cardId || "").split(":")[2] || "base";
  const isBrakkus = (u) => u && (u.id === "ts_brakkus" || baseCardId(u.cardId || u.id) === "ts_brakkus");
  function upgradeBrakkus(path, why) {
    const i = R?.deck?.indexOf("ts_brakkus");
    if (i == null || i < 0) return false;
    const k = registerTrainedCard("ts_brakkus", path);
    if (!k) return false;
    R.deck[i] = k;
    R.journal.push("Brakkus became " + C[k].name + ".");
    save();
    say([["narrator", why], ["narrator", "Brakkus becomes " + C[k].name + "."]]);
    return true;
  }
  // his runes feed on deaths
  const priorCleanup = cleanup;
  window.cleanup = cleanup = function () {
    const foesBefore = B ? live(B.foes).length : 0;
    const r = priorCleanup.apply(this, arguments);
    if (!B) return r;
    const deaths = Math.max(0, foesBefore - live(B.foes).length);
    if (deaths) for (const u of live(B.allies)) {
      if (!isBrakkus(u)) continue;
      const p = brakkusPath(u);
      if (p === "base") { const g = Math.min(deaths, 3 - (u.tsRune || 0)); if (g > 0) { u.atk += g; u.tsRune = (u.tsRune || 0) + g; } }
      if (p === "pupil") u.atk += deaths;
      if (p === "avenged") B.hp = Math.min(R.max, B.hp + 2 * deaths);
    }
    return r;
  };
  const priorNewTurn = newTurn;
  window.newTurn = newTurn = function () {
    const r = priorNewTurn.apply(this, arguments);
    if (B) for (const u of live(B.allies)) if (isBrakkus(u) && brakkusPath(u) === "draghul") { u.hp = Math.max(1, u.hp - 1); u.atk++; }
    return r;
  };

  /* ══ Skrall the Ravager, a hunt on the Act I road ══ */
  enemy("ts_skrall", "Skrall the Ravager", 4, 30, "soldier", { text: "His axes strike twice each enemy turn. Every third enemy turn he ravages: 2 damage to all your units." });
  CARD_ART.ts_skrall = CARD_ART.cutthroat_captain || CARD_ART.marauder || CARD_ART.cutpurse;
  CARD_LORE.ts_skrall = "An old man with a ponytail, a grin too wide for his face, and two war-axes where his hands should be.";
  if (window.tsMonsters) window.tsMonsters.skrall = {
    name: "Skrall the Ravager", unit: "ts_skrall", lair: "The Riverside Woods",
    rule: "Slay Skrall to win. His axes strike twice each turn, and every third turn he ravages all your units for 2.",
    waves: [["cutpurse"], [], ["knife_runner"]],
    pre(m) {
      const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(m) : null;
      if (t) { const back = effectiveAttack(t); hitAllyFromEnemy(m, t, enemyAttack(m)); hitEnemyWithDevour(t, m, back); addLog("Skrall's second axe finds " + C[t.id].name + "."); }
      else B.hp -= enemyAttack(m);
      if (B.turn % 3 === 0) { live(B.allies).forEach((u) => tsDamageUnit(u, 2)); addLog("RAVAGE: Skrall's axes sing. 2 damage to all your units."); }
    },
    danger: () => (B.turn % 3 === 0 ? "Ravage this enemy turn (2 to all) · strikes twice" : "Strikes twice · Ravage every third turn"),
  };
  // the stranger waits on a wild road in Act I
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && !(R?.deck || []).some((id) => baseCardId(id) === "ts_brakkus")) {
      const plain = rows.slice(2, 8).flat().filter((n) => n.type === "event" && !n.dstop && !n.mercenary);
      const pref = plain.filter((n) => n.road === "wild");
      const n = rnd(pref.length ? pref : plain);
      if (n) n.tsBrakkus = true;
    }
    return rows;
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (!n.tsBrakkus || n.done || n.fog) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      const m = btn.querySelector(".campaign-marker"), nm = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = "ᛉ";
      if (nm) nm.textContent = "Rune-Armed Stranger";
      btn.title = "A rune-armed stranger hunts Skrall the Ravager";
    }
    return r;
  };
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a && a.tsBrakkus && a.type === "event" && !a.tsRite) return stranger();
    return priorShow.apply(this, arguments);
  };
  function stranger() {
    const a = R.active;
    screen = "stop";
    header();
    if (a.tsBrakkusDone) {
      $("#app").innerHTML = stopHTML("ROADSIDE ENCOUNTER", "A rune-armed stranger", esc(a.tsBrakkusDone), `<button class="primary" onclick="completeStop()">Continue →</button>`, "road-stop-scene tsr-stranger");
      return;
    }
    $("#app").innerHTML = stopHTML(
      "ROADSIDE ENCOUNTER", "A rune-armed stranger",
      "A big, bearded man sits by the road with his right arm wrapped in rags. Black runes crawl beneath them, and the rags are wet. \"Skrall the Ravager hunts these woods,\" he says. \"I knew him before he became what he is. I'm going after him. Come with me, and we'll see which of us the road keeps.\"",
      `<button onclick="tsBrakkus('hunt')">Hunt Skrall with him · a hard fight, and Brakkus joins if you win</button>` +
        `<button onclick="tsBrakkus('hire')" ${R.gold < 60 ? "disabled" : ""}>Hire him for 60 gold · Skrall can wait</button>` +
        `<button onclick="tsBrakkus('leave')">Send him on alone</button>`,
      "road-stop-scene tsr-stranger",
    );
  }
  window.tsBrakkus = function (opt) {
    const a = R?.active;
    if (!a?.tsBrakkus || a.tsBrakkusDone) return;
    if (opt === "hunt") {
      say([["brakkus", "He'll feel us coming. He always does. Stay behind me until the axes wake."]], () => {
        Object.assign(a, { type: "battle", monster: "skrall", encounter: null, mod: null, tsSkrallHunt: true });
        save();
        beginBattle();
      });
      return;
    }
    if (opt === "hire") {
      R.gold -= 60;
      R.deck.push("ts_brakkus");
      if (typeof discover === "function") discover("ts_brakkus");
      a.tsBrakkusDone = "Brakkus counts the coins twice and pockets them. \"Skrall can wait. He's waited four years.\"";
    }
    if (opt === "leave") a.tsBrakkusDone = "Brakkus nods and walks into the fog alone. Somewhere in the woods, something starts to sing.";
    save();
    stranger();
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const hunt = R?.active?.tsSkrallHunt;
    const r = priorVictory.apply(this, arguments);
    if (hunt && R) {
      R.tsSkrallFate = "pending";
      save();
      setTimeout(skrallFate, 500);
    }
    return r;
  };
  function skrallFate() {
    if (R?.tsSkrallFate !== "pending") return;
    modal(
      `<small>THE RIVERSIDE WOODS</small><h2>Skrall kneels in the mud.</h2>` +
        `<p>The axes melt back into hands, fingers curling out of the iron. "Not the waterboy from back then," the old man rasps through bloodied teeth. Brakkus raises the black axe.</p>` +
        `<div class="actions"><button onclick="tsSkrallFate('spare')">Stay Brakkus's hand. Let the old man go.</button><button onclick="tsSkrallFate('kill')">Let Brakkus finish it.</button></div>`,
    );
  }
  window.tsSkrallFate = function (f) {
    if (R?.tsSkrallFate !== "pending") return;
    R.tsSkrallFate = f;
    closeModal();
    R.deck.push("ts_brakkus");
    if (typeof discover === "function") discover("ts_brakkus");
    storySet("skrall", f === "spare" ? "spared" : "killed");
    if (f === "spare") {
      R.journal.push("Spared Skrall the Ravager. Brakkus joined the company.");
      say([["skrall", "Helion made the choice and I followed. I regret nothing."], ["skrall", "But I won't kill a pup that still has fire in him. You'll find the others. They won't be as kind."]], () => upgradeBrakkus("pupil", "Brakkus watches the old man vanish into the fog, and lowers his axe."));
    } else {
      R.journal.push("Skrall the Ravager is dead. Brakkus joined the company.");
      say([["brakkus", "That's for the camp. For all of them."], ["narrator", "The axes stop singing. For a moment, the woods are almost quiet."]], () => upgradeBrakkus("avenged", "One name crossed off. Three to go."));
    }
    save();
  };
  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    if (R?.tsSkrallFate === "pending" && document.getElementById("modal")?.classList.contains("hidden")) setTimeout(skrallFate, 300);
    return r;
  };

  /* ══ Draghul's pacts and Corruption ══ */
  spell("ts_draghul_iron", "Draghul's Iron", 0, "Give an ally +4 Attack this turn and ready it. Lose 2 health.", "rwSpell", "rites", {
    target: "ally", rarity: "rare", eventOnly: true, rw: { ops: [["tempTarget", 4], ["readyTarget"], ["loseHp", 2]] },
  });
  CARD_ART.ts_draghul_iron = CARD_ART.blight || CARD_ART.offering || CARD_ART.strike;
  CARD_LORE.ts_draghul_iron = "It doesn't hurt when the iron goes in. It hurts when you try to take it out.";
  const corr = () => R?.tsCorruption || 0;
  window.tsCorruption = corr;
  function corrupt(n) {
    R.tsCorruption = corr() + n;
    R.tsPacts = (R.tsPacts || 0) + 1;
    if (corr() >= 3 && !R.tsIronBlooded) {
      R.tsIronBlooded = true;
      R.max = Math.max(10, R.max - 5);
      R.hp = Math.min(R.hp, R.max);
      if (B) B.hp = Math.min(B.hp, R.max);
      R.journal.push("Iron-blooded: Corruption 3. Your units hit harder; your captain's maximum health falls by 5.");
      setTimeout(() => window.tsNarrate && window.tsNarrate("Iron in the blood now. Your soldiers hit harder. Your captain sleeps worse."), 1200);
    }
    if (corr() >= 5 && !R.tsDraghulOwn) {
      R.tsDraghulOwn = true;
      R.journal.push("Draghul's own: Corruption 5.");
      setTimeout(() => window.tsNarrate && window.tsNarrate("Draghul's own. Whatever walks back into my inn, it won't be the company that left it."), 5600);
    }
    if (R.deck.includes("ts_brakkus")) setTimeout(() => upgradeBrakkus("draghul", "The iron in your company calls to the iron in Brakkus. The runes climb to his shoulder."), 700);
    save();
    try { header(); } catch (e) {}
  }
  const priorEff = effectiveAttack;
  window.effectiveAttack = effectiveAttack = function (u) {
    const a = priorEff.apply(this, arguments);
    return B && corr() >= 3 && B.allies.includes(u) && a > 0 ? a + 1 : a;
  };
  function voice() {
    if (B?.tsLostName) return B.tsLostName;
    const h = (M.history || []).find((x) => x && typeof x.company === "number" && !x.win);
    if (h && window.tsCaptainName) return window.tsCaptainName(h.company, h.captain);
    return "your mother";
  }
  const priorCleanup2 = cleanup;
  window.cleanup = cleanup = function () {
    const before = B ? live(B.allies).map((u) => u) : [];
    const r = priorCleanup2.apply(this, arguments);
    if (B) { const gone = before.find((u) => u.hp <= 0 && !u.tsSacrificed); if (gone) B.tsLostName = C[gone.id]?.name?.split(",")[0]; }
    return r;
  };
  function offerPact() {
    if (!B || B.hp <= 0 || !document.getElementById("modal")?.classList.contains("hidden")) return;
    const who = voice();
    const iron = corr() >= 3;
    modal(
      `<div class="tsd-pact">${SPK.draghul?.img ? `<span class="tsb-face tsb-zoom tsd-voice" style="background-image:url('${SPK.draghul.img}')"></span>` : `<span class="tsb-face tsb-mono" style="--tone:#5c1414">✠</span>`}<div><small>A VOICE IN THE IRON · CORRUPTION ${corr()}</small>` +
        `<h2>${iron ? "\"Back again, captain.\"" : "\"You're bleeding, captain.\""}</h2>` +
        `<p>It speaks in ${esc(who)}'s voice, close enough to touch. ${iron ? "\"You know my terms. You've read them in your own skin.\"" : "\"I can fix that. Faraday pays you in coin and sells you when you're spent. I pay in iron, and I always pay.\""}</p></div></div>` +
        `<div class="actions tsd-choices">` +
        `<button onclick="tsPact('mend')">Mend me. <i>Heal your captain to full · Corruption +1</i></button>` +
        `<button onclick="tsPact('weapons')">Make them weapons. <i>Every ally gains +3 Attack this battle · Corruption +1</i></button>` +
        `<button onclick="tsPact('iron')">Give me iron. <i>Add Draghul's Iron to your deck · Corruption +2</i></button>` +
        `<button class="tsd-refuse" onclick="tsPact('refuse')">Refuse him.</button></div>`,
    );
  }
  window.tsPact = function (k) {
    if (!B || !R) return closeModal();
    closeModal();
    if (k === "refuse") {
      R.journal.push("Refused Draghul's pact.");
      window.tsNarrate && window.tsNarrate(rnd(["Good. He'll ask again. He always asks again.", "Refused. The iron goes quiet. Sulking, I'd say."]));
      return;
    }
    if (k === "mend") { B.hp = R.max; R.journal.push("Took Draghul's pact: mended."); corrupt(1); }
    if (k === "weapons") { live(B.allies).forEach((u) => (u.atk += 3)); R.journal.push("Took Draghul's pact: their arms became weapons."); corrupt(1); }
    if (k === "iron") { R.deck.push("ts_draghul_iron"); B.hand.push("ts_draghul_iron"); R.journal.push("Took Draghul's pact: iron."); corrupt(2); }
    renderBattle();
  };
  const priorRender = window.renderBattle;
  window.renderBattle = renderBattle = function () {
    const r = priorRender.apply(this, arguments);
    if (B && R && !B.tsPactOffered && B.turn >= 2 && B.hp > 0 && B.hp <= R.max * 0.3 && (R.tsPacts || 0) < 4 && !window.__autoKeep) {
      B.tsPactOffered = true;
      setTimeout(offerPact, 700);
    }
    return r;
  };
  window.tsOfferPact = offerPact;
  const priorHeader = header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    const st = document.getElementById("stats");
    if (st && R && corr() > 0 && !st.querySelector(".tsd-corr")) st.insertAdjacentHTML("beforeend", ` · <span class="tsd-corr" title="Corruption: Draghul's pacts">✠ ${corr()}</span>`);
    return r;
  };

  /* ══ Helion at the finale ══ */
  const priorFinal = finalChoice;
  window.finalChoice = finalChoice = function () {
    const r = priorFinal.apply(this, arguments);
    const box = document.querySelector("#app .journey-stop .actions");
    if (box && !box.querySelector(".tsd-helion")) box.insertAdjacentHTML("beforeend", `<button class="tsd-helion" onclick="finishRun(true,'helion')">Take Helion's bargain. Kill the Saint with him, and serve Draghul.</button>`);
    let tries = 0;
    const t = setInterval(() => {
      if (++tries > 200) return clearInterval(t);
      if (document.querySelector(".tsb-talk")) return;
      clearInterval(t);
      const iron = corr() >= 3;
      say(iron
        ? [["helion", "There you are. I can smell the iron on you, captain."], ["helion", "You said yes to him a long time ago. You just haven't said it to me yet."], ["narrator", "Helion. The Golden Captain. He doesn't ask. He holds out his hand as if you've already shaken it."]]
        : [["helion", "Captain. You've read the pages. So did I, once, at these same gates."], ["helion", "Faraday sold my company the way it sold yours. I found a better buyer."], ["helion", "Help me kill the thing under the bells, and your company walks out free and strong. Draghul pays. He always pays."], ["narrator", "Helion. The Golden Captain. He still keeps a lock of hair in his glove, and he can't remember whose it is."]]);
    }, 400);
    return r;
  };
  const priorFinish = finishRun;
  window.finishRun = finishRun = function (win, ending) {
    const r = priorFinish.apply(this, arguments);
    if (win && ending === "helion") {
      const p = document.querySelector("#app .journey-stop article > p");
      if (p) p.textContent = "You stand beside Helion when the Saint falls. The silence breaks, and something else fills it: a song of iron. Your company walks out of the abbey stronger than any company in Tsáragor, and their weapons have started to grow into their hands. Faraday's next caravans meet a new kind of toll on the road. Draghul pays. He always pays.";
      const h = document.querySelector("#app .journey-stop h1");
      if (h) h.textContent = "Helion's Bargain.";
      const ep = document.querySelector("#app .tsb-epitaph");
      if (ep) ep.textContent = "\"They came back. I wish they hadn't.\" — the keeper";
      storySet("helion", true);
    }
    return r;
  };
})();
/* ── end ts-draghul-helion ── */

/* ── ts-horned-boar-art: portraits for the inn's people and the interior ── */
(function () {
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const ART = { keeper: "assets/80cab172c184.webp", reiner: "assets/2ae7f71706d5.webp", stravos: "assets/66fe0a36b1f7.webp", wren: "assets/d45d58e63ab3.webp" };
  const NAMES = { keeper: "The Keeper", reiner: "Reiner", stravos: "Stravos of Riverside", wren: "Factor Silas Wren" };
  for (const k of Object.keys(ART)) SPK[k] = Object.assign({}, SPK[k] || {}, { name: NAMES[k], img: ART[k], zoom: true });
  SPK.narrator = Object.assign({}, SPK.narrator || {}, { name: "The Keeper", img: ART.keeper, zoom: true });
})();
/* ── end ts-horned-boar-art ── */

/* ── ts-missing-art-v1: story, contract and road-stop art ── */
(function () {
  const A = {
 "t_ts_t_compass": "assets/22d5104ceb5e.webp",
 "t_ts_t_satchel": "assets/226b50072156.webp",
 "ts_merc_brannoc": "assets/a2eb6cb29b69.webp",
 "ts_mon_hatchling": "assets/951d31f8a0f8.webp",
 "t_ts_t_hook": "assets/7a45a7a257bb.webp",
 "t_ts_t_heart": "assets/29c22aa2f6ca.webp",
 "ts_mon_wyrm": "assets/249ce957ab7f.webp",
 "t_ts_t_tooth": "assets/9a4f6c9ea84f.webp",
 "ts_mon_hound": "assets/fbb0c305afdc.webp",
 "ts_mon_golem": "assets/16ae7de579e2.webp",
 "t_ts_t_clapper": "assets/e2c48663222a.webp",
 "t_ts_t_ring": "assets/6a759e784a48.webp",
 "ts_merc_merra": "assets/b7ca123a53b1.webp",
 "ts_mon_belleater": "assets/d32e0ca4e666.webp",
 "ts_merc_hale": "assets/3ee4bbc76c49.webp",
 "ts_merc_gorm": "assets/870ef42f2d64.webp",
 "t_ts_t_scale": "assets/55afc9b2708e.webp",
 "helion_portrait": "assets/d7c79b9170a6.webp",
 "ts_draghul_iron": "assets/b22c82e9caa1.webp",
 "ts_brakkus__draghul": "assets/2ddd046c5b38.webp",
 "ts_brakkus": "assets/8292b7f44ced.webp",
 "ts_brakkus__pupil": "assets/c2a6aeb6c333.webp",
 "draghul_voice": "assets/b291d4fec07f.webp",
 "ts_brakkus__avenged": "assets/d8185a50d7bb.webp",
 "ts_skrall": "assets/778406d00cf0.webp"
};
  for (const id of ["ts_merc_brannoc", "ts_mon_hatchling", "ts_mon_wyrm", "ts_mon_hound", "ts_mon_golem", "ts_merc_merra", "ts_mon_belleater", "ts_merc_hale", "ts_merc_gorm", "ts_draghul_iron", "ts_brakkus", "ts_skrall"]) if (C[id]) CARD_ART[id] = A[id];
  for (const p of ["pupil", "avenged", "draghul"]) {
    const src = A["ts_brakkus__" + p];
    if (cardUpgradePaths.ts_brakkus?.[p]) cardUpgradePaths.ts_brakkus[p].art = src;
    CARD_ART["trained:ts_brakkus:" + p] = src;
  }
  for (const k of Object.keys(A)) if (k.startsWith("t_")) PORTRAIT_ART[k] = A[k];
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.helion = Object.assign({}, SPK.helion, { img: A.helion_portrait, zoom: true });
  SPK.draghul = Object.assign({}, SPK.draghul, { img: A.draghul_voice, zoom: true });
  SPK.skrall = Object.assign({}, SPK.skrall, { img: A.ts_skrall, zoom: true });
  SPK.brakkus = Object.assign({}, SPK.brakkus, { img: A.ts_brakkus, zoom: true });
})();
/* ── end ts-missing-art-v1 ── */

/* ── ts-click-away-cancel: no cancel buttons; click empty space (or Escape)
   to cancel placing a unit, aiming a tactic, or a selected attacker ── */
(function () {
  const busy = () => B && ((typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) || targeting || attack !== null);
  function cancelAll() {
    if (!B) return;
    if (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null && typeof tsCancelDeployment === "function") return tsCancelDeployment();
    if (targeting) return cancelTarget();
    if (attack !== null) {
      attack = null;
      renderBattle();
    }
  }
  document.addEventListener("click", (e) => {
    if (!busy() || B.tsKeepMode || screen !== "battle") return;
    if (e.target.closest?.("button, [onclick], .hand-card, #modal, .tsb-talk, header, a, input, select")) return;
    cancelAll();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && busy() && !B.tsKeepMode && document.getElementById("modal")?.classList.contains("hidden")) cancelAll();
  });
})();
/* ── end ts-click-away-cancel ── */
