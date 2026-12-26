/* Tales of Tsaragor — js/game/98e-trained-restore.js
   A saved run can hold trained cards ("trained:<card>" or "trained:<card>:<path>"). They only exist once they are
   registered, and 07 does that before the later files have defined their own cards. So this runs last, when every
   card has its final rules: anything trained in the saved deck or in the saved battle is registered (again) here.
   Must load after every file that defines or changes a card, and before 99-render-batch. */
(function () {
  if (!R) return;
  // every trained card named anywhere in the run: deck, saved battle, rewards, merchant stock, road stop offers
  const ids = new Set([...JSON.stringify(R).matchAll(/"(trained:[^"\\]+)"/g)].map((m) => m[1]));
  for (const id of ids) {
    const [, base, path] = id.split(":");
    if (!C[base]) continue;
    try {
      if (!path && C[id]) delete C[id]; // plain training: take the card's final text and numbers, not the ones from an early file
      if (!C[id]) registerTrainedCard(base, path);
    } catch (e) { console.warn("trained card not restored", id, e); }
  }
  /* A very old save can hold a card or trinket the game no longer has. It steps out of the run quietly:
     otherwise the deck, the battle or the reward it sits in would stop the game. */
  const gone = new Set();
  const isCard = (id) => typeof id !== "string" || !!C[id] || (gone.add(id), false);
  const isTrinket = (id) => typeof id !== "string" || !!T[id] || (gone.add(id), false);
  try {
    if (Array.isArray(R.deck)) R.deck = R.deck.filter(isCard);
    if (Array.isArray(R.trinkets)) R.trinkets = R.trinkets.filter(isTrinket);
    for (const k of ["ids"]) if (Array.isArray(R.reward?.[k])) R.reward[k] = R.reward[k].filter(isCard);
    if (Array.isArray(R.reward?.trinkets)) R.reward.trinkets = R.reward.trinkets.filter(isTrinket);
    const S = R.battleSnapshot;
    if (S) {
      for (const k of ["hand", "pile", "discard", "exhausted", "retained"]) if (Array.isArray(S[k])) S[k] = S[k].filter(isCard);
      for (const k of ["allies", "foes"]) if (Array.isArray(S[k])) S[k] = S[k].filter((u) => isCard(u?.cardId || u?.id) && isCard(u?.id));
      if (Array.isArray(S.tsRising)) S.tsRising = S.tsRising.filter((x) => isCard(x?.card));
    }
    if (gone.size) {
      (R.journal ||= []).push(gone.size === 1 ? "One card or trinket of this run isn't in the game any more. It's gone from your things." : gone.size + " cards or trinkets of this run aren't in the game any more. They're gone from your things.");
      save();
    }
  } catch (e) { console.warn("old save", e); }
  window.tsSyncColossus?.(); // Othren's colossus carries the units stitched into him
})();
/* ── end ts-trained-restore ── */
