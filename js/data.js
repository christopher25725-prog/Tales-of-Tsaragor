/* Tales of Tsaragor — shared game data.
   One place for names and story text that several parts of the game use:
   the map, battles, the Horned Boar, the road story and the codex all read from here.
   Loaded before js/game.js. Plain data only: no game logic. */
window.TS_DATA = {
  // The three acts. `name` is the official region name everywhere in the game.
  acts: [
    { name: "The Riverside Road", short: "Riverside Road", tagline: "Ambushes, traps and opportunistic raiders",
      units: ["cutpurse", "slinger", "tollguard", "marauder", "knife_runner", "poacher", "road_trapper", "surgeon", "cutthroat_captain"] },
    { name: "The Ashen March", short: "Ashen March", tagline: "Disciplined formations and coordinated support",
      units: ["ashpike", "asharcher", "warhound", "bannerman", "shieldwall", "war_drummer", "arbalest", "field_medic", "ashen_sergeant", "sapper"] },
    { name: "The Bellless Abbey", short: "Bellless Abbey", tagline: "Sacrifice, healing and unnatural rites",
      units: ["choir", "penitent", "abomination", "shade", "wax_martyr", "confessor", "flesh_stitcher", "reliquary_keeper", "hollow_novice", "silent_executioner"] },
  ],
  // Names that were replaced. The smoke test fails if one shows up again.
  retiredNames: ["Warlands", "Bellbound Abbey", "Murrows Wings", "Scarelet", "commands a fractured band"],

  // Captains by company and slot, matching CO[company].caps[slot].
  // who / why are always shown; reckoning unlocks after reaching Act II with them.
  captains: [
    [
      { name: "Edric Murrow", who: "Last of the Murrow family. He runs the Wings like a household.", why: "To keep the company, and the name, alive.", reckoning: "His “dead” brother is in the Oath Collector's ledger: sold, not killed." },
      { name: "Mother Hettie Pratt", who: "A grinning, gap-toothed press-ganger, paid by the head.", why: "Wren pays her a bonus for every recruit delivered to the road.", reckoning: "Her quotas fed the abbey. Every Recruit she ever signed was a sold person." },
      { name: "Sergeant Ober Kael", who: "He drilled the army that lost the war.", why: "One command that doesn't end in a rout.", reckoning: "The Ash Marshal was his best student." }
    ],
    [
      { name: "Vessa Morn", who: "A plague-priestess. Blood is prayer, and the plague is a song.", why: "To prove the Crimson One is stronger than the silence.", reckoning: "The Ashen Abbess, her teacher, served both gods. The Crimson One wants the abbey, not the people in it." },
      { name: "Brother Holloway", who: "He wants a death that means something.", why: "He thinks the road is a good place to die.", reckoning: "His name has been in the book since he was a child. His parents sold him, and the goddess is still owed." },
      { name: "Ilse Varro", who: "A masked street preacher of rot and endings.", why: "She wants to preach at the abbey that silences everyone.", reckoning: "The Silent Abbot was her father. His vow is why she never stops talking." }
    ],
    [
      { name: "Greta Marl", who: "Grey and armoured. She keeps the paybook of her dead regiment.", why: "She owes the dead their wages.", reckoning: "The Field of Unburied Names is her regiment, and its paymaster sold them." },
      { name: "Tariq al-Sahir", who: "A young swordsman exiled from Basharra, who fights alone.", why: "He fled Ca'lestra's silencers at home, and found them here.", reckoning: "They are the same cult Khaled hunts. His old captain sold their company to it." },
      { name: "Old Mercy", who: "Will not die. Doesn't know why.", why: "Looking for the thing that keeps refusing him.", reckoning: "Forty years ago Helion offered him Draghul's deal and he refused. Ca'lestra wouldn't take him either." }
    ],
    [
      { name: "Tova Halden", who: "A red-haired handler who raised the Black-Maw Matriarch from a cub.", why: "To bring her wolf home, or put her down.", reckoning: "The pack was fed on abbey corpses on purpose. The collectors breed them." },
      { name: "Abram Odell", who: "An old healer of beasts, and of Grond.", why: "The collectors took his apprentices.", reckoning: "He finds them in the abbey kennels, half-stitched by Othren." },
      { name: "Sef", who: "Antlered, half-feral, hearing voices in running water.", why: "The black water called her by name.", reckoning: "The voices are the silenced, singing, and they want her to ring the bells." }
    ],
  ],

  // Boss story lines: `before` plays when the boss battle starts, `after` once it is won.
  // Speakers: "boss" is the boss itself, "narrator" is the keeper's caption.
  bosses: {
    castellan: { before: [["boss", "Cargo, cargo, cargo. And you. What are you carrying, captain?"]], after: [["narrator", "His tollbook falls open at your company's name. Already written."]] },
    matriarch: { before: [["narrator", "She was somebody's once. So were the bones in her den."]], after: [["narrator", "There's an old handler's collar around her neck. Somebody raised her. Somebody sold her pups."]] },
    abbess: { before: [["boss", "I offered the hunger my own flock. It wanted better meat."]], after: [["narrator", "She tried to serve two gods. Neither of them came for her at the end."]] },
    collector: { before: [["boss", "Every fallen soldier is a promise. I am here to collect."]], after: [["narrator", "His ledger is heavier than his purse. Read it."]] },
    marshal: { before: [["boss", "The banner still stands. The men under it are paid for."]], after: [["narrator", "The banner's yours if you want it. It's seen enough owners."]] },
    pitchmaster: { before: [["boss", "Every fire has a buyer."]], after: [["narrator", "Chalk marks all over the hill. One for every field he burned, and somebody paid for each."]] },
    abbot: { before: [["narrator", "He hasn't spoken in thirty years. He won't start for you."]], after: [["narrator", "He says one word as he falls. A woman's name. Then nothing at all."]] },
    warden: { before: [["boss", "Everything here has a place. Yours is ready."]], after: [["narrator", "His shelves go on further than the light does. Some of the relics have labels you recognise."]] },
    saint: { before: [["narrator", "Listen. No. That's the point. Listen."], ["boss", "Hush. Hush now. I know your name, captain. I know all of them."]], after: [] },
  },
  // Act I boss portraits (later bosses take theirs from their unit card).
  bossPortraits: { castellan: "assets/3d21a1c87f71.jpg", matriarch: "assets/5f1ee1444fd7.jpg", abbess: "assets/d685b5ecc91f.jpg" },

  // Monster lairs: which acts they appear in, and who posts the hunt.
  monsters: {
    skrall: { acts: [0], poster: "Stravos of Riverside", quote: "Axes for hands, I tell you! Axes! And he laughed!" },
    wyrm: { acts: [0], poster: "The Reedfolk of Hollowmere", quote: "It took the children's ferry and the ferryman. Bring us its scales." },
    hound: { acts: [1], poster: "The Hangman of Greyford", quote: "My dog got loose. It has not stopped hanging people since." },
    golem: { acts: [1, 2], poster: "Brother Fennick, the alchemist", quote: "I built it to carry ash. Please. Make it stop carrying things." },
    belleater: { acts: [2], poster: "The Last Bell-Ringer", quote: "It ate the bells. Then the ringers. I am the last. Kill it." },
  },

  // Elites and named mercenaries. `card` is the recruitable card, `bio` the first impression,
  // `tie` how they connect to the contract (shown once met). Named mercenaries have `named` and `title`.
  elites: {
    garran: { card: "garran_vale", act: 0, bio: "A heavy, patient man who has held the Blackroad toll for twenty years, and is missing an ear.", tie: "His toll was one of Wren's counting posts, and he knew what the marks meant." },
    maela: { card: "ts_elite_maela", act: 0, bio: "Smuggler queen of the Black Road: wire, snares, and a laugh you hear before you see her.", tie: "Her smugglers run people out of Wren's ledger, for a price." },
    orric: { card: "ts_elite_orric", act: 0, bio: "A giant with one iron hand, a devotee of Braz, the Keeper of Gates.", tie: "He was the Castellan's second at the Riverside fort, and opened its gate for every caravan of the paid." },
    rusk: { card: "ts_elite_rusk", act: 0, bio: "A levy sergeant with a ledger he can't read and a knife he can.", tie: "Tamsin Bloodledger paid his band's wages to the Oath Collector, and his men were sold as debtors." },
    hessa: { card: "ts_elite_hessa", act: 0, bio: "A quiet scout who talks to her crows more than to people.", tie: "She scouted routes for Wren's caravans, and saw where the escort really went." },
    bram: { card: "ts_elite_bram", act: 0, bio: "A charming deserter who always sits nearest the door.", tie: "He ran the night his regiment was marched to the Collector." },
    ysolda: { card: "ts_elite_ysolda", act: 0, bio: "Brisk, practical, always counting.", tie: "She quartermastered Wren's escort, and she packed the chains and the wax." },
    corven: { card: "ts_elite_corven", act: 0, bio: "A hard, upright officer who hangs deserters and sleeps well.", tie: "Wren paid him per neck, and the Castellan was his old commander." },
    sereth: { card: "sereth_cinder", act: 1, bio: "A Scarlet Plague confessor who smells of smoke and speaks softly.", tie: "His confessors burn villages that sell to the abbey before the silence can take them. “A burned man can't be silenced.”" },
    dorran: { card: "ts_elite_dorran", act: 1, bio: "A scarred shield-bearer who doesn't sit down in taverns.", tie: "Ashen Pike Square, where his unit held for nine days, was sold to the enemy on the tenth. The Reliquary Warden keeps his men's bones on a shelf." },
    kestrel: { card: "ts_elite_kestrel", act: 1, bio: "A soot-faced sapper with burnt fingertips and a nervous laugh.", tie: "The Pitchmaster taught her, and together they burned the villages that wouldn't sell." },
    mirelle: { card: "ts_elite_mirelle", act: 1, bio: "A tall, proud standard-bearer with an empty pole.", tie: "She carried the Ash Marshal's banner on the night he marched his own army into the Collector's camp." },
    varric: { card: "ts_elite_varric", act: 1, bio: "An ash-grey wolf with a split muzzle and a mane of old scars, leader of the Red-Maw pack. He cannot speak; Nara, Tova Halden and the keeper tell his story.", tie: "The collectors breed Black-Maw wolves on abbey corpses, and Rimefang's pack is what they hunt to stock their kennels." },
    tamsin: { card: "ts_elite_tamsin", act: 1, bio: "Sharp-tongued and precise, with ink on her fingers and blood on her ledger.", tie: "She pays the Oath Collector, routing soldiers' wages into debts he can buy." },
    halvek: { card: "ts_elite_halvek", act: 1, bio: "A gigantic brown bear marked by old spearheads, healed by Beastmasters after a siege. He cannot speak; Abram Odell and the keeper tell his story.", tie: "Othren once tried to stitch him into something for the abbey's kennels." },
    edris: { card: "ts_elite_edris", act: 1, bio: "A lean, stubborn warden of the mountain pass, who argues doctrine with anyone.", tie: "For years he raised his pikes and let the collectors' caravans through, because the papers were in order." },
    veska: { card: "veska_thorn", act: 2, bio: "A bounty hunter with a bell on her belt that never rings.", tie: "She hunts runaways and beasts for the abbey's bounty, and she knows something about the bells nobody else does." },
    motherwax: { card: "ts_elite_motherwax", act: 2, bio: "An old woman who never stops lighting candles, and never seems to speak above a whisper.", tie: "She keeps a candle for every voice Ca'lestra has taken." },
    othren: { card: "ts_elite_othren", act: 2, bio: "The abbey's surgeon: gentle hands, terrible work.", tie: "He stitches the paid into “processions” for the abbey, and he envies Draghul's iron-in-flesh work. He has studied Skrall from afar for years." },
    sistervale: { card: "ts_elite_sistervale", act: 2, bio: "A cantor who sings without sound. Her lips move, and the enemy goes still.", tie: "She gave her voice to Ca'lestra so the abbey would release her sisters. It didn't." },
    pale: { card: "ts_elite_pale", act: 2, bio: "The abbey's inquisitor, bloodless and courteous.", tie: "He takes confessions before the silencing, so the abbey knows what each voice is worth." },
    rhett: { card: "ts_elite_rhett", act: 2, bio: "A cheerful dead man.", tie: "He was one of the paid, and he walked back out of his grave because the Saint found his voice “too coarse”." },
    alwen: { card: "ts_elite_alwen", act: 2, bio: "A relic dealer with clever hands and a saint's smile.", tie: "She sells the bones of the silenced to Faraday's council as holy charms against the plague." },
    penitent: { card: "ts_elite_penitent", act: 2, bio: "A hooded penitent who doesn't know his own name. The account book has three for him.", tie: "He was there the night the bells came down." },
    mara: { card: "mara_vesk", named: true, title: "Mara Vesk, the Standardless", bio: "A hard-eyed former standard-bearer who will follow any captain who keeps faith with the wounded.", tie: "She threw down her colours rather than serve a company that sold its wounded to the Collector." },
    isel: { card: "isel_ash", named: true, title: "Isel of the Ash Choir", bio: "The last voice of the Ash Choir. She sings the names of the dead every night, all of them.", tie: "She knows the abbey's old hymns, the ones that name the dead instead of hiding them." },
    torren: { card: "torren_grey", named: true, title: "Torren Grey, the Last Shield", bio: "A grey, quiet shieldman who always sits with his back to the wall.", tie: "He held a ruined bridge alone so his company could flee. They were sold three miles on, and Orric kept the gate shut behind them." },
    nara: { card: "nara_fen", named: true, title: "Nara Fen, Wolf-Sister", bio: "A Beastmaster wolf-sister who shares her meat with whatever beast is nearest.", tie: "She believes beasts are worth more than coin, which makes her the only person on the road who can't be bought. That makes her dangerous to Wren." },
    brakkus: { card: "ts_brakkus", named: true, title: "Brakkus, the Waterboy", bio: "A young man with iron runes on his arm, who knew Skrall before Skrall became what he is.", tie: "The waterboy of Helion's company, hunting the people who were his family. Draghul's runes are on his arm too." },
  },

  // Each captain's own thread: one step per run with that captain.
  //   why:       first run with them, once the map is clear
  //   reckoning: a later run, on reaching Act II
  //   end:       a later run again. at "act3" = start of Act III; at "boss:<id>" = after beating that
  //              boss (the run is given that boss). Two choices; `cost: "gold"` spends the purse.
  // Speakers: "captain" (the captain leading), "keeper", "narrator", "boss" (the boss just fought).
  captainThreads: [
    [
      { // Edric Murrow, the Commander
        why: [["captain", "Murrow's Wings. My grandfather raised the first banner in a barn outside Faraday. We've never once missed a payday."], ["captain", "Forty soldiers, and I know every one of their mothers. That's how you run a company. Like a household."], ["narrator", "He says household the way other captains say fortress."]],
        reckoning: [["narrator", "The Oath Collector's ledger travels with the company now. Edric reads it at night, because somebody should."], ["captain", "'Aldric Murrow. Debtor. Sold on, Faraday to the abbey road.' Nine years ago."], ["captain", "We buried him. There was a coffin. My mother wore black for a year."], ["captain", "There was a coffin, and nobody looked inside it."]],
        end: { at: "act3",
          intro: [["narrator", "The black water under the abbey is still as glass. Edric kneels at the edge with a lantern."], ["captain", "Aldric."], ["narrator", "Something in the water turns its face towards the light. Its mouth opens. No sound comes out at all."], ["captain", "If anyone ever rang the bells, they'd all wake. Every one of them. Him too."]],
          choices: [
            { label: "Promise him the bells", lines: [["captain", "I'll ring for you. I don't know how yet. I'll ring."], ["narrator", "Edric leaves the lantern burning at the water's edge."]], summary: "He promised Aldric the bells." },
            { label: "Let him rest", lines: [["captain", "You were always the quiet one."], ["narrator", "Edric puts out the lantern and doesn't look back. He doesn't sleep that night, or the next."]], summary: "He let his brother rest in the silence." },
          ] } },
      { // Mother Hettie Pratt, the Recruiter
        why: [["captain", "Two silver a head, that's what Wren pays. Three if they can hold a spear the right way round."], ["captain", "I've filled more companies than any woman in Faraday. Don't look at me like that, dearie. Somebody has to."], ["keeper", "Hettie Pratt. She's sat at my corner table more often than Wren has."]],
        reckoning: [["captain", "I counted 'em, you know. Every head. Wrote 'em down neat in my rolls."], ["narrator", "The Collector's ledger has the same names in the same order, each one a day after hers."], ["captain", "Every recruit I ever sent down this road. He bought them all from Wren."], ["captain", "Two silver a head. That's what I got for them."]],
        end: { at: "act3",
          intro: [["narrator", "Hettie spreads her recruiting rolls on a drumhead by the fire. Thirty years of names."], ["captain", "Wren'll want these back. He pays a bonus for the full set."]],
          choices: [
            { label: "Burn the rolls", lines: [["captain", "There. Let him count that."], ["narrator", "The names go up one by one. Hettie reads each aloud before it burns. It takes until dawn."]], summary: "She burned her rolls and read every name aloud." },
            { label: "Ask Wren for a raise", lines: [["captain", "If I'm selling 'em, I'll sell 'em proper. Five a head, or he can find another Hettie."], ["keeper", "Wren paid it. That's the part I tell, when people ask me how bad it got."]], summary: "She asked Wren for five a head. He paid." },
          ] } },
      { // Sergeant Ober Kael, the Drillmaster
        why: [["captain", "I drilled the Ninth for six years. Best formation in the Ashen March."], ["captain", "We lost anyway. Formation doesn't help when your own commander sells the field."], ["captain", "One command. One. That doesn't end in a rout. That's all I want before I'm done."]],
        reckoning: [["narrator", "A torn standard by the roadside, the Ninth's colours under the ash."], ["captain", "The Ash Marshal. They say he marched his own army into the Collector's camp, on purpose."], ["captain", "Hadrin. That's his name. Best I ever trained. Kept his spacing perfect, even running."], ["captain", "I taught him that."]],
        end: { at: "boss:marshal",
          intro: [["narrator", "The Ash Marshal kneels in the ash with his banner across his knees. He knows the voice before he sees the face."], ["boss", "Sergeant. You always said: hold the line until you're told."], ["captain", "Nobody told you, Hadrin. You told yourself."]],
          choices: [
            { label: "Break him", lines: [["captain", "Strip his colours. He doesn't carry a banner again."], ["narrator", "Ober snaps the standard's pole across his knee. It's the first order he's given in years that nobody questions."]], summary: "He broke the Ash Marshal and his banner." },
            { label: "Offer him the Wings' colours", lines: [["captain", "Get up. Fall in. You march under the Wings now, and you march behind me."], ["narrator", "The Marshal takes his place at the back of the column, and keeps his spacing perfect."]], summary: "He gave the Ash Marshal a place in the Wings." },
          ] } },
    ],
    [
      { // Vessa Morn, the Ritualist
        why: [["captain", "Blood is a prayer, captain. The plague is the hymn it answers."], ["captain", "The Crimson One sings louder than any silence. I'm here to prove it, in front of the whole abbey."], ["narrator", "Her followers hum while they march. Nobody has asked them to stop."]],
        reckoning: [["captain", "The Ashen Abbess taught me every rite I know."], ["captain", "She served two gods at once. The Crimson One in the chapel, the silence in the crypt below."], ["captain", "And the Crimson One knew. It doesn't want the people in that abbey, captain. It wants the abbey."]],
        end: { at: "act3",
          intro: [["narrator", "The abbey walls sweat in the heat of Vessa's censers. The plague is close enough to taste."], ["captain", "One hymn, and it walks in through the front door. Every silenced throat in there, rotting and loud."]],
          choices: [
            { label: "Sing the plague in", lines: [["captain", "Sing with me, then. Loudly."], ["narrator", "The plague takes the abbey in a night. It is very loud. Nobody who hears it will ever call it a victory."]], summary: "She sang the plague into the abbey." },
            { label: "Abandon her god", lines: [["captain", "No. It wants the walls, not them. I won't be its door."], ["narrator", "Vessa empties her censers into the ditch. The humming stops. Her followers look at her like orphans."]], summary: "She abandoned the Crimson One." },
          ] } },
      { // Brother Holloway, the Martyr
        why: [["captain", "Everyone dies, captain. I'd like mine to mean something. The road seems as good a place as any to look."], ["narrator", "Holloway walks at the front of every march, where the arrows come first. The company has stopped trying to talk him out of it."]],
        reckoning: [["captain", "My name is in the book."], ["captain", "Here. 'Holloway, a child, given by his parents in payment of a debt.' Thirty years ago. They signed, and then they… didn't send me."], ["captain", "The goddess is still owed, captain. She's been waiting my whole life. I think I always knew."]],
        end: { at: "act3",
          intro: [["narrator", "At the abbey gate, a tongueless monk holds out a bowl of wax. It is meant for Holloway. It always was."], ["captain", "If I go in, the debt is settled, and every name after mine on that page goes free. Seventeen of them. I counted."]],
          choices: [
            { label: "Let him go", lines: [["captain", "That's a death that means something. Seventeen. It's a good number."], ["narrator", "Holloway stops his own ears with the wax and walks in. Seventeen debtors wake up free in Faraday, and never learn why."]], summary: "He gave his voice so that seventeen others went free." },
            { label: "Refuse his sacrifice", lines: [["captain", "…You'd stop me. Of course you would. You're that kind of captain."], ["narrator", "He stays. He doesn't thank you. The bowl of wax is still waiting at the gate when you leave."]], summary: "You refused his sacrifice. The debt is still owed." },
          ] } },
      { // Ilse Varro, the Herald
        why: [["captain", "The abbey silences everyone who walks through its doors. So I'll walk through them talking."], ["captain", "I've preached rot and endings on every street corner in Faraday. People throw things. Silence doesn't throw anything. I find that worse."]],
        reckoning: [["narrator", "In the Collector's ledger, among the abbey's purchases: 'One abbot, voluntary. Vow of silence, from the day of his daughter's birth.'"], ["captain", "…Varro. He signed it Varro."], ["captain", "My father didn't die, captain. He went silent on purpose. The day I was born."], ["captain", "So I never stop talking. I suppose you've noticed."]],
        end: { at: "boss:abbot",
          intro: [["narrator", "The Silent Abbot lies on the chapel floor. His lips move once. A woman's name."], ["captain", "Ilse. That's me. He said my name."], ["narrator", "On the lectern beside him lies the book: every name the abbey has silenced."]],
          choices: [
            { label: "Read every name aloud", lines: [["captain", "If he can say one name, I can say all of them."], ["narrator", "Ilse reads until her voice breaks, and then she reads in a whisper. It takes three days. The abbey has never been so loud."]], summary: "She read every name in the book aloud." },
            { label: "Read only his", lines: [["captain", "Berthold Varro. Father. There. Now somebody's said it."], ["narrator", "She closes the book. The other names will have to wait for someone with more voice left."]], summary: "She spoke her father's name and closed the book." },
          ] } },
    ],
    [
      { // Greta Marl, the Veteran
        why: [["captain", "This is the paybook of the Grey Fourth. Two hundred and twelve names. I was the paymaster's clerk."], ["captain", "None of them were ever paid. I owe the dead their wages, and I mean to settle."]],
        reckoning: [["narrator", "A field off the march road, ankle-deep in old helmets. The locals call it the Field of Unburied Names."], ["captain", "Grey Fourth. These are the Grey Fourth. The paymaster told us they deserted."], ["captain", "He sold them, captain. The whole regiment. And kept their wages twice."]],
        end: { at: "act3",
          intro: [["captain", "I know what they're owed now. Two hundred and twelve, at a silver a month, for nine months."], ["narrator", "She looks at the company's purse, and then at you."]],
          choices: [
            { label: "Pay the dead in full (spend all your gold)", cost: "gold", lines: [["narrator", "Greta digs a grave for every name in the paybook and puts a silver coin in each. It is the first true burial on the Riverside road."], ["narrator", "The company goes hungry for a week, and nobody complains."]], summary: "She paid the Grey Fourth in full and buried them." },
            { label: "Keep the gold for the living", lines: [["captain", "…The living are owed too. I know. I know."], ["narrator", "She closes the paybook. She never opens it again, but she never puts it down either."]], summary: "She kept the wages for the living." },
          ] } },
      { // Tariq al-Sahir, the Exile
        why: [["captain", "In Basharra they cut the ears from people who talk too much. I talked too much."], ["captain", "So I ran north. Far enough, I thought, that nobody here would know the word Ca'lestra."]],
        reckoning: [["narrator", "The prayer cut into the abbey road's milestones is in Basharran script."], ["captain", "The same cult. The same silencers Khaled hunts in the Basharran streets. I thought I had left them behind."], ["captain", "My old captain knew. He sold our company to them for passage north. I was the only one who got off the boat."]],
        end: { at: "act3",
          intro: [["captain", "I wasn't running away from them, captain. I was running ahead of them. They were always coming here."], ["narrator", "That night Tariq writes a letter to a guardsman in Basharra named Khaled al-Kazim. He holds it over the fire for a long time."]],
          choices: [
            { label: "Send the letter", lines: [["captain", "Tell him everything. The abbey, the wax, the road. Let them be hunted at both ends."]], summary: "He wrote to Khaled. The cult is hunted at both ends now." },
            { label: "Burn it and stand here", lines: [["captain", "No. If I write, they'll know where I am. Let them come. I'm done running."], ["narrator", "The letter curls in the fire. Tariq sharpens his sword until morning."]], summary: "He stopped running and stayed to fight." },
          ] } },
      { // Old Mercy, the Undying
        why: [["captain", "Seventy-one years old. Stabbed nine times, hanged once, drowned twice. Still here."], ["captain", "Something keeps refusing me, captain. I'd like to meet it and ask why."]],
        reckoning: [["captain", "Forty years ago a handsome young captain came to my camp. Golden hair. Offered me iron for blood."], ["captain", "Helion. I told him no. Then the abbey offered me silence, and I told it no as well."], ["captain", "Neither god wants a man who's said no to both. That's what keeps refusing me. Isn't that a joke."]],
        end: { at: "act3",
          intro: [["narrator", "At the edge of the black water, Old Mercy wades in up to his knees. Nothing reaches for him. Nothing ever has."], ["captain", "Neither of them can touch me, so I can stand where they can't. If anyone ever rings those bells, you'll want a man in the water who can't drown."]],
          choices: [
            { label: "Ask him to stand in the water", lines: [["captain", "Then I'll wait here. I'm good at waiting."]], summary: "He promised to stand in the black water when the bells ring." },
            { label: "Let him walk away", lines: [["captain", "Seventy-one years. Maybe it's time something got to refuse me."], ["narrator", "He wades out and wrings out his socks, and doesn't look at the water again."]], summary: "He walked away from the water." },
          ] } },
    ],
    [
      { // Tova Halden, the Packleader
        why: [["captain", "See this collar? Black-Maw cub, all paws and teeth. I raised her on goat's milk."], ["captain", "The collectors took her. I'm going to bring my wolf home. Or put her down. I'll know which when I see her eyes."]],
        reckoning: [["captain", "The pack was fed on abbey corpses, captain. Not by chance. On purpose."], ["captain", "The collectors breed them. Grow them big on the dead, then sell them to the abbey's kennels. My girl was the first."]],
        end: { at: "boss:matriarch",
          intro: [["narrator", "The Matriarch lies in the pines, breathing slow. Behind her, in the den: three pups."], ["captain", "Easy, girl. Easy. It's me."], ["narrator", "The great wolf looks at the collar on Tova's belt, and closes her eyes."]],
          choices: [
            { label: "End the Black-Maw line", lines: [["captain", "No more. Not one more of them fed on the dead."], ["narrator", "Tova does it quickly, all four, and buries them under the pines. She keeps the collar."]], summary: "She ended the Black-Maw line." },
            { label: "Take the pups and lead them", lines: [["captain", "They'll eat what I give them. Goat's milk. Same as she did."], ["narrator", "Three black pups follow the company out of the pines. The collectors will want them back. Let them try."]], summary: "She took the Matriarch's pups and leads the Black-Maw line." },
          ] } },
      { // Abram Odell, the Keeper
        why: [["captain", "Healed beasts for fifty years. Horses, hounds, one very bad-tempered bear."], ["captain", "The collectors took my apprentices. Two boys and a girl. Good with the animals. That's why they were taken."]],
        reckoning: [["narrator", "In the Collector's ledger: 'Three apprentices, beast-trained. Sold to the abbey kennels. For the surgeon's use.'"], ["captain", "The surgeon. Othren."], ["captain", "He stitches people into the dogs, captain. Or the dogs into people. I'd heard the stories. I didn't believe them."]],
        end: { at: "act3",
          intro: [["narrator", "The abbey kennels stink of wax and wet fur. In the cages: stitched beasts, and three young people who still flinch at their own names."], ["captain", "I can lead the beasts out quietly, or I can carry the children. Not both. Othren's watchers will hear the cages."]],
          choices: [
            { label: "Save the beasts", lines: [["captain", "The children are past saving. I know what stitching does. The beasts can still run."], ["narrator", "The beasts pour out into the dark. Abram doesn't look back at the cages."]], summary: "He freed the beasts and left his apprentices." },
            { label: "Save the children", lines: [["captain", "Whatever's left of them, it's theirs. Help me carry them."], ["narrator", "The beasts howl as the cages close behind them. Abram hears it for the rest of his life."]], summary: "He carried his apprentices out and left the beasts." },
          ] } },
      { // Sef, the Wildcaller (her thread is needed for the true ending)
        why: [["captain", "The river talks. Not to everyone. To me."], ["captain", "It said my name. My old name, from before the antlers. Then it said: come down the Riverside road."]],
        reckoning: [["captain", "The voices in the water. I know what they are now."], ["captain", "They're the silenced. All of them, singing under the water where nobody can hear."], ["captain", "They want the bells, captain. They're asking me to ring the bells."]],
        end: { at: "act3",
          intro: [["narrator", "Sef lies on the bank of the black water with one ear pressed to the surface, for a long time."], ["captain", "I hear what the bells will do. All of it. The voices, the goddess, Faraday. And us."], ["captain", "When the bells ring, somebody has to keep ringing them. For ever."]],
          choices: [
            { label: "Ask her who", lines: [["captain", "Us, captain. The whole company. I can hear our voices in the water too, ringing."]], summary: "Sef heard what the bells will cost: the whole company." },
            { label: "Tell her to stop listening", lines: [["captain", "Too late. You can't unhear a river."], ["narrator", "She doesn't say what she heard. She doesn't have to. She starts teaching the company the old bell-ringers' changes, in the evenings."]], summary: "Sef heard what the bells will cost, and started teaching the company to ring." },
          ] } },
    ],
  ],
};
