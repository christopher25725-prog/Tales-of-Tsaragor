/* Tales of Tsaragor — js/game/34-songs.js
   The bard's songs (2026-12-12). Part 34, loads after 33-roadstops.js.

   The Horned Boar finally has its own tune (the "boar" music slot in 01-core.js was empty).
   Five more songs can be put on the Keeper's tab. Every time you come back between runs, the
   bard picks one of the songs you own (story.songNow); you can also ask for one on the tab.
   Music made with ChatGPT, like the rest of the soundtrack. */
(function () {
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const owned = (id) => !!window.tsTabOwned?.(id);
  const hist = () => (Array.isArray(M?.history) ? M.history : []);
  const ironTier = () => (window.tsIron ? window.tsIron().tier || 0 : 0);

  MUSIC_TRACKS.boar.src = "assets/12e2f679ef79.mp3";
  // [id, title, src, line, ok, lock]
  const SONGS = [
    ["boots", "Forty Pairs of Boots", "assets/e94d5ab0bd6d.mp3", "A quick, silly jig about a cobbler who follows a company to the end of the world to get paid.", null, ""],
    ["round", "Reiner's Round", "assets/1fb1d6d47242.mp3", "A drinking song with a stomp in it. Reiner swears he wrote it. He also swears he's never heard it.", null, ""],
    ["gate", "The Gate at the River", "assets/733b3e0f56e5.mp3", "A slow ballad about a guard who lifted a bar he should have left down.", null, ""],
    ["wagons", "Sealed Wagons", "assets/1ea18d11be62.mp3", "A sly little tune. Wren's men leave when the bard starts it.", null, ""],
    ["iron", "Iron in the Blood", "assets/998f86c0542c.mp3", "Something the bard says he never learned. His hands play it anyway.", () => ironTier() >= 1, "Become Iron-touched"],
  ];
  for (const [id, title, src] of SONGS) MUSIC_TRACKS["song_" + id] = { title, src };
  const mine = () => SONGS.filter(([id]) => owned("song:" + id)).map(([id]) => id);
  const now = () => { const k = story().songNow; return k && owned("song:" + k) ? k : null; };
  window.tsSongNow = now;

  // the bard picks a song each time you come back between runs
  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const runs = hist().length;
    if (story().songAt !== runs) {
      const pool = [null, ...mine()];
      setStory((s) => { s.songAt = runs; s.songNow = pool[Math.floor(Math.random() * pool.length)]; });
    }
    return priorBoar.apply(this, arguments);
  };
  const priorChain = musicChain;
  window.musicChain = musicChain = function () {
    const chain = priorChain.apply(this, arguments);
    if (screen === "boar" && now()) return ["song_" + now(), ...chain];
    return chain;
  };

  window.tsSongAsk = function (id) {
    if (!owned("song:" + id)) return;
    setStory((s) => { s.songNow = s.songNow === id ? null : id; });
    try { syncMusic(); } catch (e) {}
    window.tsKeeperTab?.();
  };

  const ITEMS = (window.tsKeeperItems ??= []);
  for (const [id, title, , line, ok, lock] of SONGS)
    ITEMS.push({
      id: "song:" + id, shelf: "The bard's songs", cost: 3, name: title, text: line, ok: ok || undefined, lock,
      toggle: () => (now() === id
        ? `<button class="tsk-on" title="Back to the Boar's own tune" onclick="tsSongAsk('${id}')">Playing now ♪</button>`
        : `<button onclick="tsSongAsk('${id}')">Ask the bard for it</button>`),
      bought() { setStory((s) => { s.songNow = id; }); try { syncMusic(); } catch (e) {} },
    });
  (window.tsKeeperShelfIntro ??= {})["The bard's songs"] =
    "The bard by the fire knows a few more, for a price. Every time you come back he picks one of the songs you've paid for, or plays the Boar's own tune. Ask him for a particular one here.";

  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) ACH.push(["songs_all", "The Loop", "Request Night", "Put all five of the bard's songs on your tab.", () => mine().length >= 5, "♪", () => [mine().length, 5]]);
})();
/* ── end ts-songs ── */
