/* Tales of Tsaragor — js/game/87-captain-arcs.js
   Your captain's story through one run (2026-12-18). Part 87, loads after 86-epilogue.js.

   Like the elites (79-run-arcs), each of the twelve captains has three beats inside a run:
     I    after your first elite fight won,
     II   after the boss of Act I,
     III  after the boss of Act II (or the last boss, if you get there first).
   This is separate from the captain threads (19), which tell one step per run across many runs.
   A beat waits if an elite's story was told after the same fight, so it never piles up. */
(function () {
  const story = () => TS_STORE.get("story");
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const key = () => (R ? R.company + "." + R.captain : "");
  const ARC = {
    "0.0": {
      I: [["captain", "My father kept a book of every man who served the house. I've started one of my own. Your name's in it."], ["narrator", "Edric writes by the fire with a cracked pen. He underlines the dead twice."]],
      II: [["captain", "Someone sent a letter to the old house. Signed with my brother's name. My brother's been dead nine years."], ["captain", "Either the dead write letters, or someone wants me home. I don't like either."]],
      III: [["captain", "I burned the letter. Then I wrote back. Told them the house is here now, on the road, with you."], ["narrator", "He closes the book and doesn't open it again that night. That's new."]],
    },
    "0.1": {
      I: [["captain", "Two silver a head, and that one's worth four. Don't tell him. He'll want a raise."], ["narrator", "Hettie counts her recruits every morning. Out loud. Some of them have started counting back."]],
      II: [["captain", "I signed a boy in the last town. Fourteen, if he was a day. He died at the gate today."], ["captain", "I've signed four hundred. That's the first one I can't stop seeing."]],
      III: [["captain", "I tore up a contract tonight. Some lad's. Sent him home with his two silver and mine."], ["captain", "Don't look at me like that. I'm still a press-gang. I'm just a press-gang with a sore heart."]],
    },
    "0.2": {
      I: [["captain", "Good. Good. Not perfect. Again tomorrow. Again every day."], ["narrator", "Kael drills the company at dawn. He drills himself at night, alone, against the old army's mistakes."]],
      II: [["captain", "That boss fought like the general who beat us. Same feint, same flank. I saw it coming. I said nothing."], ["captain", "Habit. Twenty years of being told to keep quiet in the ranks."]],
      III: [["captain", "I spoke up today. Before the charge. You listened."], ["captain", "That's all it ever needed. Someone to listen. Again tomorrow."]],
    },
    "1.0": {
      I: [["captain", "The Crimson One sang through that fight. Did you hear it? Low, under the screaming."], ["narrator", "Vessa paints the blood of the day on her palms. She says it keeps the hymn in tune."]],
      II: [["captain", "The hymn changed key today. It does that when someone in the choir is about to die."], ["captain", "I've checked everyone. It isn't any of you. So who is it?"]],
      III: [["captain", "It was me. The hymn was for me. I've decided not to listen."], ["captain", "First time in my life I've ignored a god. It feels wonderful. Terrifying. Mostly wonderful."]],
    },
    "1.1": {
      I: [["captain", "Not today, then. I was ready. Maybe tomorrow."], ["narrator", "Holloway sleeps with his boots on and his will in his shirt. He rewrites the will every night."]],
      II: [["captain", "I stood in front of the boss's blade today. It went past me. Into someone else."], ["captain", "I wanted a death that means something. I didn't want theirs."]],
      III: [["captain", "I tore up the will. I'll write a new one when I'm old. If I get old."], ["captain", "A death that means something. I think I'd rather a life that does. Don't tell the abbot."]],
    },
    "1.2": {
      I: [["captain", "Did you see how they fell? Like fruit. Rot is honest. Rot doesn't lie about what it wants."], ["narrator", "Ilse preaches to the corpses after every fight. The company has learned to eat during the sermon."]],
      II: [["captain", "Someone in the crowd at the last town knew my sermons. Word for word. Before I'd preached them."], ["captain", "Endings are spreading faster than I am. Good. Bad. I can't decide."]],
      III: [["captain", "I was quiet for a whole hour tonight. You noticed. Everyone noticed."], ["captain", "Some endings you have to listen to, not preach. Don't get used to it."]],
    },
    "2.0": {
      I: [["captain", "New line in the paybook. Your company. Same column as my regiment. Don't make me close it."], ["narrator", "Greta's paybook is thicker than a bible. She reads it like one."]],
      II: [["captain", "The boss had my regiment's nicks on his blade. He fought at the ford, against us."], ["captain", "Debt's paid. I don't feel lighter. I thought I would."]],
      III: [["captain", "I wrote 'paid in full' under my regiment tonight. Then I started a new page."], ["captain", "Your company. Owed nothing. Good page. Keep it that way."]],
    },
    "2.1": {
      I: [["captain", "In Basharra they say a sword is only clean when it fights alone. I'm starting to doubt Basharra."], ["narrator", "Tariq practises at dawn, apart. Lately he practises a little closer to the fire."]],
      II: [["captain", "A letter from home. They want me back. Forgiven. Exile lifted."], ["captain", "I didn't answer. I don't know why I didn't answer."]],
      III: [["captain", "I answered. I told them I've found a better sand to stand on. This road."], ["captain", "Fighting alone is clean. Fighting with you is… less clean. Better."]],
    },
    "2.2": {
      I: [["captain", "Took an arrow through the lung. Coughed it out. Had a drink. Good day."], ["narrator", "Old Mercy can't die. He's tried more ways than I'd like to list. He keeps a list."]],
      II: [["captain", "I felt it today. Something nearly took. A cold, under the ribs. Like the end was looking for me and missed by a hair."], ["captain", "First time in fifteen years. I was… glad? Don't repeat that."]],
      III: [["captain", "I've stopped trying, you know. To die. Since I joined you."], ["captain", "Don't make it a whole thing. Pour me a drink. I've got time."]],
    },
    "3.0": {
      I: [["captain", "The Matriarch's cubs would have liked that fight. Loud. Messy. Plenty to eat after."], ["narrator", "Tova sleeps in the beast pen. She says it's warmer. It isn't. It's lonelier everywhere else."]],
      II: [["captain", "That boss had a Black-Maw collar on a hook. One of the Matriarch's litter. Sold."], ["captain", "I'm going to find every one of them. Every collar. Every buyer."]],
      III: [["captain", "Found two today. In a cage on the road. Let them out."], ["captain", "They followed me for a mile, then turned into the trees. Good. That's what I raised them for."]],
    },
    "3.1": {
      I: [["captain", "Let me see that cut. And that one. And the one you're pretending you don't have."], ["narrator", "Abram patches up the company and the beasts with the same thread. Grond gets the better stitches."]],
      II: [["captain", "Grond's getting old. Slower in the mornings. I can hear his knees."], ["captain", "I've healed everything that ever walked through my door. I can't heal old."]],
      III: [["captain", "Grond carried me today, when I fell. Thirty years I've carried him."], ["captain", "Maybe that's the trick of old. You stop carrying, and someone carries you."]],
    },
    "3.2": {
      I: [["captain", "The stream by the field said your name today. Kindly. That's rare."], ["narrator", "Sef walks into rivers to listen. She comes out with antlers dripping and answers nobody asked for."]],
      II: [["captain", "The water's afraid. All of it. Every stream between here and the Abbey says: turn back."], ["captain", "I'm not going to tell the company. I'm telling you."]],
      III: [["captain", "The water stopped being afraid today. It says the bells are listening now. To us."], ["captain", "I don't know if that's good. The water doesn't either."]],
    },
  };

  function tell(beat) {
    const a = ARC[key()];
    if (!a?.[beat]) return false;
    (R.tsCapArc ||= {})[beat] = R.act;
    // the first run tells the story above, the next two tell the versions in 87b, and then it goes round
    const nth = story().capArcN?.[key()]?.[beat] ?? (story().capArcs?.[key()]?.includes(beat) ? 1 : 0);
    const scene = (nth % 3 && window.TS_CAPARC_AGAIN?.[key()]?.[(nth % 3) - 1]?.[beat]) || a[beat];
    TS_STORE.update("story", (s) => { s.capArcN = s.capArcN || {}; const k = key(); (s.capArcN[k] = s.capArcN[k] || {})[beat] = nth + 1; });
    TS_STORE.update("story", (s) => { s.capArcs = s.capArcs || {}; const k = key(); s.capArcs[k] = [...new Set([...(s.capArcs[k] || []), beat])]; });
    R.journal?.push(`${window.tsCaptainName?.(R.company, R.captain) || "Your captain"}, part ${beat}.`);
    try { save(); } catch (e) {}
    const go = () => say(scene);
    window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(go) : go();
    window.tsCheckAchievements?.();
    return true;
  }
  TS_EVENTS.on("battle:won", ({ kind, battle } = {}) => {
    if (window.__autoKeep || !R || R.over || R.tsPrologue) return;
    if (R.tsArcToldWin === (R.wins || 0)) return; // an elite spoke after this fight: the captain waits for the next one
    const done = R.tsCapArc || {};
    if (!done.I && (kind === "elite" || kind === "boss")) return tell("I");
    if (done.I && !done.II && kind === "boss") return tell("II");
    if (done.II && !done.III && kind === "boss" && R.act > done.II) return tell("III");
  });
  window.tsCapArcs = ARC;
  window.tsCapArcTell = tell; // dev

  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const full = () => Object.values(story().capArcs || {}).filter((b) => b.includes("III")).length;
    ACH.push(
      ["caparc_one", "Story", "The Captain's Road", "See your captain's story through to the end in one run.", () => full() >= 1, "⚜", () => [Math.min(1, full()), 1]],
      ["caparc_all", "Story", "Twelve Roads", "See every captain's story through to the end.", () => full() >= 12, "⚜", () => [Math.min(12, full()), 12]],
    );
  }
})();
/* ── end ts-captain-arcs ── */
