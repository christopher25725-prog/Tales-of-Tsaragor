/* ── ts-tolls (2026-12-16): the difficulty ladder, its cards and witnesses, and Act IV ──
   Seven Tolls, one ladder per profile (story.tolls = { max, won: {n: true}, pick, heard: {n: true} }).
   Each Toll is the bell striking again: the loop tightens. Effects stack. Win a run at your highest
   Toll to open the next. The first win at Toll n tells one witness's side of the Golden Guard night
   at the Boar and unlocks four cards (one per company) for every later run.
     1 Iron      commanders give orders from the very first fight, turn 1 (59-enemy-variety reads R.toll)
     2 Hunger    one inn fewer per act; resting heals 30% less
     3 Gold      one road fight per act is a golden fight (Helion's men)
     4 Wax       elite fights: enemy units arrive with 2 Armor, the commander has 20% more health
     5 Blood     start 8 maximum health lower, with the curse Fifteen Years in your deck
     6 Ledger    commanders give an order every turn (59 reads R.toll)
     7 Last Toll  bosses 25% more health, their units +1 Attack (Act IV now opens with your first freed elite: 82-act-four.js)
   Texts and cards are first drafts: Christopher will rework them. */
(function () {
  const story = () => TS_STORE.get("story") || {};
  const setStory = (fn) => TS_STORE.update("story", fn);
  const TL = () => story().tolls || { max: 0, won: {}, heard: {} };
  // a run's first map is built inside beginRun, before run:start sets R.toll
  let pending = null;
  const toll = () => Number(R?.toll ?? pending) || 0;
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const log = (t) => typeof addLog === "function" && addLog(t);
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || C[u?.id] || {};
  const base = (u) => (typeof baseCardId === "function" ? baseCardId(String(K(u) || "")) : K(u));
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const pop = (u, mine, t) => window.tsKw?.pop?.(u, mine, t);
  const across = (u) => liveFoes().find((f) => f.slot === u?.slot) || null;
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const isWolf = (u) => !!(cd(u).wolf || C[u?.id]?.wolf);
  const isBeast = (u) => !!(cd(u).beast || C[u?.id]?.beast);
  const isBear = (u) => (cd(u).subtype || C[u?.id]?.subtype) === "Bear";
  const isCiv = (u) => cd(u).role === "civilian";

  const TOLLS = [
    null,
    { name: "Iron", hard: "Commanders give orders from the first fight, from turn 1." },
    { name: "Hunger", hard: "No inn in the middle stretch of each act. Resting heals 30% less." },
    { name: "Gold", hard: "Two road fights each act are golden fights: Helion's men, built against you." },
    { name: "Wax", hard: "In elite fights, enemy units arrive with 2 Armor and +1 Attack, and the commander has 20% more health." },
    { name: "Blood", hard: "Start with 8 less maximum health and the curse Fifteen Years in your deck." },
    { name: "Ledger", hard: "Commanders give an order every turn." },
    { name: "The Last Toll", hard: "Bosses have 25% more health, and their units arrive with +1 Attack." },
  ];
  window.TS_TOLLS = TOLLS;

  /* ════════ 1. choosing a Toll ════════ */
  let pick = null;
  const picked = () => Math.min(TL().max || 0, pick ?? TL().pick ?? 0);
  window.tsPickToll = (n) => {
    pick = Math.max(0, Math.min(TL().max || 0, n));
    setStory((s) => { s.tolls = { ...(s.tolls || { max: 0, won: {}, heard: {} }), pick }; });
    if (document.querySelector("#app .tst-tolls")) selection(); else document.querySelectorAll(".tst-toll").forEach((b) => b.classList.toggle("on", +b.dataset.n === pick));
  };
  const priorSel = window.selection;
  window.selection = selection = function () {
    const r = priorSel.apply(this, arguments);
    try {
      const max = TL().max || 0;
      if (max > 0) {
        const at = document.querySelector("#app .captain-panel") || document.querySelector("#app section");
        const now = picked();
        const btns = [0, ...Array.from({ length: max }, (_, i) => i + 1)].map((n) =>
          `<button class="tst-toll ${n === now ? "on" : ""}" data-n="${n}" onclick="tsPickToll(${n})" title="${esc(n ? TOLLS.slice(1, n + 1).map((t, i) => i + 1 + " · " + t.hard).join("\n") : "The road as it was.")}">${n ? "Toll " + n : "No Toll"}<small>${n ? esc(TOLLS[n].name) : "&nbsp;"}</small></button>`).join("");
        const list = now ? `<ul>${TOLLS.slice(1, now + 1).map((t, i) => `<li><b>${i + 1} · ${esc(t.name)}</b> ${esc(t.hard)}</li>`).join("")}</ul>` : `<p class="hint">The road as it was. Win a run at your highest Toll to open the next.</p>`;
        at?.insertAdjacentHTML("afterend", `<div class="tst-tolls"><small>THE TOLLS · THE BELL STRIKES AGAIN</small><div class="tst-row">${btns}</div>${list}</div>`);
      }
    } catch (e) { console.warn("ts-tolls select", e); }
    return r;
  };
  const priorBegin = window.beginRun || beginRun;
  window.beginRun = beginRun = function () {
    pending = picked();
    try { return priorBegin.apply(this, arguments); } finally { pending = null; }
  };
  TS_EVENTS.on("run:start", () => {
    if (!R || R.tsPrologue) return;
    R.toll = picked();
    if (!R.toll) return;
    R.journal?.push(`The bell strikes ${R.toll} ${R.toll === 1 ? "time" : "times"}. Toll ${R.toll}: ${TOLLS[R.toll].name}.`);
    if (R.toll >= 5) {
      R.max = Math.max(20, R.max - 8);
      R.hp = Math.min(R.hp, R.max);
      R.deck.push("ts_toll_years");
    }
    if (typeof save === "function") save();
  });
  // the header shows the Toll
  const priorHeader = window.header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    if (toll() > 0) {
      const h = document.querySelector("header .run-info, header small, header .meta") || document.querySelector("header");
      if (h && !h.querySelector(".tst-badge")) h.insertAdjacentHTML("beforeend", `<span class="tst-badge" title="${esc(TOLLS.slice(1, toll() + 1).map((t, i) => i + 1 + " · " + t.hard).join("\n"))}">🔔 Toll ${toll()}</span>`);
    }
    return r;
  };

  /* ════════ 2. what each Toll does ════════ */
  // Fifteen Years: the curse of Blood (Toll 5)
  spell("ts_toll_years", "Fifteen Years", 1, "Exhaust. Your captain loses 2 health. Fifteen years, and not a day on you.", "rwSpell", "rites", {
    target: "none", exhaust: true, eventOnly: true, rarity: "common", rw: { ops: [["loseHp", 2]] }, tsCurse: true,
  });
  CARD_LORE.ts_toll_years = "You don't remember the years. Your body does. It just doesn't show them.";

  // the map: Hunger (an inn becomes a fight), Gold (a golden fight)
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    try {
      if (toll() >= 2 && !R?.tsAct4Building) {
        // Hunger: no inn in the middle stretch (the camp row before the boss stays)
        const mid = rows.slice(1, rows.length - 2).flat().filter((n) => n.type === "camp" && !n.done && n.stretch === 1);
        const inns = mid.length ? mid : [rnd(rows.slice(1, rows.length - 2).flat().filter((n) => n.type === "camp" && !n.done))].filter(Boolean);
        inns.forEach((inn) => Object.assign(inn, { type: "battle", encounter: null, mod: null, tsHungry: true }));
      }
      if (toll() >= 3 && !R?.tsAct4Building) {
        // Gold: two golden fights, on different rows
        const pool = rows.slice(1, rows.length - 1).flat().filter((x) => x.type === "battle" && !x.tsGold && !x.monster && !x.dstop && !x.mercenary && !x.tsRed && !x.tsGreyCloaks);
        const a = rnd(pool);
        if (a) a.tsGold = "road";
        const b = rnd(pool.filter((x) => x.row !== a?.row));
        if (b) b.tsGold = "road";
      }
    } catch (e) { console.warn("ts-tolls route", e); }
    return rows;
  };
  // Hunger: resting heals less
  const priorCamp = camp;
  camp = function (kind) {
    const h0 = R?.hp;
    const r = priorCamp.apply(this, arguments);
    if (R && toll() >= 2 && kind === "rest" && R.hp > h0) {
      const cut = Math.round((R.hp - h0) * 0.3);
      R.hp -= cut;
      if (cut) R.journal?.push(`Toll of Hunger: the rest was thin (${cut} less health).`);
    }
    return r;
  };
  window.camp = camp;
  // Wax and the Last Toll: commanders
  TS_EVENTS.on("battle:start", () => {
    if (!B || !R || !toll()) return;
    const type = R.active?.type;
    let f = 1;
    if (toll() >= 4 && type === "elite") f *= 1.2;
    if (toll() >= 7 && (type === "boss" || B.tsBoss)) f *= 1.25;
    if (R.tsAct4 && !B.tsMonster) f *= 1.25;
    if (f > 1 && !B.tsMonster) {
      B.enemy = Math.round(B.enemy * f);
      B.enemyMax = Math.round((B.enemyMax || B.enemy) * f);
    }
  });
  const waxFoes = () => {
    if (!B || toll() < 4 || R.active?.type !== "elite") return;
    for (const f of liveFoes()) if (!f.tsWaxed) { f.tsWaxed = true; armor(f, 2); f.atk += 1; }
  };
  const lastFoes = () => {
    if (!B || toll() < 7 || !(R.active?.type === "boss" || B.tsBoss)) return;
    for (const f of liveFoes()) if (!f.tsTolled) { f.tsTolled = true; f.atk += 1; }
  };
  TS_EVENTS.on("turn:start", lastFoes);
  // after every other file has placed its units (75 adds one at battle start)
  addEventListener("load", () => TS_EVENTS.on("battle:start", lastFoes));
  TS_EVENTS.on("turn:start", waxFoes);
  TS_EVENTS.on("battle:start", waxFoes);

  /* ════════ 3. unlocking: the next Toll, the witness, the cards ════════ */
  TS_EVENTS.on("run:end", ({ win } = {}) => {
    if (!win || !R || R.tsPrologue || (typeof dev === "function" && dev())) return;
    const n = toll();
    setStory((s) => {
      const t = (s.tolls ||= { max: 0, won: {}, heard: {} });
      t.won ||= {};
      if (n > 0 && !t.won[n]) { t.won[n] = true; t.witness = n; }
      if (n === (t.max || 0) && t.max < 7) { t.max = (t.max || 0) + 1; t.opened = t.max; }
    });
    syncCards();
  });

  // the seven witnesses of the Golden Guard night (first drafts; Christopher rewrites them)
  const WITNESS = {
    1: [["narrator", "A man at the end of my bar tonight. Ponytail, scars, both hands flat on the counter where I can see them. Two-bronze ale, untouched. Nobody sits within three stools of Skrall. Nobody's that thirsty."],
        ["skrall", "Everybody tells it the same. Helion chose. Helion sold. Helion, Helion. Nobody ever asks why the axes went with him."],
        ["skrall", "He found me in the rain the week before the camp. Sat down in the mud next to me like it was a bench. Said there's a god who pays in iron. Never in promises."],
        ["skrall", "Promises. I'd been paid in promises since I could hold a stick. Promised bread. Promised a cut. Promised a grave with my name on it. Got none of it."],
        ["narrator", "He turns the cup a quarter turn. Then another. He hasn't drunk from it. He won't."],
        ["skrall", "So when the fire went up, I didn't run and I didn't fight. I held the gate shut. From the outside. Heard you lot on the other side of it."],
        ["skrall", "The axes don't sing for Draghul, boy. They sing because for once somebody paid me what I was owed. That's all a song is."]],
    2: [["narrator", "Claw marks on my door this morning. Four of them, deep as a thumb. Inside, on the hearth, a striped woman asleep like a cat. My old dog went upstairs and hasn't come down."],
        ["tigress", "Helion asked me my price. Nobody'd ever asked. They'd told me. Cages tell you."],
        ["tigress", "I said: never be the one in the cage again. He laughed. Not unkindly. He said the buyers had a better word for that. Handler."],
        ["tigress", "So I handled. The keepers first, while they slept. Then the pups, in a sack, still warm. Then the old she-wolf, last. She didn't fight me. She just looked."],
        ["narrator", "She licks a cut on her wrist. Slowly. Like she has all night."],
        ["tigress", "Twelve silver a head, the buyers paid. Fair price. I've counted it every night since. It's always twelve."],
        ["tigress", "Your beastmasters. The ones still in your company. They smell it on me. Good. They should."]],
    3: [["narrator", "Anders is sober tonight. That frightens me more than when he isn't. He's paid his tab. All of it. Nobody pays all of it."],
        ["anders", "The river gate had two bars. Oak, iron-banded, heavy as a man. It takes two to lift them. Everybody knows that."],
        ["anders", "I lifted one. Captain's guests, he'd told me, three knocks short and one long, and don't look at them. So I didn't look. I've always been good at not looking."],
        ["anders", "Somebody lifted the other. Same moment. In the dark. I felt it go up beside me and I never saw the hand."],
        ["anders", "Fifteen years I said grey cloaks. Grey cloaks, grey cloaks. Then last month I found a thread caught on the iron. Gold. Under-the-glove gold."],
        ["narrator", "He puts it on the bar. A single gold thread, wound round a nail. He doesn't take it back when he leaves."],
        ["anders", "Helion didn't need me. Two bars, and he could've lifted both. He let me lift one so I'd carry it. That's the kind of man he is. That's the kind of man who wins."]],
    4: [["narrator", "Brakkus sits where the waterboys used to sit at the camp. Low stool, by the door. A man that size on a stool that small. He chose it."],
        ["brakkus", "I carried water that night. Tent to tent. Two buckets, a yoke. Slop, slop, slop. I was at the barrels filling them when the fire caught."],
        ["brakkus", "I saw you after. You were at the gate. Not running. Not shouting. Everyone else was screaming. You were listening. Head on one side, like a dog."],
        ["brakkus", "Then you were gone. Not dead. I've seen dead. Gone. Like the night took one breath in and kept you in it."],
        ["brakkus", "I looked for you in the reeds till morning. Found a lot of people. Not you."],
        ["narrator", "He's never told that one before. Not in fifteen years of drinking at my bar. He looked at you the whole time he told it, and you looked at your cup."]],
    5: [["reiner", "My side? Nobody's ever asked for my side. *slaps the table* Get him a drink. Get me a drink."],
        ["reiner", "I was in Helion's camp that night, boy. Selling ale off a cart. Watered, mostly. Somebody had to keep them happy."],
        ["reiner", "Fire comes, everybody runs. I run too. Straight into a bell I couldn't see. Rang my head like a church. Woke up on that stool. Been on it since."],
        ["reiner", "Fifteen years, and the keeper never once asked me how I got here. I took that as manners. *burp* Now I'm not so sure."]],
    6: [["keeper", "You want the Keeper's side. Five silver, same as everyone. No. Put it away. This one's on the house."],
        ["keeper", "Three hundred voices went down into the dark that night, all at once. The ground couldn't hold that much silence. It cracked."],
        ["keeper", "I came up through the crack like a man climbing out of a well. One finger. One sliver. I found an empty inn and an apron that fitted. That's all I am."],
        ["keeper", "And there you were at the gate, listening. The only one listening. So I caught you and held you."],
        ["keeper", "Fifteen years in my hand. I'm sorry. I didn't know how long a man can be held. I'd never held one before."]],
    7: [["narrator", "A man in gold at my corner table. He's paid for the whole room. Every cup, every bowl, every bed upstairs. Nobody's touching any of it."],
        ["helion", "You want my side. Fine. Faraday sold my first company. Forty of us. I was nineteen and I watched the clerk count us like sacks of grain."],
        ["helion", "Forty names in a ledger. Sold, sold, sold. Mine was the last one. He didn't look up when he wrote it."],
        ["helion", "I swore nobody would ever own me again. So I learned the trade. If you can't stop the buying, you become the one who buys."],
        ["helion", "Draghul pays in pieces of heaven. Every sale, a little more. Your camp was the biggest piece I ever sold. Three hundred voices, all at once."],
        ["narrator", "He takes the glove off. There's a lock of hair tucked inside it, tied with thread. He looks at it like it belongs to someone else."],
        ["helion", "I didn't plan the crack. I didn't plan you. And now we're the only two who move, you and I, round and round under his bells."],
        ["helion", "One of us gets out, captain. I've done the arithmetic. I've done it every night for fifteen years. I'm sorry it's never you."]],
  };
  const TITLES = { 1: "Skrall's side", 2: "Tigress's side", 3: "Anders's side", 4: "The waterboy's side", 5: "Reiner's side", 6: "The Keeper's side", 7: "Helion's side" };
  window.TS_TOLL_WITNESS = { lines: WITNESS, titles: TITLES };
  TS_EVENTS.on("boar:open", () => {
    const t = TL();
    if (t.opened) {
      const n = t.opened;
      setStory((s) => { if (s.tolls) delete s.tolls.opened; });
      setTimeout(() => say([["keeper", n === 7 ? "Seven. That's all of them, captain. The last one rings for both of us." : `Hear that? The bell. ${n} ${n === 1 ? "time" : "times"} now. It gets harder from here.`], ...(n === 1 ? [["reiner", "What bell? I didn't hear a bell. *burp* Was that me?"]] : [])]), 600);
    }
    if (t.witness && WITNESS[t.witness]) {
      const n = t.witness;
      setStory((s) => { if (s.tolls) { (s.tolls.heard ||= {})[n] = true; delete s.tolls.witness; } });
      setTimeout(() => say([["narrator", `THE ${["", "FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH"][n]} WITNESS · ${TITLES[n].toUpperCase()}`], ...WITNESS[n], ["narrator", "New cards are waiting on the road: one for every company."]]), 1400);
    }
  });

  /* ════════ 4. the Toll cards: one per company per Toll ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  const CARDS = [];
  function card(n, co, id, kind, name, cost, a, h, text, more, ref) {
    const refC = C[ref] || {};
    const extra = { company: co, rarity: "rare", rare: true, uncommon: false, tsTollPrize: n, ...more }; // not "tsToll": that is the Toll keyword
    if (kind === "unit") troop(id, name, cost, a, h, refC.img || "soldier", more.role || refC.role || "infantry", { text, ...extra });
    else spell(id, name, cost, text, "rwSpell", refC.img || "rites", { target: "none", ...extra });
    if (typeof CARD_ART !== "undefined" && CARD_ART[ref] && !CARD_ART[id]) CARD_ART[id] = CARD_ART[ref];
    if (more.lore) CARD_LORE[id] = more.lore;
    CARDS.push(id);
  }
  // Murrow's Wings
  card(1, 0, "tl_battery", "unit", "Murrow's Grand Battery", 4, 2, 5, "Turn start: 1 damage to every enemy unit for each role you control.", { role: "archer", tsBattery: true, lore: "Every arm of the company has a gun on it. Nobody remembers who paid for the powder." }, "field_marshal");
  card(2, 0, "tl_long_muster", "spell", "The Long Muster", 2, 0, 0, "A Recruit in every empty field. Civilians gain +1 Attack this turn for each Civilian on the field.", { rw: { ops: [["custom", "tlMuster"]] }, lore: "Hettie read the roll until her voice gave out. Then the roll read itself." }, "levy_banner");
  card(3, 0, "tl_holds", "unit", "The Stone That Holds", 3, 1, 7, "Guard. Your units gain +1 Attack for every turn they've held their field, without limit.", { guard: true, tsHoldsAll: true, lore: "Drillmasters swear by it. Nobody has ever seen it move." }, "unbroken_line");
  card(4, 0, "tl_every_arm", "spell", "Every Arm at Once", 3, 0, 0, "Each of your units hits the enemy across from it (or the commander) for its Attack. With all five roles, twice.", { rw: { ops: [["custom", "tlEveryArm"]] } }, "combined_assault");
  card(5, 0, "tl_last_bell", "unit", "Hettie's Last Bell", 2, 1, 4, "Whenever a Civilian of yours dies, a Recruit takes its field with +1/+1.", { role: "support", tsLastBell: true }, "alarm_bell");
  card(6, 0, "tl_ober", "unit", "Ober, Who Held the Ford", 5, 3, 8, "Guard. Turn start: every unit that has held its field 2 turns hits the enemy across from it for its Attack.", { guard: true, tsOber: true, lore: "He drove the stake into the mud and said the line ended there. It did." }, "unbroken_line");
  card(7, 0, "tl_wings", "spell", "Murrow's Wings", 1, 0, 0, "This turn your units count as every role and gain +1 Attack. Draw 2.", { rw: { ops: [["custom", "tlAllRoles"], ["tempAllies", 1], ["draw", 2]] } }, "orders");
  // The Scarlet Plague
  card(1, 1, "tl_unpaid", "spell", "The Unpaid Debt", 0, 0, 0, "Pay 3 health. Deal damage equal to all the health you've paid this battle to the enemy commander.", { rw: { ops: [["custom", "tlUnpaid"]] }, lore: "The Red Debt always comes due. Tonight it comes due for someone else." }, "red_debt");
  card(2, 1, "tl_hundredth", "unit", "The Hundredth Martyr", 4, 2, 4, "Deploy and whenever a unit of yours falls: +1/+1 for each Fallen this battle (counted once each).", { role: "follower", tsHundredth: true }, "martyr_reliquary");
  card(3, 1, "tl_plague_pit", "spell", "The Plague Pit", 2, 0, 0, "Every enemy unit gets Rot 2. For the rest of the battle, so does every enemy unit that arrives. Exhaust.", { exhaust: true, tsRule: "The Plague Pit", rw: { ops: [["custom", "tlPit"], ["custom", "bkRule", "tl_plague_pit"]] } }, "pestilence");
  card(4, 1, "tl_communion", "unit", "Red Communion", 2, 2, 3, "Whenever you pay health, a random enemy unit takes that much damage.", { role: "follower", tsCommunion: true }, "cantor_wounds");
  card(5, 1, "tl_ossuary", "unit", "The Ossuary Bell", 5, 0, 8, "Guard. Whenever a unit of yours dies, 2 damage to every enemy unit.", { guard: true, role: "follower", tsOssuary: true }, "bone_choir");
  card(6, 1, "tl_sermon", "unit", "The Crimson Sermon", 4, 3, 6, "Rot ticks twice: turn start, every enemy unit takes its Rot again.", { role: "follower", tsSermon: true }, "mother_rot");
  card(7, 1, "tl_faraday", "spell", "Faraday's Price", 2, 0, 0, "Pay 10 health. Your units gain +4 Attack this turn. Draw 2.", { rw: { ops: [["custom", "tlFaraday"], ["draw", 2]] }, lore: "The city stays clean because somebody pays. Tonight it's you." }, "red_debt");
  // The Forsaken
  card(1, 2, "tl_iron_oath", "spell", "The Iron Oath", 1, 0, 0, "Double the Armor of every unit of yours.", { rw: { ops: [["custom", "tlDoubleArmor"]] } }, "iron_reckoning");
  card(2, 2, "tl_duellist", "unit", "The Last Duellist", 3, 3, 5, "Alone: its Trophies count double. When it kills while Alone, it may strike again.", { role: "veteran", tsDuellist: true, tsTrophyReady: true }, "headtaker");
  card(3, 2, "tl_grave_oath", "spell", "The Grave Oath", 1, 0, 0, "Every wounded unit of yours gains +2 Attack for this battle.", { rw: { ops: [["custom", "tlGraveOath"]] } }, "the_unkillable");
  card(4, 2, "tl_bastion", "unit", "The Spiked Bastion", 4, 1, 8, "Guard. Spiked. Turn start: allies beside it become Spiked.", { guard: true, role: "veteran", tsSpiked: true, tsBastion: true }, "spiked_pavise");
  card(5, 2, "tl_hall_heads", "spell", "The Hall of Heads", 2, 0, 0, "Each Trophy on your units deals 2 damage to the enemy commander.", { rw: { ops: [["custom", "tlHallHeads"]] } }, "hang_trophies");
  card(6, 2, "tl_refuses", "unit", "The One Who Refuses", 5, 4, 10, "Scarred. When it would die and your captain has more than 5 health, your captain loses 5 health and it stays with 5 Health.", { role: "veteran", tsScarred: true, tsRefuses: true }, "the_unkillable");
  card(7, 2, "tl_forsaken_banner", "unit", "The Forsaken Banner", 3, 0, 6, "Your units have +1 Attack for every 2 Armor they carry.", { role: "veteran", tsFBanner: true, lore: "No name on it. Every man under it was struck off a list somewhere." }, "nameless_champion");
  // Beastmasters
  card(1, 3, "tl_blood_moon", "spell", "Blood Moon Howl", 1, 0, 0, "This turn every Wolf gains +1 Attack for each Wolf on the field.", { rw: { ops: [["custom", "tlBloodMoon"]] } }, "great_hunt");
  card(2, 3, "tl_old_sow", "unit", "The Old Sow-Bear", 5, 5, 11, "Guard. Maul. Trample. When she kills an enemy unit, she heals fully and your other bears gain +1 Attack.", { tsSow: true, guard: true, beast: true, subtype: "Bear", role: "beast", tsMoves: ["maul", "trample"] }, "cave_mother");
  card(3, 3, "tl_feral_spring", "spell", "Feral Spring", 0, 0, 0, "Every beast that arrived this turn is ready again and gains +2 Attack this turn.", { rw: { ops: [["custom", "tlFeralSpring"]] } }, "stampede");
  card(4, 3, "tl_alpha", "unit", "Alpha of Alphas", 4, 4, 5, "Wolf. Wolves you deploy arrive ready and with +1/+1.", { beast: true, wolf: true, subtype: "Wolf", role: "beast", tsAlpha: true }, "packmaster");
  card(5, 3, "tl_bear_king", "spell", "The Bear King's Roar", 2, 0, 0, "Every enemy unit with less Attack than your strongest bear skips its next attack.", { rw: { ops: [["custom", "tlBearKing"]] } }, "bear_fury");
  card(6, 3, "tl_endless_hunt", "unit", "Hunt Without End", 3, 3, 3, "Charge. Hunt. Each kill: +2 Attack for this battle.", { beast: true, role: "beast", charge: true, entry: "ready", hunt: true, tsEndless: true }, "shadow_lynx");
  card(7, 3, "tl_horn", "spell", "The Beastmaster's Horn", 1, 0, 0, "For the rest of the battle, your beasts count as standing next to every Handler you have. Draw a Handler. Exhaust.", { exhaust: true, tsRule: "The Beastmaster’s Horn", rw: { ops: [["custom", "bkRule", "tl_horn"], ["tutor", "handler", 1]] } }, "white_stag");

  // which Toll cards are unlocked (first win at their Toll); the rest stay out of every pool
  function syncCards() {
    const won = TL().won || {};
    for (const id of CARDS) C[id].eventOnly = !won[C[id].tsTollPrize];
  }
  syncCards();
  for (const id of CARDS) if (REWARDS[C[id].company] && !REWARDS[C[id].company].includes(id)) REWARDS[C[id].company].push(id);
  ["boar:open", "run:start", "menu:shown"].forEach((e) => TS_EVENTS.on(e, syncCards));
  window.tsTollCards = () => CARDS.slice();

  /* ── their effects ── */
  const hitAcross = (u, times = 1) => {
    for (let i = 0; i < times; i++) {
      if (u.hp <= 0) return;
      const f = across(u);
      const a = effectiveAttack(u);
      if (f) tsDamageUnit(f, a); else B.enemy -= a;
    }
  };
  const allRoles = () => B?.tsAllRoles === B?.turn;
  const priorRoles = window.tsWingsRoles;
  if (priorRoles) window.tsWingsRoles = () => (allRoles() ? 5 : priorRoles());
  X.tlMuster = () => {
    for (const s of [0, 1, 2, 3, 4, 5]) if (B.allies.length < 6 && !B.allies.some((u) => u.hp > 0 && u.slot === s)) { tsRequestedSlot = s; summon("recruit"); }
    const civs = live().filter(isCiv);
    civs.forEach((u) => temp(u, civs.length));
  };
  X.tlEveryArm = () => { const twice = (window.tsWingsRoles?.() || 0) >= 5; live().forEach((u) => hitAcross(u, twice ? 2 : 1)); cleanup(); };
  X.tlAllRoles = () => { B.tsAllRoles = B.turn; log("Murrow's Wings: every role takes the field."); };
  X.tlUnpaid = (ctx) => { window.tsPlaguePay?.(3, ctx); B.enemy -= Number(B.tsBloodPaid) || 0; log("The Unpaid Debt comes due: " + (Number(B.tsBloodPaid) || 0) + " damage."); };
  // The Plague Pit: everyone standing falls in now, everyone who arrives later falls in at the start of your turn
  X.tlPit = () => { B.tsPit = (B.tsPit || 0) + 2; liveFoes().forEach((f) => { f.tsPitSeen = true; window.tsAddRot?.(f, 2); }); };
  const pitTurn = () => { if (B?.tsPit) liveFoes().filter((f) => !f.tsPitSeen).forEach((f) => { f.tsPitSeen = true; window.tsAddRot?.(f, B.tsPit); }); };
  X.tlFaraday = (ctx) => { window.tsPlaguePay?.(10, ctx); live().forEach((u) => temp(u, 4)); };
  X.tlDoubleArmor = () => live().forEach((u) => armor(u, u.armor || 0));
  X.tlGraveOath = () => live().filter((u) => u.hp < u.max).forEach((u) => { u.atk += 2; pop(u, true, "+2"); });
  X.tlHallHeads = () => { const n = live().reduce((s, u) => s + (window.tsTrophies?.(u) || 0), 0); B.enemy -= 2 * n; log("The Hall of Heads: " + 2 * n + " damage to the commander."); };
  X.tlBloodMoon = () => { const w = live().filter(isWolf); w.forEach((u) => temp(u, w.length)); };
  X.tlFeralSpring = () => live().filter((u) => isBeast(u) && u.tsArrTurn === B.turn).forEach((u) => { u.ready = true; temp(u, 2); });
  X.tlBearKing = () => {
    const best = Math.max(0, ...live().filter(isBear).map((u) => effectiveAttack(u)));
    const cowed = liveFoes().filter((f) => (typeof enemyAttack === "function" ? enemyAttack(f) : f.atk) < best);
    cowed.forEach((f) => { f.tsSnared = true; pop(f, false, "Cowed"); });
    log("The Bear King roars: " + cowed.length + " enemy unit" + (cowed.length === 1 ? "" : "s") + " will not attack.");
  };

  const has = (flag) => live().filter((u) => cd(u)[flag]);
  TS_EVENTS.on("unit:deployed", ({ unit: u }) => {
    if (!B || !u) return;
    u.tsArrTurn ??= B.turn;
    try {
      if (cd(u).tsHundredth) { const n = (B.tsDead || []).length; grow(u, n, n); u.tsHundredthSeen = n; }
      if (isWolf(u) && has("tsAlpha").some((a) => a !== u)) { u.ready = true; grow(u, 1, 1); pop(u, true, "+1/+1"); }
    } catch (e) { console.warn("ts-tolls deploy", e); }
  });
  TS_EVENTS.on("unit:died", ({ unit: d, side }) => {
    if (!B || !d) return;
    try {
      if (side === "ally") {
        if (has("tsOssuary").length) { has("tsOssuary").forEach(() => liveFoes().forEach((f) => tsDamageUnit(f, 2))); log("The Ossuary Bell tolls."); }
        if (isCiv(d) && has("tsLastBell").length && B.allies.filter((x) => x.hp > 0).length < 6) {
          B.tsSilent = (B.tsSilent || 0) + 1;
          if (!B.allies.some((x) => x.hp > 0 && x.slot === d.slot)) tsRequestedSlot = d.slot;
          const before = new Set(B.allies);
          try { summon("recruit"); } finally { B.tsSilent--; }
          const r = B.allies.find((x) => !before.has(x));
          if (r) grow(r, 1, 1);
        }
        for (const u of has("tsHundredth")) {
          const n = (B.tsDead || []).length;
          const add = n - (u.tsHundredthSeen || 0);
          if (add > 0) { grow(u, add, add); u.tsHundredthSeen = n; }
        }
      } else {
        // The Old Sow-Bear eats what she kills
        const k = d.tsKiller;
        if (k && k.hp > 0 && cd(k).tsSow && B.allies.includes(k)) {
          k.hp = k.max; pop(k, true, "Fed");
          live().filter((u) => u !== k && isBear(u)).forEach((u) => { grow(u, 1); pop(u, true, "+1 Attack"); });
        }
        // Hunt Without End: whoever lands the kill, the hunter feeds if it's on the field
        for (const u of has("tsEndless")) if (u.tsLastAtk === B.turn || u.ready === false) { u.atk += 2; pop(u, true, "+2"); break; }
      }
    } catch (e) { console.warn("ts-tolls death", e); }
  });
  TS_EVENTS.on("turn:start", () => {
    if (!B) return;
    try {
      // only touch the battle when a Toll card is actually on the field (an extra cleanup changes timing)
      let hit = false;
      for (const u of has("tsBattery")) { hit = true; const n = window.tsWingsRoles?.() || 1; liveFoes().forEach((f) => tsDamageUnit(f, n)); log("Murrow's Grand Battery fires: " + n + " to every enemy unit."); }
      if (has("tsOber").length) { hit = true; live().filter((u) => (Number(u.tsHeld) || 0) >= 2).forEach((u) => hitAcross(u)); }
      if (has("tsSermon").length) { hit = true; liveFoes().forEach((f) => { if (f.tsRot > 0) tsDamageUnit(f, f.tsRot); }); }
      for (const b of has("tsBastion")) live().filter((x) => Math.abs(x.slot - b.slot) === 1).forEach((x) => { x.tsSpiked = true; });
      if (hit) cleanup();
    } catch (e) { console.warn("ts-tolls turn", e); }
  });
  TS_EVENTS.on("turn:start", pitTurn);
  // The One Who Refuses: your captain pays, and it stays
  const priorCleanT = cleanup;
  window.cleanup = cleanup = function () {
    try {
      for (const u of B?.allies || []) if (u.hp <= 0 && cd(u).tsRefuses && !u.sacrificed && !u.rwDeathDone && B.hp > 5) {
        B.hp -= 5; u.hp = Math.min(5, u.max); pop(u, true, "Refuses"); log((cd(u).name || "It") + " refuses to die. Your captain pays 5 health.");
      }
    } catch (e) { console.warn("ts-tolls refuses", e); }
    return priorCleanT.apply(this, arguments);
  };
  // blood paid → Red Communion
  let paidSeen = 0;
  const communion = () => {
    if (!B) return;
    const p = Number(B.tsBloodPaid) || 0;
    if (B.tsCommSeen === undefined) B.tsCommSeen = 0;
    const d = p - B.tsCommSeen;
    B.tsCommSeen = p;
    if (d > 0) for (const u of has("tsCommunion")) { const f = rnd(liveFoes()); if (f) tsDamageUnit(f, d); }
  };
  const priorPay = pay;
  pay = function () { const r = priorPay.apply(this, arguments); try { communion(); } catch (e) {} return r; };
  TS_EVENTS.on("turn:start", communion);
  // attack: the Stone That Holds, the Duellist, the Forsaken Banner
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!B || !u || foe || !B.allies.includes(u)) return a;
    if (has("tsHoldsAll").length) a += Number(u.tsHeld) || 0;
    if (cd(u).tsDuellist && window.tsAlone?.(u)) a += window.tsTrophies?.(u) || 0;
    if (has("tsFBanner").length) a += Math.floor((u.armor || 0) / 2);
    return a;
  };
  window.effectiveAttack = effectiveAttack;

  /* ════════ 5. Act IV: the Bell Road (Toll 7) ════════ */
  // Helion, under the bells: a hunt-style fight (09's monster engine)
  troop("ts_helion_final", "Helion, Under the Bells", 0, 7, 80, "soldier", "monster", {
    enemy: true, eventOnly: true, rarity: "legendary", rare: true,
    text: "Every third turn he buys your strongest unit: it changes sides. With nobody across from him, he strikes your captain. Unbeaten: the first time he falls below half, he pays for time (heals 15, two Golden Blades), and from then on he buys every second turn.",
  });
  if (typeof CARD_ART !== "undefined") CARD_ART.ts_helion_final = CARD_ART.ts_helion || CARD_ART.ts_helion_foe;
  CARD_LORE.ts_helion_final = "The Golden Captain, at the top of the Bell Road. He remembers every loop you do, and a few you don't.";
  const buy = () => {
    const u = live().filter((x) => !cd(x).tsElite || true).sort((a, b) => effectiveAttack(b) - effectiveAttack(a))[0];
    if (!u || B.foes.length >= 6) return null;
    const id = K(u);
    B.allies.splice(B.allies.indexOf(u), 1);
    const e = unit(C[id] ? id : u.id);
    Object.assign(e, { atk: u.atk, hp: Math.max(1, u.hp), max: u.max, tsBought: true });
    const used = new Set(B.foes.map((x) => x.slot));
    e.slot = [2, 3, 1, 4, 0, 5].find((s) => !used.has(s)) ?? 0;
    B.foes.push(e);
    return C[id]?.name || "your unit";
  };
  window.tsHelionBuy = buy; // 98c-helion
  Object.assign(window.tsMonsters, {
    ts_helion_final: {
      name: "Helion, Under the Bells", unit: "ts_helion_final", lair: "The Belltower",
      rule: "Defeat Helion to win. Every third turn he buys your strongest unit. With nobody across from him he strikes your captain. The first time he falls below half, he pays for time, and then buys every second turn.",
      waves: [["ts_pro_shield", "ts_pro_blade"], ["ts_gold_lancer"], ["ts_pro_blade", "ts_gold_exec"], ["ts_pro_shield"]],
      pre(m) {
        const s = (B.tsHel ??= {});
        if (!s.unbeaten && m.hp < m.max / 2) {
          s.unbeaten = true;
          m.hp = Math.min(m.max, m.hp + 15);
          for (let i = 0; i < 2 && B.foes.length < 6; i++) { const u = unit("ts_pro_blade"); const used = new Set(B.foes.map((x) => x.slot)); u.slot = [1, 3, 0, 4, 5, 2].find((x) => !used.has(x)); B.foes.push(u); }
          addLog("Unbeaten: Helion pays for time.");
          say([["helion", "Not yet. I've paid for more than this."]]);
        }
        if (B.turn % (s.unbeaten ? 2 : 3) === 0) { const n = buy(); if (n) { addLog("Helion buys " + n + "."); say([["helion", rnd(["Everyone has a price. I've already paid yours.", "Come here. You're mine now. You always were.", "I buy what I need. Today I need that one."])]]); } }
      },
      danger: () => { const k = B.tsHel?.unbeaten ? 2 : 3; return B.turn % k === k - 1 ? "Buys your strongest unit this enemy turn" : "Buys your strongest unit every " + (k === 2 ? "second" : "third") + " turn"; },
    },
  });
  const priorHook = window.tsTargetHook;
  window.tsTargetHook = function (f) {
    if (f?.id === "ts_helion_final" && !live().some((u) => u.slot === f.slot)) return null; // nobody across: the captain
    return priorHook ? priorHook.apply(this, arguments) : undefined;
  };
  tsMapMark({ when: (n) => !!n.tsHelionFinal, cls: "tst-helion", glyph: "🔔", name: "Helion, Under the Bells", title: "The Belltower. Helion is waiting under the bells." });

  function bellRoad() {
    const id = (r, l) => "3-" + r + "-" + l;
    const node = (r, l, type, more = {}) => ({ id: id(r, l), row: r, lane: l, type, done: false, from: r === 0 ? [] : [l - 1, l, l + 1].filter((x) => x >= 0 && x <= 2), road: ["safe", "hard", "wild"][l], roadName: "The Bell Road", trait: "", stretch: 1, mod: null, fog: false, ...more });
    return [
      [node(0, 0, "battle", { tsGold: "road" }), node(0, 1, "battle"), node(0, 2, "battle", { tsGold: "road" })],
      [node(1, 0, "camp"), node(1, 1, "elite"), node(1, 2, "shop")],
      [node(2, 0, "battle"), node(2, 1, "battle", { tsGold: "road" }), node(2, 2, "elite")],
      [node(3, 0, "camp"), node(3, 1, "camp"), node(3, 2, "camp")],
      [{ id: id(4, 0), row: 4, lane: 0, type: "battle", done: false, from: [0, 1, 2], monster: "ts_helion_final", tsHelionFinal: true, mod: null, fog: false, encounter: null }],
    ];
  }
  const priorFinal = finalChoice;
  window.finalChoice = finalChoice = function () {
    if (R && !R.over && toll() >= 7 && !R.tsAct4 && !R.tsAct4Done && R.act === 2) {
      R.tsAct4 = true;
      R.finalPending = false;
      R.row = -1;
      R.lane = 1;
      R.active = null;
      R.route = bellRoad();
      R.hp = Math.min(R.max, R.hp + 10);
      R.journal?.push("The Abbey falls quiet. The bells are still up there. So is Helion. Act IV: the Bell Road.");
      if (typeof save === "function") save();
      say([
        ["narrator", "The Abbey is quiet. Then, far up the mountain, a bell strikes. Once. Nobody rang it."],
        ["keeper", "*my voice, from nowhere, far from my bar* That's the last one, captain. The Bell Road. He's waiting at the top. He always was."],
      ], () => map());
      return;
    }
    return priorFinal.apply(this, arguments);
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const helion = B?.tsMonster?.id === "ts_helion_final";
    const r = priorVictory.apply(this, arguments);
    if (helion && R && !R.over) {
      R.reward = null;
      R.tsAct4Done = true;
      R.finalPending = true;
      R.journal?.push("Helion fell under the bells. He'll remember it.");
      if (typeof save === "function") save();
      say([
        ["helion", "…Ah. Under the bells, this time. I'll remember this one too."],
        ["narrator", "The Golden Captain goes down on the belltower stones. Above you the bells hang still, waiting for a hand."],
      ], () => finalChoice());
    }
    return r;
  };
  // the header reads Act IV on the Bell Road
  const priorHeader2 = window.header;
  window.header = header = function () {
    const r = priorHeader2.apply(this, arguments);
    if (R?.tsAct4 && !R.tsAct4Done) document.querySelectorAll("header *").forEach((el) => { if (el.childNodes.length === 1 && el.textContent.trim() === "Act III") el.textContent = "Act IV"; });
    return r;
  };
})();
/* ── balance 2026-12-16: Handlers +1 Health (every Handler card and trained path) ── */
(function () {
  for (const id of Object.keys(C)) {
    const c = C[id];
    if (c && !c.enemy && c.type === "unit" && (c.handler || c.role === "handler") && !c.tsHandlerHp) { c.hp += 1; c.tsHandlerHp = true; }
  }
  for (const base of Object.keys(cardUpgradePaths || {})) for (const p of Object.values(cardUpgradePaths[base] || {})) {
    if (p && (p.handler || p.role === "handler" || C[base]?.handler) && typeof p.hp === "number" && !p.tsHandlerHp) { p.hp += 1; p.tsHandlerHp = true; }
  }
})();
/* ── art for the Toll cards, Helion under the bells and Fifteen Years (ChatGPT, 2026-12-16) ── */
(function () {
  const ART = {
    tl_alpha: "assets/9c40b31e1fe9.webp",
    tl_bastion: "assets/4969035c7211.webp",
    tl_battery: "assets/7a308a8d9c95.webp",
    tl_bear_king: "assets/18a523acdb38.webp",
    tl_blood_moon: "assets/9b4fb8c41eef.webp",
    tl_communion: "assets/9a2ee211cae3.webp",
    tl_duellist: "assets/34bfbbb57af5.webp",
    tl_endless_hunt: "assets/299dd5d4b28a.webp",
    tl_every_arm: "assets/da4934740ddf.webp",
    tl_faraday: "assets/989a8713d632.webp",
    tl_feral_spring: "assets/3b89af4e3200.webp",
    tl_forsaken_banner: "assets/f91e3ec6d43e.webp",
    tl_grave_oath: "assets/552c1337aa05.webp",
    tl_hall_heads: "assets/0fd4c6a0ea6a.webp",
    tl_holds: "assets/42d5819e09de.webp",
    tl_horn: "assets/ebcfe2aa3450.webp",
    tl_hundredth: "assets/cda48c844689.webp",
    tl_iron_oath: "assets/5b9c98c13c46.webp",
    tl_last_bell: "assets/39ec55430b0d.webp",
    tl_long_muster: "assets/2201f5ce4b40.webp",
    tl_ober: "assets/900b05ac5441.webp",
    tl_old_sow: "assets/e97420ed28fc.webp",
    tl_ossuary: "assets/8ac1fd842218.webp",
    tl_plague_pit: "assets/3ef7733fdbf9.webp",
    tl_refuses: "assets/ca94118c6e40.webp",
    tl_sermon: "assets/cdc45f00433b.webp",
    tl_unpaid: "assets/2e365b023410.webp",
    tl_wings: "assets/e0cf05f4e209.webp",
    ts_helion_final: "assets/71c7b9c38499.webp",
    ts_toll_years: "assets/f620f53a4630.webp",
  };
  if (typeof CARD_ART !== "undefined") Object.assign(CARD_ART, ART);
})();
/* ── end ts-tolls ── */
