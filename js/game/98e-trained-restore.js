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
  window.tsSyncColossus?.(); // Othren's colossus carries the units stitched into him
})();
/* ── end ts-trained-restore ── */
