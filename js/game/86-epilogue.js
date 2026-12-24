/* Tales of Tsaragor — js/game/86-epilogue.js
   The endings remember (2026-12-18). Part 86, loads after 85-carried.js.

   When a run is won, the end page gets a box "What the road remembers": a few lines in the
   Keeper's voice built from what you chose and did across all your runs:
     · the memories of the night (77): the waterboy, what you did, what you want now;
     · the elites you freed (81) and whether the loop is broken (82);
     · what you carried out of the camp (85).
   It picks at most four lines, the most important first. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const mem = (n) => story().memories?.[n]?.pick || null;

  function lines() {
    const s = story(), out = [];
    const freed = Object.keys(s.freed || {}).length;
    const all = Object.keys(window.tsKeepsakes || {}).length || 29;
    if (s.loopBroken) out.push("The bells rang on their own, and the door of my inn stayed open behind you. For the first time in fifteen years, tomorrow is a different day.");
    // what you want now (memory 6)
    const want = s.memWant || mem(6);
    if (want === "finish") out.push("You said you wanted it finished. " + (s.loopBroken ? "It is." : "Not yet. But you're closer than anyone's ever been."));
    if (want === "free") out.push("You said you wanted to be free of it. " + (freed ? `${freed === 1 ? "One of them is" : freed + " of them are"} free because of you. That counts for something.` : "Freedom starts with someone else's, I find."));
    if (want === "paid") out.push("You said you wanted paying. Fifteen years of wages. " + (R?.gold > 200 ? "Looks like you're collecting." : "Faraday still hasn't paid. Faraday never does."));
    // what you did (memory 5)
    const did = mem(5);
    if (did === "own") out.push("You own what you did that night. You can walk past the river now without looking away.");
    if (did === "blame") out.push("You still say it was Helion's doing. Maybe it was. " + ({ cult: "You wrote those letters all the same.", prisoner: "You told them about the gold all the same." }[s.origin?.who] || "You read them the roster all the same."));
    if (did === "bury") out.push("You buried what you did again. It'll keep, and it'll be there next time.");
    // the waterboy (memory 1)
    const boy = mem(1);
    const brakkus = (R?.deck || []).some((d) => baseCardId(d) === "ts_brakkus");
    if (boy === "carry") out.push(brakkus ? "The waterboy you carried to the reeds rode home beside you today. He doesn't know it was you. I do." : "The waterboy you carried to the reeds grew up. He has an axe now, and a name: Brakkus.");
    if (boy === "leave" && brakkus) out.push("Brakkus fought for you today. You left him standing at the barrels once. He doesn't remember it, and you do.");
    // freed elites
    if (!s.loopBroken && freed) out.push(freed >= all ? "Every chair at my bar is empty and every cup is clean. Only the bells are left now." : `There ${freed === 1 ? "is one empty chair" : "are " + freed + " empty chairs"} at my bar, and ${all - freed} are still full. I keep count, and so should you.`);
    // what you carried
    const c = s.origin?.carried;
    if (c === "coin") out.push("You still have that coin with his face worn off. Helion will want it back one day.");
    if (c === "bell") out.push("And that little bell with no tongue rang today. Don't tell me you didn't hear it.");
    if (c === "nail") out.push("And the iron nail is still warm. Draghul keeps his accounts in iron. So do you, now.");
    return out.slice(0, 4);
  }
  window.tsEpilogueLines = lines;

  function decorate() {
    const sec = document.querySelector("#app section.tsre-won");
    if (!sec || sec.querySelector(".tsep")) return;
    const ls = lines();
    if (!ls.length) return;
    const top = sec.querySelector(".tsre-top");
    if (!top) return;
    top.insertAdjacentHTML("beforeend", `<div class="tsep"><small>WHAT THE ROAD REMEMBERS</small>${ls.map((l) => `<p>${esc(l)}</p>`).join("")}<i>THE KEEPER</i></div>`);
  }
  TS_EVENTS.on("run:end", () => { setTimeout(decorate, 50); setTimeout(decorate, 600); });
  window.tsEpilogueDecorate = decorate;
})();
/* ── end ts-epilogue ── */
