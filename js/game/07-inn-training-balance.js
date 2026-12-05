/* Tales of Tsaragor — js/game/07-inn-training-balance.js
   Card training at the inn, and balance pass v1.
   Part 7 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 12554–14769 of js/game.js. */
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
  TS_RENDER.battle.step("inn-card-training", {
    after() {
    const result = undefined;
    if (pendingSource()) {
      const label = document.querySelector(".allied-formation-label span");
      if (label) label.textContent = prompt;
    }
    return result;
  }
  });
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
  TS_RENDER.battle.step("inn-card-training #2", {
    after() {
    const result = undefined;
    if (duelist()) {
      const label = document.querySelector(".enemy-formation-label span");
      if (label) label.textContent = prompt;
    }
    return result;
  }
  });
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
  TS_RENDER.battle.step("inn-card-training #3", {
    around(next) {
    const pending = reliefOrder();
    const result = next();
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
  }
  });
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
        case "custom": // [custom, name, arg] — effects registered in window.TS_RW_CUSTOM (11-elites.js)
          window.TS_RW_CUSTOM?.[a]?.(ctx, b);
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
      addLog("Call of the Wild: " + C[u.cardId || u.id].name + " charges in.");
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
        addLog("Refuse to Die: " + C[u.cardId || u.id].name + " stays standing.");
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
    if (c.target && c.target !== "none") { // "none": plays at once, like a card with no target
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
  TS_RENDER.battle.step("balance-pass-v1", {
    after() {
    const r = undefined;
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
  }
  });
})();
