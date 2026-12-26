/* Tales of Tsaragor — js/game/80-fire-talk.js
   Real conversations by the fire (2026-12-18). Part 80, loads after 79-run-arcs.js.

   Before: a pair without a written story got a stock opening, one stock line from each, a stock close.
   Now every elite has their own line *to* someone from each company, and their own *answer* to each
   company, both using the other's name. A pair is: A speaks to B, B answers A, your captain has a word
   for them, the Keeper closes. Pairs with a written story (18-elite-stories) keep it.
   The inn arrival is no longer a caption that fades: one of your elites talks with your captain.
   "~" at the start of a line means the Keeper describes it (beasts and the silent don't talk). */
(function () {
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const CO_OF = { brakkus: 0 };
  // company of an elite id (18's ids: garran, rhett, …)
  const coOf = (eid) => {
    if (eid in CO_OF) return CO_OF[eid];
    const card = TS_DATA.elites?.[eid]?.card || { mara: "mara_vesk", isel: "isel_ash", torren: "torren_grey", nara: "nara_fen" }[eid];
    return window.tsEliteStyles?.[card]?.co ?? 0;
  };
  //                 to Wings,  to Plague,  to Forsaken,  to Beasts          answer Wings, Plague, Forsaken, Beasts
  const T = {
    garran: {
      to: ["You've the look of a man who's paid a toll, {b}. Or collected one.", "Twenty years I turned your sort back at the chain, {b}. Smelled you coming.", "{b}. You stand like someone who's been told no at a gate.", "Keep that animal off my boots, {b}. I've one ear left. I'd like to keep it."],
      re: ["Fair's fair, {b}. I'll pay my share. I always did.", "I let a cart of your lot through once, {b}. Wish I hadn't. Wish I knew why.", "The road was never kind to anyone, {b}. I just charged for it.", "…Fine. It can sit there. Not on the ear side."],
    },
    maela: {
      to: ["Ha! A Wings man. You lot always step in my snares in tidy rows, {b}.", "You priests are easy to catch, {b}. You never look down. Always up.", "{b}! We're the same, you and me. Nobody'd hire either of us twice. Ha!", "Your beasts keep chewing my wire, {b}. I'm charging you per yard."],
      re: ["Discipline, ha! I'll string a wire across your parade one day, {b}.", "Bless me then, {b}. Watch your ankles after.", "Forsaken together. Ha! Drink to that, {b}.", "Fine. They can have the wire. Not the rabbits."],
    },
    orric: {
      to: ["Braz keeps your gates too, {b}. Knock twice before you leave them.", "The gates of your abbey are rotten, {b}. Braz told me. He doesn't like them.", "Every one of us came through a gate we shouldn't have, {b}.", "Beasts don't need gates, {b}. Braz finds that difficult."],
      re: ["Then hold the gate with me, {b}. Iron hand, your shield.", "Braz doesn't hear your god, {b}. That's a kindness to both of them.", "Aye. Knock twice, {b}. For the ones who didn't get through.", "The beast may pass, {b}. Braz allows it. Only once."],
    },
    rusk: {
      to: ["You on the paybook, {b}? I am. Crossed out. Can't read it, mind.", "You priests can read, {b}. Read me this. Go on. Is that my name?", "Nobody pays us, {b}. That's what makes us honest.", "Does your beast get paid, {b}? More than me, I'd bet."],
      re: ["Owed, {b}. That's what we all are. Owed.", "I don't want your prayer, {b}. I want my wages.", "Unpaid and unhung, {b}. Best I've done in years.", "Better company than most sergeants, {b}'s beast."],
    },
    hessa: {
      to: ["Grey says you snore, {b}. Grey's never wrong.", "Black won't land near you, {b}. Black's careful about smoke.", "My crows like you, {b}. They like anything that's nearly dead.", "Hello, {b}. My crows say hello too. Rudely."],
      re: ["…Grey says that's fair. I'll go with Grey.", "Grey says you smell of the abbey, {b}. Black wants to leave.", "Crows don't judge, {b}. Crows just wait.", "Black likes your beast, {b}. Black has terrible taste."],
    },
    bram: {
      to: ["I deserted from a company just like yours, {b}. Lovely people. Couldn't stay.", "Is your god hiring, {b}? I'd join. For a week or so.", "Nice to sit with somebody else who left, {b}. Door's there, by the way.", "That beast has more loyalty than I've ever had, {b}. Shame, really."],
      re: ["I'll stay, {b}. For now. That's the most anyone gets.", "I've run from better sermons, {b}.", "Takes one to know one, {b}. Pass the bottle.", "If he runs, I run, {b}. Fair?"],
    },
    ysolda: {
      to: ["You owe the stores a spoon, {b}. Don't argue. I counted.", "Your lot ate the last of the salt, {b}. Holy salt, you said. Still salt.", "Sit up straight, {b}. You'll ruin the bench. We've only got two.", "Your animal ate a sack of oats, {b}. I've written it down."],
      re: ["Fine. One spoon, {b}. One.", "Pray for supplies, then, {b}. Something has to.", "I'll count you twice, {b}. Just in case you vanish.", "Put it on the beast's account, {b}."],
    },
    corven: {
      to: ["You'd have made a good marshal, {b}. You don't sleep either.", "Your god forgives deserters, {b}. Mine doesn't. I'm mine.", "Forsaken. Deserters, most of you, {b}. I've the rope for it.", "Beasts don't desert, {b}. They're better soldiers than people."],
      re: ["Discipline, {b}. Without it we're a crowd with knives.", "Forgive what you like, {b}. I'll hang what I have to.", "Not tonight, {b}. Tonight I'm off duty. Mostly.", "Agreed, {b}. I'd give your wolf a commission."],
    },
    sereth: {
      to: ["Confess something to me, {b}. Something small. To warm up.", "We confess the same way, {b}. Smoke first, words later.", "Forsaken, {b}. That's half a confession already. Lean in.", "Your beast has nothing to confess, {b}. I envy it."],
      re: ["Lean in, {b}. I'll keep it. I keep everything.", "Brother {b}. We smell the same.", "I'll hear you, {b}. I always hear. That's the trouble.", "It looked at me, {b}. Like it knew. They always know."],
    },
    dorran: {
      to: ["Shield up, {b}. Even here. Especially here.", "You kneel too much, {b}. Kneeling's sitting with ambition.", "You don't sit either, {b}. I noticed.", "It's lying down, {b}. Brave beast. Brave or stupid."],
      re: ["I'll stand watch, {b}. You sleep.", "I won't kneel, {b}. I'll stand while you do.", "Standing, {b}. Always standing.", "Fine. It can sleep on my side. I'm not using it."],
    },
    kestrel: {
      to: ["Ha— don't smoke near me, {b}. I mean it. I'm carrying.", "Sister— Brother— {b}. Is that incense? Put it OUT. Please.", "Hold this, {b}. No, steady. Steady! Ha. Ha.", "Your beast sniffed my fuses, {b}. He's very lucky. We all are."],
      re: ["Ha. Ha. Yes. Good. Right, {b}.", "I tried praying once, {b}, after Graincross. Nobody answered. Ha.", "You're not scared of me, {b}? Most people are. Sensible people.", "Good beast. Good. Nice beast. Away from the barrel."],
    },
    mirelle: {
      to: ["Would you fly a colour, {b}, if I gave you one? It's empty, but it's ours.", "You've a banner, {b}. A red one. Mine's nothing. Same weight.", "No colours, {b}? Then we're the same company. The one with no flag.", "{b}, your beasts walk like a regiment. Better than most."],
      re: ["I'll carry it beside yours, {b}.", "Red's a colour, {b}. I'll give it that.", "Nobody follows our banner, {b}. So nobody gets lost.", "I'd follow that beast into a charge, {b}. Honestly."],
    },
    varric: {
      to: ["~Rimefang watches {b} from across the fire, ears flat. Then he looks away. That's an insult. Or a compliment.", "~Rimefang shows {b} his teeth. Not a snarl. A count. He's checking how many you'd need.", "~Rimefang lies down a body's length from {b}. Exactly a body's length. Nara says that's respect.", "~Rimefang presses his scarred muzzle into {b}'s beast's neck and huffs. Pack."],
      re: ["~Rimefang's tail thumps once in the dust. Once. For {b}.", "~Rimefang growls at {b}'s incense until it's put out.", "~Rimefang shifts closer to {b}. Doesn't look at them. Doesn't need to.", "~Rimefang and {b}'s beast don't fight. That's how you know."],
    },
    tamsin: {
      to: ["Your company's books are a mess, {b}. I looked. Don't ask how.", "Tithes, {b}. You owe the abbey six years of tithes. I could make that go away.", "You've no ledger at all, {b}. Must be restful.", "How much does a beast cost to feed, {b}? Per day. I need it for the books."],
      re: ["Put it in writing, {b}. Everything goes in writing.", "I don't pray, {b}. I reconcile.", "Off the books, {b}. Just this once.", "Fine. I'll carry the beast's costs, {b}. Under 'miscellaneous'."],
    },
    halvek: {
      to: ["~Grond sniffs {b}'s pack for apples. Finds one. Eats it, very politely.", "~Grond sneezes at {b}'s incense. Twice. Then lies on the far side of the fire.", "~Grond leans against {b} like a warm wall. {b} doesn't move. Wise.", "~Grond rumbles at {b}'s beast. A low, slow sound. Abram says it means 'little one'."],
      re: ["~Grond yawns at {b}. All the teeth. Then puts his head on his paws.", "~Grond licks {b}'s hand once. Tastes it. Decides not to do it again.", "~Grond rolls onto his back next to {b}. Old spearheads catch the firelight.", "~Grond lets {b}'s beast sleep in the curl of his arm."],
    },
    edris: {
      to: ["Your formation was wrong today, {b}. Let me draw it. In the dirt. Like this.", "Is it true your god allows flanking, {b}? Interesting. Wrong, but interesting.", "You fight alone, {b}. That's not a formation. That's a funeral.", "Beasts in the line, {b}? Unorthodox. Continue."],
      re: ["Wrong, {b}. But I'll allow it tonight.", "Doctrine is prayer with numbers, {b}.", "Fine. A line of one, {b}. I'll note it.", "I've revised the chapter, {b}. Beasts go on the flank."],
    },
    veska: {
      to: ["You've a bounty on you, {b}. Small one. Don't worry, I'm off tonight.", "Your abbey has a bell, {b}. Like mine. Does it ring?", "There's a price on your head, {b}. Somebody undervalues you.", "Good tracker, your beast, {b}. Better than half the hunters I know."],
      re: ["The bell doesn't ring for you, {b}. Lucky.", "It moved when you spoke, {b}. The clapper. Say that again.", "I'd hunt you, {b}. I'd lose. Possibly.", "It hunts like I do, {b}. Quiet."],
    },
    motherwax: {
      to: ["Shh. One candle for you, {b}. You looked like you needed it.", "Shh. You light candles too, {b}. Yours are redder.", "Shh, {b}. I've a candle with your name on it. Not yet. Not yet.", "Shh. The beast is afraid of fire, {b}. Not of mine."],
      re: ["Shh, {b}. Rest.", "Shh. Your god likes my wax, {b}. Better than yours.", "Shh. I lit one for you last night, {b}. It's still burning.", "Shh. There. It's asleep, {b}."],
    },
    othren: {
      to: ["Your stitches are a disgrace, {b}. Hold still.", "Brother {b}. Still using the abbey's catgut? We should talk.", "{b}, your scars are beautiful. Whoever did them is dreadful.", "I stitched a bear once, {b}. He forgave me. Did yours?"],
      re: ["Gentle hands, {b}. I promise.", "We were taught by the same knife, {b}.", "I'll mend it, {b}. You won't thank me.", "Hold its head, {b}. I'll do the rest."],
    },
    sistervale: {
      to: ["~Sister Vale sings to {b}. No sound. {b} stops fidgeting for the first time all day.", "~Sister Vale and {b} share a hymn. Only one of them makes a sound. It's not her.", "~Sister Vale lays a hand on {b}'s shield arm. The ache in it goes out like a candle.", "~Sister Vale sings to {b}'s beast. It lies down mid-step."],
      re: ["~Sister Vale's lips move. Nobody hears it. {b} smiles anyway.", "~Sister Vale looks at {b} a long time. Then sings the next verse slower.", "~Sister Vale folds {b}'s hands together, gently, and leaves them that way.", "~Sister Vale hums at {b}'s beast. You don't hear it. The beast does."],
    },
    pale: {
      to: ["A question for you, {b}. Courteously. Who did you leave behind?", "Brother {b}. I've your file. Shall I read it? Courteously.", "{b}, what did you do to be Forsaken? No, don't say. I'll guess.", "Does your beast confess, {b}? I'd like to try."],
      re: ["Thank you, {b}. That's an honest answer. Rare.", "We'll speak of the abbey later, {b}. Privately.", "Noted, {b}. Courteously.", "It answered, {b}. With its teeth. I accept that."],
    },
    rhett: {
      to: ["Lovely to meet you, {b}! I'm dead. Don't let it put you off.", "You lot keep the dead in the cellar, {b}. I used to live in one. Cosy.", "Forsaken! Same here. Even Talora said no to me, {b}.", "Does your beast eat the dead, {b}? Asking for myself."],
      re: ["Ha! You're all right, {b}. For the living.", "Don't pray over me, {b}. It itches.", "We're the ones nobody kept, {b}. Cheers.", "It sniffed me and backed away, {b}. Fair. I smell of fish."],
    },
    alwen: {
      to: ["You've the look of a man who'd pay for a saint's knuckle, {b}. Cheap today.", "You'd know a real relic, {b}. Wouldn't you? Hold this. Is it real?", "For you, {b}, a fragment of Saint Morrow's shin. Half price. You look unlucky.", "I've a tooth that might be your beast's grandmother's, {b}. Interested?"],
      re: ["For you, {b}, free. This once.", "Genuine, {b}. On my smile.", "Everyone needs a saint, {b}. Even the forsaken.", "No? Fair. It'd only eat it, {b}."],
    },
    penitent: {
      to: ["Do you know my name, {b}? Any of the three? Please say.", "Brother {b}. The book has three for me. How many does it have for you?", "We're both unnamed, {b}. Somebody crossed us out.", "Your beast has a name, {b}. That's more than I've got."],
      re: ["Thank you, {b}. I'll keep it. Whatever it was.", "Bless you, {b}. Whatever your name means.", "Yes. Forsaken, {b}. That's a name, at least.", "It knows me, {b}. Better than I do."],
    },
    mara: {
      to: ["Did your captain look back for the wounded, {b}? Mine didn't. That's why I'm here.", "You heal, {b}? Then I'll stand next to you. Always.", "You're wounded, {b}. You always are. Sit. Let me look.", "You feed your beasts first, {b}. Good. That's the right order."],
      re: ["The wounded first, {b}. Then us.", "I'll carry your banner, {b}, if you carry them.", "You kept faith, {b}. I saw.", "I'd carry that beast off a field, {b}."],
    },
    isel: {
      to: ["I'll sing your name tonight, {b}. Living or not. Do you want the happy verse?", "Your hymn's the old one, {b}. The Ash Choir sang it backwards.", "What's your name, {b}? Your whole name. I need it for the song.", "Your beast has a name, {b}? Then it goes in the song too."],
      re: ["That's in the song now, {b}.", "Sing it with me, {b}. Low parts.", "You'll be in the happy verse, {b}. I'll make sure.", "There. Its name. Sung, {b}."],
    },
    torren: {
      to: ["Back to the wall, {b}. Good habit.", "{b}. You face the door too.", "Last of something, {b}?", "Good dog, {b}. Or wolf. Good."],
      re: ["Mm. Aye, {b}.", "I'll watch, {b}. You pray.", "Same, {b}. Same.", "…Good dog."],
    },
    nara: {
      to: ["Hungry, {b}? Here. Half. I eat after the beasts anyway.", "You smell of the abbey, {b}. The wolves don't like it. I don't mind.", "Share the meat, {b}? Nobody shares with the Forsaken. I do.", "Sister {b}. How's your pack? Mine's well. Mostly."],
      re: ["Eat first, {b}. I'll eat after.", "The wolves will get used to you, {b}. So will I.", "Pack, {b}. That's all I mean by it.", "The pack's yours too tonight, {b}."],
    },
    brakkus: {
      to: ["I carried water for a company like yours, {b}. The night it burned.", "The runes don't like your incense, {b}. Sorry. Neither do I.", "You fight like Skrall used to, {b}. Before. Don't take that wrong.", "Can I feed your beast, {b}? I'm good with them. Usually."],
      re: ["I remember, {b}. I wish I didn't.", "Say a prayer for Skrall, {b}. He needs it.", "We were all water boys once, {b}.", "Good beast. Good. My axe likes it too."],
    },
  };
  /* your captain has a word for an elite from each company (Wings, Plague, Forsaken, Beasts) */
  const CAPT = {
    "0.0": ["You're Wings, {e}. Household. That means I'll come back for you.", "You smell of the abbey, {e}. Keep it off my people.", "Forsaken or not, {e}, you're on my roll. That's a promise.", "Your beast eats with the household, {e}. My father would've hated that. Good."],
    "0.1": ["Signed you myself, didn't I, {e}? Two silver. Bargain.", "Plague lot, {e}. You don't pay well, but you pay.", "Nobody'd sign you, {e}. I would. Did.", "{e}! I'd sign the beast too, if it held a spear."],
    "0.2": ["Stand up straight, {e}. You're Wings.", "Priest, {e}. Fine. Pray in formation.", "You fight alone, {e}. I'll drill that out of you.", "Beasts, {e}. Can't drill them. Can respect them."],
    "1.0": ["Your blood's thin, {e}. Wings blood. Still blood.", "Sister {e}. The Crimson One sees you.", "Forsaken, {e}. The Crimson One forsakes nobody. Except the bloodless.", "Even beasts bleed, {e}. That's prayer enough."],
    "1.1": ["Will you remember me, {e}? After? Someone should.", "Brother {e}. Make it count, when it comes.", "You've died a few times, {e}. Teach me.", "The beast doesn't fear dying, {e}. I'm learning from it."],
    "1.2": ["Wings, {e}. Rot takes order too. Eventually.", "{e}, our rot is holy. Remember it when it hurts.", "Forsaken, {e}. Rot doesn't forsake anyone. It's very fair.", "Beasts rot faster, {e}. That's not a sermon. That's a warning."],
    "2.0": ["Wings, {e}? In the paybook you go. Different column.", "Plague, {e}. Paid in blood. Not my currency.", "Forsaken, {e}. That's my regiment's column. Welcome.", "Beasts don't go in the paybook, {e}. They earn their keep."],
    "2.1": ["You fight in rows, {e}. I fight alone. We'll see who's standing.", "Your god is loud, {e}. Mine is silence.", "Alone, {e}. Like me. Good.", "Your beast and I understand each other, {e}. Neither of us talks."],
    "2.2": ["Have a drink, {e}. Wings drink well. Paid for, too.", "Priest, {e}. Bless the bottle.", "Can't die either, {e}? No? Pity. Drink anyway.", "The beast drinks better than me, {e}. Less, though."],
    "3.0": ["Wings, {e}? Stay off the wolves' meat.", "Plague smell scares the pack, {e}. Wash.", "You'd make a good wolf, {e}. You're half there.", "Pack, {e}. Always."],
    "3.1": ["Let me see that cut, {e}. Wings or not.", "You heal with blood, {e}. I heal with thread. Both work.", "Old wounds, {e}. I'll look at them. All of them.", "Grond likes you, {e}. That's the only reference I need."],
    "3.2": ["The water's heard of the Wings, {e}. It's not impressed.", "Your blood's in the water, {e}. Upstream. I can taste it.", "The river forgave you, {e}. I asked.", "The water says your beast is kin, {e}."],
  };
  const CLOSE = [
    "By morning nobody remembers what was said. Everybody remembers that it was.",
    "The fire goes out on its own. Somebody covers them both with a cloak.",
    "Somewhere around midnight, one of them laughs. Doesn't happen often, on this road.",
    "I put another log on. Didn't charge them for it. Don't tell anyone.",
    "They talk until the bottle's empty. Then they talk a bit more, out of habit.",
    "Two cups on the table in the morning. Both washed. That's new.",
    "Nobody fights. On this road, that's a friendship.",
  ];

  // "Garran Vale" is Garran at the fire, but "Sister Vale" or "The Last Penitent" keep the whole name
  const short = (n) => (/^(The|Sister|Mother|Old|Father) /.test(n) ? String(n).split(",")[0] : String(n).split(/[ ,]/)[0]);
  const fill = (t, b) => t.replace(/\{b\}/g, b).replace(/\{e\}/g, b);
  function line(eid, text, nmOf) {
    if (text.startsWith("~")) return ["narrator", text.slice(1)];
    return ["elite:" + eid, text];
  }
  const capKey = () => (R ? R.company + "." + R.captain : "");

  /* ── around the fire: pairs without a written story ── */
  const priorSit = window.tsFireSit;
  window.tsFireSit = function (a, b) {
    const arc = (TS_DATA.eliteArcs || window.TS_ELITE_LINKS || []).some?.((A) => (A.a === a && A.b === b) || (A.a === b && A.b === a));
    if (arc || !T[a] || !T[b] || !R?.active || R.active.tsFire) return priorSit.apply(this, arguments);
    // let the engine mark the fire as used and log it, then replace its talk with ours
    const sayWas = window.tsStorySay;
    let captured = null;
    window.tsStorySay = (q, then) => { captured = [q, then]; };
    try { priorSit.apply(this, arguments); } finally { window.tsStorySay = sayWas; }
    if (!captured) return;
    const [q0, then] = captured;
    const nmA = (window.tsStorySpeakers["elite:" + a] || {}).name || a, nmB = (window.tsStorySpeakers["elite:" + b] || {}).name || b;
    const q = [q0[0]]; // the engine's opening frame (bond / rival / peace / none)
    q.push(line(a, fill(T[a].to[coOf(b)], short(nmB))));
    q.push(line(b, fill(T[b].re[coOf(a)], short(nmA))));
    const cap = CAPT[capKey()];
    // your captain speaks to one of them, never twice to the same person at this inn
    const told = (R.active.tsCapTold ||= []);
    const who = [a, b].filter((x) => !told.includes(x)).sort(() => Math.random() - 0.5)[0];
    if (cap && who) { told.push(who); q.push(["captain", fill(cap[coOf(who)], short(who === a ? nmA : nmB))]); }
    q.push(["narrator", rnd(CLOSE)]);
    (window.tsStorySay || sayWas)(q, then);
  };

  /* ── the inn: one of your elites and your captain, instead of a caption ── */
  const priorEliteSay = window.tsEliteSay;
  window.tsEliteSay = function (text, eid) {
    const cap = CAPT[capKey()];
    if (!cap || !eid || window.__autoKeep || R?.active?.type !== "camp" || R.active.tsCapTalk) return priorEliteSay?.apply(this, arguments);
    R.active.tsCapTalk = true;
    (R.active.tsCapTold ||= []).push(eid);
    const nm = short((window.tsStorySpeakers["elite:" + eid] || {}).name || eid);
    const first = text.startsWith("~") ? ["narrator", text.slice(1)] : ["elite:" + eid, text];
    const go = () => say([first, ["captain", fill(cap[coOf(eid)], nm)]]);
    window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(go) : go();
  };

  window.tsFireTalk = { T, CAPT };
})();
/* ── end ts-fire-talk ── */
