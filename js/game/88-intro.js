/* Tales of Tsaragor — js/game/88-intro.js
   A short intro when the game starts (2026-12-18). Part 88, loads after 87-captain-arcs.js
   (55-ui-scale.js stays last).

   About 25 seconds, drawn in the page from the game's own art (no video file): five scenes of the
   night of the fire, each slowly drifting while one line fades in, then the title. Click, press any
   key, or "Skip" to go straight to the menu. Plays once each time the game is opened (not on every
   return to the menu). Options › Reading: "Intro when the game starts" turns it off, and
   "Watch the intro" plays it again. */
(function () {
  const SCENES = [
    ["assets/76955abe97b2.webp", "Fifteen years ago, a mercenary camp sat by the river at Tsaragor."],
    ["assets/7124a112dfd6.webp", "That night, someone opened the river gate."],
    ["assets/c921e878f207.webp", "By morning the camp was ash, and three hundred names were gone."],
    ["assets/bb4851f52d31.webp", "Something under the mountain was paid for every one of them."],
    ["assets/76ab9ffb2050.webp", "You don't remember the end of that night. But every road still leads back to the Horned Boar."],
  ];
  const SCENE_MS = 4600;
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
      SCENES.map(([a, t], i) => `<div class="tsin-scene tsin-d${i % 2}" style="background-image:url('${abs(a)}')"><p>${t}</p></div>`).join("") +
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
