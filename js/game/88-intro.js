/* Tales of Tsaragor — js/game/88-intro.js
   A short intro when the game starts (2026-12-18). Part 88, loads after 87-captain-arcs.js
   (55-ui-scale.js stays last).

   About 28 seconds, drawn in the page from the game's own art (no video file): six scenes like a
   trailer for the game (not the prologue's pictures), each slowly drifting while one line fades in,
   then the title. Click, press any
   key, or "Skip" to go straight to the menu. Plays once each time the game is opened (not on every
   return to the menu). Options › Reading: "Intro when the game starts" turns it off, and
   "Watch the intro" plays it again. */
(function () {
  // a trailer for the game itself (not the prologue's pictures): the Boar, contracts, the companies,
  // elites and pacts, the Golden Guard, the bells
  const SCENES = [
    ["assets/9ca6556be592.webp", "Every road starts at the Horned Boar. Same stool. Same mud. Same glass."],
    ["assets/ba4c27baf8ff.webp", "Take a contract. Lead a company of sellswords out into the Ashen March."],
    ["assets/d5db0e286acb.webp", "Four companies, twelve captains. Build them, bleed them, bring them home."],
    ["assets/abcd88359098.webp", "Elites to hire, rites to earn, and pacts you'll wish you'd never made.", "center 18%"],
    ["assets/cfbe0861e655.webp", "Helion is waiting somewhere on the road. He always is.", "center 25%"],
    ["assets/de1c0fe84a6c.webp", "Ring the bells. Or break the loop."],
  ];
  const SCENE_MS = 4200;
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch (e) { return u; } };
  let el = null, timer = [], playing = false;

  function stop() {
    if (!el) return;
    timer.forEach(clearTimeout);
    timer = [];
    playing = false;
    el.classList.add("tsin-out");
    const x = el;
    el = null;
    setTimeout(() => x.remove(), 700);
    document.removeEventListener("keydown", onKey, true);
  }
  function onKey(e) { if (playing) { e.preventDefault(); stop(); } }

  window.tsIntro = function (force) {
    if (playing) return;
    if (!force && (O?.noIntro || window.__autoKeep || window.__tsNoIntro)) return;
    playing = true;
    // warm the images so no scene pops in half-loaded
    SCENES.forEach(([a]) => { const i = new Image(); i.src = abs(a); });
    el = document.createElement("div");
    el.className = "tsin";
    el.innerHTML =
      SCENES.map(([a, t, pos], i) => `<div class="tsin-scene tsin-d${i % 2}" style="background-image:url('${abs(a)}')${pos ? `;background-position:${pos}` : ""}"><p>${t}</p></div>`).join("") +
      `<div class="tsin-title"><span class="tsin-mark">✣</span><h1>Tales of Tsaragor</h1><small>A MERCENARY CHRONICLE</small></div>` +
      `<button class="tsin-skip" type="button">Skip ›</button>`;
    document.body.appendChild(el);
    el.addEventListener("click", stop);
    document.addEventListener("keydown", onKey, true);
    const scenes = [...el.querySelectorAll(".tsin-scene")];
    scenes.forEach((s, i) => {
      timer.push(setTimeout(() => s.classList.add("on"), 300 + i * SCENE_MS));
      timer.push(setTimeout(() => s.classList.add("off"), 300 + (i + 1) * SCENE_MS));
    });
    const t0 = 300 + SCENES.length * SCENE_MS;
    timer.push(setTimeout(() => el?.querySelector(".tsin-title").classList.add("on"), t0));
    timer.push(setTimeout(stop, t0 + 3600));
  };

  // once per opening of the game: after everything has loaded and the page is shown
  let started = false;
  function boot() {
    if (started) return;
    started = true;
    try { if (sessionStorage.getItem("ts-intro-played")) return; sessionStorage.setItem("ts-intro-played", "1"); } catch (e) {}
    window.tsIntro(false);
  }
  if (document.readyState === "complete") setTimeout(boot, 50);
  else window.addEventListener("load", () => setTimeout(boot, 50));
})();
/* ── end ts-intro ── */
