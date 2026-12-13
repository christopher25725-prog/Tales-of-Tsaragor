/* ── ts-art-fill: pictures for the things that borrowed someone else's (art audit 2026-12-13) ──
   · the nine regular fight commanders had their foot soldiers' card art (COMMANDER_ART),
   · four ration cards shared one picture, and six cards borrowed a relative's (CARD_ART),
   · four named mercenaries used one picture for both trained forms (the second form's path art),
   · two dialogue speakers, "A memory" and "A grey cloak", had only a symbol.
   Loaded last, so it wins over the files that set the borrowed art. */
(function () {
  "use strict";
  const CMD = {
    raiders: "assets/b6fcf10f453e.webp", // Roadside Cutpurses
    toll: "assets/df4cb1e81cd6.webp", // The False Tollhouse
    looters: "assets/7b7c5607b1f5.webp", // Caravan Looters
    deserters: "assets/fec6ff302158.webp", // The Ashen Deserters
    standard: "assets/2c2880f075da.webp", // The Hollow Standard
    embers: "assets/fe30e082c01e.webp", // The Burning Rearguard
    choir: "assets/ae26f352842a.webp", // The Unfinished Choir
    wax: "assets/06acc52f8c0a.webp", // Keepers of the Wax
    reliquary: "assets/98a406d10a45.webp", // The Breathing Reliquary
  };
  if (typeof COMMANDER_ART !== "undefined") Object.assign(COMMANDER_ART, CMD);

  const CARDS = {
    ts_tok_ration: "assets/f9e64b0b6d3e.webp",
    ts_tok_ration_f: "assets/85a669554969.webp",
    ts_tok_ration_k: "assets/f3318267a629.webp",
    ts_tok_provisions: "assets/bbea47419e0f.webp",
    ts_tok_gravebound: "assets/fb7443ff56a0.webp",
    ts_tok_pup: "assets/b341ea5ff17a.webp",
    ts_abb_offering: "assets/5aa365ca57c1.webp",
    ts_cast_hold: "assets/34fe155ff725.webp",
    ts_greyknife: "assets/799ef9c22ed1.webp",
    ts_tig_cub: "assets/aec5b9c6e7b6.webp",
  };
  if (typeof CARD_ART !== "undefined") Object.assign(CARD_ART, CARDS);

  const PATHS = {
    ts_merc_merra: { scout: "assets/4c9a437d7f44.webp" },
    ts_merc_brannoc: { drill: "assets/82d1e5b430de.webp" },
    ts_merc_hale: { mother: "assets/51b59a11fd3c.webp" },
    ts_merc_gorm: { hungry: "assets/b21ea33db8d4.webp" },
  };
  for (const [base, paths] of Object.entries(PATHS))
    for (const [path, src] of Object.entries(paths)) {
      const def = typeof cardUpgradePaths !== "undefined" && cardUpgradePaths[base]?.[path];
      if (def) def.art = src;
      if (typeof CARD_ART !== "undefined") CARD_ART["trained:" + base + ":" + path] = src;
    }

  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.memory = Object.assign({}, SPK.memory || { name: "A memory" }, { img: "assets/fd13864bd810.webp" });
  SPK.greycloak = Object.assign({}, SPK.greycloak || { name: "A grey cloak" }, { img: "assets/abac87f3ffc6.webp" });
})();
/* ── end ts-art-fill ── */
