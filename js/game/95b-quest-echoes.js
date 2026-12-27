/* Tales of Tsaragor — js/game/95b-quest-echoes.js
   What a finished quest leaves behind (2026-12-27). Loads after 95-elite-quests.js.

   Christopher's rule: a quest changes what people remember, never the world. The night starts over, so the
   Matriarch is on her chain again and Tobin is back in the Abbot's kitchen. But the next time you get there,
   something in them knows. Each quest has one echo, told once, in a run after the one that finished it:
     boss:<id>  when that boss fight begins, after the boss's own words
     boar       from the Keeper, when you come in at the Horned Boar
   "mine" is added when that elite rides with you. "again" (only the Matriarch) is for every meeting after.
   After the Morning there is no more starting over, and freed elites have left the loop: no echoes then. */
(function () {
  const story = () => TS_STORE.get("story") || {};
  const setStory = (fn) => TS_STORE.update("story", fn);
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const CARD = {
    garran: "garran_vale", maela: "ts_elite_maela", orric: "ts_elite_orric", rusk: "ts_elite_rusk", hessa: "ts_elite_hessa", bram: "ts_elite_bram",
    ysolda: "ts_elite_ysolda", corven: "ts_elite_corven", sereth: "sereth_cinder", dorran: "ts_elite_dorran", kestrel: "ts_elite_kestrel",
    mirelle: "ts_elite_mirelle", varric: "ts_elite_varric", tamsin: "ts_elite_tamsin", halvek: "ts_elite_halvek", edris: "ts_elite_edris",
    veska: "veska_thorn", motherwax: "ts_elite_motherwax", othren: "ts_elite_othren", sistervale: "ts_elite_sistervale", pale: "ts_elite_pale",
    alwen: "ts_elite_alwen", penitent: "ts_elite_penitent", mara: "mara_vesk", isel: "isel_ash", torren: "torren_grey", nara: "nara_fen", brakkus: "ts_brakkus",
  };
  const nar = (t) => ["narrator", t], me = (t) => ["me", t], keep = (t) => ["keeper", t];

  const ECHO = {
    nara: {
      at: "boss:matriarch",
      lines: [nar("The Matriarch is back on her chain. The night put it on her again, and she doesn't know that she was ever without it. But she stops at the edge of the clearing with her head on one side, and for a breath she isn't looking at your company. She's looking behind it, for somebody who sings.")],
      mine: [me("I know, girl. I know. It didn't last. I'll sing it again.")],
      again: [
        [nar("The Matriarch lifts her nose before she charges, and she waits. It's only a moment. Then the chain pulls.")],
        [nar("She shakes her head at the collar, over and over, like a dog with a wet ear. It's been on her since she was a cub, and tonight it itches.")],
        [nar("She comes out of the pines with her ears up, as if somebody had called her for supper. When she sees the spears her ears go down again.")],
      ],
    },
    maela: {
      at: "boss:abbot",
      lines: [nar("There's a man in the Abbot's kitchens with a fox scratched on the back of his hand. The night put him back there. When your company comes through the door he's already looking up, and he's already taken his apron off.")],
      mine: [me("Stay by the pot, Tobin. I know the way this time.")],
    },
    hessa: {
      at: "boss:abbot",
      lines: [nar("One of the Abbot's novices has a black feather in her hair. She was home once, on a night that didn't last. There's a crow in the rafters that wasn't there when they locked the doors, and she's standing right underneath it.")],
      mine: [me("Same rafters. Same bird. Come on, stupid. We've done this before.")],
    },
    othren: {
      at: "boss:abbot",
      lines: [nar("A stitched man walks at the front of the Abbot's procession. He walks like all the others, only a pace slower, and with his head turned a little, like somebody listening for his name.")],
      mine: [me("Aled. It's me. Gentle hands, I promise.")],
    },
    sistervale: {
      at: "boss:abbot",
      lines: [nar("Behind the grille of the east cloister nine pairs of hands are moving in the dark. Nobody's called them. They're practising.")],
      mine: [nar("Sister Vale writes on her slate: THEY REMEMBER. She looks at it, and then she underlines it.")],
    },
    penitent: {
      at: "boss:abbot",
      lines: [nar("The Abbot wears a bell-rope for a belt, an old one, frayed. He had both hands on it when you came in, the way you hold on to your purse in a crowd.")],
      mine: [me("Hask. Ringer. I'd like my rope back, please.")],
    },
    kestrel: {
      at: "boss:pitchmaster",
      lines: [nar("\"Is this about Graincross?\" says Gideon Tarr, and nobody's said a word to him yet. Then he frowns. There's a name on the tip of his tongue, a girl's name, and he can't think who told it to him.")],
      mine: [me("Say it, Gideon. Go on. You know it.")],
    },
    mirelle: {
      at: "boss:marshal",
      lines: [nar("The swallow's back on the Marshal's pole, blue and white under the gilt. Six old men are standing at the edge of the field. Nobody sent for them, and they couldn't tell you why they came, and they've all taken their hats off.")],
      mine: [me("Blue and white. Eyes up. You know the way.")],
    },
    edris: {
      at: "boss:marshal",
      lines: [nar("Every wagon's gone through the pass again, all three hundred and twelve, with their papers in order. But the Marshal's sent a man back this morning to see if it was still open. He couldn't tell you why he'd thought that it might not be.")],
      mine: [me("It's closed. He'll hear about it.")],
    },
    dorran: {
      at: "boss:warden",
      lines: [nar("Forty skulls on the Warden's shelves, with brass plates. ASHEN PIKE. HELD NINE DAYS. They were in the ground once, in ranks, on a hill. The Warden swears that he set them facing the wall. They're all facing the door.")],
      mine: [me("Forty. Ten trips. Somebody hold my shield.")],
    },
    alwen: {
      at: "boss:warden",
      lines: [nar("There's a small box on the Warden's shelves with a brass plate on it. SAINT OF THE KITCHENS. 4 GOLD. Somebody's scratched out the word SAINT. He's polished that plate three times this week, and it keeps coming back.")],
      mine: [me("That's her. She never could stand a compliment.")],
    },
    veska: {
      at: "boss:saint",
      lines: [nar("The bells are a fathom down again under the old ringing-house, and in this night nobody's ever found them. But when you walk in something hums under the floor, low, and stops, like a room full of people who've heard a key in the door.")],
      mine: [me("Evening, ladies. Not long now.")],
    },
    motherwax: {
      at: "boss:saint",
      lines: [nar("There's one candle in the Saint's hall that isn't burning. All the others lean away from it a little, as if it might be about to say something.")],
      mine: [me("Shh. That one's mine, dear. I remember how loud I was.")],
    },
    isel: {
      at: "boss:saint",
      lines: [nar("The floor's humming where the Saint stands, so low that you feel it in your teeth. You know the tune. It has twenty names in it.")],
      mine: [me("They learned it. They're down there in the dark, and they learned it.")],
    },
    pale: {
      at: "boar",
      lines: [keep("The Confessor sat down here tonight and ordered bread, and when it came he looked at it as if somebody else had ordered it. Then he ate it. 'It tastes of nothing,' he said. He's said that to me before, only not on this night. And then he asked me if there was any butter.")],
    },
    garran: {
      at: "boar",
      lines: [keep("Gallows Field's only a ditch and a fence again. Garran came in this evening and asked me if I'd lend him a chisel, and I asked him what for, and he stood there with his mouth open. He couldn't tell me."), nar("I lent it to him. He's put it in his coat.")],
    },
    mara: {
      at: "boar",
      lines: [keep("Mara's colours are in the mud where she threw them. That's how the night starts, for her. But she came in with dirt under her nails and stood at my fire drying a piece of cloth, and when I asked her whose it was, she said that it wasn't hers. She's still holding it.")],
    },
    orric: {
      at: "boar",
      lines: [keep("That gate at the shrine is rusted shut again, and it has been for a hundred years, they'll tell you on the road. Orric walked past it this morning. When he came in here tonight he left my door standing wide open behind him, and he's never done that. The rain came in as far as the bar."), nar("Nobody got up to shut it. I didn't either.")],
    },
    rusk: {
      at: "boar",
      lines: [keep("Nobody in this night has ever taught Rusk his letters. He read me my own price list this evening, out loud, all of it, with his finger under every word. Then he looked at the finger, and he asked me when he'd learned to do that.")],
    },
    bram: {
      at: "boar",
      lines: [keep("The Ninth are all on their feet again tonight, every man of them, and nine are running. Bram doesn't know. He came in and walked straight past his seat by the door, all the way to the far table, and sat down with his back to the room. He looks like a man who's got up in the night and can't think what for.")],
    },
    ysolda: {
      at: "boar",
      lines: [keep("There are forty people on Wren's wagon again, and rations for forty. Ysolda packed it himself this morning. He put in forty-seven. I asked him about it, and he told me that he'd miscounted."), nar("Ysolda has never miscounted anything in his life.")],
    },
    corven: {
      at: "boar",
      lines: [keep("The gallows yard's standing again, seven frames, oiled. But Corven came in tonight with a coil of rope over his shoulder, good rope, and put it on my bar, and stood there. 'I thought you might have some washing,' he said, and he went red to the ears.")],
    },
    sereth: {
      at: "boar",
      lines: [keep("The chapel's ash, and nobody's sung in it, not on this night. Sereth came in smelling of smoke again, and he was humming. When he saw me looking he stopped and asked me what that was. I said I'd thought that he might know.")],
    },
    varric: {
      at: "boar",
      lines: [keep("Rimefang came in alone tonight, the way he always does at the start. He went round three times under your table and lay down on one side of it, right on the edge, and left a space beside him. It's about three pups wide."), nar("I've put a bowl there. Don't say anything.")],
    },
    tamsin: {
      at: "boar",
      lines: [keep("I've forty-one bottles behind this bar, or forty-two if you count the one underneath. A child told me that once. She's somewhere up the abbey road tonight, with ink on her fingers, and her father's sitting over there with a bond that he hasn't paid yet. He looked up just now and counted my bottles."), nar("He got to forty-two.")],
    },
    halvek: {
      at: "boar",
      lines: [keep("Grond's limping again. Left shoulder, a hand deep. And there's a spearhead over my fire, next to the boar's head, black with old blood. It's up there, and it's in the bear as well. I've given up trying to work that one out."), nar("He keeps looking at it. So do I.")],
    },
    torren: {
      at: "boar",
      lines: [keep("Councilman Vane's by the fire again with the expensive wine. Nobody's laid anything on his table yet, not on this night. But he's changed his seat twice, and now he's got his back to the wall, and every time that door opens he stops drinking.")],
    },
    brakkus: {
      at: "boar",
      lines: [keep("The water had been drawn when I came down tonight. Two buckets, by the door, and nobody in my house was up yet. Brakkus isn't due here for days. He's out there somewhere with that axe, looking for four people."), nar("I like to think that he stopped by.")],
    },
  };
  window.TS_QUEST_ECHO = ECHO;

  /* done in an earlier run, not freed, and the night still starts over */
  const ripe = (eid) => {
    const S = story(), q = S.quests?.[eid];
    return !!q && q.step >= 3 && !S.morning && !S.freed?.[CARD[eid]] && (S.questRun || 0) > (q.run || 0);
  };
  const told = (eid) => !!story().questEcho?.[eid];
  const mark = (eid) => setStory((s) => { s.questEcho = { ...(s.questEcho || {}), [eid]: 1 }; });
  const riding = (eid) => !!R?.deck?.some((c) => baseCardId(String(c)) === CARD[eid]);
  function speaker(eid) {
    const key = "echo:" + eid;
    SPK[key] ??= { name: window.TS_ELITE_STORY?.[eid]?.short || String(C[CARD[eid]]?.name || eid).split(",")[0], img: CARD_ART[CARD[eid]] || "" };
    return key;
  }
  const voice = (eid, q) => q.map(([w, t]) => [w === "me" ? speaker(eid) : w, t]);

  // 16-story asks when a boss fight begins; one echo per fight
  window.tsQuestEchoBoss = (id) => {
    if (window.__autoKeep || !R || R.tsPrologue) return [];
    const here = Object.keys(ECHO).filter((e) => ECHO[e].at === "boss:" + id && ripe(e));
    const eid = here.find((e) => !told(e) && riding(e)) || here.find((e) => !told(e));
    if (eid) {
      mark(eid);
      return voice(eid, [...ECHO[eid].lines, ...(riding(eid) ? ECHO[eid].mine || [] : [])]);
    }
    const old = here.find((e) => ECHO[e].again);
    if (!old) return [];
    const list = ECHO[old].again, n = story().questEchoN?.[old] || 0;
    setStory((s) => { s.questEchoN = { ...(s.questEchoN || {}), [old]: n + 1 }; });
    return voice(old, list[n % list.length]);
  };

  // at the Boar: one between two runs, once whatever else is being told there is over
  TS_EVENTS.on("boar:open", () => {
    const S = story();
    if (window.__autoKeep || S.questEchoRun === (S.questRun || 0)) return;
    const eid = Object.keys(ECHO).find((e) => ECHO[e].at === "boar" && !told(e) && ripe(e));
    if (!eid) return;
    setTimeout(() => {
      const go = () => {
        if (told(eid) || !document.querySelector("#app .tsb-boar")) return;
        mark(eid);
        setStory((s) => { s.questEchoRun = s.questRun || 0; });
        window.tsStorySay?.(voice(eid, ECHO[eid].lines));
      };
      window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(go) : go();
    }, 2600);
  });
})();
/* ── end ts-quest-echoes ── */
