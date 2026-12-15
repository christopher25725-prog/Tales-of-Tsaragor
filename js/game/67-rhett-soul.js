/* ── ts-rhett-soul: Rhett's soul, from Christopher's story "The Most Well-Regarded Carpet Seller" ──
   Rhett Gareth of House Sunderlin died sixty-four years ago and Talora wouldn't take him.
   Every time something kills him, it keeps a piece of his soul. Grond has three, Tigress one.
   - Grond's three come back through the elite arc "Three Pieces" (js/data.js, rhett+halvek):
     the bond ending (Grond coughs them up) or the killed ending. The rival ending keeps them.
   - Tigress's one comes back on the Tiger's Road happening, if Rhett rides with you.
     Saved in story.rhettSoul = { tigress }.
   Each piece he has back: +1 Health on deploy. All four: +2 Attack as well.
   His card texts show the count once he has any back. */
(function () {
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story") || {};
  const RH = "ts_elite_rhett";
  const isRhett = (id) => typeof baseCardId === "function" && baseCardId(String(id || "")) === RH;
  const inDeck = () => !!R?.deck?.some(isRhett);

  function pieces(s = story()) {
    const g = ((s.links || {})["rhett+halvek"] || {}).is;
    return (g === "bond" || g === "peace" ? 3 : 0) + (s.rhettSoul?.tigress ? 1 : 0);
  }
  window.tsRhettSoul = pieces;

  /* ── card texts ── */
  const BASE = {};
  function texts() {
    const n = pieces();
    const note = n ? ` Soul ${n}/4: +${n} Health${n >= 4 ? ", +2 Attack" : ""}.` : "";
    const set = (key, obj) => {
      if (!obj) return;
      if (!(key in BASE)) BASE[key] = obj.text || "";
      obj.text = BASE[key] + note;
    };
    set(RH, C[RH]);
    for (const p of Object.keys(cardUpgradePaths[RH] || {})) {
      set(RH + ":" + p, cardUpgradePaths[RH][p]);
      set(`trained:${RH}:${p}`, C[`trained:${RH}:${p}`]);
    }
  }
  texts();
  ["boar:open", "run:start", "menu:shown"].forEach((e) => TS_EVENTS.on(e, texts));

  /* ── on the field ── */
  TS_EVENTS.on("unit:deployed", ({ unit: u }) => {
    if (!isRhett(u?.cardId || u?.id) || u.tsSoul) return;
    const n = pieces();
    if (!n) return;
    u.tsSoul = true;
    u.hp += n;
    u.max = (u.max || u.hp - n) + n;
    if (n >= 4) u.atk += 2;
  });

  /* ── the Tiger's Road ── */
  TS_EVENTS.on("battle:start", ({ node }) => {
    if (!node?.tsTigLair || !inDeck() || story().rhettSoul?.tigress) return;
    setTimeout(() => say([
      ["elite:rhett", "Tigress. Back when you rode with the Golden Guard, you tore me to shreds. You kept a piece."],
      ["tigress", "The fish-man. I remember the taste. You don't get better with age."],
      ["elite:rhett", "Neither do you. Beat her, captain, and I'd like my piece back."],
    ]), 900);
  });

  const priorFate = window.tsTigressFate;
  if (priorFate) {
    window.tsTigressFate = function () {
      const pending = !!R?.tsTigressPending;
      const r = priorFate.apply(this, arguments);
      if (pending && inDeck() && !story().rhettSoul?.tigress) {
        TS_STORE.update("story", (s) => { s.rhettSoul = { ...(s.rhettSoul || {}), tigress: true }; });
        R.journal?.push("Tigress gave Rhett back the piece of his soul she kept.");
        if (typeof save === "function") save();
        texts();
        const all = pieces() >= 4;
        say([
          ["narrator", "Tigress spits something into the leaves. A small blue pearl."],
          ["tigress", "Take it, fish-man. It never sat right in me."],
          ["narrator", "Rhett crushes it in his fist and breathes in."],
          ["elite:rhett", all ? "That's the last of them. Grond's three and hers. Whole again, captain. Or as whole as a dead man gets." : "Somewhat more whole again. Grond still has three."],
        ]);
      }
      return r;
    };
  }
})();
/* ── end ts-rhett-soul ── */
