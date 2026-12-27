/* Tales of Tsaragor — js/game/95-elite-quests.js
   Elite quests: what each of them is still looking for (2026-12-18). Part 95, loads before 55-ui-scale.js.

   Rhett has his soul pieces (67): a hunt across many runs, other elites holding what he lost,
   and a real reward when it's done. Now every elite has one of those. Each quest has three
   steps, in order, kept per profile in story.quests[eid] (elites keep what the player carries
   across the loop). At most one step per elite per run, so a quest spans at least three runs.

   A "with" step can also happen at the Horned Boar between runs, once both elites have ridden
   with you in any runs (see below). Otherwise a step needs the elite in your deck, plus one of:
     boss:<id>    win that boss fight            elite:<id>  win the fight against that elite
     with:<card>  rest at an inn with them both  stop:<kind> come to that road stop
     win          win the run                    bellroad    win the run on the Bell Road (Act IV)
   The road leans towards what's needed: a needed boss is set for its act if nothing else has
   claimed it, and a needed road stop takes the place of another stop on the map.
   The step's scene plays at once at an inn or road stop, or on the map after a battle.
   The last step gives a lasting reward on deploy (Attack, Health, Armor), shown on the card
   as "✦ <quest>". Some last steps play over their own painting.
   The Codex (Heroes & Villains) shows each quest's progress and the next hint, once met. */
