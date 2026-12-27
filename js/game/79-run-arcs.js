/* Tales of Tsaragor — js/game/79-run-arcs.js
   Every elite gets a little story through one run (2026-12-18). Part 79, loads after 78-stop-voices.js.

   Three beats per elite per run, told in the dialogue box, with your captain answering in their own voice:
     I   after the first battle they fight in and win,
     II  after a later elite or boss fight you win,
     III after a boss you beat in a later act than II (the end of their run-arc).
   If they fall in battle before their arc is done, they get one line about it, and your captain answers.
   One beat per battle at most. The Keeper sometimes adds his own line. */
(function () {
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});

  /* your captain answers in their own voice. moods: warm, grim, laugh, wary */
  const CAP = {
    "0.0": { warm: ["The Wings look after their own. That's the whole of it.", "My father would've liked you. He liked very few people."], grim: ["Write it in the house book. Everything goes in the house book.", "A Murrow doesn't forget. That's a curse, mostly."], laugh: ["Don't tell my steward. He'll want it in writing.", "I'll pretend I didn't hear that. Household rules."], wary: ["Keep an eye on that. Quietly. Like family does.", "Families have secrets. Companies have more."] },
    "0.1": { warm: ["Two silver well spent, that one. Three, even.", "Bless. I'd sign you twice if the paper let me."], grim: ["Nobody signs up to be buried, love. They do it anyway.", "I've stopped counting the ones I signed who didn't come back. That's a lie. I count."], laugh: ["Ha! Hold on to that one. Good for morale.", "You're wasted on a spear. You should be on a stage."], wary: ["I've seen that look in a recruit before. Usually the night before he runs.", "Watch your purse around that one. I would."] },
    "0.2": { warm: ["Good. Ranks hold because of people like that.", "That's a soldier. Rare thing, these days."], grim: ["The war ended. The drill didn't. It never does.", "Mark it. We learn, or we lose again."], laugh: ["Again. From the top. Joking. Mostly.", "If you'd drilled that, it'd be a manoeuvre."], wary: ["Discipline. Whatever that was, I want it on a leash.", "Eyes front. All of you. Especially that one."] },
    "1.0": { warm: ["The Crimson One hears that. I'm sure of it.", "Blood remembers kindness. So do I."], grim: ["Every hymn ends. Ours too. Sing anyway.", "It's paid. That's the only word that matters on this road."], laugh: ["Even the plague laughs sometimes. Mostly at us.", "Don't make me laugh, I'll open my stitches."], wary: ["Something in that tastes wrong. Like silver gone off.", "Pray quietly around that one."] },
    "1.1": { warm: ["Whatever happens, that meant something. Remember it.", "Thank you. I don't say it enough. I don't have long enough to."], grim: ["Then let it count. That's all I ask of anyone.", "A death is owed. Whose is the only question."], laugh: ["I'll laugh about it when I'm dead. Should be soon.", "Ha. God help me, that's funny."], wary: ["I'd watch who's holding the knife at the end of that story.", "There's a name in the book next to yours. I'd ask whose."] },
    "1.2": { warm: ["Rot and endings, friend. And now and then, this.", "That's the sermon I'd have given, if I ever stopped talking."], grim: ["Everything rots. That's not the sad part. The sad part is it's slow.", "Endings don't wait for permission. Neither should we."], laugh: ["You've made the preacher speechless. Mark the date.", "Hah! Rot has a sense of humour after all."], wary: ["I smell an ending in that. Not ours yet. Not yet.", "Words like that stick in the teeth. Spit them out."] },
    "2.0": { warm: ["In the paybook. Paid in full.", "My regiment would've stood next to you. Good company."], grim: ["Another line in the book. The ink's thicker every year.", "The book doesn't care. I do. That's my job."], laugh: ["I'll put that in the margin. The margin's for jokes.", "Ha. Not in the paybook, that one."], wary: ["I'll leave a page open for that. Just in case.", "Hm. Debts like that come due."] },
    "2.1": { warm: ["In Basharra we'd share bread for that.", "You fight alone too. I see it. Good."], grim: ["Alone is how we're born. Alone is how we leave.", "I've buried better men in worse sand."], laugh: ["I almost smiled. Don't tell anyone.", "My master would have beaten us both for that. Worth it."], wary: ["Keep your back to something solid around that one.", "A blade that talks that much has a crack in it."] },
    "2.2": { warm: ["Have a drink. I'll have two. One's for you.", "Can't die, me. Glad you can't either, today."], grim: ["Drink. It doesn't help. Drink anyway.", "I've seen this end forty ways. None of them good."], laugh: ["Ha! I'd die laughing, if I could.", "Pour me another and say that again."], wary: ["Funny, that. Funny like a knife in the boot.", "I've woken up next to worse ideas. Not many."] },
    "3.0": { warm: ["The Matriarch would've let you scratch her ears. High praise.", "Good. Pack's stronger with you in it."], grim: ["Even the strongest pack loses one in winter.", "Feed the beasts first. Then we grieve."], laugh: ["Even the wolves laughed at that. I saw it.", "Ha! You sound like my old hound. Before he ate the cat."], wary: ["The dogs went quiet. They don't do that for nothing.", "Hackles up. Mine too."] },
    "3.1": { warm: ["I'll see to that wound, and the other one too. The one inside.", "Good. Grond liked that. I could tell."], grim: ["Some things don't heal. You learn to carry them.", "I've stitched worse. I've buried better."], laugh: ["Ha! Grond snorted. That means he agrees.", "You'll make an old man split his sides."], wary: ["Careful. Old wounds open when you're not looking.", "That limp in your voice. I'll look at it later."] },
    "3.2": { warm: ["The water says your name kindly. Not often it does.", "Good. The river's pleased. So am I."], grim: ["The water's been quiet. That's when it's worst.", "Running water forgets everything. We don't."], laugh: ["The stream's laughing. Listen. Hear it?", "Ha. Even the antlers itch at that."], wary: ["The water says turn back. It always says that. It's right more than I'd like.", "Something under the surface. Don't step there."] },
  };

  /* each elite: I, II, III ([mood, lines]), and a line if they fall before the end */
  const ARC = {
    garran_vale: {
      I: ["wary", [["me", "Twenty years at one toll. First time I've been the one on the road. Feels backwards."], ["narrator", "He keeps touching the side of his head where the ear was. Habit."]]],
      II: ["grim", [["me", "They had their wounded on carts behind them. I counted before I knew I was counting. Mara was right to take the ear. She should've taken the hand that writes."], ["me", "Twenty years I told myself I was being fair."]]],
      III: ["warm", [["me", "I went back for the wounded today. Ours. Nobody asked me to, and I didn't write down how many."], ["me", "Might go back to my toll after this. Might charge less."]]],
      fell: "Tell the next tollman… nothing. Let him earn it.",
    },
    ts_elite_maela: {
      I: ["laugh", [["me", "Ha! You see him step in my snare? Face first! I'll be laughing at that one in my grave."], ["narrator", "You hear Maela before you see her. That's the trick. While you're looking at her, the wire's already round your ankle."]]],
      II: ["wary", [["me", "Somebody's been laying my wire on this road. My knots. I taught exactly three people those knots. Two are dead."], ["me", "I'm going to find the third. And I'm going to stop laughing for that one."]]],
      III: ["grim", [["me", "Found her. Jessa. I taught her that knot when she was twelve, and she's been laying it for the Gold, for silver a yard."], ["me", "I cut her loose. Didn't laugh. First time I didn't laugh in a fight. Don't get used to it."]]],
      fell: "Ha… caught in my own… no. That's not funny. Is it?",
    },
    ts_elite_orric: {
      I: ["warm", [["me", "Braz keeps the gates. I keep the ones Braz forgets. That one's closed now."], ["narrator", "He knocks twice on every door he walks through. Iron knuckles. You can hear him coming a road away."]]],
      II: ["wary", [["me", "The hand. It's cold today. It goes cold when a gate's been opened that shouldn't be."], ["me", "Something behind us is open. Braz knows what."]]],
      III: ["grim", [["me", "I found the gate. The river one. Anders's gate. It's been open for years, inside him."], ["me", "Some gates you don't close. You stand in them."]]],
      fell: "Knock twice for me. At the next door. Braz will know.",
    },
    ts_elite_rusk: {
      I: ["laugh", [["me", "Roll says I'm owed. Can't read the roll. Don't need to. I know what owed feels like."], ["narrator", "He keeps the levy roll in his shirt. Against his heart, he says. Against the knife-cut, I say."]]],
      II: ["grim", [["me", "Had a boy read me the roll tonight, all of it. Forty names, and my X underneath. And underneath the X, small, in somebody else's hand, there's me."], ["me", "I always said I sold forty men. I sold forty-one. I was the only one who didn't know it."]]],
      III: ["warm", [["me", "Took it off the paymaster's corpse. The buyers' own book. My forty, and two hundred more from other men's levies."], ["me", "I'll go through it with my finger until I know every name. Then I'll go and find them. We're all owed."]]],
      fell: "Forty-one… put me down with the forty.",
    },
    ts_elite_hessa: {
      I: ["warm", [["me", "Black says six of them. Grey says seven. Grey's always right. Black is always braver."], ["narrator", "She talks to her crows like they're old aunts. They answer like old aunts, too. Rudely."]]],
      II: ["wary", [["me", "Grey didn't come back today. She always comes back. Black keeps looking north."], ["me", "Something on the road eats crows."]]],
      III: ["warm", [["me", "Grey came back. Missing a toe, carrying a ring. Took it off whatever ate the others."], ["me", "Told you. Grey's always right."]]],
      fell: "Black… go home. Tell Grey… she was right.",
    },
    ts_elite_bram: {
      I: ["laugh", [["me", "Lovely fight. Did you see where I stood? Right by the exit. Professional habit."], ["narrator", "Bram Redknife has deserted four armies. He says the fifth will be different. He says it every time."]]],
      II: ["wary", [["me", "My old sergeant was in that fight. On their side. He saw me. He didn't say anything."], ["me", "That's worse. You know that's worse."]]],
      III: ["warm", [["me", "I didn't run. Did you notice? Exit was right there. Wide open."], ["me", "Don't make a thing of it. I'll make it awkward."]]],
      fell: "Nearest the door… and I still… ha. Typical.",
    },
    ts_elite_ysolda: {
      I: ["laugh", [["me", "Forty-one spoons. We started with forty-four. Somebody in this company is eating with three spoons at once."], ["narrator", "He counts the dead the same way. Out loud. It's oddly comforting."]]],
      II: ["grim", [["me", "Counted again. We're down two people and up one spoon. I hate it when the numbers are wrong that way round."]]],
      III: ["warm", [["me", "Final count. Spoons: forty-four. Found them in Bram's coat. Company: alive, mostly."], ["me", "Balanced. I can sleep."]]],
      fell: "Count me… once. Don't count me twice.",
    },
    ts_elite_corven: {
      I: ["grim", [["me", "Good discipline today. Nobody ran. If they'd run, I'd have hanged them. I'd have slept fine."], ["narrator", "Corven Pike sleeps like a child. That's the most frightening thing about him."]]],
      II: ["wary", [["me", "One of ours ran. For a moment. Then came back."], ["me", "The rule says hang him. I didn't. I can't stop thinking about why."]]],
      III: ["warm", [["me", "Didn't sleep last night. First time in years. Lay there thinking about every knot I ever tied."], ["me", "I think that's called a conscience. It's very inconvenient."]]],
      fell: "Steady… nobody runs… good. Good.",
    },
    sereth_cinder: {
      I: ["wary", [["me", "That one confessed as he died. Quietly. I hear them all, you know. Lean in, I'll tell you."], ["narrator", "Nobody leans in. Except Rhett. Rhett will listen to anything."]]],
      II: ["grim", [["me", "Today a dying man confessed to me. My name was in it. Things I did. Things I'd forgotten I did."], ["me", "Smoke doesn't forget. It just hangs about."]]],
      III: ["warm", [["me", "I confessed. To the fire. Out loud. Nobody leaned in. That was the point."], ["me", "Smells less of smoke now. You noticed? No? Good."]]],
      fell: "Lean in… I've one more… never mind.",
    },
    ts_elite_dorran: {
      I: ["warm", [["me", "Didn't sit down all fight. Never do."], ["narrator", "Dorran Ashshield has stood through every meal at my inn. Eats standing. Drinks standing. I've wondered about sleeping."]]],
      II: ["grim", [["me", "Nine days we stood at Ashen Pike. On the tenth morning somebody told us it was over, so I sat down to unlace my boots. That's when they came."], ["me", "I don't sit."]]],
      III: ["warm", [["me", "I sat down. Just now. On the boss's chair. Felt the line hold behind me without me holding it."], ["me", "Don't look at me like that. I'll stand again in a minute."]]],
      fell: "Still… standing… mostly…",
    },
    ts_elite_kestrel: {
      I: ["laugh", [["me", "Ha— ha. Did you see the bang? Did you? I didn't mean it that big. I meant it a bit big."], ["narrator", "Kestrel laughs when she's nervous. She laughs a lot."]]],
      II: ["grim", [["me", "The fuse went short today. Last time that happened to me I still had ten fingers."], ["me", "My hands shake now. Don't tell anyone. I'll still do it."]]],
      III: ["warm", [["me", "I lit it with steady hands today. First time since Graincross. I didn't even laugh."], ["me", "Still lost an eyebrow. Can't have everything."]]],
      fell: "Should've… cut it… longer…",
    },
    ts_elite_mirelle: {
      I: ["warm", [["me", "The pole's empty. I know. The company it belonged to is gone. I carry it anyway."], ["narrator", "She plants it next to the fire every night. Nobody hangs their cloak on it. Nobody would dare."]]],
      II: ["grim", [["me", "Saw our colours today. The Marshal flies them over his own tent. He's had them gilded round the edges, as if they'd always been his."]]],
      III: ["warm", [["me", "I dreamt I had them back, and they were too torn to fly. I woke up and you were standing watch, and your own rag was up on my pole."], ["me", "I didn't take it down. It can stay there until I've got mine. If you'll have me carry it."]]],
      fell: "Plant it… somewhere they'll see…",
    },
    ts_elite_varric: {
      I: ["wary", [["narrator", "Rimefang doesn't look at the bodies after a fight. He looks at the trees. He's counting who's watching."], ["narrator", "Nara says he lost half his pack to men with nets. He remembers nets."]]],
      II: ["grim", [["narrator", "There were nets in that fight. Rimefang tore through them before anyone else saw them. Then he sat in the snow and shook."]]],
      III: ["warm", [["narrator", "He brought you a net today. Chewed through. Laid it at your feet like a gift."], ["narrator", "Wolves don't thank people. This is the closest thing."]]],
      fell: "",
    },
    ts_elite_tamsin: {
      I: ["laugh", [["me", "Entered under expenses: one fight. Under income: their boots. We're ahead, technically."], ["narrator", "Ink on his fingers. Blood on his ledger. He never says whose."]]],
      II: ["wary", [["me", "The numbers in my ledger don't add up. Someone's been paying the Gold to lose these fights. From our purse."]]],
      III: ["grim", [["me", "Found the leak. It was me. My old ledger, the one before this company. I wrote the contract that sold half the road."], ["me", "Balanced now. I've a lot to pay back."]]],
      fell: "Close the book… carry the one…",
    },
    ts_elite_halvek: {
      I: ["warm", [["narrator", "Grond lies down after a fight with his back to the company. Abram says that means trust. I say it means he's full."], ["narrator", "Old spearheads still in him. Twelve. He lets nobody count them but Abram."]]],
      II: ["grim", [["narrator", "Spearmen today. Grond went at them like they owed him something. They did. Twelve somethings."]]],
      III: ["warm", [["narrator", "Abram pulled a spearhead out of him tonight. Number eleven. The twelfth sits too deep for him, so he left it, and stayed up with the bear until the shaking stopped."], ["narrator", "Grond slept on his front for the first time in years. Snored like a landslide."]]],
      fell: "",
    },
    ts_elite_edris: {
      I: ["wary", [["me", "Wrong. That formation was wrong. Worked, yes. Still wrong."], ["narrator", "Edris Flint argues doctrine with everyone. He argued with a horse once. Lost."]]],
      II: ["grim", [["me", "The book says you lift your pikes when the papers are in order. I lifted mine three hundred and twelve times. The book was right, and the wagons were full of people."]]],
      III: ["warm", [["me", "Broke formation today. On purpose. Against doctrine. Saved three people."], ["me", "I'm writing a new book. Chapter one: the old book is wrong."]]],
      fell: "That… was not… in the book…",
    },
    veska_thorn: {
      I: ["wary", [["me", "Bell didn't ring. Clapper's tied. I tied it myself, so nothing hears me coming. That's what I tell people."], ["narrator", "A bounty hunter with a silent bell. She polishes it every night like it might go off."]]],
      II: ["grim", [["me", "It moved today. The clapper, in its cord. When we fought near the abbey road. Not a ring. A breath."], ["me", "The bells under Tsáragor are waking. Mine knows its family."]]],
      III: ["warm", [["me", "I loosened the cord tonight, one turn, and let it ring. Once. Every dog in the valley answered, and something under the hill did too."], ["me", "I've tied it again. Not yet. It wants the others with it."]]],
      fell: "Listen… is it… ringing…",
    },
    ts_elite_motherwax: {
      I: ["warm", [["me", "Shh. One candle each. For them. Ours and theirs."], ["narrator", "She lights them after every fight. The company waits. Nobody's ever asked her to stop."]]],
      II: ["grim", [["me", "I'm running out of candles. That's never happened before. Too many tonight."]]],
      III: ["warm", [["me", "I made new ones. From the wax of the old. All of them, in one."], ["me", "Shh. It'll burn a long time."]]],
      fell: "Leave one… lit…",
    },
    ts_elite_othren: {
      I: ["wary", [["me", "Hold still. Gentle hands. Terrible work. You'll keep the leg. Most of it."], ["narrator", "The abbey taught him to stitch flesh to flesh. Not always the same person's."]]],
      II: ["grim", [["me", "Found my stitches today. On an enemy. Work I did at the abbey. On a man I thought I'd saved."]]],
      III: ["warm", [["me", "Cut my own stitches out of him. Sewed him up properly. Plain thread. His own skin."], ["me", "First honest work I've done in years. Felt strange."]]],
      fell: "Don't… let anyone… stitch me…",
    },
    ts_elite_sistervale: {
      I: ["warm", [["narrator", "Sister Vale sings after a fight. No sound. The wounded sleep. The dead, I like to think, do too."], ["narrator", "Her lips moved a long time tonight."]]],
      II: ["grim", [["narrator", "Today the enemy sang back. Same hymn. No sound either. She went white and stopped singing for the rest of the day."]]],
      III: ["warm", [["narrator", "She sang their own hymn back at them tonight, without a sound, and the wounded slept through until morning. Theirs too."], ["narrator", "One of your men swears he heard a word in it, a name. I believe him. I've heard quieter things than her."]]],
      fell: "",
    },
    ts_elite_pale: {
      I: ["wary", [["me", "They answered every question. I was almost disappointed. Almost."], ["narrator", "Bloodless and courteous. He thanks the enemy before he kills them. Every time."]]],
      II: ["grim", [["me", "One of them asked me a question today. Back. In the abbey's voice. \"Who confessed you?\""], ["me", "Nobody. That's the answer. Nobody ever did."]]],
      III: ["warm", [["me", "I asked you a question tonight, and you answered. Honestly. I've decided that counts."], ["me", "Consider me confessed. Thank you. Courteously."]]],
      fell: "Thank you… for the… question…",
    },
    ts_elite_rhett: {
      I: ["laugh", [["me", "Died twice. Got up twice. Lovely day out. Anyone got thread?"], ["narrator", "Rhett Gareth of House Sunderlin. Sixty-four years dead. Still drinking on credit at my bar."]]],
      II: ["wary", [["me", "Something kept a piece of me today. I can feel it. Left side. The bit that liked oranges."], ["me", "Every death takes a little. One day I'll get up and not know why."]]],
      III: ["warm", [["me", "Got it back. The orange bit. Off the boss, of all places. Don't ask how."], ["me", "Talora rejected me. Twice. Third time I'll make it a fair bargain."]]],
      fell: "Back in a minute. Don't drink my ale.",
    },
    ts_elite_alwen: {
      I: ["laugh", [["me", "That finger bone? Saint Oswy. Genuine. Mostly. You'd pay thirty for it in town."], ["narrator", "Clever hands, a saint's smile. She's sold me three relics of the same saint."]]],
      II: ["grim", [["me", "Found one of mine on a dead man today. A fake. He'd prayed to it all the way down."]]],
      III: ["warm", [["me", "Gave the last real one away. Free. To a girl at the roadside who needed it."], ["me", "Don't tell anyone. Ruins the smile."]]],
      fell: "Genuine… this one… is genuine…",
    },
    ts_elite_penitent: {
      I: ["wary", [["me", "Three names in the account book. I answer to none of them. They hit hard, today. Didn't they."], ["narrator", "He kneels after every fight. I think he's hoping someone will call one of the names."]]],
      II: ["grim", [["me", "A man called me \"Father\" today. One of the names. He was dying. I said yes. It seemed kind."]]],
      III: ["warm", [["me", "I woke up with my hands closed round a rope that wasn't there. Left over right, and pull. A knight doesn't know how to do that."], ["me", "There's a ringer in the book. Hask. You may try it on me. Quietly, the first time."]]],
      fell: "Which… name… do they write…",
    },
    mara_vesk: {
      I: ["warm", [["me", "The wounded first. Always. I'll follow a captain who knows that."], ["narrator", "Mara Vesk carried a standard for a captain who left his wounded behind. She threw it in the river."]]],
      II: ["wary", [["me", "Watched you today. You looked back for the fallen. Once. Keep doing that and I stay."]]],
      III: ["warm", [["me", "Found a pole. Not a standard. Just a pole. I'll fly whatever you give me."], ["me", "That's the first time I've said that since the river."]]],
      fell: "Wounded… first… not me. Them.",
    },
    isel_ash: {
      I: ["grim", [["me", "Seven names tonight. Theirs. I sing everyone's. That's the deal I made."], ["narrator", "Isel of the Ash Choir. Last voice standing. The others are in her song."]]],
      II: ["wary", [["me", "Tonight I couldn't remember a name. One of my choir. First time. The song has a hole in it now."]]],
      III: ["warm", [["me", "Remembered it. Linnet. She sang the low parts. Got the song whole again."], ["me", "Put your name in it tonight, too. Don't worry. The happy verse."]]],
      fell: "Sing… mine… the happy verse…",
    },
    torren_grey: {
      I: ["warm", [["me", "Back to the wall. Shield up. Didn't need to talk. Good fight."], ["narrator", "Torren Grey. The last shield of a company nobody remembers. He doesn't help."]]],
      II: ["grim", [["me", "Lost my wall today. Had to fight in the open. First time since the last one."]]],
      III: ["warm", [["me", "Fought with my back to you today. Not a wall. You."], ["me", "Works the same. Better, maybe. Don't make me say it twice."]]],
      fell: "Wall… held…",
    },
    nara_fen: {
      I: ["warm", [["me", "Shared my meat with the young one. He'll follow me now. Most things do, if you feed them first."], ["narrator", "Nara Fen. Wolf-sister. She eats last, after every beast in the company. Sometimes there's nothing left. She doesn't mind."]]],
      II: ["grim", [["me", "One of mine didn't come back today. Little grey. I fed him from my hand when he was a pup."]]],
      III: ["warm", [["me", "The pack howled for him tonight. All of them. Rimefang too."], ["me", "That's a wolf's funeral. Better than most of ours."]]],
      fell: "Feed them… first…",
    },
    ts_brakkus: {
      I: ["warm", [["me", "Rune-axe is warm. It likes a fight. I don't, much. We get on anyway."], ["narrator", "Brakkus. Water boy once, at the burning camp. The runes on his arm came later."]]],
      II: ["grim", [["me", "The runes burned today. Like they did the night Skrall changed. He's close. Or something of his is."]]],
      III: ["warm", [["me", "Faced it. Whatever Skrall left in the runes. Told it no."], ["me", "Still got the axe. Still got me. Fair trade."]]],
      fell: "Tell Skrall… I said no.",
    },
  };

  /* ── who's who ── */
  const capKey = () => (R ? R.company + "." + R.captain : "");
  function speakerFor(card) {
    const key = "arc:" + card;
    if (!SPK[key]) SPK[key] = { name: String(C[card]?.name || card).split(",")[0], img: CARD_ART[card] || "" };
    return key;
  }
  const inDeck = (card) => R && R.deck.some((d) => baseCardId(d) === card);
  function capLine(mood) {
    const c = CAP[capKey()];
    return c && c[mood] ? ["captain", rnd(c[mood])] : null;
  }
  function tell(card, beat) {
    const a = ARC[card];
    if (!a) return;
    const st = (R.tsArc ||= {});
    const me = speakerFor(card);
    let q;
    if (beat === "fell") {
      if (!a.fell) return;
      q = [[me, a.fell], capLine("grim")];
    } else {
      // told once already in an earlier run: the "again" version (79b), and from then on the two take turns
      const nth = story().arcN?.[card]?.[beat] ?? (story().arcs?.[card]?.includes(beat) ? 1 : 0);
      const [mood, lines] = (nth % 2 && window.TS_ARC_AGAIN?.[card]?.[beat]) || a[beat];
      setStory((s) => { s.arcN = s.arcN || {}; (s.arcN[card] = s.arcN[card] || {})[beat] = nth + 1; });
      q = [...lines.map(([w, t]) => [w === "me" ? me : w, t]), capLine(mood)];
    }
    st[card] = { beat, act: R.act };
    R.tsArcToldWin = R.wins || 0; // 87-captain-arcs waits for the next fight (B is already gone after a win)
    save();
    setStory((s) => {
      s.arcs = s.arcs || {};
      const seen = new Set(s.arcs[card] || []);
      seen.add(beat);
      s.arcs[card] = [...seen];
    });
    R.journal?.push(`${String(C[card]?.name || card).split(",")[0]}: ${beat === "fell" ? "fell in battle" : "part " + beat + " of their story"}.`);
    const then = beat === "III" ? () => window.tsArcEnded?.(card) : undefined; // 81-freedom: let them go?
    window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(() => say(q.filter(Boolean), then)) : say(q.filter(Boolean), then);
    window.tsCheckAchievements?.();
  }

  /* ── when ── */
  let deployed = new Set(), fallen = new Set();
  TS_EVENTS.on("battle:start", () => { deployed = new Set(); fallen = new Set(); });
  TS_EVENTS.on("unit:deployed", (e = {}) => {
    const u = e.unit || e;
    const id = u && (u.cardId || u.id);
    if (id) deployed.add(baseCardId(String(id)));
  });
  TS_EVENTS.on("unit:died", ({ unit, side } = {}) => {
    if (side !== "ally" || !unit) return;
    fallen.add(baseCardId(String(unit.cardId || unit.id)));
  });
  const off = () => window.__autoKeep || window.__tsNoArcs || !R || R.over;
  TS_EVENTS.on("battle:won", ({ kind } = {}) => {
    if (off()) return;
    const st = (R.tsArc ||= {});
    const big = kind === "elite" || kind === "boss";
    // 1. somebody fell before their arc was done: they speak first
    for (const card of fallen) {
      if (ARC[card] && st[card] && st[card].beat !== "III" && st[card].beat !== "fell" && ARC[card].fell) return tell(card, "fell");
    }
    const mine = Object.keys(ARC).filter(inDeck);
    // 2. the end of an arc: a boss, in a later act than part II
    if (kind === "boss") {
      const c = mine.find((k) => st[k]?.beat === "II" && R.act > st[k].act) || mine.find((k) => st[k]?.beat === "II" && R.act === 2);
      if (c) return tell(c, "III");
    }
    // 3. the middle: an elite or boss fight after part I, in a later battle
    if (big) {
      const c = mine.find((k) => st[k]?.beat === "I");
      if (c) return tell(c, "II");
    }
    // 4. a beginning: someone who fought in this battle
    const c = mine.find((k) => !st[k] && deployed.has(k));
    if (c) return tell(c, "I");
  });

  window.tsRunArcs = ARC;
  window.tsArcTell = tell; // dev: tsArcTell('ts_elite_rhett','II')

  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const done = () => Object.values(story().arcs || {}).filter((b) => b.includes("III")).length;
    const total = Object.keys(ARC).length;
    ACH.push(
      ["arc_first", "Story", "Their Road, Too", "See an elite's story through to the end in one run.", () => done() >= 1, "✦", () => [Math.min(1, done()), 1]],
      ["arc_ten", "Story", "A Company of Stories", "Finish ten elites' run stories.", () => done() >= 10, "✦", () => [Math.min(10, done()), 10]],
      ["arc_all", "Story", "Every One of Them", "Finish every elite's run story (" + total + ").", () => done() >= total, "✦", () => [Math.min(total, done()), total]],
    );
  }
})();
/* ── end ts-run-arcs ── */
