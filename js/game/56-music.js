/* Tales of Tsaragor — js/game/56-music.js: the soundtrack, from real composers.
   The first soundtrack was synthesised in code. These are free tracks from OpenGameArt.org,
   loudness-matched (-16 LUFS) and saved as 128 kbps MP3s named by content. CC0 tracks need
   nothing; CC-BY tracks need their composer credited, which the Options screen and the
   README do (window.tsMusicCredits).

   Slots without a track here keep falling back along musicChain() (01-core.js), and the
   bard's songs (34-songs.js) still play at the Boar when one is on. */
(function () {
  "use strict";
  // [slot, file, title, composer, licence, page]
  const T = [
    ["menu", "b4ea4b6379c3", "Ashbringer", "William Hector", "CC-BY 4.0", "ashbringer-epic-main-menu-theme"],
    ["boar", "70fcb8cf29ec", "The Old Tower Inn", "RandomMind", "CC0", "medieval-the-old-tower-inn"],
    ["inn", "6d234c36c245", "The Bard's Tale", "RandomMind", "CC0", "medieval-the-bards-tale"],
    ["merchant", "463209eaf943", "Market Day", "RandomMind", "CC0", "medieval-market-day"],
    ["encounter", "dccb6fa98a4f", "Foreboding Ambiance", "Hitctrl", "CC-BY 3.0", "rpg-foreboding-ambiance"],
    ["road0", "5935aa804a7f", "Exploration", "RandomMind", "CC0", "medieval-exploration"],
    ["road1", "37111b82a86d", "Darkness March", "Alexandr Zhelanov", "CC-BY 4.0", "darkness-march"],
    ["road2", "364c22b73768", "Dark Descent (Extended Cut)", "Matthew Pablo", "CC-BY 3.0", "dark-descent-extended-cut"],
    ["combat", "5e453efca1ae", "Battle", "RandomMind", "CC0", "medieval-battle"],
    ["combat0", "5e453efca1ae", "Battle", "RandomMind", "CC0", "medieval-battle"],
    ["combat1", "93ed55f6ee09", "Taste My Blade", "SketchyLogic", "CC-BY 3.0", "war-of-the-arcane-18-rpg-tracks"],
    ["combat2", "5325f262666f", "Duel with the Angel Slayer", "SketchyLogic", "CC-BY 3.0", "war-of-the-arcane-18-rpg-tracks"],
    ["elite", "fc6c06cefc56", "The Confrontation", "Umplix", "CC0", "the-confrontation"],
    ["lair", "34591f5c1ad7", "Heart of the Swamp", "SketchyLogic", "CC-BY 3.0", "war-of-the-arcane-18-rpg-tracks"],
    ["boss0", "3cf157303882", "Blackmoor Colossus", "Matthew Pablo", "CC-BY 3.0", "colossal-boss-battle-theme"],
    ["boss1", "6bdb5f17fdc9", "Stone Guardian", "Ronhul Maggot", "CC-BY 4.0", "stone-guardian"],
    ["boss2", "f8521f842e05", "For the Black Lord", "Ronhul Maggot", "CC-BY 4.0", "for-the-black-lord"],
    ["boss_saint", "598360c37df3", "Destroy the Divine", "SketchyLogic", "CC-BY 3.0", "war-of-the-arcane-18-rpg-tracks"],
    ["victory", "23b2c1696f82", "Victory Theme", "RandomMind", "CC0", "medieval-victory-theme"],
    ["defeat", "9e9ec1b57e9b", "Defeat Theme", "RandomMind", "CC0", "medieval-defeat-theme"],
    ["ending_bells", "b085eb3b3ec8", "Sacred Omen", "SketchyLogic", "CC-BY 3.0", "war-of-the-arcane-18-rpg-tracks"],
    ["ending_helion", "84cf1da0910f", "Forging Flames", "Patrick Maney", "CC-BY 3.0", "forging-flames-cinematic-dark"],
  ];
  for (const [slot, file, title] of T) {
    if (!/^[0-9a-f]{12}$/.test(file)) continue;
    MUSIC_TRACKS[slot] = { ...(MUSIC_TRACKS[slot] || {}), title, src: `assets/${file}.mp3` };
  }

  // one line per piece, composers needing credit first
  const seen = new Set();
  window.tsMusicCredits = T.filter(([, file, title, who]) => /^[0-9a-f]{12}$/.test(file) && !seen.has(title + who) && seen.add(title + who))
    .map(([, , title, who, lic, page]) => ({ title, who, lic, url: "https://opengameart.org/content/" + page }))
    .sort((a, b) => (a.lic === "CC0") - (b.lic === "CC0") || a.who.localeCompare(b.who));

  // Options: the music credits under the music controls
  const priorOptions = window.options || options;
  window.options = options = function () {
    const r = priorOptions.apply(this, arguments);
    try {
      const vol = document.querySelector("#modal .music-volume");
      if (vol && !document.querySelector("#modal .tsmu-credits")) {
        const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
        vol.insertAdjacentHTML("afterend", `<details class="tsmu-credits"><summary>Music credits</summary><ul>${window.tsMusicCredits
          .map((c) => `<li><b>${esc(c.title)}</b> by ${esc(c.who)} · <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.lic)}</a></li>`).join("")}</ul><p>Free music from OpenGameArt.org. The bard's songs were made for this game.</p></details>`);
      }
      const row = [...document.querySelectorAll("#modal .option-row b")].find((b) => b.textContent === "Original soundtrack");
      if (row) row.textContent = "Soundtrack";
    } catch (e) { console.warn("music credits", e); }
    return r;
  };
})();
/* ── end ts-music ── */
