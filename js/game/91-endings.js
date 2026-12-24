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
      "And this time the morning comes. The bells are still ringing at noon and at dusk and at the next dawn, and nobody wakes up at my bar with fifteen years missing. {co} ring in shifts, and they grumble about it. You only grumble when you know there'll be a tomorrow.",
      "The bells ring and ring, and underneath them I turn the night back one more time, because I don't know how to stop. {chairs} at my bar will stay empty now. The rest fill up again, one by one, as if nothing had happened.",
      "The bells ring and ring, and then, very far off, my own bell rings once. You wake up on a stool at the Horned Boar with a cup in your hand. Same stool. Same mud. Same glass. The abbey is still ringing somewhere, but you're not there any more.",
    ],
    expose: [
      "Faraday hangs three clerks and calls it justice, and the ledger goes to the bottom of the river. This time it stays there, because there's no night left to go back to. {co} drink to the truth at my bar, and afterwards they even pay for it.",
      "Faraday hangs three clerks and calls it justice, and the ledger goes into the river. By morning it's back in its drawer, because the night comes round again and nothing you told them stays told. {n} of the people who were in it with you got out, at least.",
      "Faraday hangs three clerks and calls it justice, and the ledger goes into the river. Then the bell rings and you're back on the stool, and the ledger is back in its drawer, as dry as the day it was bought. You told them the truth. You're the only one who remembers it.",
    ],
    sell: [
      "The money is real this time. It's still in your purse the next morning, and the morning after that. {co} spend it like people who know there'll be a next week. You take the long way round so you don't have to walk past the river, but you're alive to take it.",
      "The money stays in your purse exactly as long as the night does. {n} of the elites you freed would never have taken it. You think about that while you count it at my bar, and you lose count, and you start again.",
      "You count the silver at my bar, and then you count it again. Then the bell rings and your purse is empty and the night is new. That's how Faraday can afford to be so generous.",
    ],
    helion: [
      "Helion gets what he wanted, and he's out. The crack closes behind him, and he's just a man in gold walking down a road with a debt he'll never finish paying. He doesn't look back, so he doesn't see that you got out as well. He never counted on that.",
      "Helion goes out through the crack, just as he always planned, and you go back to the stool, just as he always planned. {n} of the elites you freed will come to the Boar looking for you. You won't know them. Not yet.",
      "\"One of us gets out,\" Helion told you, and he was right. He goes out through the crack. You wake up on the stool with iron between your teeth and a debt with your name on it.",
    ],
    iron: [
      "The iron answers to you now, and the loop breaks on it like a cheap blade. There's no night left to go back to. There's only you and your company, and a throne nobody else wants to sit on. Good luck, captain. I mean that.",
      "Draghul's throne is cold and very heavy, and every loop you sit on it a little longer before the bell rings. {n} of the elites you freed won't kneel to you. You respect them for it, and you don't know how much longer you will.",
      "Draghul's throne is cold. Then the bell rings, and you wake up on a stool with iron under your fingernails. Every loop you bring a little more of it back with you. One day there won't be a stool, there'll only be the throne.",
    ],
    voice: [
      "Ca'lestra has a voice now, the dead have their silence, and the night has a morning. {cap} sits by the north window. Next spring, for the first time, I hear them hum.",
      "{cap} gives Ca'lestra their voice. The night turns back anyway, but they don't come back with it. {chairs} at my bar will stay empty now, and theirs is one more.",
      "{cap} gives their voice away and walks out of the loop on the far side. You don't. You wake up at my bar, and there's somebody at the north window who looks at you as if you owed them an apology. You might.",
    ],
    golden: [
      "{cap} wears the gold, and the buyers write to them, and nothing ever comes of it. There's no night left to sell. The banner hangs in my bar. Some mornings {cap} looks at it and laughs, and some mornings they don't.",
      "{cap} takes the golden banner out of the loop, and you stay in it. {n} of the elites who rode with you got out too, and they send word to my bar. The buyers have a new name to write to, they say, and it never writes back.",
      "{cap} takes the banner and is gone, and you wake up at my bar. There's a thread of gold caught on a nail above the barrels, a very small one. I didn't put it there.",
    ],
    unnamed: [
      "The page burns and nobody remembers the name, and this time there's no bell to bring it back. Every year your company comes to my bar and drinks to their captain. They raise their cups to an empty space, and none of them can tell you why it makes them so happy.",
      "The page burns and the captain is gone, name and all. The night turns back, but the scorch mark stays in my book. {n} of the elites you freed wrote their own names next to it. I didn't stop them.",
      "The page burns, and the name burns with it. Then the bell rings and you're on the stool, trying to remember who you rode with. There's a scorch mark in my book. You keep touching it, and you couldn't say why.",
    ],
    free: [
      "{cap} walks into the trees, and the loop doesn't follow. You don't follow either, but you could. The door is open behind you, and the forest is only a forest.",
      "{cap} walks into the trees, off the leash. The night comes for you, but it doesn't come for them. {n} of the elites you freed went the same way. Some nights you hear wolves, and you hope it's them.",
      "{cap} tells me to my face and walks into the trees, and I pour myself a drink. Then I turn the night back, because one of you is still on the leash. Guess which.",
    ],
  };
  // the captain who rode this run: their story finished, or still open
  const CAP_DONE = "{cap}'s story is told now, from start to end, and they ride home lighter than they rode out.";
  const CAP_OPEN = "{cap} still has something left unsaid. Ask them at the fire, next time round.";
  const EPITAPH_BROKEN = {
    bells: "\"They're still ringing, I can hear them from here. I've never been so glad of a headache.\" — the keeper",
    expose: "\"The ledger's gone and my book's still here. I wouldn't have bet on that.\" — the keeper",
    sell: "\"Paid in full. It's the first tab anyone has ever closed in this place.\" — the keeper",
    helion: "\"Two of you got out. He got his sums wrong, and I could have told him.\" — the keeper",
    iron: "\"I'll keep your stool for you. You never know.\" — the keeper",
    voice: "\"Humming. In my inn. I'll allow it.\" — the keeper",
    golden: "\"There's gold on my wall and nobody left to sell for it. Good.\" — the keeper",
    unnamed: "\"No name, no debt, no tab. My favourite kind of customer.\" — the keeper",
    free: "\"I've left the door open. Just don't let the dog out.\" — the keeper",
  };

  const NUM = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
  function after(ending, co, capName, capDone) {
    const s = story();
    const A = AFTER[ending];
    if (!A) return null;
    const freed = Object.keys(s.freed || {}).length;
    const idx = s.loopBroken ? 0 : freed ? 1 : 2;
    const fill = (t) => t.replace(/\{co\}/g, CO[co] ? CO[co][0].toUpperCase() + CO[co].slice(1) : "Your company").replace(/\{cap\}/g, capName || "Your captain").replace(/\{chairs\}/g, () => ((n) => (NUM[n] || n) + (n === 1 ? " chair" : " chairs"))(freed)).replace(/\{n\}/g, NUM[freed] || String(freed));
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
