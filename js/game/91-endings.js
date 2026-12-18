/* Tales of Tsaragor — js/game/91-endings.js
   Endings that change (2026-12-18). Part 91, loads before 55-ui-scale.js.

   Every ending used to read the same whoever you were. Now each one gets a second paragraph,
   "After", that depends on how far you've come:
     · the loop broken (82): the morning after actually comes;
     · some elites freed (81): the empty chairs follow you into the ending;
     · nobody freed yet: the night closes over it again.
   Then one line for the captain who rode this run (their story finished or not), and, when the
   loop is broken, a different epitaph. The Keeper's box (86) still follows underneath. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const CO = ["Murrow's Wings", "the Scarlet Plague", "the Forsaken", "the Beastmasters"];

  // [loop broken, some freed, nobody freed]
  const AFTER = {
    bells: [
      "And this time the morning comes. The bells are still ringing at noon, and at dusk, and the next dawn, and nobody wakes up at my bar with fifteen years missing. {co} ring in shifts. They grumble about it. Grumbling is a thing you only do when you've got a tomorrow.",
      "The bells ring and ring. Somewhere under them, I turn the night back one more time, because I don't know how to stop. {n} of the chairs at my bar stay empty. The rest fill again, one by one, as if nothing happened.",
      "The bells ring and ring, and then, very far off, my bell rings once. You wake on a stool at the Horned Boar with a cup in your hand. Same stool. Same mud. Same glass. The abbey is still ringing somewhere. You're just not there any more.",
    ],
    expose: [
      "Faraday hangs three clerks and calls it justice. The ledger goes to the bottom of the river. This time nobody fishes it out, because there's no night to go back to. {co} drink to the truth at my bar, and then they pay. In coin. With nobody's face worn off.",
      "Faraday hangs three clerks and calls it justice. The ledger goes into the river. It's back in a drawer by spring, because the night comes round again and nothing told stays told. {n} of the people who were in it with you are free of it, at least.",
      "Faraday hangs three clerks and calls it justice. The ledger goes into the river. Then the bell, and the stool, and the glass, and the ledger's back in its drawer, dry as the day it was bought. The truth keeps. It just doesn't keep for long round here.",
    ],
    sell: [
      "The money's real this time. It stays in your purse overnight, and the night after that. {co} spend it like people who know there's a next week. You never quite look at the river again, but you're alive to not look at it.",
      "The money stays in your purse exactly as long as the night does. {n} of the elites you freed would never have taken it. You notice, counting it at my bar, that you're counting for them too.",
      "You count the silver at my bar, and count it again, and then the bell rings and your purse is empty and the night is new. Faraday never pays. Faraday never has to.",
    ],
    helion: [
      "Helion gets what he wanted. Out. The crack closes behind him and he's simply a man in gold walking down a road with a debt he'll never finish paying. He doesn't look back at you. He doesn't need to. You're out too. That was never in his arithmetic.",
      "Helion goes out through the crack, the way he always planned, and you go back to the stool, the way he always planned. {n} of the ones you freed come to the Boar to find you. You don't know them. Not yet.",
      "Helion goes out through the crack. One of us gets out, he said. He was right. It wasn't you. You wake on the stool with iron in your teeth and a debt with your name on it.",
    ],
    iron: [
      "The iron answers you, and the loop answers the iron, and it breaks like a cheap blade. There's no night to go back to now. There's only you, and your company, and a throne nobody else wants to sit on. Good luck. Truly.",
      "Draghul's throne is cold and very heavy. Every loop you sit on it a little longer before the bell. {n} of the elites you freed won't kneel to you. You find you respect them for it. You find you can't stop them either.",
      "Draghul's throne is cold. The bell rings. You wake up on a stool with iron under your fingernails, and every loop you come back with a little more of it. Some day there'll be no stool left. Only the throne.",
    ],
    voice: [
      "Ca'lestra has her voice, and the dead have their silence, and the night has a morning. {cap} sits by the north window. Next spring, for the first time, they hum.",
      "{cap} gives Ca'lestra their voice. The night rolls back anyway, but they don't come back with it. {n} of the chairs at my bar stay empty now. Theirs is one of them.",
      "{cap} gives their voice away, and walks out of the loop on the far side of it. You don't. You wake at my bar and somebody at the north window looks at you as if you owe them an apology. You might.",
    ],
    golden: [
      "{cap} wears the gold, and the buyers write to them, and nothing comes of it. There's no night left to sell. The banner hangs at my bar. Some mornings {cap} looks at it and laughs, and some mornings doesn't.",
      "{cap} takes the golden banner out of the loop. You stay in it. {n} of the elites who rode with you are out too, and one of them sends word: the buyers have a new name to write to, and the name never answers.",
      "{cap} takes the banner and is gone. You wake at my bar. On the shelf above the barrels, very small, a thread of gold caught on a nail. Nobody put it there. Nobody would.",
    ],
    unnamed: [
      "The page burns and nobody remembers the name, and this time there's no bell to bring it back. Your company drinks to their captain at my bar every year. They toast an empty space. It's a good space. It earned it.",
      "The page burns. The captain's gone, name and all. The night rolls back, but the scorch mark stays in my book. {n} of the elites you freed wrote their own names in it, next to the burn. I didn't stop them.",
      "The page burns, and the name with it, and then the bell rings and you're on the stool, trying to remember who you rode with. There's a scorch mark in my book. You keep touching it.",
    ],
    free: [
      "{cap} walks into the trees and the loop doesn't follow. Neither do you, but you could. That's the difference. The door's open behind you and the forest's just a forest.",
      "{cap} walks into the trees, off the leash. The night comes for you and not for them. {n} of the elites you freed went the same way. You hear wolves some nights. You hope it's them.",
      "{cap} tells me to my face, and walks into the trees, and I pour myself one. Then I turn the night back, because one of you is still on the leash. Guess which.",
    ],
  };
  // the captain who rode this run: their story finished, or still open
  const CAP_DONE = "{cap}'s story is told now, start to end. They ride out of this ending lighter than they rode in.";
  const CAP_OPEN = "{cap} rides out of this ending with something still unsaid. Ask them at the fire, next time round.";
  const EPITAPH_BROKEN = {
    bells: "\"They're still ringing. I can hear them from here. I've never been so glad of a headache.\" — the keeper",
    expose: "\"The ledger's gone. My book's still here. Funny which one lasted.\" — the keeper",
    sell: "\"Paid in full. First tab anyone's ever closed in this place.\" — the keeper",
    helion: "\"Two of you got out. He did the arithmetic wrong. I could have told him.\" — the keeper",
    iron: "\"I'll keep the stool. You never know.\" — the keeper",
    voice: "\"Humming. In my inn. I'll allow it.\" — the keeper",
    golden: "\"Gold on the wall, nobody to sell. Good.\" — the keeper",
    unnamed: "\"No name, no debt, no tab. My favourite kind of customer.\" — the keeper",
    free: "\"The door's open. I've left it open. Don't let the dog out.\" — the keeper",
  };

  function after(ending, co, capName, capDone) {
    const s = story();
    const A = AFTER[ending];
    if (!A) return null;
    const freed = Object.keys(s.freed || {}).length;
    const idx = s.loopBroken ? 0 : freed ? 1 : 2;
    const fill = (t) => t.replace(/\{co\}/g, CO[co] ? CO[co][0].toUpperCase() + CO[co].slice(1) : "Your company").replace(/\{cap\}/g, capName || "Your captain").replace(/\{n\}/g, ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"][freed] || String(freed));
    return { text: fill(A[idx]), cap: capName ? fill(capDone ? CAP_DONE : CAP_OPEN) : "", epitaph: s.loopBroken ? EPITAPH_BROKEN[ending] : null };
  }
  window.tsEndingAfter = after;

  TS_EVENTS.on("run:end", ({ win, ending, company, captain } = {}) => {
    if (!win || !AFTER[ending]) return;
    const co = Number(company);
    const capName = window.tsCaptainName?.(co, captain) || null;
    const capDone = !!window.tsCaptainThreadDone?.(co, captain);
    const go = () => {
      const sec = document.querySelector("#app .journey-stop");
      if (!sec || sec.querySelector(".tsaw")) return;
      const a = after(ending, co, capName, capDone);
      if (!a) return;
      const html = `<div class="tsaw"><small>AFTER</small><p>${esc(a.text)}</p>${a.cap ? `<p class="tsaw-cap">${esc(a.cap)}</p>` : ""}</div>`;
      // the run-end page (40) rebuilds the section; before it, the old article
      const top = sec.querySelector(".tsre-top");
      const anchor = top ? top.querySelector(".tsep") : null;
      if (anchor) anchor.insertAdjacentHTML("beforebegin", html);
      else if (top) top.insertAdjacentHTML("beforeend", html);
      else sec.querySelector("article > p")?.insertAdjacentHTML("afterend", html);
      if (a.epitaph) {
        const kp = sec.querySelector(".tsre-keeper p") || sec.querySelector(".tsb-epitaph");
        if (kp) kp.textContent = kp.matches(".tsb-epitaph") ? a.epitaph : a.epitaph.replace(/\s*—\s*the keeper\s*$/i, "");
      }
    };
    setTimeout(go, 120);
    setTimeout(go, 700);
  });
})();
/* ── end ts-endings ── */
