/* Tales of Tsaragor — js/game/98d-balance.js
   Company balance (2026-12-22): one Health up or down on the cards every deck of a company leans on,
   for the base card and all its upgrades. Measured with 12 guided bot runs before and after
   (project doc tsaragor-balance-2026-12-22). The Drillmaster's drill is in 03, Plague Wind in 61. */
(function () {
  const HP = {
    guard: 1, pike: 1, line_veteran: 1, ts_cap_7: 1, archer: 1, // Wings: the line falls too fast to be combined or held
    ts_cap_15: 1, ts_cap_12: 1, acolyte: 1,                     // Plague: the bodies in front of the rituals
    sentinel: -1, warder: -1, ts_cap_24: -1,                    // Forsaken: the walls that never fell
  };
  for (const [id, n] of Object.entries(HP)) {
    const done = new Set();
    const bump = (c) => { if (c && typeof c.hp === "number" && !done.has(c)) { done.add(c); c.hp += n; } };
    bump(C[id]);
    for (const p of Object.values(cardUpgradePaths[id] || {})) bump(p);
    for (const k of Object.keys(C)) if (k.startsWith("trained:" + id + ":")) bump(C[k]);
  }
})();
/* ── end ts-balance-2026-12-22 ── */
