/* Tales of Tsaragor — js/game/93-after-morning.js
   After the Morning: a new game plus (2026-12-18). Part 93, loads before 55-ui-scale.js.

   Once you've reached the true ending (92, story.morning), the game changes for good:
     · the Horned Boar is painted in morning light, the door open;
     · the Keeper is openly Orsound of the Tolling now. He came back for the apron. Every
       narrator line is his, under his own name;
     · every run is a tale he tells of the old road: the freed elites are on it again
       (81 stops replacing them), and you carry three keepsakes instead of two;
     · Reiner's tab is cleared, the main menu says "After the Morning", and each tale opens
       with a line from Orsound.
   The first visit after the Morning has a scene of its own. */
(function () {
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const after = () => !!story().morning;
  window.tsAfterMorning = after;
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const ART = { boar: "assets/798cea6acc20.webp", face: "assets/6996cf1ca337.webp" };

  // the Keeper, as himself
  let named = false;
  function rename() {
    if (!after() || named) return;
    named = true;
    for (const k of ["keeper", "narrator"]) SPK[k] = Object.assign({}, SPK[k] || {}, { name: "Orsound, the Keeper", img: ART.face, zoom: true });
  }
  ["menu:shown", "boar:open", "run:start"].forEach((e) => TS_EVENTS.on(e, rename));
  setTimeout(rename, 0);

  /* ── the Boar in the morning ── */
  const ORS = [
    [["keeper", "Morning. Still strange to say it and mean it."], ["keeper", "You want a tale? It's five silver, same as ever. The price was never the problem."]],
    [["keeper", "*polishing a glass, and it comes clean on the first wipe* Would you look at that. Fifteen years I've been polishing this one."]],
    [["keeper", "A god needs somewhere to sit. I tried a mountain, but it was draughty. I tried a belltower, and I couldn't hear myself think. So I came back for the apron."]],
    [["keeper", "The tales are all true, mind. They just happened before the morning. Telling them keeps the road honest."]],
    [["keeper", "*a bell rings somewhere in the valley, and he smiles* That one's mine. Somebody's getting married. I like those."]],
  ];
  const REI = [
    [["reiner", "My tab's cleared! Cleared! *slaps the table* So I've started a new one. It's got a fresh page and everything."]],
    [["reiner", "It's one day after another now, boy, and they're all different ones! I had a Tuesday last week. I'd never had one of those before."]],
    [["reiner", "I don't drink to forget any more, I drink to remember. *burp* Mostly I remember drinking."]],
    [["reiner", "The keeper's a god, a real one, and he still pours a short measure! And who am I supposed to complain to? There's nobody higher up!"]],
  ];
  const priorTalk = window.tsBoarTalk;
  window.tsBoarTalk = function (who) {
    if (after() && (who === "keeper" || who === "reiner") && !document.querySelector(".tsb-talk") && Math.random() < 0.6)
      return say(rnd(who === "keeper" ? ORS : REI));
    return priorTalk.apply(this, arguments);
  };

  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    if (!after()) return r;
    try {
      const sec = document.querySelector("#app section.tsb-boar");
      sec?.classList.add("tsam");
      const img = sec?.querySelector(".tsbr-art");
      if (img) img.src = ART.boar;
      const top = sec?.querySelector(".tsbr-top");
      if (top) {
        const sm = top.querySelector("small");
        if (sm) sm.textContent = "FARADAY · AFTER THE MORNING";
        const h = top.querySelector("h1");
        if (h && !h.querySelector(".tsam-sun")) h.insertAdjacentHTML("beforeend", ` <span class="tsam-sun" title="The loop is broken. Every run now is a tale of the old road.">☀</span>`);
      }
      // the faces at the bar
      sec?.querySelectorAll(".tsbr-name, .tsbr-who span").forEach((n) => { if (/^The Keeper$/.test(n.textContent.trim())) n.textContent = "Orsound, the Keeper"; });
      sec?.querySelectorAll(".tsb-face img, .tsbr-person img, .tsbr-who img").forEach((im) => { if (/80cab172c184/.test(im.getAttribute("src") || "")) im.src = ART.face; });
    } catch (e) { console.warn("after the morning: boar", e); }
    return r;
  };

  // the first visit after the Morning
  TS_EVENTS.on("boar:open", () => {
    if (!after() || story().morningBoar || window.__autoKeep) return;
    setStory((s) => { s.morningBoar = Date.now(); });
    setTimeout(() => say([
      ["narrator", "The door of the Horned Boar is open. There's sunlight on the floorboards and on the boar's head and on the cards on the big table. Somebody has put flowers on the bar."],
      ["keeper", "*he's behind the bar with his apron on and a glass in his hand, and his eyes are still the colour of old bronze* You came back. Good. So did I."],
      ["keeper", "It turns out a god needs somewhere to sit. I tried a mountain, but it was draughty. So I came back for the apron."],
      ["reiner", "My tab's cleared, boy! Cleared! So I've started a new one. *raises his cup to you* To the first page!"],
      ["keeper", "Here's how it works now. You sit down, and I tell you a tale of the old road, from before the morning, with Wren's table and the contract and all of it. And you live it."],
      ["keeper", "The ones you freed are in the tales again. Of course they are, that's where they were. They'll know you, a little."],
      ["keeper", "There's nothing at stake any more but the telling, so tell it well. Five silver. The price was never the problem."],
    ]), 900);
  });

  /* ── each tale opens with a line from Orsound ── */
  const OPEN = [
    "A tale, then, from before the morning. You'll know some of the faces.",
    "This one starts the way they all did, with mud and a contract and a captain who didn't know any better.",
    "Sit back. This happened fifteen years ago, and it also happened yesterday, and it won't ever happen again.",
    "Let me tell you about a company that went down the Riverside road. You'll like them. You were one of them.",
    "I've told this one a hundred times, and it's different every time. That's how you know it's true.",
  ];
  TS_EVENTS.on("run:start", () => {
    if (!after() || !R || R.tsPrologue || window.__autoKeep) return;
    R.tsTale = true;
    R.journal?.push("A tale of the old road, told at the Horned Boar after the morning.");
    setTimeout(() => (window.tsWhenDialogueIdle || ((f) => f()))(() => say([["keeper", rnd(OPEN)]])), 700);
  });

  /* ── the main menu knows ── */
  TS_EVENTS.on("menu:shown", () => {
    if (!after()) return;
    setTimeout(() => {
      const p = document.querySelector(".tsmd-title p");
      document.querySelectorAll('.tsmd-card[data-go="boar"] .tsmd-art').forEach((a) => { a.style.backgroundImage = `url('${ART.boar}')`; });
      if (p && !p.dataset.tsam) { p.dataset.tsam = "1"; p.textContent = "☀ After the Morning"; p.classList.add("tsam-sub"); }
    }, 30);
  });

  const ACH = window.tsAchievements;
  if (ACH) ACH.push(["tale_told", "The Loop", "A Tale Well Told", "Win a run after the Morning.", () => !!story().talesWon, "☀"]);
  TS_EVENTS.on("run:end", ({ win } = {}) => {
    if (win && R?.tsTale && !(typeof dev === "function" && dev())) setStory((s) => { s.talesWon = (s.talesWon || 0) + 1; });
  });
})();
/* ── end ts-after-morning ── */
