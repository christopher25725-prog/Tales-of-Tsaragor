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
};
