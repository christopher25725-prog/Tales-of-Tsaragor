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
      { name: "Mother Hettie Pratt", who: "A grinning, gap-toothed press-ganger. Two silver a head. Three if they can hold a spear the right way round.", why: "Wren pays her a bonus for every recruit delivered to the road.", reckoning: "Her quotas fed the abbey. Every Recruit she ever signed was a sold person." },
      { name: "Sergeant Ober Kael", who: "He drilled the army that lost the war. Still drills it, in his sleep.", why: "One command that doesn't end in a rout.", reckoning: "The Ash Marshal was his best student." }
    ],
    [
      { name: "Vessa Morn", who: "A plague-priestess. Blood is prayer, and the plague is a song.", why: "To prove the Crimson One is stronger than the silence.", reckoning: "The Ashen Abbess, her teacher, served both gods. The Crimson One wants the abbey, not the people in it." },
      { name: "Brother Holloway", who: "He wants a death that means something.", why: "He thinks the road is a good place to die.", reckoning: "His name has been in the book since he was a child. His parents sold him, and the goddess is still owed." },
      { name: "Ilse Varro", who: "A masked street preacher of rot and endings. Never stops talking. Never.", why: "She wants to preach at the abbey that silences everyone.", reckoning: "The Silent Abbot was her father. His vow is why she never stops talking." }
    ],
    [
      { name: "Greta Marl", who: "Grey and armoured. She keeps the paybook of her dead regiment.", why: "She owes the dead their wages.", reckoning: "The Field of Unburied Names is her regiment, and its paymaster sold them." },
      { name: "Tariq al-Sahir", who: "A young swordsman exiled from Basharra, who fights alone.", why: "He fled Ca'lestra's silencers at home, and found them here.", reckoning: "They are the same cult Khaled hunts. His old captain sold their company to it." },
      { name: "Old Mercy", who: "Will not die. Doesn't know why. Drinks like he's trying.", why: "Looking for the thing that keeps refusing him.", reckoning: "The winter after he sold his camp, Helion offered him Draghul's deal, and he refused. Ca'lestra wouldn't take him either." }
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
    abbot: { before: [["narrator", "He hasn't spoken in twenty years. He won't start for you."]], after: [["narrator", "He says one word as he falls. A woman's name. Then nothing at all."]] },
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
    ysolda: { card: "ts_elite_ysolda", act: 0, bio: "Brisk. Practical. Always counting. Spoons, mostly.", tie: "He quartermastered Wren's escort, and he packed the chains and the wax." },
    corven: { card: "ts_elite_corven", act: 0, bio: "A hard, upright officer who hangs deserters and sleeps well.", tie: "Wren paid him per neck, and the Castellan was his old commander." },
    sereth: { card: "sereth_cinder", act: 1, bio: "A Scarlet Plague confessor. Smells of smoke. Speaks softly. You lean in, and wish you hadn't.", tie: "His confessors burn villages that sell to the abbey before the silence can take them. “A burned man can't be silenced.”" },
    dorran: { card: "ts_elite_dorran", act: 1, bio: "A scarred shield-bearer who doesn't sit down in taverns.", tie: "Ashen Pike Square, where his unit held for nine days, was sold to the enemy on the first. The Reliquary Warden keeps his men's bones on a shelf." },
    kestrel: { card: "ts_elite_kestrel", act: 1, bio: "A soot-faced sapper with burnt fingertips and a nervous laugh.", tie: "Gideon Tarr, the Pitchmaster, was her captain. At Graincross he told her to light the fuse, and she lit it without checking who was still in the mill." },
    mirelle: { card: "ts_elite_mirelle", act: 1, bio: "A tall, proud standard-bearer with an empty pole.", tie: "She carried the Ash Marshal's banner on the night he marched his own army into the Collector's camp." },
    varric: { card: "ts_elite_varric", act: 1, bio: "An ash-grey wolf with a split muzzle and a mane of old scars, leader of the Red-Maw pack. He cannot speak; Nara, Tova Halden and the keeper tell his story.", tie: "The collectors breed Black-Maw wolves on abbey corpses, and Rimefang's pack is what they hunt to stock their kennels." },
    tamsin: { card: "ts_elite_tamsin", act: 1, bio: "Sharp-tongued and precise, with ink on his fingers and blood on his ledger.", tie: "He pays the Oath Collector, routing soldiers' wages into debts he can buy." },
    halvek: { card: "ts_elite_halvek", act: 1, bio: "A gigantic brown bear marked by old spearheads, healed by Beastmasters after a siege. He cannot speak; Abram Odell and the keeper tell his story.", tie: "Othren once tried to stitch him into something for the abbey's kennels." },
    edris: { card: "ts_elite_edris", act: 1, bio: "A lean, stubborn warden of the mountain pass, who argues doctrine with anyone.", tie: "For years he raised his pikes and let the collectors' caravans through, because the papers were in order." },
    veska: { card: "veska_thorn", act: 2, bio: "A bounty hunter with a bell on her belt that never rings.", tie: "She hunts runaways and beasts for the abbey's bounty, and she knows something about the bells nobody else does." },
    motherwax: { card: "ts_elite_motherwax", act: 2, bio: "An old woman who never stops lighting candles, and never seems to speak above a whisper.", tie: "She keeps a candle for every voice Ca'lestra has taken." },
    othren: { card: "ts_elite_othren", act: 2, bio: "The abbey's surgeon: gentle hands, terrible work.", tie: "He stitches the paid into “processions” for the abbey, and he envies Draghul's iron-in-flesh work. He has studied Skrall from afar for years." },
    sistervale: { card: "ts_elite_sistervale", act: 2, bio: "A cantor who sings without sound. Her lips move, and the enemy goes still.", tie: "She gave her voice to Ca'lestra so the abbey would release her sisters. It didn't." },
    pale: { card: "ts_elite_pale", act: 2, bio: "The abbey's inquisitor, bloodless and courteous.", tie: "He takes confessions before the silencing, so the abbey knows what each voice is worth." },
    rhett: { card: "ts_elite_rhett", act: 2, bio: "Rhett Gareth of House Sunderlin. A cheerful dead man who stitches himself back together with needle and thread. Smells of the fish market in high summer. Don't mention it.", tie: "He died sixty-four years ago, and Talora, the goddess he pledged himself to, wouldn't take him. Every time something kills him, it keeps a piece of his soul. Grond has three. Tigress has one." },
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
        reckoning: [["narrator", "The Oath Collector's ledger travels with the company now. Edric reads it at night, because somebody should."], ["captain", "'Osmund Murrow. Debtor. Sold on, Faraday to the abbey road.' Nine years ago."], ["captain", "We buried him. There was a coffin. My mother wore black for a year."], ["captain", "There was a coffin, and nobody looked inside it."]],
        end: { at: "act3",
          intro: [["narrator", "The black water under the abbey is still as glass. Edric kneels at the edge with a lantern."], ["captain", "Osmund."], ["narrator", "Something in the water turns its face towards the light. Its mouth opens. No sound comes out at all."], ["captain", "If anyone ever rang the bells, they'd all wake. Every one of them. Him too."]],
          choices: [
            { label: "Promise him the bells", lines: [["captain", "I'll ring for you. I don't know how yet. I'll ring."], ["narrator", "Edric leaves the lantern burning at the water's edge."]], summary: "He promised Osmund the bells." },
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
        reckoning: [["captain", "Fifteen winters ago a handsome captain came to my camp. Gold on his shoulders, not a scratch on him, and no company behind him. Offered me iron for blood."], ["captain", "Helion. He'd taken it himself that autumn, and he wanted somebody to tell him it was a good bargain. I told him no. Then the abbey offered me silence, and I told it no as well."], ["captain", "Neither god wants a man who's said no to both. That's what keeps refusing me. Isn't that a joke."]],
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

/* ── elite arcs: every connection as a three-part story ──
   meet (part 1) → rift (part 2) → one of the ends (part 3). The first end whose `if`
   holds is told; the last end has no `if` and is the default. Conditions, all must hold:
   "path:<elite>:<path>" (that upgrade path was ever taken), "killed:<elite>", "spared:<elite>",
   "found:<key>=<value>" (a story flag). `is` says how the pair ended up: "bond", "rival" or
   "peace". Speakers: "elite:<id>", keeper, narrator, reiner, wren. Engine: js/game/18-elite-stories.js. */
TS_DATA.eliteArcs = [
  { a: "garran", b: "mara", title: "The Eleven",
    meet: [["keeper", "Garran Vale and Mara Vesk, at the Boar's longest table. Nobody else sits there tonight."], ["elite:garran", "I brought money. Everything I took at the toll that year."], ["elite:mara", "I don't want your money. I want their names. All eleven."], ["elite:garran", "I didn't take names. I took heads. That's the whole of it."], ["keeper", "Neither of them can give the other what they want. They sit there until closing anyway."]],
    rift: [["narrator", "Garran lays a receipt on the table, stained and folded small. The Collector's mark is in the corner."], ["elite:garran", "I went back for it. Eleven names, and a price beside each one. And my share, at the bottom."], ["elite:mara", "You were paid twice. Once by the toll, once by him."], ["elite:garran", "I was. I've brought that money too."], ["elite:mara", "Keep it. Buy a rope with it. I'm keeping the names."]],
    ends: [
      { if: ["killed:garran"], is: "peace", lines: [["narrator", "You tell Mara how Garran died. A road she's never walked. A night she doesn't remember. She listens to all of it."], ["narrator", "Then she looks across the room. Garran's at the bar, alive, counting his coins twice."], ["elite:mara", "Then I'd better give him the names while he's still breathing. This time."]] },
      { if: ["killed:mara"], is: "peace", lines: [["elite:garran", "You say she's dead. She's sitting right there, captain. Picking her teeth with my knife."], ["narrator", "He gets up anyway. Walks over. Gives her the eleven names. Just in case you're right."]] },
      { if: ["path:garran:paid"], is: "bond", lines: [["narrator", "Garran paid every family on the receipt, one by one, on foot. Mara rode beside him to make sure he did."], ["elite:mara", "Eleven doors. He knocked on every one of them himself."], ["elite:garran", "She still wants my other ear."], ["elite:mara", "I'm keeping it as a debt. Debts are how you know who your friends are."]] },
      { if: ["path:garran:oath"], is: "rival", lines: [["keeper", "The night of the old oath, you kept Garran. Mara walked out of the inn and didn't look back."], ["elite:garran", "She left the receipt on the table. Eleven names. She didn't need it. She's known them by heart for ten years."]] },
      { if: ["path:mara:standard"], is: "rival", lines: [["keeper", "You kept Mara. Garran walked out into the rain with his receipt in his fist."], ["elite:mara", "I raised the old standard again. Eleven names sewn on the back. His isn't one of them, and it never will be."]] },
      { if: ["path:mara:heartless"], is: "rival", lines: [["elite:mara", "I took the other ear, captain. He held still for it."], ["keeper", "And?"], ["elite:mara", "And nothing. It didn't bring anyone back. I knew it wouldn't. I did it anyway."]] },
      { is: "peace", lines: [["narrator", "Garran and Mara share the long table again. He reads a name aloud; she answers with the man's face, his laugh, the song he sang badly."], ["keeper", "Nothing's forgiven. But something's been said. In my trade, that's the rarer thing."]] },
    ] },

  { a: "garran", b: "orric", title: "The Same Seal",
    meet: [["elite:orric", "Your toll was worse than my gate."], ["elite:garran", "Your gate killed a company."], ["elite:orric", "Your toll sold one."], ["keeper", "I'll settle it. Both. Both were worse. Drink."]],
    rift: [["narrator", "Orric spreads two papers side by side: the order that kept his gate shut, and the quota that filled Garran's toll."], ["elite:orric", "Look at the seal."], ["elite:garran", "Wren's."], ["elite:orric", "Then we were never two men doing two wrong things, Garran. We were one man, in two places, doing his."]],
    ends: [
      { if: ["path:orric:keeper"], is: "bond", lines: [["narrator", "Orric stands behind Garran on the road now, a gatekeeper with no gate but one man to keep."], ["elite:orric", "I held a gate shut for Wren. I'll hold one open for him."], ["elite:garran", "He means me. He's terrible at speeches."]] },
      { if: ["killed:garran"], is: "peace", lines: [["elite:orric", "Some road where he didn't come back, you say. And I carried both papers alone."], ["narrator", "Orric looks at Garran, alive, arguing with Reiner about a tab."], ["elite:orric", "Then I'll carry them with him. While he's here to argue."]] },
      { is: "peace", lines: [["elite:garran", "One man in two places. I'd rather it was two men in one place, drinking."], ["elite:orric", "That can be arranged."], ["keeper", "It's been arranged. Sit down, both of you."]] },
    ] },

  { a: "orric", b: "torren", title: "The Gate",
    meet: [["elite:orric", "Torren. I kept the gate shut. I heard you outside. I heard all of it."], ["elite:torren", "I know. I saw the order."], ["elite:orric", "I'm sorry isn't—"], ["elite:torren", "No. It isn't. Sit down anyway, Orric."]],
    rift: [["elite:torren", "Say their names. My company. You were behind the gate. You heard them."], ["elite:orric", "Dace. Willem. The two Harrow brothers. A girl who sang. I counted them, Torren. Counting was what we did."], ["narrator", "Torren hits him once, hard. Orric doesn't raise his hands. He doesn't fall, either."], ["elite:torren", "You counted. And then you opened the gate in the morning and let the wagons out."]],
    ends: [
      { if: ["path:torren:shield"], is: "bond", lines: [["narrator", "Torren takes the place at Orric's side, shield up, the way he once stood for his own company."], ["elite:torren", "You held a gate shut against me. I'll hold one open with you. Until it's even."], ["elite:orric", "It won't ever be even."], ["elite:torren", "No. So I'll be here a long time."]] },
      { if: ["path:torren:sold"], is: "rival", lines: [["elite:torren", "I sold my shield in the end. To the highest bidder, like everyone else on this road."], ["elite:orric", "To whom?"], ["elite:torren", "Does it matter? Not to you. You'd only count it."]] },
      { if: ["path:orric:revenant"], is: "peace", lines: [["elite:orric", "I died once, Torren. On the road. It didn't take. I think it was waiting for you to forgive me."], ["elite:torren", "Then it'll wait a long time. Get up. You're blocking the fire."]] },
      { is: "peace", lines: [["keeper", "They sit with their backs to the same wall now. Not friends. Two men who heard the same night from opposite sides of a gate."]] },
    ] },

  { a: "maela", b: "motherwax", title: "No Candle for Tobin",
    meet: [["elite:maela", "Mother. You keep candles for the taken. A boy, called Tobin. Crooked tooth."], ["elite:motherwax", "There are a great many candles in that cart, dear. I'll look for him. It'll take me some nights."], ["narrator", "Maela sits up with her the first night and reads the names by their own light, and she doesn't say one of them out loud."]],
    rift: [["elite:maela", "You're down to the last box."], ["elite:motherwax", "I am, and he isn't in it."], ["elite:maela", "Then he's dead."], ["elite:motherwax", "If the abbey had his voice, I'd have his candle. He still has it, dear. That isn't the same as being safe. Not up there."]],
    ends: [
      { if: ["path:maela:queen"], is: "bond", lines: [["narrator", "Maela comes back from the Black Road with a grown man in tow. He has a crooked tooth, and he flinches at his own name."], ["elite:maela", "No candle, you said."], ["elite:motherwax", "Whenever you like, Tobin. There's no hurry here."], ["narrator", "It takes him the whole evening. Then he asks somebody to pass the salt, and for a while nobody at the table can answer him."]] },
      { if: ["path:maela:turncoat"], is: "rival", lines: [["narrator", "Maela sold the Black Road's routes to the abbey's collectors. Every one of them."], ["elite:motherwax", "I've lit a new candle, dear. A tall one."], ["elite:maela", "Whose?"], ["elite:motherwax", "Yours."]] },
      { is: "peace", lines: [["narrator", "Every night Maela asks her, and every night Mother Wax shakes her head. It's the only no that Maela Blackroad has ever been glad to hear."], ["elite:motherwax", "Ask me again tomorrow, dear. That's all hoping is."]] },
    ] },

  { a: "rusk", b: "tamsin", title: "Forty Names",
    meet: [["elite:rusk", "These are my papers. The ones I signed. Read them to me."], ["elite:tamsin", "…All of them?"], ["elite:rusk", "Every name."], ["narrator", "He reads forty names aloud. Then he opens his purse."], ["elite:tamsin", "I owe you, sergeant. I'll pay. All of it."]],
    rift: [["elite:rusk", "You've been paying. A coin here, a coin there. Why?"], ["elite:tamsin", "Because I sold your levy to keep my daughter off a wagon. Elin. She's nine."], ["narrator", "Rusk is quiet for a long time."], ["elite:rusk", "I had a girl too, once. I didn't keep her either. Different wagon. Same road."]],
    ends: [
      { if: ["killed:tamsin"], is: "peace", lines: [["elite:rusk", "You say he died owing me. He's over there. Breathing. Owing me."], ["narrator", "Rusk sits down beside Tamsin and makes him read the forty names out loud. All of them. Just in case."]] },
      { if: ["path:rusk:paid"], is: "bond", lines: [["elite:rusk", "Paid in full. Every coin he owed me. And then he kept paying."], ["elite:tamsin", "I'm buying Elin's bond, sergeant. Your coin's in it. So's your name, next to mine, as witness."], ["elite:rusk", "I can't read it."], ["elite:tamsin", "I'll read it to you. Every word. Twice."]] },
      { if: ["path:tamsin:ledger"], is: "rival", lines: [["narrator", "The Blood Ledger has a red page now. Rusk's name is on it, under 'debts not worth collecting'."], ["elite:rusk", "He stopped paying. Said grief's a bad investment."], ["keeper", "He's wrong. It's the only one that never stops paying out."]] },
      { is: "peace", lines: [["narrator", "Tamsin reads Rusk his papers again, one name a night. Rusk always asks for the last one twice. It's his own."]] },
    ] },

  { a: "bram", b: "corven", title: "The Rope",
    meet: [["keeper", "The hangman and the deserter. I've taken Corven's rope and Bram's knife. They can have them back when they've talked."], ["elite:corven", "I'd have hanged you, Redknife. Without blinking."], ["elite:bram", "I know. I ran from men like you. Turns out you were sold too."], ["elite:corven", "…Turns out."]],
    rift: [["elite:corven", "Hob Tanner. Lenny Fisk. The Fisher boy, nobody knew his name. Your regiment?"], ["elite:bram", "Mine. They ran a month after I did. How do you know their names?"], ["elite:corven", "I hanged them. At the Dry Ford. I wrote the names down after. I always wrote the names down."], ["narrator", "Bram's hand goes to his empty belt, where I've taken his knife. Rules of the house."]],
    ends: [
      { if: ["path:bram:sworn"], is: "bond", lines: [["elite:bram", "I swore my knife to the company. Corven swore his rope to it too. Funny pair of oaths."], ["elite:corven", "I cut the rope into three pieces. One for each of them. Bram buried them at the Dry Ford."], ["elite:bram", "He dug. I watched. Seemed fair."]] },
      { if: ["path:corven:breaker"], is: "bond", lines: [["elite:corven", "I broke the gate at the Collector's camp. The one I used to guard the deserters behind."], ["elite:bram", "Forty men walked out. He stood aside and let them. Didn't write down a single name."]] },
      { if: ["path:corven:iron"], is: "rival", lines: [["elite:corven", "Order is order. Deserters are deserters. I was sold, Redknife. That doesn't make the law wrong."], ["elite:bram", "I sleep with my knife now, captain. Under the pillow. Facing his bedroll."]] },
      { if: ["path:corven:lord"], is: "rival", lines: [["narrator", "Lord Marshal Corven hangs his first deserter on the march, in the morning, with the company watching."], ["elite:bram", "Hob Tanner, Lenny Fisk, the Fisher boy, and now this one. He's still writing them down."]] },
      { is: "peace", lines: [["keeper", "Bram got his knife back. Corven got his rope. Neither of them has used either on the other. In this inn, that's a treaty."]] },
    ] },

  { a: "hessa", b: "nara", title: "The Stream",
    meet: [["narrator", "Hessa and Nara draw the collectors' trails on the Boar's table in spilled ale. Crows on one side, wolves on the other."], ["elite:nara", "Here, and here. They bring them up the stream so the dogs lose the scent."], ["elite:hessa", "My crows can see the stream. Your wolves can close it."], ["keeper", "Wipe my table when you're done planning your war."]],
    rift: [["elite:hessa", "We followed it. Your stream. It ends at the abbey kennels."], ["elite:nara", "I know where it ends."], ["elite:hessa", "My sister's crow came back from there. Without her."], ["elite:nara", "My wolf went in there a cub and came out the Matriarch. Don't tell me about what comes back, Hessa."]],
    ends: [
      { if: ["path:veska:coin"], is: "peace", lines: [["narrator", "Veska sold Nara to the abbey. Hessa's crows followed the collectors' wagon all the way to the kennel gates, and then they circled."], ["elite:hessa", "Every morning I send one up there. Every morning it comes back without her. I'll keep sending them."]] },
      { if: ["path:hessa:trail"], is: "bond", lines: [["elite:hessa", "Trail-sisters. That's what the old scouts called it. Two hunters, one trail."], ["elite:nara", "We closed the stream. Dammed it with the collectors' own wagons."], ["elite:hessa", "The dogs have the scent now. Our dogs."]] },
      { if: ["path:nara:pack"], is: "bond", lines: [["elite:nara", "The wolves talk to her crows now. I don't know what about. Carrion, mostly."], ["elite:hessa", "And you. Mostly you."]] },
      { is: "peace", lines: [["narrator", "The map stays drawn on the Boar's table. I stopped wiping that corner. Somebody adds a line to it every time they come back."]] },
    ] },

  { a: "ysolda", b: "maela", title: "Wax and Wire",
    meet: [["elite:ysolda", "I packed wax for Wren's escorts. You smuggled people out of them."], ["elite:maela", "Then we've met before, in a manner of speaking. Your wax, my wire."], ["elite:ysolda", "I'd like to pay for some of your runs. Quietly."]],
    rift: [["elite:maela", "Stop paying me. Wren's clerks have started asking where your money goes."], ["elite:ysolda", "Let them ask. I counted every one of those people onto the wagons."], ["elite:maela", "And if they follow your coin, it leads to my door, and then to every family I've hidden behind it."], ["elite:ysolda", "Then I'll count more carefully."]],
    ends: [
      { if: ["path:ysolda:factor"], is: "rival", lines: [["narrator", "Ysolda sat in the factor's chair in Faraday this week, while Wren was on the road: Wren's desk, his ledgers, his seal. He'd like to keep it."], ["elite:maela", "He says he'll run it honestly."], ["elite:ysolda", "I will."], ["elite:maela", "That's what worries me. An honest ledger's the most dangerous thing in Faraday."]] },
      { if: ["path:maela:turncoat"], is: "rival", lines: [["elite:ysolda", "You sold the routes, Maela. The ones I paid for."], ["elite:maela", "You paid. They paid more."], ["elite:ysolda", "I'll remember the price. I remember all of them."]] },
      { if: ["path:ysolda:kitchen"], is: "bond", lines: [["narrator", "Ysolda's camp kitchen feeds whoever comes in off Maela's Black Road. Nobody asks their names until they've eaten."], ["elite:maela", "He counts them in. Every one. Then he feeds them twice a day."], ["elite:ysolda", "Old habits. Better use."]] },
      { is: "peace", lines: [["elite:ysolda", "I pay in rations now. Nobody audits a sack of oats."], ["elite:maela", "That's smarter than coin."], ["elite:ysolda", "I've had a long time to think about what wagons carry."]] },
    ] },

  { a: "sereth", b: "isel", title: "The Burned Hymn",
    meet: [["elite:isel", "You kept a hymn sheet. From my chapel."], ["elite:sereth", "I don't know why. I burned everything else."], ["elite:isel", "You know why. Sing it with me. Just the first verse."], ["keeper", "Whether it ends in a song or a fire is up to the reckoning. Tonight, it's a song."]],
    rift: [["elite:sereth", "The elders wrote to me. They say a confessor with a heretic's hymn in his coat should finish what he started."], ["elite:isel", "Then finish it. Burn the sheet. Or sing the second verse."], ["elite:sereth", "The second verse names them. All twenty. I can't—"], ["elite:isel", "You lit them. You can name them. Choose, Sereth. A man can't keep a hymn and a torch in the same coat."]],
    ends: [
      { if: ["path:sereth:reconciled"], is: "bond", lines: [["narrator", "Sereth sings the second verse. He gets the names wrong twice. Isel corrects him gently, both times."], ["elite:isel", "Twenty names. And the tune for ringing them. The old hymn was written for bells, you know. That's why the abbey wanted it burned."], ["keeper", "Remember that, captain. Somebody will need it."]] },
      { if: ["path:isel:reconciled"], is: "bond", lines: [["elite:isel", "We sang it together, all of it, in the Boar's cellar where nobody could hear."], ["elite:sereth", "She sang the names. I sang the fire. It turns out the hymn has a verse for that too."]] },
      { if: ["path:sereth:sole"], is: "rival", lines: [["keeper", "You let Sereth burn her rites. Isel left the inn that night, singing. She sang all the way down the road, every name, until we couldn't hear her any more."], ["elite:sereth", "The sheet's ash now. I can still hear the tune. I can't make it stop."]] },
      { if: ["path:sereth:pyre"], is: "rival", lines: [["elite:sereth", "I am the pyre now, Isel. Fire doesn't sing."], ["elite:isel", "It does. You just don't like the words."]] },
      { is: "peace", lines: [["narrator", "Sereth still keeps the sheet. Isel still sings the names. Sometimes, late, when he thinks the inn is asleep, he hums along."]] },
    ] },

  { a: "mirelle", b: "mara", title: "Colours in the Mud",
    meet: [["elite:mirelle", "Two women who threw their colours in the mud."], ["elite:mara", "I threw mine. You had yours taken."], ["elite:mirelle", "Then let's pick up whichever is nearest. Like the old days."], ["elite:mara", "The old days were worse."]],
    rift: [["elite:mara", "A company can only follow one flag, Mirelle. They followed yours into the Collector's camp."], ["elite:mirelle", "They followed mine because I held it high in the dark. That's what a standard is for."], ["elite:mara", "That's what a lure is for."], ["narrator", "Mirelle doesn't answer. She goes outside and stands in the rain, the way a standard-bearer stands: very straight, for a long time."]],
    ends: [
      { if: ["path:mirelle:twin"], is: "bond", lines: [["narrator", "Two banners fly over the company now, side by side: Mirelle's reclaimed colours and Mara's, dragged out of the mud and washed."], ["elite:mirelle", "Two flags. If one leads them wrong, they can follow the other."], ["elite:mara", "That's the first good idea a standard-bearer's ever had."]] },
      { if: ["path:mara:standard"], is: "bond", lines: [["elite:mara", "I raised mine again. Mirelle taught me how to hold it in the wind."], ["elite:mirelle", "Low, and into it. Never let it fly free. Free flags lead people into camps."]] },
      { if: ["path:mirelle:black"], is: "rival", lines: [["elite:mirelle", "I flew the black banner. No quarter."], ["elite:mara", "The Marshal flew one of those. You know where that leads."], ["elite:mirelle", "I know exactly where. This time I'm leading them there on purpose."]] },
      { is: "peace", lines: [["keeper", "They argue about flags every night. It's how soldiers say they miss each other."]] },
    ] },

  { a: "kestrel", b: "dorran", title: "The Fuse that Didn't Burn",
    meet: [["elite:kestrel", "Ashen Pike Square. Ninth night. That was my mine under your east wall."], ["elite:dorran", "It didn't go off."], ["elite:kestrel", "I didn't check the fuse. First and last time I was glad of that."]],
    rift: [["elite:dorran", "The Pitchmaster ordered that mine. The same man who told you to light the mill."], ["elite:kestrel", "If it had gone off, you'd be dead, and I'd have been more careful afterwards. I'd have checked the mill. She'd be alive."], ["elite:dorran", "Don't you dare. Don't you trade me for her, Kestrel. I won't carry that too."]],
    ends: [
      { if: ["path:kestrel:tunnel"], is: "bond", lines: [["elite:kestrel", "I dig tunnels now. Out, not under. Dorran holds the mouth while they crawl through."], ["elite:dorran", "Nine days I held a square for nothing. I'll hold a hole in the ground for something."]] },
      { if: ["path:dorran:wall"], is: "bond", lines: [["elite:dorran", "She stands behind my wall when the powder goes. She checks the fuse three times. I count with her."]] },
      { if: ["path:kestrel:fuse"], is: "rival", lines: [["elite:dorran", "She keeps a lit fuse on her now. Always lit."], ["elite:kestrel", "So I never forget to check it."], ["elite:dorran", "So you never have to decide. That's not the same thing, Kestrel."]] },
      { is: "peace", lines: [["narrator", "Kestrel brought Dorran the fuse from under his east wall. Still unburnt. He keeps it in his shield-straps."]] },
    ] },

  { a: "tamsin", b: "ysolda", title: "The Bond",
    meet: [["elite:ysolda", "Your daughter's debt. I've seen the bond. It wasn't the Collector who bought it."], ["elite:tamsin", "Who?"], ["elite:ysolda", "Wren. Before I quartermastered for him, I kept his papers."], ["narrator", "Ysolda slides a folded paper across the table: a copy of the bond, with a factor's seal in the corner. Tamsin says nothing for a long time."], ["elite:tamsin", "Keep your voice down. He drinks here."]],
    rift: [["elite:ysolda", "I can get you into his ledgers. One night. One page. Write Elin's bond as paid."], ["elite:tamsin", "Forge it."], ["elite:ysolda", "Correct it. You're a paymaster. You've corrected worse."], ["elite:tamsin", "And if he checks?"], ["elite:ysolda", "Wren never checks paid debts. Only owed ones. That's the whole secret of this town."]],
    ends: [
      { if: ["path:tamsin:general"], is: "bond", lines: [["narrator", "Elin's bond reads 'Paid in full' now, in a hand very like Wren's own. A nine-year-old girl sleeps in Faraday without a price on her."], ["elite:tamsin", "I've paid a great many debts that weren't mine, Ysolda. That's the first one I paid that was."]] },
      { if: ["path:ysolda:factor"], is: "bond", lines: [["elite:ysolda", "Wren left me alone at his desk for one evening. The first thing I did was find one bond and tear it in half."], ["elite:tamsin", "You can't just tear up a debt."], ["elite:ysolda", "I was the factor. For an evening. Watch me."]] },
      { if: ["path:tamsin:ledger"], is: "rival", lines: [["elite:tamsin", "I don't want it corrected. I want it paid. In blood, by him."], ["elite:ysolda", "Then you'll do it without my keys. I count people onto wagons, Tamsin. I won't count one into a grave."]] },
      { is: "peace", lines: [["narrator", "The copy of the bond lives in Tamsin's coat, folded very small. Some nights he takes it out and reads it. He hasn't decided yet."]] },
    ] },

  { a: "veska", b: "nara", title: "Six Winters",
    meet: [["elite:veska", "Six winters, Nara."], ["elite:nara", "And then the abbey's offer."], ["elite:veska", "I didn't take it."], ["elite:nara", "Not yet. Hold that thought until the inn decides."]],
    rift: [["narrator", "Veska puts a letter on the table, sealed in black wax. She hasn't opened it."], ["elite:veska", "The abbey's offer. In writing, this time. A price for you, Nara."], ["elite:nara", "Open it. I want to know what I'm worth."], ["elite:veska", "Three hundred. In bell-metal."], ["elite:nara", "…That's more than I'd have guessed. Are you going to take it?"]],
    ends: [
      { if: ["path:veska:coin"], is: "rival", lines: [["keeper", "Veska took the offer. A hundred and fifty, in the end. She haggled down, if you can believe it."], ["elite:veska", "Business is business."], ["keeper", "She drinks alone now. On the abbey's coin. I can hear it in her purse when she walks: little bells."]] },
      { if: ["path:veska:hunt"], is: "bond", lines: [["narrator", "Veska burned the letter in the Boar's fire, black wax and all. Nara watched it curl."], ["elite:nara", "The old hunt, then."], ["elite:veska", "The old hunt. Seven winters, now. Pity the prey."]] },
      { if: ["path:nara:hunt"], is: "bond", lines: [["elite:nara", "We hunt together again. She still flinches when the abbey's hunters ride past. Good. She should."]] },
      { is: "peace", lines: [["narrator", "The letter stays on the Boar's mantelpiece, unanswered. Neither of them will touch it. I dust around it."]] },
    ] },

  { a: "veska", b: "penitent", title: "Where the Bells Are",
    meet: [["elite:veska", "You were there. When the bells came down. Where are they?"], ["elite:penitent", "One of me knows. The knight buried them. The monk rang them. The third… doesn't care."], ["elite:veska", "Then find the knight in you, quickly."]],
    rift: [["elite:penitent", "The knight remembers a ringing-house. Under it, a fathom down. Seven bells and a great one."], ["elite:penitent", "The monk is begging me not to tell you. He says if they ring again, the goddess will hear who buried them."], ["elite:veska", "Which one of you is talking now?"], ["elite:penitent", "…I don't know. That's always the trouble."]],
    ends: [
      { if: ["path:veska:bell"], is: "bond", lines: [["narrator", "Veska found the bells under the old ringing-house, a fathom down, exactly where the knight said."], ["elite:veska", "He came with me. He dug with his bare hands. When the first bronze showed through the mud he cried, and all three of him agreed on it."]] },
      { if: ["path:penitent:aldric"], is: "bond", lines: [["elite:penitent", "I'm Ser Aldric. I buried the bells. I remember now, Veska. All of it. Come, I'll show you."]] },
      { if: ["path:penitent:nameless"], is: "rival", lines: [["elite:veska", "I asked him again. He looked at me like a stranger."], ["elite:penitent", "I don't know any bells. I don't know you. I don't know anyone."]] },
      { is: "peace", lines: [["keeper", "She asks him every time they meet. Some nights the knight answers. Some nights the monk. She writes down everything either of them says."]] },
    ] },

  { a: "motherwax", b: "alwen", title: "The Ring and the Candle",
    meet: [["narrator", "Mother Wax lights the reliquary for Alwen, candle by candle. It never goes dark now."], ["elite:alwen", "This was my mother's. The ring."], ["elite:motherwax", "And this is her candle, dear. Put them together. They'll keep each other warm."]],
    rift: [["elite:alwen", "There's a candle on your shelf with no name. Short. Old wax."], ["elite:motherwax", "That one's mine, dear. My own voice. The abbey took it in payment, thirty years ago."], ["elite:alwen", "Then I'll buy it back. I bought my mother's ring back."], ["elite:motherwax", "Some things aren't for sale twice, dear. The abbey doesn't sell voices. It only buys them."]],
    ends: [
      { if: ["path:alwen:thief"], is: "bond", lines: [["narrator", "Alwen came back from the abbey's reliquary with her pockets full of other people's bones and one short candle in her glove."], ["elite:alwen", "Not bought. Taken. I'm a terrible merchant and a very good thief."], ["elite:motherwax", "Oh. Oh, my dear. Light it for me. My hands are shaking."]] },
      { if: ["path:alwen:saint"], is: "rival", lines: [["elite:alwen", "I sell sanctified relics now. Blessed by the abbey itself. They pay me in bell-metal."], ["elite:motherwax", "Then you've seen my candle on their shelves, dear, and left it there."], ["elite:alwen", "…It wasn't for sale."]] },
      { if: ["path:motherwax:wick"], is: "peace", lines: [["elite:motherwax", "I am the wick now, dear. I burn so others can see. I don't need my voice back for that."], ["elite:alwen", "I'd still like to hear it once."], ["elite:motherwax", "So would I."]] },
      { is: "peace", lines: [["narrator", "Alwen puts her mother's ring on the nameless candle's stand. Mother Wax doesn't move it."]] },
    ] },

  { a: "sistervale", b: "penitent", title: "The Procession",
    meet: [["narrator", "Sister Vale writes on her slate: THE PROCESSION WALKS AGAIN."], ["elite:penitent", "I'll walk at the back. I don't know where the front is yet."], ["narrator", "She writes: I'LL LEAD THE HYMN. YOU'LL KNOW THE WAY WHEN YOU HEAR IT."]],
    rift: [["narrator", "Sister Vale writes three names on her slate: ALDRIC. HASK. NONE. She holds it up to the Penitent."], ["elite:penitent", "Which one walks in your procession?"], ["narrator", "She writes: THE ONE WHO CHOOSES TO."], ["elite:penitent", "That's cruel, sister. That's the cruellest thing anyone's asked me."]],
    ends: [
      { if: ["path:penitent:hask"], is: "bond", lines: [["elite:penitent", "Brother Hask. I rang the bells, before. I'll walk behind her and keep time."], ["narrator", "Sister Vale writes: THE PROCESSION HAS A BELL-RINGER AGAIN. She underlines it twice."]] },
      { if: ["path:sistervale:cantor"], is: "bond", lines: [["narrator", "The procession walks with Sister Vale at its head and the Penitent at its back. She leads the hymn without a voice; he keeps it without remembering it."]] },
      { if: ["path:penitent:nameless"], is: "rival", lines: [["narrator", "The Nameless walked off the end of the procession one night and kept walking. Sister Vale writes his three names on the slate every morning, and wipes them every night."]] },
      { is: "peace", lines: [["elite:penitent", "I walk at the back still. But I can hear the front now. That's something."]] },
    ] },

  { a: "pale", b: "isel", title: "The Record",
    meet: [["elite:pale", "I'm recording your heresy, Isel. For the abbey."], ["elite:isel", "Read it back to me."], ["elite:pale", "'Names are holy. Silencing them is the only sin.' …I find I agree with it."]],
    rift: [["elite:pale", "The abbey wants my records. All of them. Yours too."], ["elite:isel", "Then burn mine."], ["elite:pale", "You of all people ask me to burn a record of a voice?"], ["elite:isel", "…No. You're right. Don't burn it. But don't give it to them either."], ["elite:pale", "There's no third way, Isel. Not for a confessor."]],
    ends: [
      { if: ["path:pale:due"], is: "bond", lines: [["elite:pale", "I found the third way. I wrote my own confession and filed it under heresy. Mine, next to yours."], ["elite:isel", "Read it back to me."], ["elite:pale", "'Names are holy.' That's all. I find I didn't need to say more."]] },
      { if: ["path:pale:inquisitor"], is: "rival", lines: [["narrator", "The Pale Inquisitor handed his records to the abbey. Isel's name was on the first page."], ["elite:isel", "I'll sing his name too, at night. It's the only punishment I know."]] },
      { if: ["path:pale:absolver"], is: "peace", lines: [["elite:pale", "I absolved her of the heresy."], ["elite:isel", "I didn't ask to be."], ["elite:pale", "No one ever does. That's how you can tell it's working."]] },
      { is: "peace", lines: [["keeper", "The record sits in the Boar's strongbox now, under my bed. Neither of them knows. I'll tell them if the abbey ever asks."]] },
    ] },

  { a: "othren", b: "brakkus", title: "Iron out of Flesh",
    meet: [["elite:othren", "May I see your arm? The runes. Such clean work."], ["elite:brakkus", "Touch it and lose a hand."], ["elite:othren", "I know how to cut iron out of flesh. Without killing the man. Skrall's axes. If you ever want him back as he was."], ["elite:brakkus", "…I'll think about it."]],
    rift: [["narrator", "Othren shows Brakkus the method on a dead man from the road: where the iron roots, where it can be cut, what the patient loses."], ["elite:brakkus", "He'd lose the hands."], ["elite:othren", "He lost the hands years ago. I'd only be taking the axes. And then stitching him something to hold a cup with."], ["elite:brakkus", "You'd make him into something new. Like your brother."], ["elite:othren", "Something that remembers who he was. Unlike my brother."]],
    ends: [
      { if: ["path:brakkus:pupil", "found:skrall=spared"], is: "bond", lines: [["narrator", "Othren cut the axes out of Skrall at the Boar's kitchen table, while Brakkus held him down and I boiled water."], ["elite:brakkus", "He woke up and asked for water. Not blood. Water."], ["elite:othren", "I stitched him hands from a carpenter who died on the road. Good hands. He's learning to hold a cup."]] },
      { if: ["found:skrall=killed"], is: "peace", lines: [["elite:othren", "I heard you killed him. Skrall."], ["elite:brakkus", "I did. Before you could practise on him."], ["elite:othren", "I'd have made him well."], ["elite:brakkus", "You'd have made him yours. Everyone wanted Skrall to be theirs. He's mine now. In the ground."]] },
      { if: ["path:brakkus:draghul"], is: "rival", lines: [["elite:othren", "There's iron rooting in your own arm now, Brakkus. Above the runes."], ["elite:brakkus", "Touch it and lose a hand."], ["elite:othren", "You said that before. This time I believe you mean the iron's hand, not yours."]] },
      { is: "peace", lines: [["elite:brakkus", "Keep your knives sharp, surgeon. If I bring him in, I'll bring him in fast."]] },
    ] },

  { a: "othren", b: "halvek", title: "The Table",
    meet: [["narrator", "Grond lifts his head from the hearth and looks at Othren for a long time."], ["keeper", "I've moved the table. And the chairs. And Reiner."], ["elite:othren", "I'm sorry, old bear. I was always sorry."], ["narrator", "Grond lowers his head again. Not forgiveness. Not yet a fight."]],
    rift: [["elite:othren", "The stitches are pulling. Under the fur, on his flank. They were never meant to stay in this long."], ["narrator", "Othren reaches out. Grond's lip pulls back from his teeth, very slowly."], ["elite:othren", "I know. I know what my hands mean to you. But they're the only hands that know where the stitches are."]],
    ends: [
      { if: ["path:othren:surgeon"], is: "bond", lines: [["narrator", "It takes all night. Grond lies on the Boar's floor with his great head in Othren's lap and lets him draw the old stitches out, one by one."], ["elite:othren", "Forty-one. I counted them in. I've counted them out."], ["keeper", "The bear sleeps by his bedroll now. I've never seen anything like it. I've seen most things."]] },
      { if: ["path:halvek:berserk"], is: "rival", lines: [["narrator", "Grond broke the table again. And the chair. And very nearly Othren."], ["elite:othren", "He's right to. I'd have done the same."]] },
      { is: "peace", lines: [["narrator", "Othren leaves a pot of salve by the hearth every night. Every morning it's been knocked over, and every morning a little of it is gone."]] },
    ] },

  { a: "rhett", b: "torren", title: "Sung Badly",
    meet: [["elite:rhett", "Sold on the abbey road, were they? Your lot? Mine are there too. Got there sixty-four years before yours."], ["elite:torren", "Three miles past my bridge."], ["elite:rhett", "Twenty-two of us. My old watch. I'm the one who keeps getting up. Want to hear me sing?"], ["elite:torren", "…Go on."]],
    rift: [["elite:rhett", "I found the field. Mine are in the north corner. Yours are in the south."], ["elite:torren", "The same field."], ["elite:rhett", "The same field. Unmarked. You want to dig them up and carry them home, don't you? I can see it."], ["elite:torren", "And you want to leave them there. Singing."], ["elite:rhett", "They're happy, Torren. Some of them. In a way. Badly."]],
    ends: [
      { if: ["path:rhett:peace"], is: "bond", lines: [["narrator", "They marked the field in the end, both companies, a stone for each name. Rhett sang at every stone. Torren carved."], ["elite:rhett", "Forty-seven stones. My voice gave out at thirty."], ["elite:torren", "I sang the rest. Worse than you."]] },
      { if: ["path:rhett:lord"], is: "rival", lines: [["elite:rhett", "I called them up, Torren. Some of yours came too."], ["elite:torren", "You had no right."], ["elite:rhett", "They wanted to march again. Ask them."], ["elite:torren", "I did. They didn't know my name."]] },
      { is: "peace", lines: [["keeper", "Rhett sings. Torren listens. Neither of them has gone back to the field. They talk about it like a place you visit when you're ready."]] },
    ] },

  // ── new pairs ──
  { a: "rhett", b: "halvek", title: "Three Pieces",
    meet: [["narrator", "Grond lifts his head from the hearth and sniffs the air. Then he looks at Rhett, and the fur on his back rises."], ["elite:rhett", "Not Grond after all, I said, the last time. Up on the abbey road. That was a different bear. This one's Grond."], ["keeper", "You know him?"], ["elite:rhett", "He's killed me three times. Every time something kills me, it keeps a piece of my soul. He's got three."]],
    rift: [["elite:rhett", "I can feel them in him, captain. Little blue pearls, under the old spearheads."], ["narrator", "Rhett sits down by the hearth, just out of reach, and starts talking to the bear. Quietly. For hours."], ["elite:rhett", "I don't want to cut them out of him. I've been cut open enough to know how it feels. I want him to give them back."], ["keeper", "He's asking a bear for his soul. I've had stranger customers. Not many."]],
    ends: [
      { if: ["killed:halvek"], is: "peace", lines: [["elite:rhett", "You killed him. Grond."], ["narrator", "Rhett opens his hand. Three blue pearls. He crushes them one by one and breathes in."], ["elite:rhett", "Somewhat more whole again. I'd have liked him to give them to me. Doesn't taste any better this way."]] },
      { if: ["path:halvek:berserk"], is: "rival", lines: [["narrator", "Grond's scars have opened, and so has his temper. When Rhett comes near, he goes for the throat."], ["elite:rhett", "Four times, then. He's got four pieces now."], ["keeper", "Rhett stitched his neck back on at my bar. I've asked him to do it in the yard next time."]] },
      { is: "bond", lines: [["narrator", "One night Grond gets up, walks across the Boar and lies down next to Rhett. He coughs, long and ugly, and three blue pearls roll across the floor."], ["elite:rhett", "There they are. Thank you, old bear."], ["narrator", "Rhett crushes them in his fist and breathes in."], ["elite:rhett", "Somewhat more whole again."], ["keeper", "Grond sleeps by Rhett's feet now. The fish smell doesn't seem to bother him. It bothers me."]] },
    ] },

  { a: "orric", b: "rhett", title: "Men Who Wouldn't Die",
    meet: [["elite:rhett", "They say you died on the road, Ironhand, and got back up."], ["elite:orric", "They say the same about you."], ["elite:rhett", "Mine was a goddess's rejection. What was yours?"], ["elite:orric", "A debt. I don't think I'm allowed to die until it's paid."]],
    rift: [["elite:orric", "I'm tired, Rhett. Every time I get up, I'm a little less."], ["elite:rhett", "That's the trick of it. You come back a little less, until there's just the song left."], ["elite:orric", "I don't have a song."], ["elite:rhett", "Then you'll come back as a gate, old man. Just a gate, standing in a field, shut."]],
    ends: [
      { if: ["path:orric:revenant"], is: "bond", lines: [["elite:orric", "I rose again. Rhett was waiting, singing."], ["elite:rhett", "Taught him a song. Badly. So the next time he comes back, there'll be something left."]] },
      { if: ["path:rhett:peace"], is: "peace", lines: [["elite:rhett", "I'm done rising, Ironhand. I've made my peace. You'll have to do yours alone."], ["elite:orric", "I always have."]] },
      { is: "peace", lines: [["keeper", "Two men who won't stay dead, playing dice for who goes first next time. Neither of them ever wins."]] },
    ] },

  { a: "rusk", b: "brakkus", title: "Unpaid",
    meet: [["elite:rusk", "You. Waterboy. Who owes you?"], ["elite:brakkus", "Helion. Skrall. Tigress. Anders. Four names."], ["elite:rusk", "Forty, me. But mine owe me money. Yours owe you blood."], ["elite:brakkus", "Money's easier. You can count it."]],
    rift: [["elite:rusk", "I've been paid. Some of it. Tamsin's coin, Wren's back wages. It doesn't feel like anything."], ["elite:brakkus", "Then you were owed the wrong thing."], ["elite:rusk", "What should I have been owed?"], ["elite:brakkus", "Forty men. Same as me. Four men. You can't collect people, sergeant. You can only cross them off."]],
    ends: [
      { if: ["path:brakkus:avenged"], is: "rival", lines: [["elite:brakkus", "I crossed one off. Skrall."], ["elite:rusk", "And?"], ["elite:brakkus", "And you were right. It doesn't feel like anything either."]] },
      { if: ["path:rusk:paid"], is: "bond", lines: [["elite:rusk", "Paid at last. I bought a round for the whole Boar with it. Brakkus drank first."], ["elite:brakkus", "To forty men."], ["elite:rusk", "To four bastards. May they never pay."]] },
      { is: "peace", lines: [["narrator", "Rusk and Brakkus keep a joint tally on the Boar's doorframe. Forty marks and four. Neither of them has crossed one out."]] },
    ] },

  { a: "sistervale", b: "isel", title: "Two Silences",
    meet: [["elite:isel", "You gave your voice away. I'd have kept mine if they'd cut my throat."], ["narrator", "Sister Vale writes: I GAVE IT FOR MY SISTERS."], ["elite:isel", "And did they come home?"], ["narrator", "She doesn't write anything for a long time."]],
    rift: [["elite:isel", "Teach me the abbey's hymn. The one you sang before the vow."], ["narrator", "Sister Vale writes: I CAN'T. I CAN'T SING."], ["elite:isel", "Then write it. Every note. I'll sing it for you."], ["narrator", "She writes until her chalk is gone. Then she writes with the chalk-dust on her finger."]],
    ends: [
      { if: ["path:sistervale:hymn"], is: "bond", lines: [["elite:isel", "We turned it round. The abbey's hymn, sung backwards. It silences the silencers."], ["narrator", "Sister Vale writes: IT WAS ALWAYS HER VOICE THAT WAS MISSING."]] },
      { if: ["path:sistervale:unsung"], is: "peace", lines: [["narrator", "Sister Vale chose to stay unsung. She keeps Isel's copy of her hymn in her sleeve, and never asks for it to be sung."]] },
      { is: "peace", lines: [["keeper", "Isel sings Sister Vale's hymn at night now, after the twenty names. It makes twenty-one. Nobody's counting, except Isel."]] },
    ] },

  { a: "corven", b: "torren", title: "The Order",
    meet: [["elite:corven", "Torren Grey. You survived the bridge."], ["elite:torren", "Two of us did. Me and Hollis."], ["elite:corven", "Hollis Burr. I hanged him the next spring. As a deserter."], ["elite:torren", "He was running from the people who sold us."], ["elite:corven", "So was everyone I hanged. I know that now."]],
    rift: [["elite:torren", "Who signed Hollis's warrant?"], ["elite:corven", "I did. Under orders."], ["elite:torren", "Whose?"], ["elite:corven", "The same council man you've been hunting. His name's on your paper and mine."]],
    ends: [
      { if: ["path:corven:breaker"], is: "bond", lines: [["elite:corven", "I took the warrant to the council man's house. I nailed it to his door, with my name on it, and his."], ["elite:torren", "And Hollis's. You wrote Hollis's name on it too."], ["elite:corven", "I always write the names down."]] },
      { if: ["path:torren:last"], is: "peace", lines: [["elite:torren", "I'm the last of my company. Corven's the reason. I don't hate him. I don't know what I feel for him. Tired, mostly."]] },
      { is: "peace", lines: [["narrator", "Corven gives Torren the warrant. Torren keeps it next to the order from the Riverside gate. Two papers, one name at the bottom of both."]] },
    ] },

  { a: "hessa", b: "veska", title: "The Pilgrim",
    meet: [["elite:hessa", "You hunt for the abbey. Runaways."], ["elite:veska", "Runaways, beasts, whatever's on the board."], ["elite:hessa", "Pilgrims?"], ["elite:veska", "Pilgrims don't run. That's what makes them pilgrims."]],
    rift: [["elite:hessa", "Two winters ago. A pilgrim girl. Red hair, a crow on her shoulder. She turned back at the abbey gate."], ["elite:veska", "…I remember the crow. It wouldn't leave her."], ["elite:hessa", "You brought her back."], ["elite:veska", "I was paid in bell-metal. I spent it. I don't remember on what."]],
    ends: [
      { if: ["path:veska:bell"], is: "bond", lines: [["elite:veska", "When the bells ring, Hessa, every silenced voice will cry out. Hers too."], ["elite:hessa", "Then ring them. And let me stand where I can hear."]] },
      { if: ["path:veska:coin"], is: "rival", lines: [["elite:hessa", "She sold the wolf-sister too. My crows won't land on anything she's touched."], ["elite:veska", "Your crows have taste, then."]] },
      { if: ["path:hessa:crows"], is: "peace", lines: [["narrator", "Hessa's crows follow Veska wherever she rides. Not to attack. Only to watch. Veska says nothing about it."]] },
      { is: "peace", lines: [["keeper", "Veska bought Hessa a drink. Hessa poured it on the floor. Veska bought another. That's been going on for weeks."]] },
    ] },

  { a: "dorran", b: "mirelle", title: "The Same War",
    meet: [["elite:dorran", "Ashen March. Ninth day, the square at Pike. Were you there?"], ["elite:mirelle", "Second ridge. My banner. We could see your pikes from the hill."], ["elite:dorran", "Then why didn't you come?"], ["elite:mirelle", "The Marshal said the square was holding fine."]],
    rift: [["elite:dorran", "The square was sold on the first day. The Marshal knew. He held your army on the ridge to make the deal look honest."], ["elite:mirelle", "And three days later he marched us into the Collector's camp behind my banner."], ["elite:dorran", "Then we were both bait. Mine to keep the war going, yours to end it."]],
    ends: [
      { if: ["path:mirelle:standard"], is: "bond", lines: [["elite:mirelle", "I took the banner back from the Marshal. The first place I carried it was Pike Square, and I planted it in the middle."], ["elite:dorran", "Nine days late."], ["elite:mirelle", "Better than never."]] },
      { if: ["path:dorran:unmoving"], is: "peace", lines: [["elite:dorran", "I don't move now. Not for orders, not for banners. If she wants me somewhere, she'll have to bring the somewhere to me."]] },
      { is: "peace", lines: [["keeper", "They fought the same war on the same hill for the same man, and never met. Now they argue about it every night. It's the closest either of them has to a regiment."]] },
    ] },

  { a: "kestrel", b: "pale", title: "One Child",
    meet: [["elite:pale", "Kestrel Greyfield. I've written you down once already. Graincross."], ["elite:kestrel", "Written me down as what?"], ["elite:pale", "Part of a sale. Gideon Tarr sold us the ash of the mill afterwards. He sells everything afterwards."]],
    rift: [["elite:kestrel", "Read it to me. The record."], ["elite:pale", "One mill, and the price. Gideon Tarr's name, and then yours, as the instrument."], ["elite:kestrel", "Instrument."], ["elite:pale", "I'm sorry. It's the word we use. It's meant to make it easier for the instrument."], ["elite:kestrel", "It doesn't. What about the girl?"], ["elite:pale", "There's a line for her too. It says 'one child'. Nobody gave me a name."]],
    ends: [
      { if: ["path:pale:absolver"], is: "bond", lines: [["elite:pale", "I absolved her. Then I struck 'instrument' out and wrote 'witness'."], ["elite:kestrel", "It's still my name on the page."], ["elite:pale", "Yes. But now it's on the right side of it."]] },
      { if: ["path:kestrel:fuse"], is: "rival", lines: [["elite:kestrel", "I don't want absolving. I want the Pitchmaster's name on that page instead of mine."], ["elite:pale", "Then light your fuse, Kestrel. I'll record that too."]] },
      { is: "peace", lines: [["narrator", "The Pale Confessor gave Kestrel the page. She keeps it folded in her powder-box, where she checks it twice a day."]] },
    ] },

  { a: "edris", b: "maela", title: "Papers in Order",
    meet: [["elite:edris", "Three hundred and twelve wagons through my pass. Papers in order, every one."], ["elite:maela", "Three hundred and eleven. One of them was mine."], ["elite:edris", "…The papers were in order."], ["elite:maela", "I know. I forged them."]],
    rift: [["elite:edris", "You came through my pass with stolen people and forged papers, and I lifted my pikes."], ["elite:maela", "You lifted your pikes for three hundred and eleven wagons of people being sold, Edris. Mine was the only one going the other way."], ["elite:edris", "I didn't check. I never checked. That was the whole of my duty: not to check."]],
    ends: [
      { if: ["path:edris:pass"], is: "bond", lines: [["elite:edris", "I keep the pass again. Every wagon gets checked now. Every one. Except one kind."], ["elite:maela", "Mine."], ["elite:edris", "Papers in order, smuggler. Always."]] },
      { if: ["path:edris:doctrine"], is: "rival", lines: [["elite:edris", "Doctrine is doctrine. Forged papers are a crime, whatever's in the wagon."], ["elite:maela", "Then I'll use another pass. There's always another pass."]] },
      { is: "peace", lines: [["narrator", "Edris has started a new tally: wagons that went the other way. It has one mark on it. He looks at it more than the other."]] },
    ] },

  { a: "varric", b: "nara", title: "The Black-Maw Line",
    meet: [["narrator", "Rimefang lies by the Boar's fire. When Nara comes in, his hackles rise, and then, slowly, settle."], ["elite:nara", "He smells her on me. The Matriarch. She was my mother's wolf."], ["narrator", "The great wolf watches Nara the way he watches nothing else: the way you'd watch a door that something once came through."]],
    rift: [["elite:nara", "The collectors started the Black-Maw line with his pups. Wild blood, they needed. And my mother's cub, to raise them."], ["narrator", "Rimefang gets up and leaves the fire. He lies down by the door instead, facing out."], ["elite:nara", "His pups and my wolf. We're the same family now, the way the abbey makes families."]],
    ends: [
      { if: ["path:varric:father"], is: "bond", lines: [["narrator", "Rimefang came back from the pines with three black pups, the last of the Black-Maw line, and laid them at Nara's feet."], ["elite:nara", "He wants me to raise them. Not on corpses. On goat's milk, like my mother did."]] },
      { if: ["path:varric:maw"], is: "rival", lines: [["narrator", "Rimefang, the Maw-Breaker, hunted the Black-Maw line to the last cub. Nara found what was left in the pines."], ["elite:nara", "He was right to. I'd have done it too. I just wanted to be asked."]] },
      { if: ["path:nara:mother"], is: "bond", lines: [["elite:nara", "Wolf-Mother, they call me now. He lets me. He lies at my feet at the fire."]] },
      { is: "peace", lines: [["keeper", "The wolf sleeps by the door when she's in. By the fire when she's out. The Boar has learned to step over him either way."]] },
    ] },

  { a: "ysolda", b: "rusk", title: "Twice a Day",
    meet: [["elite:ysolda", "Your levy. Forty men. They came through my kitchen on Wren's escort."], ["elite:rusk", "You fed them?"], ["elite:ysolda", "Twice a day. Counted every one."], ["elite:rusk", "…Were they hungry?"], ["elite:ysolda", "Not with me. I made sure of that."]],
    rift: [["elite:rusk", "You knew where they were going."], ["elite:ysolda", "I packed the wax. I knew."], ["elite:rusk", "And you fed them anyway. Like cattle."], ["elite:ysolda", "Like men, sergeant. I fed them like men. It was the only thing on that wagon I could choose."]],
    ends: [
      { if: ["path:ysolda:kitchen"], is: "bond", lines: [["narrator", "Rusk eats in Ysolda's camp kitchen now. He sits where his levy sat. Ysolda counts him in, twice a day."], ["elite:rusk", "One. He says it every time. One. It's the best thing anyone's ever counted me as."]] },
      { if: ["path:rusk:last"], is: "peace", lines: [["elite:rusk", "The last levy. That's me. He saved me a plate anyway. Forty-one plates, every night. Forty empty."]] },
      { is: "peace", lines: [["keeper", "Ysolda cooks. Rusk eats. They don't talk about the wagon. Some nights that's what friendship looks like, in the Boar."]] },
    ] },
];

/* ── elites in the main story (engine: js/game/18-elite-stories.js) ──
   pact: a line when you take one of Draghul's pacts (for elites without one already).
   chapters: after a chapter's reveal at the Horned Boar, the first elite listed whom you
     have met (and who is alive) adds their lines.
   final: one elite from your deck speaks after Helion at the final choice.
   ring: up to two elites from your deck add a line while the bells are rung.
   epilogue: what became of each elite in your deck, by ending (expose, sell, helion, bells). */
TS_DATA.eliteInStory = {
  pact: {
    garran: "Paid in iron. I took worse coin, once. It cost me an ear.",
    maela: "Never take the first offer, captain. Not from him. Not from anyone.",
    orric: "I know a shut gate when I see one. You just walked through it.",
    rusk: "Read the paper first, captain. I learned that the hard way. Forty times.",
    hessa: "My crows won't land near you now. They know that smell.",
    ysolda: "I'll write it down. Somebody should keep that account.",
    corven: "Contract signed, witnessed, sealed. I'd hang a man for less.",
    dorran: "Iron in the wall I can stand behind. Iron in the man, I can't.",
    mirelle: "That's a banner you can't take down once it's raised.",
    tamsin: "Interest on that one compounds, captain. Ask me how I know.",
    edris: "Papers in order, I'm sure. They always are.",
    veska: "He pays better than the abbey. That's the problem.",
    motherwax: "Oh, dear. I'll light a candle for the part of you he took.",
    sistervale: "NO.",
    rhett: "The dead don't make bargains, captain. That's why we're so cheerful.",
    alwen: "I've sold relics with less blood on them.",
    penitent: "One of me took a deal like that. The bells came down after.",
    isel: "I'll sing your name tonight, captain. While it's still yours.",
    torren: "That's how it starts. A little iron. Then a gate you can't open.",
  },
  chapters: {
    2: [["garran", [["elite:garran", "I filled some of those pages, captain. The ears were my idea of a receipt."], ["elite:garran", "I won't pretend otherwise. I'm only telling you so you hear it from me."]]],
        ["orric", [["elite:orric", "Same seal on my gate orders. I never read past the seal. I was proud of that, once."]]]],
    3: [["ysolda", [["elite:ysolda", "I packed that wax. Forty sets, soft, warmed so it would take the shape of the ear."], ["elite:ysolda", "I was told it was for the cold."]]],
        ["rusk", [["elite:rusk", "Forty men in those wagons, with wax in their ears. Mine. I never heard them go."]]]],
    4: [["tamsin", [["elite:tamsin", "My name's in that ledger twice. Once as a seller. Once as collateral, beside my daughter's."]]],
        ["bram", [["elite:bram", "My whole regiment's on one page of it. Bulk rate. I left the night before. I never told you that bit."]]],
        ["corven", [["elite:corven", "The men I hanged were in it. Already sold. Paid for twice."]]]],
    5: [["motherwax", [["elite:motherwax", "Thirty years I sold candles to that abbey, dear. I knew the name on the walls."], ["elite:motherwax", "I just never said it. Nobody who says it keeps their voice."]]],
        ["sistervale", [["narrator", "Sister Vale writes on her slate and holds it up to the whole room: SHE IS NOT A SAINT. SHE IS WHAT SAINTS ARE FED TO."]]],
        ["penitent", [["elite:penitent", "I knew her name before the keeper said it. All three of me did. We just didn't agree on how to feel about it."]]]],
    6: [["torren", [["elite:torren", "I told you, captain. A man on Faraday's council. Now you've got the pages to prove it."], ["elite:torren", "I've had his name for years. I wanted somebody else to read it first."]]],
        ["edris", [["elite:edris", "Signed by the council. Papers in order. Of course they were. Every one of them."]]]],
    7: [["rhett", [["elite:rhett", "I've been on a page like that, captain. Ghost monks keep a list of every time I died. Welcome to the club. The singing's terrible."]]],
        ["mara", [["elite:mara", "Every company you lost, written down before they left the door. Now you know how I felt about my eleven."]]],
        ["veska", [["elite:veska", "I've been paid for some of those companies. Bounty on the deserters. I'm not going to apologise. I am going to remember."]]]],
  },
  final: {
    garran: "Whatever you choose, captain, make it a choice. I spent ten years letting other people's quotas choose for me.",
    maela: "Every choice on that table is a road. Pick the one you can smuggle the most people down.",
    orric: "Whichever gate you open, open it all the way. Half-open gates are how companies die.",
    rusk: "Read it twice before you sign anything, captain. That's all I've got.",
    hessa: "My crows are circling the gate. They don't like any of these roads. They never do.",
    bram: "If it were me, I'd run. But I've been running a long time, and look where it got me.",
    ysolda: "I've counted everything in those pages, captain. The only thing missing is what we do next.",
    corven: "There's a law for this. There isn't. I've stopped pretending there is.",
    sereth: "Burn it or sing it, captain. Just don't keep it in your coat.",
    dorran: "Nine days I held a square for a deal signed on the first. Don't make me hold this one for nothing.",
    kestrel: "Check it twice, captain. Whatever it is. I didn't, once.",
    mirelle: "They'll follow whatever you raise. Raise something you'd follow yourself.",
    varric: "Rimefang lies down across the doorway, between you and Helion, and doesn't move.",
    tamsin: "Every option on that table has a price, captain. I can tell you exactly what each one costs. Ask.",
    halvek: "Grond growls at Helion, low and steady, the whole time he's speaking.",
    edris: "I lifted my pikes for every wagon with papers in order. Don't lift yours for him.",
    veska: "He's offering more than the abbey ever paid me. That's how I know not to trust it.",
    motherwax: "I'll light a candle for whatever you choose, dear. I've got one for every kind.",
    othren: "I know what iron does inside a man, captain. I've cut it out of enough of them. Don't let him put it in you.",
    sistervale: "Sister Vale writes three words on her slate and turns it towards Helion: I REMEMBER YOU.",
    pale: "I'll record whatever you decide, captain. Accurately. That's the only mercy I have left.",
    rhett: "Golden captain, golden words. I've heard that song. It ends in a field.",
    alwen: "He's selling, captain. Everything's for sale in the end. Ask what he isn't telling you the price of.",
    penitent: "One of me knew him. The knight. He says: don't.",
    mara: "He sold his own camp to get out of here. Look at his hands while he talks, captain. Not his face.",
    isel: "Whatever you choose, I'll sing it. Choose something worth singing.",
    torren: "He held his gate open by closing it on everyone behind him. I know the type. I had one at Riverside.",
    nara: "Even wolves don't eat their own pack, captain. He did.",
    brakkus: "He taught me to swim. Then he let me drown. Don't take his hand.",
  },
  ring: {
    veska: "Seven and the great one. I found you all. Now sing, damn you.",
    isel: "Twenty names, and then all the others. I'll sing until there aren't any left.",
    sereth: "I burned this hymn once. I'll ring it now, as long as it takes.",
    penitent: "I rang these before. All three of me remember the rope now.",
    sistervale: "Sister Vale has no voice to sing with. She pulls the rope so hard her hands bleed, and she smiles.",
    motherwax: "Listen. Oh, listen, dear. That's mine. That's my voice, down there in the water.",
    rhett: "Finally, something louder than my singing.",
    hessa: "There. Red hair, by the water. She turned and looked at me.",
    mara: "Eleven. Eleven voices, I'd know them anywhere. Ring it again.",
    brakkus: "I can hear the camp. The cooks, the children. They're singing. Helion should be here to hear it.",
    othren: "My brother. He's singing. He knows my name.",
  },
  // after the bells the split closes and everyone goes back to their own life. For the people
  // from Christopher's short stories, this is where that life picks up (shown on the bells ending).
  afterSplit: {
    rhett: "Outside the split he's still short a few pieces of himself. Grond has three. One day a carpet seller will talk an abbey full of ghosts into giving one back.",
    kestrel: "Outside the split she'll walk into the Horned Boar one wet night with five silver for an ale and a story. I'll have hers ready.",
    halvek: "Outside the split he's a wild bear again, in the hills, with three pieces of a dead man still in him.",
    brakkus: "Outside the split, Skrall let him live in the fog. He's still hunting the others. He can feel all of them.",
  },
  epilogue: {
    garran: {
      expose: "Garran testified before the council with his receipt in his hand and both ears' worth of shame. They fined him eleven silver. He paid it to Mara.",
      sell: "Garran took his share of the silence money and bought back the toll house. He keeps it open now, and charges nothing.",
      helion: "Garran's toll is iron now. Every caravan pays, in coin or blood, and he doesn't count either any more.",
      bells: "Garran rings the fourth bell. He counts the strokes aloud, every one, the way he once counted heads. It's the only counting he can stand.",
    },
    maela: {
      expose: "The hearing kept Wren's clerks busy for a month, and for a month Maela's Black Road ran wagons the other way. She found Tobin on the second run.",
      sell: "Maela took the silence money and spent all of it on forged papers. Three hundred people walked out of Faraday's debtors' rolls that winter.",
      helion: "Maela runs Draghul's road now. People still go missing on it. The difference is she knows where they go.",
      bells: "Maela smuggles nothing out of the abbey now. She smuggles bread in, for the ringers, and stays for the night shift.",
    },
    orric: {
      expose: "Orric stood at the council hall's door the day of the hearing, and held it open for every witness.",
      sell: "Orric went back to Riverside and took his old post at the gate. He opens it for anyone, at any hour, without asking for a seal.",
      helion: "Orric guards Helion's gate now. It stays shut. He hears everything outside it, and he no longer minds.",
      bells: "Orric keeps the abbey's gate, open day and night, so the sound gets out. Nobody has asked him to close it.",
    },
    rusk: {
      expose: "Rusk was paid at last. The council found the money the same week it needed him quiet. He bought every man on his levy roll a headstone and told everybody who'd paid for them.",
      sell: "Rusk took his share of the silence money in coin, counted it twice, and drank it in a week. He said it tasted like the forty.",
      helion: "Rusk's wages come from Draghul now. He's never once been paid late. He's never once felt paid.",
      bells: "Rusk rings in the morning shift. Forty strokes, then one more. He doesn't say who the last one's for.",
    },
    hessa: {
      expose: "Hessa's crows flew over the abbey for the first time the week of the hearing. They came back. She cried.",
      sell: "Hessa scouts for caravans again. Her crows still circle the abbey and come back. She's stopped waiting for one of them not to.",
      helion: "Hessa's crows won't fly near the company now. She walks alone, and the crows follow at a distance.",
      bells: "Hessa sits by the black water between shifts. Some evenings she talks to someone there. The crows land on the bell-frame and listen.",
    },
    bram: {
      expose: "Bram gave evidence against the Collector under his real name. Then he deserted the witness box before they could thank him.",
      sell: "Bram took his cut and left before dawn, without waking anyone. Old habits. He left a knife on your pack, as a goodbye.",
      helion: "Bram ran, the night the iron came. He's the only one who did. Somebody always does.",
      bells: "Bram didn't run. He meant to, every night for a month. Then he stopped meaning to, and took the rope.",
    },
    ysolda: {
      expose: "Ysolda handed the council every ledger he'd ever kept. It took four carts. They're still reading.",
      sell: "Ysolda kept Wren's ledgers, and Wren kept paying him to keep them. He's never been richer, or slept worse.",
      helion: "Ysolda keeps Draghul's accounts. Neat, honest, complete. Iron, by the ton.",
      bells: "Ysolda runs the abbey kitchen. He counts the ringers in, twice a day, and none of them is ever missing.",
    },
    corven: {
      expose: "Faraday asked Corven to hang the three clerks. He handed back the rope and asked for the names above theirs, and he wrote every one of them down.",
      sell: "Corven went back to marshalling the road. He hangs no deserters now. He walks them to the border instead.",
      helion: "Corven keeps order on Draghul's road. It's very orderly. Nobody runs.",
      bells: "Corven keeps the ringing rota. Every shift, every name, in a neat hand. He's never once had to hang anyone for missing one.",
    },
    sereth: {
      expose: "Sereth burned the council's ledgers in the square, publicly, as a confession. He sang while they burned.",
      sell: "Sereth took no money. He took the hymn sheet out of his coat and gave it to Isel, and walked away from the fire for good.",
      helion: "Sereth is a pyre now. He burns on Draghul's road, and everything near him burns too.",
      bells: "Sereth rings the great bell, with Isel. The burned hymn has a verse for the ringers. He sings it, badly, every night.",
    },
    dorran: {
      expose: "Dorran stood guard over the witnesses for nine days during the hearing. He didn't move once. Nobody came near them.",
      sell: "Dorran bought Ashen Pike Square with his share and put up a stone with his men's names on it. He sits beside it most days.",
      helion: "Dorran holds Helion's line now. He's never held a square that mattered more, or meant less.",
      bells: "Dorran stands between the bells and the door. When the plague came to the gate the first winter, it found him there, and turned back.",
    },
    kestrel: {
      expose: "Kestrel brought the council hall's doors down with one charge, checked twice. The Pitchmaster was inside. She checked that too.",
      sell: "Kestrel took the money and rebuilt the mill at Graincross. There's a bakery next to it now. She has never gone in.",
      helion: "Kestrel keeps a fuse lit on Draghul's road. She doesn't check it any more. It always goes off.",
      bells: "Kestrel rebuilt the ringing-house over the bells, and shored the old crypt. It'll stand for two hundred years. She checked.",
    },
    mirelle: {
      expose: "Mirelle carried her banner into the council hall and planted it in the floor. It's still there. Nobody's dared move it.",
      sell: "Mirelle sold her banner for the silence money. She regretted it the next morning, and every morning after.",
      helion: "Mirelle flies the black banner over Helion's company. They follow it anywhere. She remembers what that means.",
      bells: "Mirelle's banner hangs over the ringing-house now. When the wind catches it, the ringers keep time to it.",
    },
    varric: {
      expose: "Rimefang went back into the pines when the company came home. Some nights his howl carries all the way to Faraday.",
      sell: "Rimefang stayed with the company's camp, then wandered off one spring. He comes back each winter, older, and sleeps by the fire.",
      helion: "Rimefang wouldn't follow the company out of the abbey. He's the only one who wouldn't. Wolves know.",
      bells: "Rimefang lies across the abbey's doorway at night. Nothing comes in. The ringers step over him, and he lets them.",
    },
    tamsin: {
      expose: "Tamsin found Elin's bond in the council's papers and paid it himself, in public, in red ink. Elin came home that night.",
      sell: "Tamsin took the silence money and bought Elin's bond outright. He never told Elin what it cost. He never told anyone.",
      helion: "Tamsin keeps Draghul's books. Elin's bond is paid. Tamsin's isn't, and never will be.",
      bells: "Tamsin pays the ringers' wages: nothing, in a ledger he keeps perfectly. Elin visits every spring, and pulls one rope.",
    },
    halvek: {
      expose: "Grond went back to the mountains. A shepherd says a scarred bear watches his flock now, and nothing else comes near it.",
      sell: "Grond stayed with the company until the money ran out, then wandered off with half the camp's honey.",
      helion: "Grond broke his chain the first night of the iron. He's somewhere in the hills, and the iron hasn't found him yet.",
      bells: "Grond sleeps in the bell-loft. When the great bell rings, he rumbles along with it. The ringers swear he keeps better time than they do.",
    },
    edris: {
      expose: "Edris went back to his pass and checked every wagon the council had ever sent through. He found three hundred and twelve families. He's writing to all of them.",
      sell: "Edris holds his pass again. He checks every wagon now, every one. It takes a long time. Nobody complains.",
      helion: "Edris holds Draghul's pass now. Papers in order. Every one of them.",
      bells: "Edris stands at the abbey road's narrow point with his pikes. No collector's wagon has come up it since. None is coming.",
    },
    veska: {
      expose: "Veska tore up her last bounty contract on the council hall's steps. Then she went back to hunting beasts, the honest way.",
      sell: "Veska spent the silence money in bell-metal coins. She says she can still hear them ringing in her purse.",
      helion: "Veska hunts for Draghul now. The bounties are bigger. She doesn't hear the bell on her belt any more. It's gone quiet.",
      bells: "Veska rings the great bell, the one the Bell-Eater swallowed. She found it, and she keeps it, and she'll never sell it.",
    },
    motherwax: {
      expose: "Mother Wax carried her candles to Faraday and lit them in the council hall, one for every voice. It took all night. The hearing waited.",
      sell: "Mother Wax went back to her chandlery. She sells candles to anyone now, except the abbey. She keeps one burning in the window.",
      helion: "Mother Wax's candles burn on Draghul's road. They don't gutter any more. That's what frightens her.",
      bells: "When the bells rang, Mother Wax's own candle went out. She opened her mouth, and sang, in a voice nobody had heard for thirty years.",
    },
    othren: {
      expose: "Othren gave the council the names of everyone he'd ever stitched. Then he opened a surgery in Faraday, and only ever unstitched.",
      sell: "Othren took his share and disappeared. A village in the hills has a surgeon now, and he asks for nothing but a name.",
      helion: "Othren stitches for Draghul. He's very good at it. He's never been sorrier.",
      bells: "Othren stays at the abbey and tends the ringers' torn hands. His brother walks at the front of the procession still. When the bells ring, he turns his head.",
    },
    sistervale: {
      expose: "Sister Vale stood before the council and held up her slate: THEY SOLD MY SISTERS. Then a new line: I AM NOT SILENT.",
      sell: "Sister Vale went back to the abbey alone, to find her sisters. Nobody knows what she found. Her slate came back. It says: SOON.",
      helion: "Sister Vale walked out of Helion's company on the first night. Her slate was left on the road: NOT THIS. NEVER THIS.",
      bells: "When the bells rang, Sister Vale's sisters came out of the black water with the rest of the silenced. She still can't speak. She doesn't need to.",
    },
    pale: {
      expose: "The Pale Confessor read the council's confessions aloud at the hearing, accurately, one by one. It took three days.",
      sell: "The Pale Confessor recorded your silence, and its price. He filed it under heresy. His own.",
      helion: "The Pale Confessor records Draghul's bargains now. Every one of them begins with a confession. He no longer reads them back.",
      bells: "The Pale Confessor sits in the ringing-house and writes down every name the dead call out. He has filled eleven books.",
    },
    rhett: {
      expose: "Rhett sang at the council hall on the day of the hearing. Badly. People paid him to stop. He gave the money to the widows.",
      sell: "Rhett went back to the field on the abbey road and put up twenty-two stones. He sings at them every evening. Nobody asks him to stop.",
      helion: "Rhett marches with Helion's company, and his dead march with him. They sing iron songs now. He says they're worse than his.",
      bells: "Rhett rings the night shift. His twenty-two came up out of the water and stood beside him, and for once, he sang in tune.",
    },
    alwen: {
      expose: "Alwen gave every relic in her reliquary back to the families they were stolen from. She kept her mother's ring.",
      sell: "Alwen used the silence money to buy back relics from the abbey's buyers. She's still a terrible merchant. She's never been happier.",
      helion: "Alwen sells Draghul's relics: iron fingers, iron hearts. They sell very well.",
      bells: "Alwen hung her mother's ring on the great bell's rope. Every time it rings, the ring rings too.",
    },
    penitent: {
      expose: "The Penitent testified as all three men, one after another. The council couldn't tell which one to believe. Neither could he.",
      sell: "The Penitent went back to the abbey to find the knight in himself. He didn't come back. Nobody's sure which of him chose that.",
      helion: "The Nameless walks with Helion's company. He doesn't remember why. He doesn't remember anything at all now.",
      bells: "When the bells rang, the knight, the monk and the third man finally agreed on something. He rings the second bell, and his name is Hask.",
    },
    mara: {
      expose: "Mara read the eleven names aloud in the council hall, in order, from memory. Then she raised her old standard again.",
      sell: "Mara took her share and paid eleven families. She told them it came from the council. In a way, it did.",
      helion: "Mara carries Helion's standard. Eleven names are still sewn on the back. They're fading.",
      bells: "When the bells rang, Mara heard eleven voices she'd know anywhere. She stopped looking for them after that. She'd found them.",
    },
    isel: {
      expose: "Isel sang every name from the council's pages at the hearing. It took two days. Nobody left.",
      sell: "Isel took no money. She went from village to village singing the names in the pages, so somebody would know them.",
      helion: "Isel left Helion's company on the first night. She sings his name too now, every night, among the dead.",
      bells: "Isel leads the hymn while the bells ring. It names the dead. She says there are fewer names every year. She means it kindly.",
    },
    torren: {
      expose: "Torren read the council man's name aloud in the hall. Then he sat down and let the law do the rest. It was the hardest thing he ever did.",
      sell: "Torren went to the council man's house with the money and a shield. Nobody knows what was said. The man left Faraday that night.",
      helion: "Torren carries Helion's shield. He stands at Helion's back, the way he stood at his own company's, and he hates every minute of it.",
      bells: "Torren rings beside Orric. The two of them stand at the same rope, one on each side, the way they once stood on each side of a gate.",
    },
    nara: {
      expose: "Nara took her wolves into the hills on the day of the hearing, while everybody was looking at Faraday, and freed every beast in the collectors' kennels on the way.",
      sell: "Nara hunts the collectors' wolves still, one by one, with the silence money paying for the arrows.",
      helion: "Nara wouldn't follow Helion. Her wolves wouldn't let her. She's out in the pines somewhere, with the pack, watching the road.",
      bells: "Nara's wolves howl when the bells ring. Out in the pines, the Black-Maw wolves answer. For the first time, it doesn't sound like hunting.",
    },
    brakkus: {
      expose: "Brakkus crossed one name off at the council hearing: the councillor who signed his camp's contract. He didn't need the axe for it.",
      sell: "Brakkus took the money and went looking for Helion's company. The runes on his arm still glow when he's close.",
      helion: "Brakkus stood at the gates when Helion walked out with your company. He didn't cross Helion's name off. He crossed yours.",
      bells: "When the bells rang, Brakkus heard the camp: the cooks, the wives, the children. He sat down by the black water and wept like the waterboy he was.",
    },
  },
};

/* Echoes of earlier loops (2026-12-12). Time loops; the elites don't know it,
   but some of it sticks. Each elite has:
   - memory: said at the first inn of a run when they have a remembered
     upgrade path ({path} is that path's title). At the next inn they can take it.
   - recruit / spare / kill: said when you face them again in an elite fight,
     by how your last meeting ended.
   "me" is the elite; "narrator" speaks for those who can't. */
TS_DATA.eliteEchoes = {
  garran: {
    memory: [["me", "Funny. Last night I dreamt they called me “{path}”. Woke up with my hand on my purse."]],
    recruit: [["me", "I've walked under your banner, captain. I'd swear to it. I just can't tell you which road."]],
    spare: [["me", "You let me keep my toll once. I dream it most nights. You walk past and don't look back."]],
    kill: [["me", "I've seen this before. You, me, the toll gate. It ends with me in the mud. Let's see if it ends that way twice."]],
  },
  maela: {
    memory: [["me", "“{path}.” Somebody called me that once. Somebody I liked. Was it you?"]],
    recruit: [["narrator", "You hear her laugh before you see her."], ["me", "Captain! I've ridden with you before. Funny, I'd remember a face that ugly."]],
    spare: [["me", "You let me walk once. I don't remember when. I remember owing you, and I hate owing."]],
    kill: [["me", "I dreamt you cut my wire, and then my throat. In that order. Let's not do it in that order again."]],
  },
  orric: {
    memory: [["me", "Braz showed me a gate tonight. The man standing in it was me. They called him “{path}”."]],
    recruit: [["me", "Braz says every gate opens twice. I held one for you once. My iron hand remembers the weight."]],
    spare: [["me", "You left me standing at a gate I'd already opened. I've been standing there ever since."]],
    kill: [["me", "I've fallen to you. Braz showed me. He shows me every gate I've ever lost."]],
  },
  rusk: {
    memory: [["me", "I dreamt somebody called me “{path}”. Somebody who could read."]],
    recruit: [["me", "Did you ever pay me? I keep thinking you owe me wages. Can't read the ledger. Never could."]],
    spare: [["me", "You let me go once. My men didn't get the same. I remember that part clearly."]],
    kill: [["me", "Funny thing. I dream about this knife. And about yours, in me. You're the one from the dream."]],
  },
  hessa: {
    memory: [["me", "The crows keep calling me “{path}”. They only name things that already happened."]],
    recruit: [["narrator", "Her crows land on your shoulders as if they knew you."], ["me", "They say they've flown with you before. They say I have too."]],
    spare: [["me", "The crows say you let me go once. They remember things I don't."]],
    kill: [["me", "My crows won't come near you. They saw what you did. I didn't. Not yet."]],
  },
  bram: {
    memory: [["me", "I dreamt I stopped running. They called me “{path}”. Terrifying."]],
    recruit: [["me", "Captain! We've met. I'm sure of it. You're the one I never ran from. Don't make me regret it twice."]],
    spare: [["me", "You let me walk once. I've been looking for the door ever since, and somehow every door leads back to you."]],
    kill: [["me", "I keep dreaming I didn't reach the door in time. I'm sitting closer to it tonight."]],
  },
  ysolda: {
    memory: [["me", "There's an entry in my book I never wrote: “{path}”. My hand. My ink."]],
    recruit: [["me", "I've counted your company's rations before. Down to the crumb. I'd know your stores anywhere."]],
    spare: [["me", "I owe you something. I write every debt down. This one isn't in any book, and it's in my head anyway."]],
    kill: [["me", "I keep a tally of the times I've died. It's one. It's you. Don't ask me how I know."]],
  },
  corven: {
    memory: [["me", "I dreamt my men called me “{path}”. I slept well."]],
    recruit: [["me", "I've hanged men for you, captain. I don't remember their names. I remember the rope."]],
    spare: [["me", "You spared me once. I've never spared anyone. It keeps me awake, and I always sleep well."]],
    kill: [["me", "I dreamt of my own hanging last night. You held the rope. I slept well anyway."]],
  },
  sereth: {
    memory: [["me", "I confessed in my sleep. The name I confessed under was “{path}”."]],
    recruit: [["me", "I've burned beside you, captain. I can still smell it on your coat."]],
    spare: [["me", "You spared me once. I've confessed it a hundred times. Nobody believes me."]],
    kill: [["me", "I remember a fire I didn't light. I was inside it. You were standing outside."]],
  },
  dorran: {
    memory: [["me", "I keep standing like a man they called “{path}”. I don't know who taught me."]],
    recruit: [["me", "I've held a line for you. Nine days? Ten? I lose count. Not of the dead."]],
    spare: [["me", "You walked past my shield once and let me keep standing. I'm still standing."]],
    kill: [["me", "I've fallen to you before. I remember the tenth day. Let's see if there's an eleventh."]],
  },
  kestrel: {
    memory: [["me", "My fingers keep drawing the same plan. Across the top it says “{path}”."]],
    recruit: [["me", "Ha. Captain. I've dug tunnels for you before. Under your feet, I mean. For you. I think for you."]],
    spare: [["me", "You let me go once. I don't know when. My hands still shake when I think about it."]],
    kill: [["me", "I know how this ends. Big noise, me in the middle. Let me check the fuse this time."]],
  },
  mirelle: {
    memory: [["me", "I keep dreaming of a banner. Under it, they called me “{path}”."]],
    recruit: [["me", "I've carried your banner. My pole remembers the weight, even if I don't."]],
    spare: [["me", "You let me keep my pole once. Empty. I still don't know what to fly from it."]],
    kill: [["me", "I've fallen under your banner before. Not carrying it. Under it."]],
  },
  varric: {
    memory: [["narrator", "Rimefang howls at the inn's fire, low and long. Something in him remembers being “{path}”."]],
    recruit: [["narrator", "Rimefang stops at the edge of the field and sniffs the air. Then he lowers his head, the way a wolf greets his own pack."]],
    spare: [["narrator", "Rimefang circles once and doesn't charge. He has smelled you before, and you let him run."]],
    kill: [["narrator", "The Red-Maw pack falls silent. Rimefang bares his split muzzle at you, and only at you. Wolves don't forget."]],
  },
  tamsin: {
    memory: [["me", "My ledger has a page headed “{path}”. It balances. I've never balanced anything."]],
    recruit: [["me", "Your name's in my ledger, in my own hand. Wages paid. I've never paid anyone."]],
    spare: [["me", "There's a debt in my ledger I can't account for. It's yours. You let me go."]],
    kill: [["me", "My ledger has a line I never wrote: Tamsin, settled in full. The ink is still wet."]],
  },
  halvek: {
    memory: [["narrator", "Grond sleeps by the fire and dreams loudly. In the dream he is “{path}”."]],
    recruit: [["narrator", "Grond rises on his hind legs, sniffs, and drops back down. He shuffles towards you like an old friend."]],
    spare: [["narrator", "Grond growls once, then stops. He remembers you walking away."]],
    kill: [["narrator", "Grond roars before the first blow is struck. The spearheads in his hide aren't the only wounds he remembers."]],
  },
  edris: {
    memory: [["me", "There's a doctrine I never wrote, and I can recite it. It's called “{path}”."]],
    recruit: [["me", "We've argued doctrine before, captain. I won, as I recall. I recall it far too well."]],
    spare: [["me", "You let me keep my pass once. That isn't in any doctrine. I've been reading for it ever since."]],
    kill: [["me", "I've seen this. You break my line, I fall at the pass. The papers were in order then, too."]],
  },
  veska: {
    memory: [["me", "My bell rang in my sleep. Once. It said “{path}”."]],
    recruit: [["me", "My bell rang once. When I hunted with you. It hasn't rung since."]],
    spare: [["me", "You had me and you let me go. I don't forget a hunt. Even the ones I haven't had yet."]],
    kill: [["me", "The bell on my belt rang last night. It only rings for the dead. It rang for me."]],
  },
  motherwax: {
    memory: [["me", "There's a candle here with a name on it: “{path}”. The hand is mine."]],
    recruit: [["narrator", "Mother Wax lights a candle and sets it down in front of you."], ["me", "Yours. I've lit it before, when you marched with me. It's still burning."]],
    spare: [["me", "You left me with my candles once. I lit one for you. It never goes out."]],
    kill: [["me", "There's a candle for me now. I don't remember lighting it. I think you did."]],
  },
  othren: {
    memory: [["me", "My hands keep making the same stitch. It belongs to somebody called “{path}”."]],
    recruit: [["me", "I've stitched your wounds before, captain. My hands know the shape of them."]],
    spare: [["me", "You let me keep my hands once. I've been trying to deserve them ever since."]],
    kill: [["me", "I remember lying on the table instead of standing beside it. Your knife. My stitches. Strange."]],
  },
  sistervale: {
    memory: [["narrator", "Sister Vale writes on her slate and won't explain it: “{path}”."]],
    recruit: [["narrator", "Sister Vale writes on her slate and turns it towards you: WE SANG TOGETHER."]],
    spare: [["narrator", "Sister Vale writes on her slate and turns it towards you: YOU LET ME GO. WHY."]],
    kill: [["narrator", "Sister Vale writes on her slate and turns it towards you: I REMEMBER THE SILENCE AFTER."]],
  },
  pale: {
    memory: [["me", "I've confessed to being “{path}”. I don't recall the sin."]],
    recruit: [["me", "We've confessed together, you and I. I took yours. I don't recall what it was, only that it was heavy."]],
    spare: [["me", "You spared me once. I've confessed it a hundred times. It never feels absolved."]],
    kill: [["me", "I've died at your hands before. I even remember forgiving you. Courtesy, captain."]],
  },
  rhett: {
    memory: [["me", "I dreamt I was “{path}”. Dead men don't dream, so that's new."]],
    recruit: [["me", "Captain! We've marched together, haven't we? Hard to tell when you're dead. Everything happens twice."]],
    spare: [["me", "You let me walk back to my grave once. Very kind. I walked back out again, obviously."]],
    kill: [["me", "You killed me! Well. Again. The second time's not as bad, honestly."]],
  },
  alwen: {
    memory: [["me", "There's a relic on my shelf labelled “{path}”. In my handwriting."]],
    recruit: [["me", "I've sold relics with you, captain. Good margins. I'd know your hands anywhere."]],
    spare: [["me", "You let me keep my reliquary once. I've set a bone aside for you, for luck."]],
    kill: [["me", "There's a relic in my shop I can't place. A finger bone. It's mine. You took it."]],
  },
  penitent: {
    memory: [["me", "Somebody called me “{path}”. Is that my name? It might be."]],
    recruit: [["me", "You know me. You called me by a name I didn't know. Will you say it again?"]],
    spare: [["me", "You let me go once. I don't know my name, but I know yours."]],
    kill: [["me", "I remember dying. It's the only thing about me I'm certain of."]],
  },
};
// for the named mercenaries and anyone without lines of their own
TS_DATA.eliteEchoDefault = { memory: [["me", "“{path}.” I know that name. I've worn it before, I think."]] };