(function () {
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const abs = (u) => new URL(u, location.href).href;

  const CARD = {
    garran: "garran_vale", maela: "ts_elite_maela", orric: "ts_elite_orric", rusk: "ts_elite_rusk", hessa: "ts_elite_hessa", bram: "ts_elite_bram",
    ysolda: "ts_elite_ysolda", corven: "ts_elite_corven", sereth: "sereth_cinder", dorran: "ts_elite_dorran", kestrel: "ts_elite_kestrel",
    mirelle: "ts_elite_mirelle", varric: "ts_elite_varric", tamsin: "ts_elite_tamsin", halvek: "ts_elite_halvek", edris: "ts_elite_edris",
    veska: "veska_thorn", motherwax: "ts_elite_motherwax", othren: "ts_elite_othren", sistervale: "ts_elite_sistervale", pale: "ts_elite_pale",
    alwen: "ts_elite_alwen", penitent: "ts_elite_penitent", mara: "mara_vesk", isel: "isel_ash", torren: "torren_grey", nara: "nara_fen", brakkus: "ts_brakkus",
  };
  const EID = Object.fromEntries(Object.entries(CARD).map(([e, c]) => [c, e]));
  const BOSS = { castellan: "the Iron Castellan", matriarch: "the Black-Maw Matriarch", abbess: "the Ashen Abbess", collector: "the Oath Collector", marshal: "the Ash Marshal", pitchmaster: "the Pitchmaster", saint: "the Saint Beneath the Bells", warden: "the Reliquary Warden", abbot: "the Silent Abbot" };
  const STOP = { shrine: "a roadside shrine", wagon: "a stopped wagon", hanged: "the hanged men", surgeon: "the field surgeon", market: "a road market", sergeant: "the old sergeant", drill: "the drill yard", messenger: "a messenger" };
  // the paintings behind the last steps (ChatGPT, 2026-12-18)
  const ART = (window.tsQuestArt = Object.assign(window.tsQuestArt || {}, {
    maela: "assets/8b60a27567dd.webp", hessa: "assets/67ce08a11a53.webp", sereth: "assets/bac9e532334a.webp", dorran: "assets/54cfe7e3e566.webp", kestrel: "assets/819122577fc7.webp", mirelle: "assets/0cf9e7cccde9.webp", varric: "assets/83173896bf70.webp", tamsin: "assets/a2379cbf3cbe.webp", veska: "assets/09c7bcb732f3.webp", motherwax: "assets/889d3c0d0592.webp", othren: "assets/21c8b15c2b96.webp", sistervale: "assets/57f0a68e0344.webp", alwen: "assets/dd3ddbd6b685.webp", penitent: "assets/8dc6cbf1983b.webp", isel: "assets/3ac7216f5db7.webp", nara: "assets/6418d5a543a9.webp", brakkus: "assets/5c49f52e56d1.webp"
  }));

  /* ── the quests ──
     name, want (what they're looking for, said plainly), reward { atk, hp, armor },
     steps: [need, hint, scene]. "me" is the elite; other elites are "e:<eid>". */
  const Q = {
    garran: { name: "Eleven Stones", want: "Find where Mara's eleven wounded are buried, and put their names on them.", reward: { hp: 3 },
      steps: [
        ["boss:castellan", "The Iron Castellan's fort kept a ledger of every head sold on the Blackroad.", [["me", "Here. The Castellan's head-book. Blackroad, the year of the short quota."], ["me", "Eleven entries. 'Wounded, Vesk's company. Delivered. Buried at the Collector's expense, Gallows Field.'"], ["me", "Buried at his expense. He made them pay for their own graves, captain. Out of my share."]]],
        ["with:mara_vesk", "Gallows Field is a day off the road. Garran won't go without Mara.", [["e:mara", "So. Gallows Field. You found it."], ["me", "No stones. Just a ditch and a fence. I counted the lengths. Eleven men fit."], ["e:mara", "Eleven men fit. You would know."], ["narrator", "She doesn't take his other ear. She takes the shovel he brought, and starts digging the first stone in."]]],
        ["win", "Eleven stones. They need names on them. Mara has the names.", [["narrator", "Gallows Field, at dawn. Eleven stones, set straight. Garran carved; Mara read the names out, one at a time, and waited until each was finished."], ["e:mara", "That's all of them. That doesn't make us even."], ["me", "I know. I'll come back every year and cut them deeper. That's not even either."], ["keeper", "He pays his tab in copper still. But now there's a little stack of it on the bar, every week, that he doesn't drink. 'For the stones,' he says."]]],
      ] },
    maela: { name: "Tobin", want: "Find her little brother Tobin, sold up the abbey road years ago.", reward: { atk: 1, hp: 1 },
      steps: [
        ["stop:wagon", "Wagons on the abbey road carry people. Somebody scratches their name inside, sometimes.", [["me", "Captain. Look at the boards. Inside, by the axle."], ["narrator", "Names, scratched with nails. Dozens. Most worn smooth. One fresher than the others: TOBIN, and a crooked little drawing of a fox."], ["me", "He drew foxes. On everything. Mother beat him for it. He kept drawing them."], ["me", "He was in this wagon. He's alive enough to scratch. That's more than I had yesterday."]]],
        ["with:ts_elite_motherwax", "Mother Wax keeps a candle for every voice the abbey took. She'd know if Tobin's is among them.", [["e:motherwax", "Tobin. *she goes through the candles in her cart, one by one, lips moving* No. No Tobin."], ["me", "Then he wasn't silenced. Then where?"], ["e:motherwax", "The abbey doesn't silence the useful ones, child. It keeps them. Kitchens. Bell-ropes. Ask among the servants."], ["me", "Servants. He'd hate that. He was a terrible servant. Good."]]],
        ["boss:abbot", "The Silent Abbot's servants are the ones the abbey kept. Tobin may be one.", [["narrator", "In the Abbot's kitchens, a man with a fox scratched on the back of his hand looks up from a pot."], ["me", "Tobin."], ["narrator", "He doesn't speak. He's been told not to for eleven years. He points at her, then at his hand, then at her again."], ["me", "Yes. It's me. I'm late. I'm sorry. I'm expensive, and I'm late."], ["keeper", "She brought him to my bar. He drew a fox on it. I've left it. It's the only thing on this bar I've ever let stay."]], "maela"],
      ] },
    orric: { name: "Braz Answers", want: "Hear his god answer, once, for the gate he kept shut.", reward: { armor: 2 },
      steps: [
        ["boss:castellan", "The Castellan gave the order that kept the gate shut. Orric wants to stand in front of him.", [["me", "You signed it. 'Keep it shut, whatever you hear.' I kept it shut."], ["narrator", "The Castellan, beaten, only shrugs. 'You did your job. Better than most.'"], ["me", "That's the worst thing anyone has ever said to me."]]],
        ["with:torren_grey", "Torren Grey's company died against that gate. Orric hasn't been able to face him.", [["e:torren", "You're Ironhand. The gate."], ["me", "I am. I heard you. All of it. An hour. I counted the voices going out."], ["e:torren", "How many?"], ["me", "Sixty-one. I've prayed sixty-one prayers a night. Braz has never once answered."], ["e:torren", "Then stop praying to him. Pray to them. They were closer."]]],
        ["stop:shrine", "There's a gate-shrine to Braz on the road. If he answers anywhere, it's there.", [["narrator", "A shrine of Braz: two stone posts and an iron gate between them, rusted shut for a hundred years."], ["me", "I'm not asking you for anything. I'm telling you sixty-one names. You'll listen."], ["narrator", "He says them. All of them. On the last one, the rusted gate swings open by itself, and stays open."], ["me", "That's not forgiveness. That's a gate. That's Braz all over."], ["keeper", "He doesn't check gates twice any more. He checks them once, and then he leaves them open."]]],
      ] },
    rusk: { name: "Forty Names", want: "Learn to read, so he can read his own levy roll, and the X that sold it.", reward: { atk: 2 },
      steps: [
        ["with:ts_elite_ysolda", "Ysolda counts everything twice. He might teach a sergeant his letters.", [["e:ysolda", "Again. A. Like a tent. B. Like a tent that's eaten too much."], ["me", "A. B. Why's the tent fat?"], ["e:ysolda", "Because you won't stop asking questions. C. Again."], ["keeper", "Two hours at my corner table, the pair of them. Ysolda's patience runs out at about the same speed as my candles."]]],
        ["boss:collector", "The Oath Collector keeps the bond Rusk put his X on. Rusk wants to read it himself.", [["me", "Give it here. No. I'll do it."], ["me", "'I… the un-der… signed… do bind… the levy… of…' Of Rusk. Of me. 'For the sum of…'"], ["narrator", "He reads it to the end, slowly, his finger under every word. He doesn't stop when it gets bad."], ["me", "Forty men for nine silver each. Nine. I'd have sold them dearer than that, captain. That's what makes me sick."]]],
        ["with:ts_elite_tamsin", "Tamsin Bloodledger routed those wages. He owes Rusk forty payments.", [["e:tamsin", "Forty purses. Every wage, every month, with interest. To the families. I've the addresses."], ["me", "Read them to me. No. Give them here. I'll read them."], ["narrator", "Rusk reads forty names aloud at the Boar, stumbling, and Tamsin hands over a purse at each one, and nobody in the room says a word."], ["keeper", "Forty names. One sergeant who can read them now. He still can't spell 'Rusk'. Nobody's going to tell him."]]],
      ] },
    hessa: { name: "The Pilgrim's Crow", want: "Find her sister, who walked into the abbey two winters ago and never came out.", reward: { atk: 1, hp: 2 },
      steps: [
        ["stop:shrine", "Pilgrims rest at the shrines on the abbey road. One might remember a girl with a crow.", [["narrator", "An old pilgrim at the shrine, all knees and prayer beads."], ["narrator", "'A girl with a black feather in her hair? Asked the way to the cloister. I told her. Brave, I said. She said, stupid. She laughed.'"], ["me", "That's her. That's exactly her."]]],
        ["with:veska_thorn", "Veska Thorn hunts runaways for the abbey. She'd have heard of a pilgrim who tried to leave.", [["e:veska", "Black feather. Yes. I was paid to bring her back. Twice. She got out twice."], ["me", "And the third time?"], ["e:veska", "The third time I didn't take the job. Somebody else did. I'm sorry, Crowmark. That's what I know."], ["me", "Twice. She got out twice. That's my sister."]]],
        ["boss:abbot", "The Silent Abbot's novices are the ones who tried to leave. She'll be among them.", [["narrator", "Among the Abbot's silent novices, one stands too straight. A girl with a black feather in her hair."], ["narrator", "She can't speak. The vow took that. But Hessa's crow drops from the rafters onto her shoulder and stays there."], ["me", "Hello, you stupid, brave thing. Come on. The birds know the way home."], ["keeper", "Two sisters at my bar now. One talks to crows. The other one listens to them. It's a very quiet table."]], "hessa"],
      ] },
    bram: { name: "The Regiment's Roll", want: "Find out what happened to the regiment he left without a word.", reward: { hp: 2, atk: 1 },
      steps: [
        ["stop:hanged", "Some of Bram's regiment got out of the Collector's camp. Deserters hang on the road.", [["narrator", "Three hanged men by the road. One still wears the red cuff of the Ninth."], ["me", "Ninth Regiment. My regiment. He got out of the camp, captain. He got out, and somebody hanged him for it."], ["me", "Cut him down. Please. I'll do it. Give me the knife."]]],
        ["with:ts_elite_corven", "Corven Pike hanged deserters on the road for Wren, by the neck. He keeps lists.", [["e:corven", "The Ninth. Red cuffs. Yes. I have them. Nine men. Here."], ["me", "Nine got out. Nine got out, and you hanged all nine."], ["e:corven", "I hanged nine deserters. I didn't know they'd been sold. I know now. That doesn't untie a knot."], ["me", "No. It doesn't. Read me the names, Pike. All nine. Slowly."]]],
        ["win", "Nine names, and the rest of the roll. Bram has never once sat with his back to the door.", [["narrator", "At the Boar, Bram reads the whole roll of the Ninth. Two hundred names. It takes most of the night."], ["narrator", "He reads it sitting at the table furthest from the door. With his back to it."], ["me", "There. Somebody remembered them. It's still the coward. But he stayed for the whole reading."], ["keeper", "Different seat. First time in years. I didn't say anything. I moved the good ale closer, that's all."]]],
      ] },
    ysolda: { name: "Rations for Forty", want: "Find out what became of the forty in Wren's lost escort, whom he fed.", reward: { hp: 3 },
      steps: [
        ["stop:wagon", "Ysolda packs her crates a particular way. He'd know one anywhere.", [["me", "That's my crate. My knot. My stencil. 'Escort, forty, wax.'"], ["me", "Empty. Of course it's empty. They're still using my crates, captain. To carry the next forty."]]],
        ["with:ts_elite_maela", "Maela Blackroad smuggles people out of Wren's books. Some of the forty might have gone her way.", [["e:maela", "Wren's escort? Yes. Seven of them came down my road. Wax still in their ears. I charged them double. Don't look at me like that."], ["me", "Seven. Seven out of forty. Who?"], ["e:maela", "I don't keep names, quartermaster. I keep accounts. *pause* …Fine. I keep names. Here."]]],
        ["boss:collector", "The Oath Collector's ledger has the other thirty-three. Ysolda wants it balanced.", [["me", "Thirty-three entries. 'Delivered.' And seven he marked 'lost in transit'. Seven he never got paid for."], ["me", "Ha. Ha. That's the only line in this book I like. Seven he lost."], ["narrator", "He writes the seven names into the margin, neatly, in his own hand. Under them: RATIONS: GENEROUS. BALANCE: ALIVE."], ["keeper", "He counts my spoons still. But now when one's missing he just says 'lost in transit' and smiles."]]],
      ] },
    corven: { name: "The Last Rope", want: "Stop being the man who keeps the road's books with a rope.", reward: { atk: 2 },
      steps: [
        ["stop:hanged", "Corven knows every gallows on this road. He hung some of these men himself.", [["me", "That knot is mine. Road Marshal's knot. I tied that."], ["me", "Cut them down, captain. No. I'll cut them down. It's my knot. I know where it gives."]]],
        ["with:torren_grey", "The order that killed Torren's company went through Corven's hands.", [["e:torren", "You passed the order. Keep the gate shut. Your seal's on it."], ["me", "It is. I didn't read it. I passed a hundred orders a day. That's what a seal is for, so you don't have to read."], ["e:torren", "Read the next one."], ["me", "I read everything now, Grey. Every word. It takes me all night."]]],
        ["boss:castellan", "The Castellan's fort has a gallows yard. Corven helped build it.", [["narrator", "The Castellan's gallows yard. Seven frames, oiled, waiting."], ["me", "I built three of these with my own hands. I was proud of the joinery."], ["narrator", "He takes an axe to every one, methodically, the way he does everything. Then he burns the rope."], ["keeper", "He brought me a coil of good rope after. Asked me to use it to hang washing. I do. Every week. He checks."]]],
      ] },
    sereth: { name: "The Hymn Sheet", want: "Learn to sing the hymn he kept from the chapel he burned.", reward: { atk: 2 },
      steps: [
        ["stop:shrine", "The hymn sheet Sereth kept has notes on it. He can't read music.", [["me", "Old sister. You know the old hymns? This one. The one that names the dead."], ["narrator", "The shrine-keeper looks at the scorched sheet in his hand, and at him, for a long time. Then she hums the first line. Just the first."], ["me", "That's it. That's how it goes. I've never heard it. I burned everyone who knew it."]]],
        ["with:isel_ash", "Only Isel of the Ash Choir knows the whole hymn. The choir Sereth burned.", [["e:isel", "No. Not you. Never you."], ["me", "Then sing it, and I'll listen. That's all. I won't sing a note."], ["narrator", "She sings it. All of it. At the end she doesn't look at him."], ["e:isel", "Now you've heard it. Now you carry it. That's not a gift, Confessor. It's a weight."]]],
        ["win", "Twenty voices named in the hymn. Someone has to sing it where they died.", [["narrator", "The chapel ruin, near Faraday. Sereth sings the hymn, badly, over the ash. Twenty names."], ["narrator", "Isel stands at the edge of the ruin with her arms crossed. On the twelfth name, she corrects his pitch. On the fifteenth, she sings with him."], ["me", "I gave them a voice at the very end. I called it screaming. This is the other kind."], ["keeper", "He doesn't smell of smoke any more. I noticed. I don't think he has."]], "sereth"],
      ] },
    dorran: { name: "Facing the Square", want: "Bring his forty men down off the Reliquary Warden's shelves and bury them facing Ashen Pike Square.", reward: { armor: 3 },
      steps: [
        ["with:ts_elite_mirelle", "Mirelle fought in the same war. She knows who signed the deed that sold the square.", [["e:mirelle", "The deed for Ashen Pike? I saw the Marshal seal it. First morning. Before you'd finished locking shields."], ["me", "The Marshal. Not the Collector. The Marshal."], ["e:mirelle", "The Collector bought. The Marshal sold. That's how it works, shield-man. There's always two hands."]]],
        ["boss:marshal", "The Ash Marshal sealed the deed. Dorran wants it back.", [["me", "The deed. Ashen Pike Square. You sealed it on the first day."], ["narrator", "The Marshal, on his knees, hands it over. Dorran reads it twice. Then he folds it into his shield-strap."], ["me", "Nine days. I'll carry it nine more years. Then I'll burn it."]]],
        ["boss:warden", "The Reliquary Warden keeps forty of Dorran's men on his shelves.", [["narrator", "The Warden's shelves. Forty skulls with brass plates. ASHEN PIKE. HELD NINE DAYS."], ["me", "Down. All of you. Shields locked. We're going home."], ["narrator", "He carries them out himself, four at a time, ten trips. He buries them on the hill above the square, facing it, in ranks."], ["keeper", "He sat down. At my bar. On a stool. I nearly dropped the jug."]], "dorran"],
      ] },
    kestrel: { name: "The Girl from Graincross", want: "Find out what the girl who brought her bread was called. She never asked.", reward: { atk: 2 },
      steps: [
        ["with:ts_elite_pale", "The abbey bought the ash of Graincross, and the Pale Confessor writes down everything the abbey buys.", [["e:pale", "Graincross. Yes, I have the page. One mill. One child."], ["me", "What was she called?"], ["e:pale", "It only says 'one child'. Nobody told me her name, and I'm afraid I didn't ask."], ["me", "No. Neither did I. She asked me mine on the first day."]]],
        ["with:ts_elite_dorran", "Dorran's garrison was posted by Graincross one spring, before the war got there. He used to fetch their bread.", [["me", "You were at Graincross. Before us, I mean."], ["e:dorran", "One spring. Good bread. There was a woman by the mill who baked it, and her girl carried the baskets. She never stopped asking questions, that one."], ["me", "That's her. Dorran, what was she called?"], ["narrator", "He tells her, quietly, and she asks him to say it again. I know it already. I know all their names. I dry a glass and keep my mouth shut."]]],
        ["boss:pitchmaster", "Gideon Tarr told her to light the fuse. He calls himself the Pitchmaster now.", [["me", "Hello, teacher."], ["narrator", "Gideon Tarr kneels in his own pitch and smiles up at her. 'Is this about Graincross? We'd all be dead if you hadn't lit it, girl. You know that.'"], ["me", "I do know that. I've known it for years, and it doesn't help. She had a name, Gideon. Do you want to hear it?"], ["narrator", "He says he doesn't. She tells him anyway."], ["keeper", "She bought a loaf in the market on the way back and ate it at my bar while it was still warm. All of it. I didn't charge her for the butter."]], "kestrel"],
      ] },
    mirelle: { name: "Who Followed", want: "Find the ones who followed her banner into the Collector's camp, and who survived.", reward: { atk: 1, hp: 2 },
      steps: [
        ["stop:sergeant", "Old soldiers on the road remember banners. One might remember hers.", [["narrator", "The old sergeant squints at the empty pole. 'Last Banner? Blue and white, with the swallow? I followed that in. Into the camp.'"], ["me", "You… got out?"], ["narrator", "'Six of us. Through the latrines. Not glorious. Alive.' He grins. 'Blue and white. I'd know it anywhere.'"]]],
        ["with:mara_vesk", "Mara Vesk threw her colours in the mud. She knows what it is to have people follow the wrong flag.", [["e:mara", "Six survived. Out of how many?"], ["me", "Four hundred."], ["e:mara", "Then the banner did six good things. That's six more than mine did."], ["me", "Help me find them, Standardless. I want to give them something to follow that goes the right way."]]],
        ["boss:marshal", "The Ash Marshal still carries Mirelle's banner.", [["narrator", "The swallow banner, torn and gilded over. Mirelle takes it from the Marshal's hand and strips the gold off with her knife."], ["narrator", "Six old soldiers stand at the edge of the field, out of nowhere, the sergeant in front. They've heard."], ["me", "Blue and white. Eyes up. Follow the colours. Home, this time."], ["keeper", "Six old men at my bar, under a blue and white banner nailed to my beam. They never pay. I've never asked them to."]], "mirelle"],
      ] },
    varric: { name: "The Red-Maw Pups", want: "Find the pups the collectors took from his mate.", reward: { atk: 2 },
      steps: [
        ["with:nara_fen", "Nara Fen can read a wolf's grief. She can follow Rimefang's.", [["e:nara", "He's not hunting, captain. He's searching. Look how he holds his nose low."], ["narrator", "Rimefang sniffs the ground, the air, Nara's hands, and whines once."], ["e:nara", "The pups. Still alive. He'd know if they weren't. Wolves always know."]]],
        ["with:ts_elite_hessa", "Hessa's crows see everything from above, even the kennels the collectors hide.", [["e:hessa", "My crows found them. Kennels behind the Collector's yard. Black-Maw pens. And three that aren't black."], ["narrator", "Rimefang is on his feet before she's finished speaking."], ["e:hessa", "Easy. Easy. We'll go together. The birds will show us."]]],
        ["win", "The kennels are guarded. A whole company will need to go.", [["narrator", "Three half-grown wolves, red at the muzzle, slink out of the broken kennels and stop dead."], ["narrator", "Rimefang lies down in front of them. Slowly. Belly in the dirt. Waits. The smallest one comes first."], ["keeper", "Four wolves under your table now. I'm charging them as one. Don't tell them."]], "varric"],
      ] },
    tamsin: { name: "Elin's Bond", want: "Buy back the bond the Collector holds on his daughter Elin, nine years old.", reward: { hp: 3 },
      steps: [
        ["boss:collector", "The Oath Collector holds Elin's bond. Tamsin has the exact sum.", [["me", "Elin Bloodledger. The bond. I'll pay it now. Exact sum. With interest. With a receipt."], ["narrator", "The Collector, beaten, laughs. 'Sold already, paymaster. Last month. You were late.'"], ["me", "Sold. To whom. To whom."]]],
        ["with:ts_elite_rusk", "Rusk is owed forty wages by Tamsin. He also knows every buyer on the levy road.", () => [["e:rusk", "Sold on? The Collector sells his debts to the abbey's factor. Up the road. I've seen the wagons" + (done("rusk") ? ", and I can read the lists now." : ". You don't need letters to know a wagon.")], ["me", "You'd help me. After the forty."], ["e:rusk", "She's nine, paymaster. Nine. Shut up and pay me later."]]],
        ["win", "The abbey's factor has the bond now. It'll take a whole company to get it back.", [["narrator", "A small girl with ink on her fingers is sitting on the bar of the Horned Boar, kicking her heels, counting the bottles."], ["narrator", "'Forty-one,' she says. 'Forty-two if you count the one under the bar.' The Keeper says nothing, and doesn't look under the bar."], ["me", "Elin. This is the captain. Say thank you."], ["keeper", "She audits my tab now. Found three errors. All in my favour. I've never been so frightened of a nine-year-old."]], "tamsin"],
      ] },
    halvek: { name: "The Last Spearhead", want: "Grond still carries one spearhead from the siege, too deep for the Beastmasters to reach. Get it out.", reward: { hp: 4 },
      steps: [
        ["with:ts_elite_othren", "Othren strapped Grond to a table once. He's the only one who knows where the spearhead sits.", [["e:othren", "Left shoulder. Under the blade. A hand deep. I could reach it. I have gentle hands."], ["narrator", "Grond growls so low the glasses on the bar shiver."], ["e:othren", "He remembers my hands. Of course he does. No. Not me. A surgeon he hasn't met."]]],
        ["stop:surgeon", "A field surgeon on the road has never met Grond. Brave, or doesn't know better.", [["narrator", "The field surgeon looks at the bear. The bear looks at the surgeon. The surgeon asks for a great deal of rum, mostly for himself."], ["narrator", "It takes four Beastmasters to hold him and one to sing to him. The spearhead comes out the size of a hand, black with old blood."], ["narrator", "Grond sniffs it. Then he eats the surgeon's hat. Gently."]]],
        ["win", "No more iron in him. Now he just has to learn to sleep without it.", [["narrator", "Grond sleeps the whole night through, by the Boar's hearth, for the first time anyone can remember. He snores. The windows rattle."], ["keeper", "I've put the spearhead over the fire, next to the boar's head. A bear brought it in. A bear can take it down if he wants it."]]],
      ] },
    edris: { name: "Papers in Order", want: "Make up for the three hundred and twelve wagons he let through with their papers in order.", reward: { armor: 2, hp: 1 },
      steps: [
        ["stop:wagon", "Collectors' wagons still come down the road, papers in order.", [["me", "Papers. Thank you. All in order. As ever."], ["narrator", "He reads them twice. Then he tears them in half, and in half again."], ["me", "Three hundred and thirteen. I'm counting backwards now, captain."]]],
        ["with:ts_elite_maela", "Maela Blackroad forges papers to get people out. Edris knows exactly what the real ones look like.", [["e:maela", "You want to help me forge? You? Warden of the Pass?"], ["me", "I've read more abbey papers than any man alive. Your seals are wrong. The wax is too red. Let me."], ["e:maela", "…Saints. He's good. He's horribly good. Sit down."]]],
        ["boss:marshal", "The Ash Marshal's army came through Edris's pass. He let them, then.", [["me", "Not this time. Pikes down. The pass is closed."], ["narrator", "Edris holds the pass road with your company behind him. The Marshal's last men find it shut, and nobody's papers are in order."], ["keeper", "He's still arguing doctrine with my chair. But now he lets the chair win, now and then. He says it's good for morale."]]],
      ] },
    veska: { name: "Where the Bells Are", want: "Find the bells the abbey melts down to pay its hunters, before they're all coins.", reward: { atk: 2 },
      steps: [
        ["stop:market", "Bell-bronze coins turn up at road markets. Veska stopped spending hers.", [["me", "That coin. And that one. And those. Bronze. Bell-metal. I'll buy them back. All of them."], ["narrator", "She pays in silver. It costs her everything she's carrying."], ["me", "Somebody's voice, captain. I've been drinking it. Not any more."]]],
        ["with:ts_elite_penitent", "The Penitent remembers the night the bells came down. One of his three selves rang them.", [["e:penitent", "Under the old ringing-house, a fathom down. They didn't melt the big ones. Too slow. They buried them."], ["me", "You remember?"], ["e:penitent", "One of me does. The monk. He rang them. He wants them rung again. Quietly, he wants it, the way monks want things."]]],
        ["boss:saint", "The Saint Beneath the Bells sits on top of what's left.", [["narrator", "Under the old ringing-house, a fathom down. Seven bells, lying on their sides in the dirt."], ["narrator", "Veska cuts the cord on the little bell at her belt, the one whose clapper she tied years ago. It rings. Every bell in the ground answers."], ["me", "Bells, you old witch. I found your bells. Now you can listen to them."], ["keeper", "Her bell rings when she walks now. You can hear her coming down the road. She says that's the point."]], "veska"],
      ] },
    motherwax: { name: "Her Own Candle", want: "Light her own candle, the one with her voice in it, instead of all the others.", reward: { hp: 3 },
      steps: [
        ["with:ts_elite_alwen", "Alwen deals in relics and knows what the abbey keeps. She knows where Mother Wax's candle went.", [["e:alwen", "Your candle? The abbey sold it. To me. I sold it on. To a council man. Charm against the plague."], ["e:motherwax", "Shh. You sold my voice as a charm."], ["e:alwen", "It's genuine, at least. That's rare, in my line. I'll get it back. At cost. No, under cost. Don't tell anyone."]]],
        ["stop:shrine", "A shrine on the road, with a flame that's never gone out. The right place for a first light.", [["narrator", "Mother Wax holds her own candle to the shrine flame. Her hand shakes. It takes three tries."], ["narrator", "It catches. For a long time she just watches it burn."], ["e:motherwax", "Shh. Listen. …No. Not yet. It's still too far away."]]],
        ["boss:saint", "The Saint Beneath the Bells is where all the voices went. Hers too.", [["narrator", "When the Saint falls, every candle in Mother Wax's cart flares at once, then gutters. All but one."], ["narrator", "She opens her mouth. 'Captain,' she says. Out loud. Cracked, and old, and very loud."], ["e:motherwax", "Ha. Oh. Oh, that's loud. That's ever so loud. I'd forgotten."], ["keeper", "She doesn't whisper any more. You don't have to lean in. People still do, out of habit. She laughs at them."]], "motherwax"],
      ] },
    othren: { name: "The Brother at the Front", want: "Let his brother, stitched and walking at the front of the abbey's procession, finally rest.", reward: { atk: 1, hp: 2 },
      steps: [
        ["stop:surgeon", "A field surgeon could tell Othren what he did, in plain words. He's never heard it said.", [["e:othren", "Tell me. Plainly. What I did to him."], ["narrator", "The surgeon listens, and wipes his hands, and says: 'You made a dead man walk because you couldn't bear to lose him. That's not medicine. That's grief with a needle.'"], ["e:othren", "Grief with a needle. Yes. That's it. That's all it ever was."]]],
        ["with:ts_elite_halvek", "Grond broke Othren's table. Othren has never apologised.", [["narrator", "Othren kneels in front of Grond. The bear watches him without blinking."], ["me", "I'm sorry. I was going to make you into something worse. I'd have done it neatly."], ["narrator", "Grond leans forward, slowly, and sniffs Othren's hands. Then he turns away and lies down. Not forgiven. Not attacked. Allowed."]]],
        ["boss:abbot", "The Silent Abbot's procession walks behind the stitched ones. Othren's brother is in front.", [["narrator", "At the front of the Abbot's procession, a stitched man stops walking when Othren says his name."], ["me", "Hello, Aled. I'm sorry. I'm going to take the stitches out now. Gently. I have gentle hands."], ["narrator", "He takes them out one by one. It takes until dark. At the end, his brother lies down in the grass and stays there."], ["keeper", "He doesn't say 'every death adds a thread' any more. He says 'every thread comes out.' I prefer it."]], "othren"],
      ] },
    sistervale: { name: "My Sisters", want: "Free the sisters the Silent Abbot kept after she gave her voice for them.", reward: { armor: 2 },
      steps: [
        ["with:ts_elite_penitent", "The Penitent walked in the abbey's procession. He knows the cloister where the sisters are kept.", [["e:penitent", "The east cloister. Locked from outside. I carried the key once. One of me did."], ["narrator", "Sister Vale writes: ARE THEY STILL NINE."], ["e:penitent", "Nine. I counted them through the grille. Every morning. I didn't know why I was counting."]]],
        ["with:isel_ash", "Isel of the Ash Choir has a way to sing without sound: hand-hymns, finger-songs. Vale's sisters would know it.", [["e:isel", "Like this. A shape for each name. The old choirs did it in plague years, when nobody could breathe to sing."], ["narrator", "Sister Vale copies the shapes. Slowly. Then fast. Then she writes: THEY KNOW THIS ONE. THEY TAUGHT IT TO ME."], ["e:isel", "Then you can call them. Without a sound. Through any wall."]]],
        ["boss:abbot", "The Silent Abbot took the vow himself and kept the sisters anyway.", [["narrator", "At the grille of the east cloister, Sister Vale lifts her hands and shapes nine names in the air."], ["narrator", "Nine pairs of hands answer from the dark. Then the lock breaks, because your company breaks it."], ["narrator", "She writes on her slate, and turns it to the Abbot: PROMISE KEPT. BY ONE SIDE. AS ALWAYS. MINE."], ["keeper", "Ten silent women at my bar. Loudest table I've ever had. All hands."]], "sistervale"],
      ] },
    pale: { name: "The Seventh Confession", want: "Make the confession he's never made: his own.", reward: { atk: 2 },
      steps: [
        ["with:isel_ash", "Isel keeps the names the abbey wants forgotten. The Confessor keeps their prices.", [["e:isel", "You wrote down what each voice was worth. I sing their names. We have the same list, Confessor. Different columns."], ["e:pale", "Courteously put. Shall we compare? You read a name, I read a price."], ["e:isel", "No. I read a name, and you cross out the price. One at a time."]]],
        ["with:ts_elite_kestrel", "Kestrel wants the page about Graincross. The Confessor has to give it up himself.", [["e:pale", "The page. One mill, one child. I've left a space for the name."], ["e:kestrel", "You're shaking."], ["e:pale", "I've never given a page back before. It's very… courteous of you to take it."]]],
        ["boss:saint", "The Saint is the one the confessions were for. The Confessor has one left: his own.", [["narrator", "The Pale Confessor kneels in front of the fallen Saint, and opens his book to an empty page, and writes."], ["e:pale", "My confession. I took my mother's last words and priced them. She forgave me. I never forgave myself. Price: everything."], ["narrator", "He tears the page out and burns it on the Saint's own candle."], ["keeper", "He ate something. At my bar. Bread. I watched him. He said it tasted of nothing. He finished it anyway."]]],
      ] },
    alwen: { name: "Mother's Bones", want: "Find the rest of her mother, sold piece by piece as relics, and bury her whole.", reward: { hp: 3 },
      steps: [
        ["stop:market", "Relics change hands at road markets. Alwen knows her mother's ring. She'd know the rest.", [["me", "That finger. That one, with the scar on the knuckle. She burned it on a pot when I was six."], ["me", "How much? No. Don't tell me. I'll pay double. I'm a terrible merchant. Everybody knows."]]],
        ["with:ts_elite_motherwax", "Mother Wax sold candles to the abbey for thirty years. She knows its back rooms, where the relics are kept.", [["e:motherwax", "Shh. The Reliquary. Under the Warden's hall. Shelves, child. Rows and rows of shelves."], ["e:alwen", "With labels?"], ["e:motherwax", "With prices."]]],
        ["boss:warden", "The Reliquary Warden keeps the shelves.", [["narrator", "On the Warden's shelves, a small box with a brass plate: SAINT OF THE KITCHENS. 4 GOLD."], ["me", "She wasn't a saint. She was a cook. She'd have hated the gold."], ["narrator", "Alwen buries her by the road, whole, with the ring back on the finger. No label. No price."], ["keeper", "She still sells relics. Fake ones now. Chicken bones. Better for everyone, she says. The chickens don't mind."]], "alwen"],
      ] },
    penitent: { name: "Which Me", want: "Find out which of his three names is his: the knight who guarded the bells, the monk who rang them, or the man who took them down.", reward: { atk: 1, hp: 2 },
      steps: [
        ["with:veska_thorn", "Veska hunts for the abbey and has seen its account book. She knows the three names.", [["e:veska", "Three names in the book against your face. Sir Aldric of the Bell-Guard. Brother Hask, ringer. And one with no name at all, just a mark."], ["e:penitent", "Read them again. Slowly."], ["e:veska", "Aldric. Hask. And a mark. Like a bell with a line through it."]]],
        ["with:ts_elite_sistervale", "Sister Vale was in the abbey when the bells came down. She saw the man who did it.", [["narrator", "Sister Vale looks at the Penitent for a long time. Then she writes."], ["narrator", "YOU RANG THEM EVERY MORNING. YOU WEPT WHEN THEY CAME DOWN. YOU DID NOT TAKE THEM. THE ABBOT DID."], ["e:penitent", "Then I'm the monk. Hask. I'm… Hask. Am I?"], ["narrator", "She writes: YOU ARE WHOEVER RINGS THEM AGAIN."]]],
        ["boss:abbot", "The Silent Abbot took the bells down. The Penitent remembers him now.", [["e:penitent", "You took my bells. I remember you now. I remember all of it."], ["narrator", "He doesn't kill the Abbot. He takes the bell-rope from the Abbot's belt, the old one, frayed, and ties it round his own wrist."], ["e:penitent", "Hask. Ringer. My name is Hask. The other two can rest."], ["keeper", "One name, finally. He wrote it on my tab himself. Then he paid the tab. First time. Took him four tries to spell it."]], "penitent"],
      ] },
    mara: { name: "The Eleven", want: "Find out what became of the eleven wounded Garran sold.", reward: { hp: 2, atk: 1 },
      steps: [
        ["with:garran_vale", "Garran Vale knows what he did with her wounded. She's never let him tell it.", [["e:garran", "You want to hear it now? All of it?"], ["e:mara", "Every word. Don't make it kinder."], ["narrator", "He tells it. He doesn't make it kinder. At the end, she nods once, and goes outside, and doesn't come back until morning."]]],
        ["boss:castellan", "The Castellan's fort received the eleven. Someone there will know where they ended.", () => st("garran").step >= 2
          ? [["narrator", "In the Castellan's record room: eleven entries, and beside each, in a different hand, a small cross."], ["e:mara", "I've stood in that field. I've had my hands in it. I didn't know there was a book."], ["e:mara", "Somebody in this fort went out there eleven times and came back and made eleven crosses, neatly. I'd like to know which of them it was."]]
          : [["narrator", "In the Castellan's record room: eleven entries, and beside each, in a different hand, a small cross. And a field's name."], ["e:mara", "Gallows Field. They're in the ground. All of them. Not sold on."], ["e:mara", "I thought I'd feel better knowing. I feel exactly the same, with a map."]]],
        ["win", "Eleven names and one field. Somebody has to read them out there.", [["narrator", "Mara stands at Gallows Field with her colours in her hand, the ones she threw in the mud. Cleaned, now. Mended badly."], ["e:mara", "I threw these down rather than serve a company that sells its wounded. I'm picking them up for one that doesn't."], ["keeper", "She looks at your fallen differently now. Less watching. More counting. Fondly, I think. Hard to tell with Mara."]]],
      ] },
    isel: { name: "Twenty Names", want: "Sing the twenty names of the Ash Choir where the abbey will have to hear them.", reward: { hp: 3 },
      steps: [
        ["with:sereth_cinder", "Sereth burned the Ash Choir. He kept one of their hymn sheets.", [["e:sereth", "Here. I kept it. I don't know why."], ["e:isel", "You know why. Say it."], ["e:sereth", "Because they sang it well. Because it was the last thing I heard before the roof went."], ["e:isel", "Then you'll hear it again. Every night, if I have anything to do with it."]]],
        ["stop:shrine", "A shrine on the abbey road. The first place the twenty names could be sung aloud.", [["narrator", "Isel sings all twenty names at the shrine. A few pilgrims stop and listen. One of them knows the tune, and joins on the last verse."], ["e:isel", "Two voices. That's a choir, if you squint. It's a start."]]],
        ["boss:saint", "Under the Saint are the abbey's bells. If the names are sung there, the bells will carry them.", [["narrator", "Where the Saint fell the floor sounds hollow. Isel kneels on it and sings the twenty names, and on every one a bell hums back from under the ground."], ["e:isel", "They're not gone yet. That's the whole of the hymn. Sing their names and they're not gone yet."], ["keeper", "The Ash Choir rehearses at my bar on Tuesdays now. There are nine of them. They're terrible. I've never been happier."]], "isel"],
      ] },
    torren: { name: "The Councilman", want: "Face the Faraday councilman who sold his company three miles past the bridge.", reward: { armor: 2, atk: 1 },
      steps: [
        ["with:ts_elite_orric", "Orric kept the gate shut while Torren's company died against it.", [["me", "Sixty-one, you said. You counted."], ["e:orric", "I counted."], ["me", "I didn't. I was on the bridge. I never knew how many. Thank you for counting. I hate you. Thank you."]]],
        ["with:ts_elite_corven", "Corven Pike passed the order. He'll know whose seal it came from.", [["e:corven", "The seal above mine. Faraday council. Councilman Herrold Vane. I've checked. I read everything now."], ["me", "Vane. He sat at Wren's table. I've seen him at the Boar."], ["e:corven", "He sits in the corner by the fire on market days. Orders the expensive wine."]]],
        ["win", "Councilman Vane drinks at the Boar on market days.", [["narrator", "Market day at the Boar. A man in a councilman's chain by the fire, wine in hand. Torren sits down across from him."], ["me", "Three miles past my bridge. Sixty-one. You sold them for a seat on the council."], ["narrator", "He doesn't draw. He lays the order on the table, and Orric's count, and Corven's seal, and walks out. The councilman reads it. By evening, all of Faraday has."], ["keeper", "Vane doesn't drink here any more. Nobody does business with him. Torren held a bridge once. This time he burned one."]]],
      ] },
    nara: { name: "Her Family's Wolf", want: "Bring the Black-Maw Matriarch, her mother's handlers' cub, back to herself.", reward: { atk: 2 },
      steps: [
        ["boss:matriarch", "The Black-Maw Matriarch was raised by Nara's mother's handlers, as a cub.", [["me", "Easy, girl. Easy. I'm sorry. I know you. You know me."], ["narrator", "The beaten Matriarch, panting, lifts her head and sniffs the air towards Nara. Just once. Then the collectors' chain drags her back."], ["me", "She remembered. For a breath, she remembered."]]],
        ["with:ts_elite_varric", "Rimefang lost his pups to the same kennels. He'll know how to call a lost wolf.", [["narrator", "Rimefang sits beside Nara at the fire and howls. Long and low. Not hunting. Calling."], ["e:nara", "That's how you do it. Not a command. A song. I've been commanding her for three years."], ["e:nara", "Teach me, old one. Teach me to sing it."]]],
        ["win", "A song, not a command. The Matriarch's kennels are deep in the collectors' yard.", [["narrator", "Nara walks into the collectors' kennels alone and sings the wolf-song Rimefang taught her."], ["narrator", "The Matriarch comes out on her belly, chains dragging, black muzzle down. Nara takes the chain off with her own hands."], ["e:nara", "Go. Run. You're nobody's now. Not even mine."], ["keeper", "Some nights there's a black wolf at the edge of the trees behind the Boar. Watching the window. Nara leaves the shutter open."]], "nara"],
      ] },
    brakkus: { name: "All of Them", want: "Find all four who sold the camp: Skrall, Tigress, Anders, and Helion last.", reward: { atk: 2, hp: 1 },
      steps: [
        ["with:ts_elite_rusk", "Rusk was owed wages by the same men who paid Helion. He knows where the money went.", () => [["e:rusk", "Helion's pay came through Faraday. Through Wren. " + (done("rusk") ? "I can read the lists now, waterboy." : "I can't read the lists, waterboy, but I had them read to me, and I forget nothing I'm told once.")], ["e:brakkus", "Then read me where they are. All four."], ["e:rusk", "Skrall on the Riverside road. Tigress in the March. Anders… Anders drinks in your Boar, lad. Every night."]]],
        ["with:ts_elite_othren", "Othren stitched iron into flesh for the abbey. Draghul's iron is in Helion's men. Brakkus needs to know how.", [["e:othren", "Iron out of flesh. I've done it. Gentle hands. It comes out if they want it out."], ["e:brakkus", "And if they don't?"], ["e:othren", "Then it's who they are now. You can't unstitch a man who's proud of the seams."], ["e:brakkus", "Helion's proud. Fine. Then I'll fight the seams."]]],
        ["bellroad", "Helion waits under the bells at the end of the Bell Road.", [["narrator", "Under the bells, Helion on one knee, and Brakkus standing over him with an empty water-bucket in one hand. He kept it. All these years."], ["e:brakkus", "Remember me? Nobody counts the waterboy."], ["e:brakkus", "I counted, though. All of them. Every name in the camp. I carried water to every one."], ["narrator", "He tips the empty bucket out over the floor. Nothing comes out. He sets it down beside Helion and walks away."], ["keeper", "He's stopped hunting. Says there's nothing left to carry. He works for me now. Carries the water. Insists on it."]], "brakkus"],
      ] },
  };
  window.TS_ELITE_QUESTS = Q;

  /* ── state ── */
  const st = (eid) => story().quests?.[eid] || { step: 0 };
  const done = (eid) => st(eid).step >= 3;
  window.tsQuestStep = (eid) => st(eid).step;
  const inDeck = (card) => !!R?.deck?.some((c) => typeof baseCardId === "function" && baseCardId(String(c)) === card);
  const thisRun = () => (R.tsQuests ||= {});

  /* ── speakers ── */
  function spk(eid) {
    const key = "q:" + eid;
    if (!SPK[key]) {
      const card = CARD[eid];
      const short = window.TS_ELITE_STORY?.[eid]?.short || String(C[card]?.name || eid).split(",")[0];
      SPK[key] = { name: short, img: CARD_ART[card] || "" };
    }
    return key;
  }
  const lines = (eid, q) => (typeof q === "function" ? q() : q).map(([w, t]) => [w === "me" ? spk(eid) : w.startsWith("e:") ? spk(w.slice(2)) : w, t]);

  /* ── a painting behind the last scene ── */
  function backdrop(key) {
    const src = ART[key];
    if (!src) return () => {};
    document.querySelector(".tsa4-scene")?.remove();
    const el = document.createElement("div");
    el.className = "tsa4-scene tsq-scene";
    el.style.backgroundImage = `url("${abs(src)}")`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    return () => { el.classList.remove("on"); setTimeout(() => el.remove(), 600); };
  }

  /* ── does a step's need hold right now? ── */
  function holds(need, ctx) {
    const [k, v] = need.split(":");
    if (k === "boss") return ctx.ev === "won" && R.active?.type === "boss" && R.active.tsBossId === v;
    if (k === "elite") return ctx.ev === "won" && R.active?.type === "elite" && R.active.tsEliteId === v;
    if (k === "with") return ctx.ev === "inn" && inDeck(v);
    if (k === "stop") return ctx.ev === "stop" && R.active?.dstop === v;
    if (k === "win") return ctx.ev === "runwin";
    if (k === "bellroad") return ctx.ev === "runwin" && !!R.tsAct4;
    return false;
  }

  const pending = [];
  function check(ctx) {
    if (!R || R.tsPrologue) return;
    for (const [eid, q] of Object.entries(Q)) {
      const card = CARD[eid];
      if (!inDeck(card) || done(eid) || thisRun()[eid]) continue;
      const s = st(eid).step;
      const [need, , scene, art] = q.steps[s];
      if (!holds(need, ctx)) continue;
      thisRun()[eid] = true;
      setStory((S) => { S.quests = { ...(S.quests || {}), [eid]: { step: s + 1, at: Date.now(), run: S.questRun || 0 } }; });
      R.journal?.push(`${(SPK[spk(eid)] || {}).name}: ${q.name}, ${s + 1} of 3.`);
      try { save(); } catch (e) {}
      if (s + 1 >= 3) texts();
      pending.push({ eid, q, s, scene, art });
    }
    if (ctx.now) flush();
  }
  function flush() {
    if (!pending.length || document.querySelector(".tsb-talk")) return;
    const { eid, q, s, scene, art } = pending.shift();
    const last = s + 1 >= 3;
    const r = q.reward;
    const gift = last ? [["narrator", `${q.name}. ${(SPK[spk(eid)] || {}).name} carries it into every fight now: ${[r.atk && `+${r.atk} Attack`, r.hp && `+${r.hp} Health`, r.armor && `${r.armor} Armor`].filter(Boolean).join(", ")} when deployed.`]] : [];
    const head = [["narrator", `${q.name} · ${["I", "II", "III"][s]} of III`]];
    const off = last && art ? backdrop(art) : () => {};
    say([...head, ...lines(eid, scene), ...gift], () => { off(); setTimeout(flush, 300); });
  }

  /* ── between runs: partners meet at the Horned Boar ──
     A "with" step can also happen at the Boar, once you've had both elites in any of your runs
     (not necessarily together). One such scene per visit, and never for a quest that already
     moved in the run just played. */
  const met = (card) => !!story().questMet?.[card] || !!story().el?.[EID[card]]?.met;
  // a freed elite has left the loop: their quest waits for the tales after the Morning (93)
  const gone = (card) => !!story().freed?.[card] && !story().morning;
  TS_EVENTS.on("run:start", () => {
    if (!R || R.tsPrologue) return;
    setStory((S) => { S.questRun = (S.questRun || 0) + 1; });
  });
  TS_EVENTS.on("run:end", () => {
    if (!R || R.tsPrologue) return;
    const cards = Object.values(CARD).filter((c) => inDeck(c));
    if (cards.length) setStory((S) => { S.questMet = { ...(S.questMet || {}), ...Object.fromEntries(cards.map((c) => [c, 1])) }; });
  });
  TS_EVENTS.on("boar:open", () => {
    if (window.__autoKeep) return;
    const now = story().questRun || 0;
    const ready = Object.entries(Q).filter(([eid, q]) => {
      if (done(eid) || !met(CARD[eid]) || gone(CARD[eid])) return false;
      const S = st(eid);
      if ((S.run || 0) >= now && S.step > 0) return false;
      const [need] = q.steps[S.step];
      return need.startsWith("with:") && met(need.slice(5)) && !gone(need.slice(5));
    });
    if (!ready.length) return;
    const [eid, q] = ready[Math.floor(Math.random() * ready.length)];
    const s = st(eid).step;
    const [need, , scene, art] = q.steps[s];
    const other = EID[need.slice(5)];
    setStory((S) => { S.quests = { ...(S.quests || {}), [eid]: { step: s + 1, at: Date.now(), run: now } }; });
    if (s + 1 >= 3) texts();
    const names = [spk(eid), spk(other)].map((k) => (SPK[k] || {}).name).join(" and ");
    pending.push({ eid, q, s, scene: [["keeper", `${names}, at the corner table by the fire. Between your runs, my bar is where they find each other.`], ...(typeof scene === "function" ? scene() : scene)], art });
  });

  TS_EVENTS.on("battle:won", () => check({ ev: "won" }));
  TS_EVENTS.on("map:shown", () => setTimeout(flush, 600));
  TS_EVENTS.on("stop:shown", ({ type }) => {
    if (type === "camp") check({ ev: "inn", now: true });
    else if (type === "event") check({ ev: "stop", now: true });
    else setTimeout(flush, 600);
  });
  TS_EVENTS.on("run:end", ({ win }) => { if (win) { check({ ev: "runwin" }); setTimeout(flush, 2200); } });
  TS_EVENTS.on("boar:open", () => setTimeout(flush, 1200));

  /* ── the road leans towards what's needed ── */
  TS_EVENTS.on("map:shown", () => {
    if (!R || R.tsPrologue) return;
    const lean = (R.tsQuestLean ||= {});
    for (const [eid, q] of Object.entries(Q)) {
      if (!inDeck(CARD[eid]) || done(eid) || thisRun()[eid]) continue;
      const [need] = q.steps[st(eid).step];
      const [k, v] = need.split(":");
      if (k === "boss" && !lean["b" + R.act]) {
        const bn = R.route?.[R.route.length - 1]?.[0];
        if (bn && !bn.done && TS_BOSSES.forAct(R.act).some((d) => d.id === v) && !Object.values(R.tsR || {}).some((x) => x?.forceBoss?.act === R.act)) {
          bn.tsBossId = v; lean["b" + R.act] = eid;
        }
      }
      if (k === "stop" && !lean["s" + R.act]) {
        const node = (R.route || []).flat().find((n) => !n.done && n.type === "event" && n.dstop && n.dstop !== v && !n.tsRite && !n.monster && !n.dstopDone && n.row > R.row);
        const any = node || (R.route || []).flat().find((n) => !n.done && n.type === "event" && !n.dstop && !n.tsRite && !n.monster && !Object.keys(n).some((x) => /^ts[A-Z]/.test(x)) && n.row > R.row);
        if (any) { any.dstop = v; lean["s" + R.act] = eid; }
      }
    }
  });

  /* ── a word at the inn, now and then, about what they're still looking for ── */
  TS_EVENTS.on("stop:shown", ({ type }) => {
    if (type !== "camp" || !R || R.tsPrologue || R.tsQuestHinted === R.row) return;
    const open = Object.entries(Q).filter(([eid]) => inDeck(CARD[eid]) && !done(eid) && !thisRun()[eid]);
    if (!open.length || Math.random() > 0.45) return;
    R.tsQuestHinted = R.row;
    const [eid, q] = open[Math.floor(Math.random() * open.length)];
    const hint = q.steps[st(eid).step][1];
    setTimeout(() => { if (!document.querySelector(".tsb-talk")) say([[spk(eid), q.want], ["narrator", hint]]); }, 1600);
  });

  /* ── the reward, on deploy and on the card ── */
  TS_EVENTS.on("unit:deployed", ({ unit: u }) => {
    if (!u || u.tsQuestGift) return;
    const eid = EID[typeof baseCardId === "function" ? baseCardId(String(u.cardId || u.id || "")) : ""];
    if (!eid || !done(eid)) return;
    const r = Q[eid].reward;
    u.tsQuestGift = true;
    if (r.atk) u.atk += r.atk;
    if (r.hp) { u.hp += r.hp; u.max = (u.max || u.hp - r.hp) + r.hp; }
    if (r.armor) u.armor = Math.min(20, (u.armor || 0) + r.armor);
  });
  const BASE = {};
  function texts() {
    for (const [eid, q] of Object.entries(Q)) {
      const card = CARD[eid];
      const r = q.reward;
      const note = done(eid) ? ` ✦ ${q.name}: ${[r.atk && `+${r.atk} Attack`, r.hp && `+${r.hp} Health`, r.armor && `${r.armor} Armor`].filter(Boolean).join(", ")} on deploy.` : "";
      const set = (key, obj) => {
        if (!obj) return;
        if (!(key in BASE)) BASE[key] = obj.text || "";
        obj.text = BASE[key] + note;
      };
      set(card, C[card]);
      for (const p of Object.keys(cardUpgradePaths?.[card] || {})) {
        set(card + ":" + p, cardUpgradePaths[card][p]);
        set(`trained:${card}:${p}`, C[`trained:${card}:${p}`]);
      }
    }
  }
  texts();
  ["boar:open", "run:start", "menu:shown"].forEach((e) => TS_EVENTS.on(e, texts));
  window.tsQuestTexts = texts;

  /* ── the Codex: each face shows its quest ── */
  function questHtml(eid) {
    const q = Q[eid], s = st(eid).step;
    const steps = q.steps.map(([need, hint], i) => `<li class="${i < s ? "on" : i === s ? "next" : ""}">${i < s ? "✦" : i === s ? "◇" : "·"} ${i <= s ? esc(i < s ? hint.replace(/\.$/, "") + "." : hint) : "…"}${i === s && need.startsWith("with:") ? ` <em>Both in one run, or at the Boar once each has ridden with you.</em>` : ""}</li>`).join("");
    const away = s < 3 && story().freed?.[CARD[eid]] && !story().morning ? `<p class="tsq-away">Freed from the loop. The rest of this quest waits for the tales told after the Morning.</p>` : "";
    return `<div class="tsq-codex"><small>QUEST · ${esc(q.name.toUpperCase())} · ${Math.min(s, 3)} / 3</small><p>${esc(q.want)}</p><ol>${steps}</ol>${away}</div>`;
  }
  const priorCodex = window.codex;
  window.codex = codex = function (tab) {
    const r = priorCodex.apply(this, arguments);
    if (tab !== "heroes") return r;
    try {
      const box = document.querySelector("#modal .cx.cx-heroes");
      const arts = box ? [...box.querySelectorAll(".cxg-store article")] : [];
      const byName = {};
      for (const [eid] of Object.entries(Q)) byName[String(C[CARD[eid]]?.name || "").split(",")[0].trim().toLowerCase()] = eid;
      for (const a of arts) {
        if (a.classList.contains("cx-unmet") || a.querySelector(".tsq-codex")) continue;
        const n = (a.querySelector("h4")?.textContent || "").split(",")[0].trim().toLowerCase();
        const eid = byName[n] || Object.keys(Q).find((e) => { const sh = String(window.TS_ELITE_STORY?.[e]?.short || "").toLowerCase(); return sh && (n.startsWith(sh) || n.includes(sh)); });
        if (eid) a.querySelector(".cx-body")?.insertAdjacentHTML("beforeend", questHtml(eid));
      }
      box?.querySelector(".cxg-frame.cxg-on")?.click();
    } catch (e) { console.warn("quest codex", e); }
    return r;
  };

  const ACH = window.tsAchievements;
  if (ACH) {
    ACH.push(["quest_one", "Elites", "Something Found", "Finish an elite's quest.", () => Object.keys(Q).some(done), "✦"]);
    ACH.push(["quest_ten", "Elites", "What They Were Looking For", "Finish ten elite quests.", () => Object.keys(Q).filter(done).length >= 10, "✦"]);
    ACH.push(["quest_all", "Elites", "Nothing Left Unfound", "Finish every elite quest.", () => Object.keys(Q).every(done), "✦"]);
  }
})();
/* ── end ts-elite-quests ── */
