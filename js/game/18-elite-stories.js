/* Tales of Tsaragor — js/game/18-elite-stories.js
   Every elite's story: the engine, the Act I–III and named-mercenary stories, connection scenes.
   Part 18 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 22804–23457 of js/game.js. */
/* ── ts-elite-stories: every elite's story (engine) ──
   Story data lives in window.TS_ELITE_STORY (one entry per elite) and
   window.TS_ELITE_LINKS (connection scenes), filled by the modules below.
   Progress is kept in the story save ("tsaragor_story_v1" → el / links):
   an elite is "met" when they finish a run in your deck (or the records
   show them recruited); scene 1 plays once met, scene 2 once met twice or
   upgraded, scene 3 once upgraded (by path). One elite beat per inn visit,
   after any main chapter scene. On the road: a line when they first deploy
   in a battle, remarks on bosses, reactions to choices and fallen friends,
   and inn small talk. */
(function () {
  // read-modify-write within one call, so a fresh get() then set() is safe here
  const ld = () => TS_STORE.get("story");
  const sv = (s) => TS_STORE.set("story", s);
  const STORY = (window.TS_ELITE_STORY = window.TS_ELITE_STORY || {});
  const LINKS = (window.TS_ELITE_LINKS = window.TS_ELITE_LINKS || []);
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const roster = () => window.tsEliteRoster || [];
  const NAMED = { mara_vesk: "mara", isel_ash: "isel", torren_grey: "torren", nara_fen: "nara", ts_brakkus: "brakkus" };
  const CARD_OF = Object.fromEntries(Object.entries(TS_DATA.elites).map(([id, e]) => [id, e.card]));
  const cardOf = (eid) => CARD_OF[eid] || roster().find((e) => e.id === eid)?.card;
  function eidOf(card) {
    const b = baseCardId(String(card));
    const e = roster().find((x) => x.card === b);
    return e ? e.id : NAMED[b] || null;
  }

  /* ── speakers ── */
  function speaker(key, eid) {
    if (key === "me") key = "elite:" + eid;
    if (key.startsWith("elite:") && !SPK[key]) {
      const id = key.slice(6), st = STORY[id];
      const src = CARD_ART[cardOf(id)];
      SPK[key] = { name: st?.short || id, img: src };
    }
    if (key.startsWith("cap:") && !SPK[key]) {
      const [, co, k] = key.split(":").map(Number);
      const m = /src="([^"]+)"/.exec(captainPortrait(co, k) || "");
      SPK[key] = { name: window.tsCaptainName ? window.tsCaptainName(co, k) : "A captain", img: m?.[1] };
    }
    return key;
  }
  const lines = (arr, eid) => (arr || []).map(([w, t]) => [speaker(w, eid), t]);

  /* ── progress ── */
  const rec = () => (window.tsRecords ? window.tsRecords() : {});
  function el(eid) { const s = ld(); return Object.assign({ runs: 0, seen: [] }, (s.el || {})[eid] || {}); }
  function met(eid) { return Math.max(el(eid).runs || 0, (rec().elites?.recruit || {})[eid] || 0); }
  function killed(eid) { return !!(rec().elites?.kill || {})[eid]; }
  function stage(eid) { return (el(eid).seen || []).length; }
  function pending(eid) {
    const e = el(eid), seen = e.seen || [], m = met(eid);
    if (!STORY[eid]) return 0;
    if (m >= 1 && !seen.includes(1)) return 1;
    if (seen.includes(1) && !seen.includes(2) && (m >= 2 || e.path)) return 2;
    if (seen.includes(2) && !seen.includes(3) && e.path) return 3;
    return 0;
  }
  function markSeen(eid, n) { const s = ld(); s.el = s.el || {}; const e = (s.el[eid] ||= { runs: 0, seen: [] }); e.seen = [...new Set([...(e.seen || []), n])]; sv(s); }
  function scanDeck() {
    if (!R?.deck) return;
    const s = ld(); s.el = s.el || {};
    const now = {};
    for (const id of R.deck) {
      const eid = eidOf(id);
      if (!eid) continue;
      const path = String(id).startsWith("trained:") ? String(id).split(":")[2] : null;
      if (!now[eid] || path) now[eid] = path || true;
    }
    for (const [eid, v] of Object.entries(now)) {
      const e = (s.el[eid] ||= { runs: 0, seen: [] });
      e.runs = (e.runs || 0) + 1;
      if (typeof v === "string") { e.path = v; e.paths = [...new Set([...(e.paths || []), v])]; }
    }
    sv(s);
  }
  // has this elite ever taken that upgrade path (in any finished run)? e.path only keeps the latest
  window.tsElitePathEver = (eid, path) => { const e = el(eid); return e.path === path || (e.paths || []).includes(path); };
  TS_EVENTS.on("run:ending", ({ dev }) => { if (!dev) scanDeck(); });
  window.tsEliteProgress = (eid) => ({ met: met(eid), stage: stage(eid), pending: pending(eid), ...el(eid) });

  /* ── connection arcs: meet → rift → end (text: TS_DATA.eliteArcs) ──
     Part 1 once both are met. Part 2 after another finished run with either of them in
     the deck. Part 3 after one more, or straight away once a path, a reckoning or a death
     has settled it. A killed elite skips the rift if the arc has an ending for that.
     Saved as story.links["a+b"] = { n, at, is, end }; `true` is an old save that heard part 1. */
  const ARCS = TS_DATA.eliteArcs || [];
  const arcKey = (A) => A.a + "+" + A.b;
  for (const A of ARCS) LINKS.push({ key: arcKey(A), a: A.a, b: A.b, arc: A, lines: A.meet }); // the codex lists them
  const together = (A) => (el(A.a).runs || 0) + (el(A.b).runs || 0);
  function arcState(A, s = ld()) {
    const v = (s.links || {})[arcKey(A)];
    if (!v) return { n: 0 };
    if (v === true) return { n: 1, at: -1 };
    return v;
  }
  function holds(c) {
    const [kind, x, y] = c.split(":");
    if (kind === "path") return window.tsElitePathEver(x, y);
    if (kind === "killed") return killed(x);
    if (kind === "spared") return !!(rec().elites?.spare || {})[x];
    if (kind === "found") { const [k, v] = x.split("="); return String((ld().found || {})[k]) === v; }
    return false;
  }
  const arcEnd = (A) => A.ends.find((e) => !e.if || e.if.every(holds));
  function arcNext(A, s) {
    const st = arcState(A, s);
    if (st.n >= 3) return 0;
    const dead = killed(A.a) || killed(A.b);
    const end = arcEnd(A);
    // a death in an earlier loop doesn't stop the story (the night came back, and so did they);
    // it only means the remembered-death ending can be told
    if (dead && st.n >= 1 && end?.if?.some((c) => c.startsWith("killed:"))) return 3;
    if (st.n === 0) return met(A.a) >= 1 && met(A.b) >= 1 ? 1 : 0;
    const moved = together(A) > (st.at ?? -1);
    if (st.n === 1) return moved ? 2 : 0;
    return moved || end?.if ? 3 : 0;
  }
  function arcBeat(A, n) {
    const end = n === 3 ? arcEnd(A) : null;
    const q = n === 1 ? A.meet : n === 2 ? A.rift : end.lines;
    return {
      q: lines(q, A.a), arc: A, n,
      done: () => { const t = ld(); (t.links ||= {})[arcKey(A)] = { n, at: together(A), ...(end ? { is: end.is, end: A.ends.indexOf(end) } : {}) }; sv(t); },
    };
  }
  // where every arc stands: { key, a, b, title, n (parts heard), is (once ended), next (part due, or 0) }
  window.tsEliteArcs = () => { const s = ld(); return ARCS.map((A) => ({ key: arcKey(A), a: A.a, b: A.b, title: A.title, ...arcState(A, s), next: arcNext(A, s) })); };
  window.tsEliteArc = (a, b) => window.tsEliteArcs().find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)) || null;
  // the next part of one arc as a scene, for other places that tell them (around the fire)
  window.tsEliteArcBeat = (key) => { const A = ARCS.find((x) => arcKey(x) === key); const n = A && arcNext(A); return n ? arcBeat(A, n) : null; };

  /* ── around the fire: two elites from your deck talk at an inn ──
     Once per inn, free (it doesn't use the evening). A pair with an arc tells its next
     part, one part per arc per run; an ending still needs another run together or a
     settled outcome, so the fire can't rush anyone into the default. Other pairs trade a
     few lines of their own talk, framed by how they stand with each other. */
  const deckElites = () => [...new Set((R?.deck || []).map(eidOf).filter((id) => id && STORY[id]))];
  function fireArc(A) {
    const st = arcState(A);
    if (st.n >= 3 || (R.tsFireArcs || {})[arcKey(A)]) return 0;
    if (st.n < 2) return st.n + 1;
    return arcEnd(A)?.if || together(A) > (st.at ?? -1) ? 3 : 0;
  }
  const arcOf = (a, b) => ARCS.find((A) => (A.a === a && A.b === b) || (A.a === b && A.b === a));
  function firePairs() {
    const ids = deckElites(), out = [];
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const A = arcOf(ids[i], ids[j]), part = A ? fireArc(A) : 0, st = A ? arcState(A) : { n: 0 };
        out.push({ a: A ? A.a : ids[i], b: A ? A.b : ids[j], A, part, st });
      }
    return out.sort((x, y) => (y.part ? 2 : y.A ? 1 : 0) - (x.part ? 2 : x.A ? 1 : 0));
  }
  const nm = (id) => SPK[speaker("elite:" + id, id)]?.name || id;
  const face = (id) => { const sp = SPK[speaker("elite:" + id, id)]; return sp?.img ? `<img src="${sp.img}" alt="">` : `<span>${esc((sp?.name || "?")[0])}</span>`; };
  const fireOpen = () => R?.active?.type === "camp" && !R.active.tsFire && deckElites().length >= 2;
  TS_EVENTS.on("stop:shown", ({ type }) => {
    if (type !== "camp" || !fireOpen()) return;
    const box = document.querySelector("#app .journey-stop .actions");
    if (box && !box.querySelector(".tsf-fire")) box.insertAdjacentHTML("beforeend", `<button class="tsf-fire" onclick="tsAroundTheFire()">Around the fire · two of your elites talk (free)</button>`);
  });
  window.tsAroundTheFire = function () {
    // an elite can leave at the inn after the button showed (the Old Oath): then there's nobody to sit
    if (!fireOpen()) { document.querySelector("#app .tsf-fire")?.remove(); return; }
    const IS = { bond: "bound", rival: "rivals", peace: "at peace" };
    const row = (p) => {
      const sub = p.part === 3 ? `${p.A.title} · their story ends tonight` : p.part ? `${p.A.title} · part ${p.part} of 3` : p.A && p.st.is ? `${p.A.title} · ${IS[p.st.is]}` : p.A ? `${p.A.title} · again on the next road` : "a talk by the fire";
      return `<button class="tsf-pair ${p.part ? "tsf-story" : ""}" onclick="tsFireSit('${p.a}','${p.b}')"><span class="tsf-faces">${face(p.a)}${face(p.b)}</span><span><b>${esc(nm(p.a))} &amp; ${esc(nm(p.b))}</b><i>${esc(sub)}</i></span></button>`;
    };
    modal(`<small>AROUND THE FIRE</small><h2>Who sits together tonight?</h2><p>The evening is still yours afterwards. Pairs marked with a story have something to settle.</p><div class="tsf-pairs">${firePairs().slice(0, 10).map(row).join("")}</div>`, true);
  };
  const FRAME = {
    none: ["{a} and {b} end up on the same bench by the fire. Neither of them chose it.", "The fire burns low. {a} passes {b} the bottle without asking."],
    bond: ["{a} and {b} sit shoulder to shoulder, the way old comrades do.", "{a} saves {b} the warm side of the fire. Nobody says anything about it."],
    rival: ["{a} and {b} sit at opposite ends of the fire. Neither of them leaves first.", "{a} and {b} share the fire the way two dogs share a bone. Watchfully."],
    peace: ["{a} and {b} share the fire. Whatever was between them has been said.", "{a} and {b} talk late, low, about nothing much."],
  };
  const CLOSE = ["By morning nobody remembers what was said. Everybody remembers that it was.", "The fire goes out on its own. Somebody covers them both with a cloak.", "Somewhere around midnight, one of them laughs. Doesn't happen often, on this road."];
  function talkOf(id) {
    const st = STORY[id], pools = st?.talk || [];
    const sg = Math.min(Math.max(0, stage(id) - 1), pools.length - 1);
    return rnd(pools[sg] || pools[0] || ["…"]);
  }
  window.tsFireSit = function (a, b) {
    if (!fireOpen()) return;
    closeModal();
    R.active.tsFire = true;
    document.querySelector("#app .tsf-fire")?.remove();
    const A = arcOf(a, b), part = A ? fireArc(A) : 0;
    const open = (k) => ["narrator", rnd(FRAME[k]).replace("{a}", nm(a)).replace("{b}", nm(b))];
    if (part) {
      (R.tsFireArcs ||= {})[arcKey(A)] = true;
      R.journal.push(`Around the fire: ${nm(A.a)} and ${nm(A.b)}. ${A.title}, part ${part} of 3.`);
      save();
      const beat = arcBeat(A, part);
      return say([["narrator", "Around the fire, at the inn."], ...beat.q], beat.done);
    }
    const is = A ? arcState(A).is || "none" : "none";
    R.journal.push(`Around the fire: ${nm(a)} and ${nm(b)}.`);
    save();
    say([open(is), ["elite:" + a, talkOf(a)], ["elite:" + b, talkOf(b)], ["narrator", rnd(CLOSE)]].map(([w, t]) => [speaker(w, w.slice(6)), t]));
  };

  /* ── bonds: how an arc ended changes the fight ──
     Bound pairs: +1 Attack each while both are on the field. Rivals: −1 Attack each.
     At peace: nothing. At most ±2 for one elite, however many bonds they have. */
  const BOND = { bond: 1, rival: -1 };
  function bondsOf(eid) {
    const s = ld();
    return ARCS.filter((A) => A.a === eid || A.b === eid)
      .map((A) => ({ A, other: A.a === eid ? A.b : A.a, is: arcState(A, s).is }))
      .filter((x) => BOND[x.is]);
  }
  const onField = (eid) => (B?.allies || []).some((u) => u.hp > 0 && eidOf(u.cardId || u.id) === eid);
  window.tsBondAtk = (u) => {
    if (!B || !u) return 0;
    const eid = eidOf(u.cardId || u.id);
    if (!eid) return 0;
    const sum = bondsOf(eid).filter((x) => onField(x.other)).reduce((n, x) => n + BOND[x.is], 0);
    return Math.max(-2, Math.min(2, sum));
  };
  // the second of a pair arriving says so, once per pair per battle
  TS_EVENTS.on("unit:deployed", ({ unit }) => {
    const eid = unit && eidOf(unit.cardId || unit.id);
    if (!eid || !B) return;
    for (const x of bondsOf(eid)) {
      const k = arcKey(x.A);
      if (!onField(x.other) || (B.tsBondTold ||= {})[k]) continue;
      B.tsBondTold[k] = true;
      const a = nm(eid), b = nm(x.other);
      const text = x.is === "bond" ? `Bound: ${a} and ${b} fight side by side. +1 Attack each while both stand.` : `Rivals: ${a} and ${b} won't cover each other. −1 Attack each while both stand.`;
      try { addLog(text.toUpperCase()); } catch (e) {}
      setTimeout(() => window.tsNarrate?.(x.is === "bond" ? `${a} and ${b}, side by side. They've earned it.` : `${a} and ${b} on the same field. Neither will cover the other.`), 900);
    }
  });
  // the map sidebar lists the bonds and rivalries in your deck
  TS_EVENTS.on("map:shown", () => {
    const side = document.querySelector(".campaign-sidebar");
    if (!side || side.querySelector(".tse-bonds")) return;
    const ids = deckElites(), seen = new Set(), rows = [];
    for (const id of ids) for (const x of bondsOf(id)) {
      const k = arcKey(x.A);
      if (seen.has(k) || !ids.includes(x.other)) continue;
      seen.add(k);
      rows.push(`<p class="tse-${x.is}"><span>${esc(nm(x.A.a))} &amp; ${esc(nm(x.A.b))}</span><em>${x.is === "bond" ? "Bound · +1 Attack each together" : "Rivals · −1 Attack each together"}</em></p>`);
    }
    if (!rows.length) return;
    const after = side.querySelector(".tsr-panel") || side.querySelector("button") || side.lastElementChild;
    after?.insertAdjacentHTML("afterend", `<div class="rule"></div><div class="tsr-panel tse-bonds"><small>BONDS</small>${rows.join("")}</div>`);
  });

  /* ── the next elite beat at the Horned Boar ── */
  function nextBeat() {
    // an elite you killed in an earlier loop is back at the bar, alive, and doesn't know you
    const back = Object.keys(STORY).find((id) => killed(id) && met(id) >= 1 && !(ld().back || {})[id]);
    if (back) return {
      who: back,
      q: lines([["narrator", rnd([
        `${nm(back)} is at the bar tonight. Alive. Laughing at something Reiner said. You watched them die on the road. They don't remember it. Nobody does but you.`,
        `${nm(back)} nods to you across the room, the way you'd nod to a stranger. Last loop you saw them go down. Tonight they're ordering a second ale.`,
      ])]], back),
      done: () => { const t = ld(); (t.back ||= {})[back] = true; sv(t); },
    };
    const ids = Object.keys(STORY);
    // personal scenes first (oldest friends first), then connections
    for (const id of ids.sort((a, b) => met(b) - met(a))) {
      const n = pending(id);
      if (!n) continue;
      const st = STORY[id];
      let q = n === 3 ? st.s3?.[el(id).path] || st.s3?.default : st["s" + n];
      if (!q) { markSeen(id, n); continue; }
      return { q: lines(q, id), done: () => markSeen(id, n), who: id };
    }
    const s = ld();
    // arcs: endings first (they've waited longest), then rifts, then new meetings
    for (const want of [3, 2, 1]) for (const A of ARCS) if (arcNext(A, s) === want) return arcBeat(A, want);
    for (const L of LINKS) {
      if (L.arc) continue;
      const k = L.key || L.a + "+" + L.b;
      if ((s.links || {})[k] || !(met(L.a) >= 1 && (!L.b || met(L.b) >= 1))) continue;
      if (L.when && !L.when(s)) continue;
      return { q: lines(L.lines, L.a), done: () => { const t = ld(); (t.links ||= {})[k] = true; sv(t); } };
    }
    return null;
  }
  // one elite beat per visit, after the inn's own opening dialogue (dialogue is queued)
  // Not on a visit where the keeper tells a new chapter, and never the same beat queued twice
  // (reopening the inn while one is waiting).
  let waiting = null;
  TS_EVENTS.on("boar:open", () => {
    if (window.__tsBoarChapterTold || waiting) return;
    const b = nextBeat();
    if (!b) return;
    waiting = b;
    window.tsWhenDialogueIdle(() => {
      if (screen !== "boar") { waiting = null; return; }
      setTimeout(() => {
        waiting = null;
        // you started talking to someone in the meantime: this beat waits for the next visit,
        // instead of playing on as if it were part of that conversation
        if (screen !== "boar" || document.querySelector(".tsb-talk")) return;
        say(b.q, b.done);
      }, 350);
    });
  });
  window.tsBoarRegulars = function () {
    const ids = Object.keys(STORY).filter((id) => met(id) >= 1);
    ids.sort((a, b) => (pending(b) ? 1 : 0) - (pending(a) ? 1 : 0) || stage(b) - stage(a) || met(b) - met(a));
    return ids.slice(0, 6).map((id) => speaker("elite:" + id, id));
  };
  window.tsEliteDoing = (eid) => STORY[eid]?.doing || "an old hand from your companies";
  window.tsEliteTalk = function (eid) {
    const st = STORY[eid];
    if (!st?.talk) return null;
    const sgRaw = stage(eid);
    const sg = Math.min(sgRaw <= 1 ? 0 : sgRaw - 1, st.talk.length - 1);
    const pool = st.talk[sg] || st.talk[0];
    return lines([["me", rnd(pool)]], eid);
  };

  /* ── comments on the road ── */
  function captionAs(text, eid) {
    if (!text) return;
    document.querySelector(".tsn-caption")?.remove();
    const st = STORY[eid];
    const src = CARD_ART[cardOf(eid)];
    const elc = document.createElement("div");
    elc.className = "tsn-caption tsn-elite";
    elc.innerHTML = `${src ? `<img src="${src}" alt="">` : ""}<div><i>“${esc(text)}”</i><span>— ${esc(st?.short || eid)}</span></div>`;
    document.body.appendChild(elc);
    if (window.tsFadeLater) window.tsFadeLater(elc, text);
    else { setTimeout(() => elc.classList.add("tsn-out"), 7000); setTimeout(() => elc.remove(), 8000); }
    try { addLog((st?.short || eid) + ": “" + text + "”"); } catch (e) {}
  }
  window.tsEliteSay = captionAs;
  const inDeck = () => [...new Set((R?.deck || []).map(eidOf).filter(Boolean))].filter((id) => STORY[id]);
  // a reaction: the elite's own, or (for pacts) the main-story line further down
  const reactOf = (id, key, sub) => (sub ? STORY[id].react?.[key]?.[sub] : STORY[id].react?.[key] ?? (key === "pact" ? IN.pact?.[id] : undefined));
  const pick = (key, sub) => {
    const c = inDeck().filter((id) => reactOf(id, key, sub));
    if (!c.length) return null;
    const id = rnd(c);
    const v = reactOf(id, key, sub);
    return [Array.isArray(v) ? rnd(v) : v, id];
  };
  TS_EVENTS.on("unit:deployed", ({ unit }) => {
    if (!B || B.tsEliteSpoke) return;
    const eid = eidOf(unit.cardId || unit.id);
    const line = eid && STORY[eid]?.deploy;
    if (line) { B.tsEliteSpoke = true; setTimeout(() => captionAs(Array.isArray(line) ? rnd(line) : line, eid), 250); }
  });
  TS_EVENTS.on("battle:start", ({ kind }) => {
    if (!B || kind !== "boss" || B.tsEliteBossLine) return;
    B.tsEliteBossLine = true;
    const battle = B;
    setTimeout(() => {
      if (B !== battle) return;
      const id = B?.tsBoss?.id;
      const p = id && pick("boss", id);
      if (p) window.tsWhenDialogueIdle(() => B === battle && captionAs(p[0], p[1]));
    }, 6500);
  });
  TS_EVENTS.on("unit:died", ({ unit, side }) => {
    if (!B || side !== "ally" || B.tsEliteFallLine) return;
    const did = eidOf(unit.cardId || unit.id);
    if (!did) return;
    const p = pick("fall", did);
    if (p && p[1] !== did) { B.tsEliteFallLine = true; setTimeout(() => captionAs(p[0], p[1]), 300); }
  });
  const react = (key, delay = 1200) => { const p = pick(key); if (p) setTimeout(() => captionAs(p[0], p[1]), delay); };
  TS_EVENTS.on("pact:chosen", ({ choice }) => { if (choice !== "refuse") react("pact", 1800); });
  TS_EVENTS.on("road:choice", ({ kind, opt }) => {
    if (kind === "messenger" && opt === "rob") react("rob");
    if (kind === "shrine" && opt === "bleed") setTimeout(() => react("bleed", 200), 1500);
  });
  TS_EVENTS.on("shop:removed", () => react("burn", 500));

  /* ── the elites in the main story (text: TS_DATA.eliteInStory) ──
     Pact lines for everyone who lacked one; a line after a chapter's reveal at the Boar;
     one voice from your deck after Helion at the final choice; lines while the bells are
     rung; and, on a victory, what became of every elite who was with you. Rimefang, Grond
     and Sister Vale don't speak: the narrator tells theirs. */
  const IN = TS_DATA.eliteInStory || {};
  const SILENT = new Set(["varric", "halvek", "sistervale"]);
  const voice = (id, text) => [speaker(SILENT.has(id) ? "narrator" : "elite:" + id, id), text];
  window.tsEliteChapterLines = (n) => {
    for (const [id, q] of (IN.chapters || {})[n] || []) if (STORY[id] && met(id) >= 1) return lines(q, id);
    return [];
  };
  TS_EVENTS.on("final:choice", () => {
    if (!R || R.tsEliteFinal) return;
    const c = inDeck().filter((id) => IN.final?.[id]);
    if (!c.length) return;
    R.tsEliteFinal = true;
    const id = rnd(c);
    setTimeout(() => say([voice(id, IN.final[id])]), 700); // after Helion (queued)
  });
  window.tsEliteRingLines = () =>
    inDeck().filter((id) => IN.ring?.[id]).sort(() => Math.random() - 0.5).slice(0, 2).map((id) => voice(id, IN.ring[id]));
  TS_EVENTS.on("run:end", ({ win, ending }) => {
    if (!win || !R) return;
    const ids = inDeck().filter((id) => IN.epilogue?.[id]?.[ending]);
    const art = document.querySelector("#app .journey-stop article");
    if (!ids.length || !art || art.querySelector(".tse-epilogue")) return;
    // it all happened inside the split. Run endings loop back; the bells close it and everyone goes home to their own life.
    const closed = ending === "bells" && !!TS_STORE.get("story").loopBroken; // before that, the bells turn the night back too (91)
    const after = (id) => (closed && IN.afterSplit?.[id] ? ` <i class="tse-after">${esc(IN.afterSplit[id])}</i>` : "");
    const row = (id) => { const sp = SPK[speaker("elite:" + id, id)]; return `<li>${sp?.img ? `<img src="${sp.img}" alt="${esc(sp?.name || id)}" title="${esc(sp?.name || id)}">` : ""}<span>${esc(IN.epilogue[id][ending])}${after(id)}</span></li>`; };
    const head = closed ? "WHAT BECAME OF THEM, IN THE SPLIT" : "WHAT BECAME OF THEM, BEFORE THE NIGHT CAME BACK";
    const foot = closed
      ? "When the last bell stopped, the split closed. They woke in their own lives, on their own roads, and went on. Some of them hum now, and don't know why."
      : "Then the bell tolled, and the season began again. None of them remember it. Not quite.";
    art.querySelector(":scope > .actions")?.insertAdjacentHTML("beforebegin", `<div class="tse-epilogue"><small>${head}</small><ul>${ids.map(row).join("")}</ul><p class="tse-epi-foot">${esc(foot)}</p></div>`);
  });
  TS_EVENTS.on("stop:shown", ({ type, node }) => {
    if (type !== "camp" || node.tsEliteInn) return;
    node.tsEliteInn = true;
    const ids = inDeck().filter((id) => STORY[id].talk);
    if (ids.length) { const id = rnd(ids); const t = window.tsEliteTalk(id); if (t) setTimeout(() => window.tsEliteSay(t[0][1], id), 700); }
  });
})();
/* ── end ts-elite-stories engine ── */

/* ── ts-elite-stories: Act I — the Riverside Road ── */
(function () {
  const S = (window.TS_ELITE_STORY = window.TS_ELITE_STORY || {});
  S.garran = {
    short: "Garran Vale", doing: "paying exactly, to the copper",
    deploy: ["Toll's two. Pay or bleed.", "Nobody passes without paying. Not today."],
    s1: [["keeper", "Garran Vale. Held the Blackroad toll for twenty years. Pays his tab to the copper. Strangest man in here."], ["me", "Every road has a price, captain. I just collect it."], ["captain", "And the ear?"], ["me", "Paid that one too. Long story. Buy me a drink and I still won't tell it. Buy me two and we'll see."]],
    s2: [["me", "You've been asking about my ear. Fine."], ["me", "Ten years ago the toll needed its quota. Wren's men counted heads, not coin, and we were short."], ["me", "Mara Vesk's company came through with their wounded on carts. I sold the wounded to the Collector to make the count."], ["me", "I told myself they'd have died anyway. They didn't. That's the part I can't forgive."], ["keeper", "Mara took the ear. He let her."]],
    s3: {
      oath: [["me", "I found her. Mara. At the river ford."], ["me", "I held out my knife, handle first, and turned my head. Offered her the other one."], ["elite:mara", "Keep it. I want you listening for the rest of your life."], ["keeper", "Oath renewed, he calls it. I call it the first honest toll on that road."]],
      paid: [["me", "Every coin I ever took at that toll. Twenty years of it."], ["me", "I carried it to the families. Some of them spat on it. Most of them took it. Debts don't care who pays."], ["keeper", "Paid in full, he says. He's still poorer than his conscience. So's half the room."]],
      living: [["me", "I tried giving it up. The road went bad without me. Worse men took the post."], ["me", "So I'm the toll again. Only now I know exactly what I'm charging for."], ["keeper", "The living toll. Every road needs one, and he's the one who knows what it costs."]],
    },
    talk: [["Every road has a price. I just collect it.", "Mara's still out there with my ear. I'd like it back. Attached or not."], ["I hear their carts at night. Squeaky wheels. Wounded don't stop groaning just because you sold them.", "Wren counted heads at my toll. I never asked why. That's the whole sin, captain. I never asked."], ["Paid what I could. The rest I'll pay standing in the road.", "Some debts don't close. You just keep paying."]],
    react: { boss: { castellan: "That fort counted the same heads I did. Different ledger, same buyer." }, rob: "That satchel had a price on it. Now you've paid it.", fall: { mara: "Not like this. Not before she takes the other ear.", orric: "Get up, you old gate. We've still got tolls to argue about." } },
  };
  S.maela = {
    short: "Maela", doing: "laughing at something nobody else heard",
    deploy: ["Watch your feet. Not you, them.", "Wire's down. Now we wait."],
    s1: [["me", "Captain! Maela Blackroad. You've heard of me, or you will have by morning."], ["keeper", "She runs the Black Road. Smugglers. Snares. Nobody asks what's in the carts. Nobody who wants to keep asking."], ["me", "I sell to whoever pays. Today that's you. Tomorrow, who knows?"], ["captain", "What do your smugglers carry?"], ["me", "People, mostly. Out of Wren's books. For a price. Freedom isn't free, captain, it's just cheaper than the alternative."]],
    s2: [["me", "You want to know why I charge? Fair question."], ["me", "My little brother. I owed a man money, years back. Couldn't pay. He took Tobin instead and sold him on, up the abbey road."], ["me", "Every person I smuggle out, I look at their face first. Hoping. Then I take their coin anyway, because buying people back is expensive."], ["keeper", "She's bought back forty-one. None of them was Tobin."]],
    s3: {
      queen: [["me", "I've stopped charging. Don't tell anyone, it'll ruin my name."], ["me", "Black Road's open to anyone who runs. If Tobin ever comes down it, he'll find it free."], ["keeper", "Queen of the Black Road. First smuggler I've known who went broke on purpose. Still pays her tab. Somehow."]],
      snare: [["me", "I stopped smuggling the sold. I started snaring the buyers."], ["me", "Three of the Collector's agents are hanging by their ankles on the Black Road tonight. They'll be found. Eventually."], ["keeper", "The Snare Queen. Not kinder. Just aimed better."]],
      turncoat: [["me", "I sold them, captain. My smugglers. Every route, every safe house, to Wren."], ["me", "He promised me Tobin's name. His real whereabouts."], ["keeper", "And he kept his word. Sent her to Mother Wax. She came back with a candle."], ["me", "It's still warm. That's something, isn't it? That's something."]],
    },
    talk: [["I sell to whoever pays. Today that's you.", "Freedom isn't free, captain. It's just cheaper than the alternative."], ["Forty-one bought back. Forty-one faces that weren't his.", "If you ever see a boy with a crooked front tooth on the abbey road, you tell me."], ["The Black Road's quiet tonight. That's either very good or very bad.", "Tobin would be twenty now. I keep doing the sum."]],
    react: { boss: { abbess: "She bought from my road once. Paid in ash." }, rob: "Ha! Now you're thinking like a smuggler.", bleed: "Blood for a card? You'd do well on the Black Road." },
  };
  S.orric = {
    short: "Orric", doing: "praying under his breath to Braz",
    deploy: ["Behind me. All of you.", "Braz keep the gate."],
    s1: [["keeper", "Orric Ironhand. Prays to Braz, the Keeper of Gates. Drinks like he's apologising."], ["me", "I check every gate twice now, captain. Yours included."], ["captain", "Why twice?"], ["me", "Because once, I only checked it once."]],
    s2: [["me", "I was the Castellan's second at Riverside. I opened that gate for every caravan with the right seal."], ["me", "One night Wren's order came: keep it shut, whatever you hear."], ["me", "Torren Grey's company was outside. Fleeing something. I heard them die against my gate for an hour."], ["me", "I've prayed to Braz every night since. He's the god of gates. He must have heard it too. He's never answered."]],
    s3: {
      gate: [["me", "I don't open gates any more, captain. I am one."], ["me", "Nothing gets past me to your people. Not this year, not ever."], ["keeper", "The Unbroken Gate. Penance, with a shield."]],
      keeper: [["me", "Garran and I argued over tolls for ten years. Today we stand the gate together."], ["elite:garran", "He still thinks his gate was worse than my toll."], ["me", "It was."], ["keeper", "Two old sinners holding one door. Almost sweet. Don't tell either of them I said so."]],
      revenant: [["me", "Third time I've woken in the mud."], ["me", "Braz answered, captain. I finally heard him. He said: you don't get to die."], ["keeper", "The Iron Revenant. Some prayers get answered in the cruellest possible way."]],
    },
    talk: [["I check every gate twice now.", "Braz keep the door, and keep me on the right side of it."], ["I still hear them. Fists on the wood.", "Torren Grey's alive, they say. I don't know how to look at him."], ["The gate's mine now. All of it.", "Braz is quiet tonight. I've learned not to mind."]],
    react: { boss: { castellan: "He gave the order. I held the gate. We're both in the same book." }, fall: { torren: "No. Not him. Not twice.", garran: "Get up, Vale. Your toll's not paid." } },
  };
  S.rusk = {
    short: "Rusk", doing: "staring at a ledger he can't read",
    deploy: ["Levy, form up! Yes, you. All three of you.", "Pay's late again. Fight anyway."],
    s1: [["me", "Rusk. Sergeant of the levy. The levy's mostly dead, but I'm still the sergeant."], ["reiner", "Waiting on his wages since the war. He'll be waiting at his own funeral. With his hand out."], ["me", "Still waiting on my wages, captain. I'm a patient man. My knife isn't."]],
    s2: [["me", "You know what this is? My levy roll. Every name of my men."], ["me", "The paymaster, Tamsin Bloodledger, said sign here for the wages. I can't read, so I made my X."], ["me", "It wasn't a wage sheet. It was a debt bond. I sold my whole levy to the Collector with my own hand."], ["keeper", "Forty men. One X."]],
    s3: {
      paid: [["me", "Every coin you paid me, I carried to their widows. Every one."], ["me", "Some of them couldn't read the receipt either. I read it to them. I can read now, a little."], ["keeper", "Paid at last. Not him; them."]],
      sergeant: [["me", "New levy. Fresh recruits. And every one of them learns their letters before they learn the pike."], ["me", "Nobody makes an X in my levy. Not ever again."], ["keeper", "Levy Sergeant. Teaching boys to read so they can read their own debts. That's progress, round here."]],
      last: [["me", "I carry them now. In the ledger. Every name I sold."], ["me", "When one of ours falls, I write it in. And I make the enemy pay for the ink."], ["keeper", "The Last Levy. A man and a list, and the list keeps getting longer."]],
    },
    talk: [["Still waiting on my wages, captain.", "A sergeant's only as good as his levy. Mine's in a ledger."], ["One X. That's all it took.", "If you see Tamsin Bloodledger, tell him Rusk is learning to read."], ["Every name's paid or written. That's the most I can do.", "The levy marches. Somebody has to remember why."]],
    react: { rob: "Somebody's wages, those.", fall: { tamsin: "Hah. Who's going to read me the ledger now?" } },
  };
  S.hessa = {
    short: "Hessa", doing: "feeding crumbs to a crow on the windowsill",
    deploy: ["My crows say left. Go left.", "Quiet now. They can't hit what they can't find."],
    s1: [["keeper", "Hessa Crowmark. Scout. Talks to her birds more than to people. Can't blame her. I've met the people."], ["me", "My crows saw the abbey road last night. Quiet up there. Too quiet for birds."], ["captain", "You scouted for Wren?"], ["me", "I scouted for anyone. Wren paid best. I saw where his escort really went, captain. I just didn't say it out loud."]],
    s2: [["me", "My crows won't fly over the abbey. They circle the walls and come back."], ["me", "My sister went in two winters ago. A pilgrim. Brave and stupid, the way pilgrims are."], ["me", "Her crow came back without her. It sat on my shoulder for a week and wouldn't eat."]],
    s3: {
      crows: [["me", "I sent them all in. Every crow I have. Seven came back."], ["me", "One brought this. Her hair ribbon. Blue. She always wore blue."], ["keeper", "Mistress of Crows. She doesn't know if it's proof her sister's alive or dead. She wears it either way."]],
      trail: [["me", "Nara showed me the collectors' trails. The ones they use to bring people up."], ["me", "We closed six. Felled trees, moved stones. The crows watch the rest."], ["keeper", "Trail-Sister. You can't save the ones who are gone. You can make the road harder."]],
      fog: [["me", "I walked into the fog myself. No crows. Just me."], ["me", "I found her. Or what the silence left. She didn't know my name."], ["keeper", "Hessa came back. She doesn't talk to the crows any more. They talk to her."]],
    },
    talk: [["My crows saw the abbey road last night.", "Fog is just a map no one else can read."], ["Blue. She always wore blue.", "The crows still won't fly over those walls."], ["The birds are quieter now. So am I.", "Every trail has an end. I've seen this one's."]],
    react: { boss: { matriarch: "My crows followed her pack for a month. Even they were frightened." }, fall: { nara: "Nara! The crows… the crows won't stop screaming." } },
  };
  S.bram = {
    short: "Bram", doing: "sitting nearest the door, as always",
    deploy: ["Right. Front line. Lovely.", "I'm here. Don't make me regret it."],
    s1: [["me", "Bram Redknife. Deserter. I prefer 'early leaver'."], ["keeper", "Always the seat nearest the door. Pays first, too. In case he has to leave in a hurry."], ["me", "Every army I've served ran out of reasons before I ran out of road, captain. You'll be different, I'm sure."]],
    s2: [["me", "You want the story? Fine. No jokes in this one."], ["me", "My regiment was marched to the Collector's camp. Sold, wholesale. I heard the sergeant counting the night before."], ["me", "I left. I didn't wake anyone. I didn't warn a single one of them."], ["me", "Somebody had to live to remember them. I just wish it hadn't been the coward."]],
    s3: {
      sworn: [["me", "You won the bet. Fine. I'm not running any more."], ["me", "I sit in the middle of the room now, captain. Have you noticed?"], ["keeper", "Sworn Blade. First time I've seen him with his back to the door."]],
      bitter: [["me", "Everyone runs eventually, captain. Everyone. You'll see."], ["me", "I just run first, so I don't have to watch."], ["keeper", "Bram the Bitter. He's not wrong often enough for my liking."]],
      lone: [["me", "Everyone else fell. I didn't. That's what I'm for."], ["me", "Last one standing. Again. Only this time I chose to be."], ["keeper", "The Lone Knife. He survives everyone, now on purpose. I'm not sure it's better."]],
    },
    talk: [["Deserter's an ugly word. I prefer 'early leaver'.", "Nearest the door. Old habit."], ["I didn't wake anyone. Not a single one.", "Corven would hang me. Fair enough."], ["Still here, captain. Mark the date.", "I count my brothers' names before I sleep. Takes a while."]],
    react: { pact: "Iron for blood? I've seen where that road goes, and I ran the other way.", fall: { corven: "Huh. Never thought I'd miss the hangman." } },
  };
  S.ysolda = {
    short: "Ysolda", doing: "counting the Boar's spoons",
    deploy: ["Eat after. Fight now.", "Rations are packed. Don't waste them by dying."],
    s1: [["me", "Ysolda. Quartermaster. Rations, rope and receipts, captain. Keep all three and you'll outlive most heroes."], ["keeper", "He's counted my spoons twice. Found one missing. It was in Reiner's pocket. It's always in Reiner's pocket."], ["reiner", "Lies."]],
    s2: [["me", "I quartermastered Wren's escort. The one that went missing."], ["me", "Chains, wax, rations for forty, water for forty. I packed it all. I knew what wax in the ears meant."], ["me", "I fed them well, captain. Twice a day. Counted every one of them in and out. That's what I tell myself at night."]],
    s3: {
      factor: [["me", "Wren's moving on. Faraday needs a new factor. I've applied."], ["me", "I'll run it honestly. Every caravan counted, every count true."], ["keeper", "He means it, too. Trouble is, honest books are still books. And Wren's sitting right there, at my corner table. He hasn't been told."]],
      hoard: [["me", "Every coin I hoard buys somebody out of the ledger. I've bought eleven."], ["me", "I'll count them too. Eleven in, eleven out. That's the only sum I care about now."], ["keeper", "The Hoard-Keeper. Miser's habits, saint's arithmetic."]],
      kitchen: [["me", "Ten pots a night. Nobody in this company goes hungry again."], ["me", "And I don't count. Not portions, not heads. Nobody's a number at my fire."], ["keeper", "Father of the Camp. Threw his tally book in the stew. Best stew I've had in years. Better than mine."]],
    },
    talk: [["Rations, rope and receipts.", "Eat. I mean it. Eat."], ["Forty in. I never counted them out.", "Wax for the ears. I ordered extra. Can you believe that? Extra."], ["Pots on. Nobody's counted tonight.", "Whatever's on your plate, you're worth more than it."]],
    react: { boss: { collector: "I've seen his ledgers. Neater than mine. That's what frightens me." }, bleed: "Blood's not a ration, captain. Don't spend it like one." },
  };
  S.corven = {
    short: "Corven", doing: "polishing his boots, standing up",
    deploy: ["Line up. Straighter.", "By the drill. Advance."],
    s1: [["me", "Corven Pike, Road Marshal. A road is only as safe as the last man hanged on it."], ["keeper", "Upright man. Sleeps well. Hangs deserters for a living and doesn't drink. I don't trust him. I like his boots."], ["me", "I keep order, captain. Someone has to."]],
    s2: [["me", "Wren paid me per neck. Deserters, caught on the road."], ["me", "Tonight I read the Collector's ledger. The men I hanged had already been sold. Paid for. Twice."], ["me", "I thought I was keeping order. I was keeping books."]],
    s3: {
      lord: [["me", "Three companies drilled. Call me Marshal."], ["me", "The road will be safe because I make it so. Honest, by force if it must be."], ["keeper", "Lord Marshal Corven. Same rope, new reasons. We'll see."]],
      breaker: [["me", "I served behind the Castellan's gate. I know where it breaks."], ["me", "It broke. So did something in me. Good."], ["keeper", "Gate-Breaker. He went back for his old commander and didn't salute."]],
      iron: [["me", "I carry the ones who fall. Their strength stays in the line."], ["me", "And the ones I hanged, I carry them too. Every night I name them."], ["keeper", "The Iron Marshal. He doesn't sleep well any more. I like him better for it."]],
    },
    talk: [["A road is only as safe as the last man hanged on it.", "Boots, captain. A soldier is his boots."], ["Paid twice for the same men.", "I have their names. I wrote them down myself."], ["Order, honestly kept.", "Every neck has a name. I know them all now."]],
    react: { boss: { castellan: "I served behind that gate. I know where it breaks." }, rob: "That's theft, captain. On my road.", fall: { bram: "Run, Redknife. Run while you can. …He can't." } },
  };
})();
/* ── end Act I elite stories ── */

/* ── ts-elite-stories: Act II — the Ashen March ── */
(function () {
  const S = (window.TS_ELITE_STORY = window.TS_ELITE_STORY || {});
  S.sereth = {
    short: "Sereth", doing: "watching the fire as if it might confess",
    deploy: ["Burn bright. Burn clean.", "The Crimson One sees you."],
    s1: [["me", "Sereth. Confessor of the Scarlet Plague. Fire cleans, captain."], ["keeper", "He burns villages. The ones that sell to the abbey. You can smell him before he comes through the door."], ["me", "Before the silence takes them. A burned man can't be silenced. I give them a voice, at the very end. It's called screaming."]],
    s2: [["me", "Isel told you about the choir, I suppose."], ["me", "They sang the old hymns, the ones that name the dead. Heresy, the elders said. Names belong to the Crimson One."], ["me", "I lit the chapel myself. Twenty voices."], ["me", "I kept one of their hymn sheets. I've never told anyone that. I don't know why I'm telling you."]],
    s3: {
      sole: [["me", "There is one choir now, and one voice in it."], ["me", "I've burned the hymn sheet. Doubt is a kind of silence, captain. I won't have it in me."], ["keeper", "Sole Confessor. Certain to the end. Certainty's the hottest fire there is."]],
      reconciled: [["me", "We sang it together, Isel and I. The burned hymn. Every name."], ["elite:isel", "He knew the tune. He's known it all along."], ["keeper", "The Reconciled. Two fires, one hearth. I didn't think I'd live to see it."]],
      pyre: [["me", "Six went into the fire. Let me be the seventh."], ["me", "When we reach the abbey, I'll walk into its silence burning. One more voice for the Crimson One. Mine."], ["keeper", "The Pyre. He's not afraid. That's what frightens me."]],
    },
    talk: [["Fire cleans.", "A burned man can't be silenced."], ["Twenty voices. I remember them all.", "I still have the sheet. In my coat. Don't tell Isel."], ["The fire's quieter now. So am I.", "Every flame is a hymn, if you listen."]],
    react: { pact: "Iron doesn't burn clean, captain.", fall: { isel: "No — sing, Isel. Sing!" } },
  };
  S.dorran = {
    short: "Dorran", doing: "standing, shield on his back, as if on watch",
    deploy: ["Shields locked.", "Behind me. Nobody passes."],
    s1: [["keeper", "Dorran Ashshield. Doesn't sit down in taverns. Says it feels like surrender. Drinks standing."], ["me", "Shields locked, captain. That's how Ashen Pike Square held."], ["me", "Nine days. Nine days we held that square."]],
    s2: [["me", "I found the deed. In the Collector's papers."], ["me", "Ashen Pike Square was sold to the enemy on the first day. A deal. Signed, sealed. We held it for nine days for nothing."], ["me", "Nine days we held for a deal signed on the first. My men's bones are on the Reliquary Warden's shelves."]],
    s3: {
      unmoving: [["me", "I don't yield ground. Not an inch. Not to anyone."], ["me", "If the ground was sold, then I'm the ground now."], ["keeper", "The Unmoving. He finally sat down. On a chair he nailed to the floor."]],
      wall: [["me", "I built a new square. Out of your company."], ["me", "And this one wasn't sold. I checked. I read every paper twice."], ["keeper", "The Pike-Square Wall. A square that holds for its own reasons."]],
      bastion: [["me", "The Warden's ward broke on my shield. Nothing moves me now."], ["me", "I took my men off his shelves. All forty. They're buried facing the square."], ["keeper", "The Ashen Bastion. He sleeps now. Standing up, but he sleeps."]],
    },
    talk: [["Shields locked.", "Nine days."], ["Sold on the first day.", "My men are on a shelf, captain. A shelf."], ["The square holds.", "I buried them facing the right way."]],
    react: { boss: { warden: "Those are my men on your shelves." }, fall: { kestrel: "She dug under my square once. Now she's under the ground herself." } },
  };
  S.kestrel = {
    short: "Kestrel", doing: "checking a fuse, then checking it again",
    deploy: ["Stand back. No, further.", "Fuse is lit. Probably."],
    s1: [["me", "Kestrel Greyfield, sapper! Stand back. No, further. Further than that."], ["keeper", "She has soot on her face and burnt fingertips, and she laughs before anything explodes. Every time."], ["me", "Gideon Tarr taught me. Calls himself the Pitchmaster these days. Best teacher I ever had, and the worst man."]],
    s2: [["me", "I check everything now. Twice. You want to know why, don't you?"], ["me", "We were hired to guard a village called Graincross. When the enemy came we ran, and when there was nowhere left to run we ran back. Gideon said we'd make our stand by the old mill. I'd already laid the powder."], ["me", "There was a girl in that village who used to bring me bread. She'd sit down and ask me things nobody asks a sellsword. I saw her leave on the cart with her mother. I saw that much."], ["me", "He told me to light the fuse, so I lit it. I didn't check who had come back with us."], ["keeper", "She doesn't laugh when she tells that one. I knew it already, but I let her tell it."]],
    s3: {
      powder: [["me", "I perfected it. Clean charges, measured, aimed. Nobody dies who shouldn't."], ["me", "I check every building. Every time. I knock on every door."], ["keeper", "Black Powder. The most careful explosion in Tsáragor."]],
      tunnel: [["me", "I dug under his hill. My old teacher's. It took me a month."], ["me", "Hello, teacher. Surprise."], ["keeper", "Sapper's Tunnel. She doesn't laugh before this one goes off."]],
      fuse: [["me", "I've been blown up three times. Next time, I'm the bomb."], ["me", "It's alright, captain. I checked. There's nobody inside but me."], ["keeper", "The Burning Fuse. She finally found a target she's sure of."]],
    },
    talk: [["Stand back. No, further.", "Gideon used to say fire is honest. He'd say that and then lie about the pay."], ["I check everything. Twice.", "She always brought it warm, the bread. I can't eat it warm any more."], ["Everything's checked.", "Boom, captain. Quietly, though."]],
    react: { boss: { pitchmaster: "Hello, teacher." }, pact: "That's a fuse you can't put out, captain." },
  };
  S.mirelle = {
    short: "Mirelle", doing: "holding an empty banner pole",
    deploy: ["Under the banner!", "Eyes up. Follow the colours."],
    s1: [["me", "Mirelle. Of the Last Banner. The Marshal still carries my banner. I'll have it back."], ["keeper", "She carries the pole everywhere. Just the pole. Leans it on my bar like a guest."], ["me", "A banner needs someone to hold it. And someone to hold it accountable."]],
    s2: [["me", "That night the Marshal marched his army into the Collector's camp, I raised the banner high."], ["me", "So they could see it in the dark. So they'd follow."], ["me", "They didn't follow him, captain. They followed me. That's how he got them all in."]],
    s3: {
      standard: [["me", "I took it back. From his own hand."], ["me", "Four fields and no one left behind. The banner flies again."], ["keeper", "Standard Reclaimed. Same banner. Different direction."]],
      twin: [["me", "Two standards, Mara. Like the old days."], ["elite:mara", "The old days were worse."], ["me", "Then let's make these better."], ["keeper", "Twin Standard. Two women who threw down their colours, picking them up together."]],
      black: [["me", "We bled for it. Now the banner is black, and so is our mercy."], ["me", "I ask no one to follow it. They follow anyway."], ["keeper", "The Black Banner. I don't like what it means. I like who carries it."]],
    },
    talk: [["The Marshal still carries my banner.", "A banner is a promise. His was a lie."], ["They followed me in.", "I raised it high. So high."], ["The banner flies.", "Nobody left behind, captain. Nobody."]],
    react: { boss: { marshal: "That's my banner." }, fall: { mara: "Mara! Stand, Standardless!" } },
  };
  S.varric = {
    short: "Rimefang", doing: "lying under the table, one eye on Wren",
    deploy: ["(Rimefang howls, and the line moves with him.)", "(A low growl. The pack answers.)"],
    s1: [["keeper", "The wolf's back. Rimefang, the Red-Maw's leader."], ["narrator", "He lies under your table with his split muzzle on his paws, and growls every time Factor Wren walks past."], ["keeper", "Good judge of character, that wolf."]],
    s2: [["elite:nara", "You want his story? I'll tell it. He can't."], ["elite:nara", "The collectors breed wolves on abbey corpses. Black-Maw. They need wild blood to start the line."], ["elite:nara", "They came for his mate's pups. The Gallows Hound led them. His mate fought. She lost."], ["narrator", "Under the table, Rimefang's ears go flat."]],
    s3: {
      alpha: [["narrator", "Rimefang drops the Hound's collar at your feet and howls. Outside, far away, a pack answers."], ["keeper", "Alpha of the Red-Maw. The pack came home to him."]],
      father: [["narrator", "Three cubs follow Rimefang into the Boar. The ones the collectors didn't get."], ["keeper", "Pack-Father. I'm charging him for the cubs. He's ignoring me, quite rightly."]],
      maw: [["narrator", "Rimefang's muzzle is red to the eyes. He doesn't lie under the table any more. He watches the door."], ["keeper", "The Maw-Breaker. He'll never stop hunting. That's not freedom either."]],
    },
    talk: [["(Rimefang thumps his tail once.)", "(He growls at Wren's empty chair.)"], ["(His ears go flat when the door opens.)", "(He's watching the road.)"], ["(A long, contented sigh.)", "(He licks his split muzzle and closes his eyes.)"]],
    react: { boss: { matriarch: "(Rimefang's hackles rise. He knows her smell.)" } },
  };
  S.tamsin = {
    short: "Tamsin", doing: "writing in a ledger with red ink",
    deploy: ["Paid in full. Now earn it.", "Wages are posted. Fight."],
    s1: [["me", "Tamsin Bloodledger. Paymaster. Every name on the roll is worth something, captain. Even the dead ones."], ["keeper", "Ink on his fingers. Blood on his ledger. Pays his tab in exact change and a receipt."], ["me", "I pay the Collector. Somebody has to keep the books straight."]],
    s2: [["me", "You've worked it out. I route wages into debts, and the Collector buys the debts."], ["me", "I owe him too. My daughter is the collateral. Elin. She's nine."], ["me", "Every coin I steal from men like Rusk keeps my girl off his wagon one more month."]],
    s3: {
      general: [["me", "Paid back with interest. I bought Elin back. She's home."], ["me", "And the books still need keeping, captain. Someone will keep them. Better me."], ["keeper", "Paymaster General. He saved his girl and kept the machine running. I won't judge him. Much."]],
      levy: [["me", "I paid Rusk's men. Every coin. Out of my own purse."], ["me", "It ruined me. Elin and I share a room above the stables now. She thinks it's an adventure."], ["keeper", "Keeper of the Levy. Poorest man in Faraday. Sleeps like a baby."]],
      ledger: [["me", "I found out what a Collector costs. Exactly. To the copper."], ["me", "I paid it. He's not collecting any more."], ["keeper", "The Blood Ledger. He closed the Collector's account the only way that counts."]],
    },
    talk: [["Every name is worth something.", "Receipts, captain. Always receipts."], ["Elin's nine. She likes horses.", "One more month. Always one more month."], ["The books balance.", "Some debts you pay. Some you end."]],
    react: { boss: { collector: "Hello, creditor. Let's settle up." }, rob: "That's a debt you've just opened, captain.", fall: { rusk: "Rusk… I'll read the names. All of them." } },
  };
  S.halvek = {
    short: "Grond", doing: "taking up the whole hearth",
    deploy: ["(Grond rises onto his hind legs and roars.)", "(The ground shakes as Grond lumbers forward.)"],
    s1: [["keeper", "Grond's back. Takes up the whole hearth. Smells like wet moss and old fish. I charge him rent in fish."], ["cap:3:1", "Beastmasters healed him after the siege. He was full of spearheads. He's guarded our wounded ever since."], ["narrator", "Grond yawns, enormously."]],
    s2: [["cap:3:1", "Look under the fur, here. Stitches. Old ones."], ["cap:3:1", "Othren had him strapped to a table, for the abbey's kennels. Was going to make him into something worse."], ["cap:3:1", "He broke the table. And the man holding the needle."], ["keeper", "Not Othren. Othren ran."]],
    s3: {
      awake: [["narrator", "Grond wakes from his long sleep enormous and starving. He eats the Boar's entire week of fish."], ["keeper", "Awakened. I've written it off as a gift."]],
      den: [["narrator", "Grond settles beside the hearth, and every young beast in your company curls up against him."], ["keeper", "Den Guardian. Nobody touches the young while he breathes."]],
      berserk: [["narrator", "Grond's old wounds have opened. He no longer feels them."], ["cap:3:1", "He doesn't know when to stop now. I don't know how to teach him."], ["keeper", "Berserk. Abram weeps when he thinks no one's looking."]],
    },
    talk: [["(Grond snores. The windows rattle.)", "(He sniffs at your pockets for fish.)"], ["(A deep growl when someone mentions the abbey.)", "(He scratches at the old stitch scars.)"], ["(Grond rumbles, content.)", "(He lies down across the door. Nobody's leaving until he says so.)"]],
    react: { fall: { varric: "(Grond roars, long and terrible, over the wolf.)" } },
  };
  S.edris = {
    short: "Edris", doing: "arguing doctrine with an empty chair",
    deploy: ["Pikes down! Hold the line.", "Every soldier a pike."],
    s1: [["me", "Edris Flint, Warden of the Pass. Every soldier a pike, captain. Every pike a wall."], ["keeper", "He'll argue drill doctrine with anyone. With the chair, if nobody's sitting in it. The chair usually loses."], ["me", "The chair agreed with me, for the record."]],
    s2: [["me", "I kept a tally. Of the wagons through my pass. Collectors' wagons."], ["me", "Three hundred and twelve. I lifted my pikes for every one. The papers were in order."], ["me", "Papers in order. Every one of them, captain. Every single one."]],
    s3: {
      pass: [["me", "Six turns in the pass and not a step back. The pikes remember."], ["me", "It's closed now. For good. Papers or no papers."], ["keeper", "Warden of the Pass. Three hundred and twelve wagons too late, and still: closed."]],
      doctrine: [["me", "Your drills were right, Drillmaster. Let me teach the pike your way."], ["cap:0:2", "Took you long enough."], ["keeper", "Doctrine of the Pike. Two stubborn men agreeing. The Boar's never been so quiet."]],
      line: [["me", "Every soldier a pike. Every pike a wall. Your whole company."], ["me", "I should have been this wall. I'm making you into it instead."], ["keeper", "The Bristling Line. He doesn't argue with the chair any more."]],
    },
    talk: [["Every pike a wall.", "Doctrine matters, captain. Doctrine is how you stay alive."], ["Three hundred and twelve.", "The papers were in order."], ["The pass is closed.", "Pikes down. Hold."]],
    react: { boss: { marshal: "His deserters came through my pass. I let them." }, rob: "Papers in order, I suppose?" },
  };
})();
/* ── end Act II elite stories ── */

/* ── ts-elite-stories: Act III — the Bellless Abbey ── */
(function () {
  const S = (window.TS_ELITE_STORY = window.TS_ELITE_STORY || {});
  S.veska = {
    short: "Veska", doing: "turning a silent bell over in her fingers",
    deploy: ["Bounty's posted. Hunt.", "Listen for the bell. You won't hear it."],
    s1: [["me", "Veska Thorn. I hunt for bounty. Runaways, beasts. Whatever the abbey pays for."], ["keeper", "She wears a bell on her belt that never rings. Clapper's tied. Tap it and you get nothing."], ["me", "Bells, captain. Somebody buried bells near that abbey. I'm going to find out who."]],
    s2: [["me", "You know how the abbey pays? In bronze. Little coins."], ["me", "I had one tested. Bell-metal. They melt down the smallest bells to pay their hunters."], ["me", "I've been carrying the abbey's voice in my purse for years, captain. Spending it on ale."]],
    s3: {
      hunt: [["me", "Nara and I hunted these hills for six winters. Let's make it seven."], ["elite:nara", "No bounties this time."], ["me", "No bounties."], ["keeper", "The Old Hunt. Two hunters who stopped selling what they catch."]],
      coin: [["me", "I melted the last bronze coin. Made a ring of it. Ugly thing."], ["me", "I'm still a hunter, captain. I just know whose money I'm spending now."], ["keeper", "The Coin-Hunter. Honest about it, at least."]],
      bell: [["me", "I found them. The bells. Buried under the old ringing-house, a fathom down."], ["me", "All but the great bell. The Bell-Eater swallowed that one. I followed it for years. Now I ring it."], ["keeper", "The Bell-Hunter. Remember this, captain. When the time comes, she knows where they are."]],
    },
    talk: [["Bells, captain. Somebody buried bells.", "The clapper's tied. For now."], ["Bell-bronze. In my purse. For years.", "Every coin rang once."], ["I know where they are.", "When you're ready to make some noise, find me."]],
    react: { boss: { saint: "Bells, you old witch. I found your bells." }, fall: { nara: "Nara — no. Not before the seventh winter." } },
  };
  S.motherwax = {
    short: "Mother Wax", doing: "lighting a candle, then another",
    deploy: ["(She lights a candle for you.)", "Hold still. The wax remembers."],
    s1: [["keeper", "Mother Wax. Came down from the abbey road with a cart full of candles. Hasn't stopped lighting them. My ceiling's black with it."], ["me", "Hold still, captain. The wax remembers what the flesh forgets."], ["me", "Every candle is a voice. One the goddess took. Somebody has to keep them lit."]],
    s2: [["me", "I was a chandler in Faraday. I sold candles to the abbey for thirty years."], ["me", "Then I owed. And the abbey takes payment in one coin only."], ["me", "One of the candles is mine. My own voice. I light the others so I won't have to look at it."], ["keeper", "That's why she whispers. It's all she's got left. So you lean in."]],
    s3: {
      effigy: [["me", "I make faces now. Wax faces, one for every candle. So somebody remembers what they looked like."], ["keeper", "The Effigy-Maker. Her room's full of faces. I don't go in there. She doesn't mind."]],
      choir: [["me", "Five candles for five voices. Sing."], ["narrator", "She lights them all at once. For a moment, every person in the Boar hears singing. Then it's gone."], ["keeper", "Mother of the Choir. Reiner cried. Don't tell him I told you."]],
      wick: [["me", "When I burn out, I burn for all of you."], ["narrator", "She snuffs one candle, her own, and for one sentence her real voice comes back."], ["me", "Thank you for listening to an old woman, captain. It's been so long since anyone heard me."], ["keeper", "The Wick. One sentence. She spent it on thanks."]],
    },
    talk: [["Hold still.", "Another candle, another voice."], ["Mine burns in the abbey. I never look at it.", "The wax is warm tonight."], ["Every flame is somebody.", "I know which candles are your captains', dear."]],
    react: { burn: "Another candle.", bleed: "Your blood remembers your name. So will she.", boss: { saint: "I lit a candle for every voice you ate." } },
  };
  S.othren = {
    short: "Othren", doing: "mending a torn coat with tiny, perfect stitches",
    deploy: ["Every death adds a thread.", "Hold. I'll sew you up afterwards."],
    s1: [["me", "Othren. I was the abbey's surgeon. I have gentle hands, captain. People always say that, at first."], ["keeper", "Gentle hands. Terrible work. He stitches the sold into processions for the abbey. Neat little stitches."], ["me", "Every death adds a thread."]],
    s2: [["me", "My first stitching was my brother. He was dying."], ["me", "I sewed him to a stronger man who'd died that morning. It worked, after a fashion. He walked."], ["me", "He still walks. At the front of the procession. He doesn't know me."]],
    s3: {
      colossus: [["me", "Two lives, one body. The procession grows."], ["me", "I stitched myself into a fortress. Nothing gets through to my brother now."], ["keeper", "The Stitched Colossus. A man built himself a wall around his only sin."]],
      procession: [["me", "I lead the procession now. My brother walks in front."], ["me", "He held my hand today. I don't think he knew why."], ["keeper", "Master of the Procession. I won't say it's a happy ending. It's an ending."]],
      surgeon: [["me", "I sewed them together. Let me spend my life sewing people back up."], ["me", "And Brakkus. If he's with you. I know how to cut iron out of flesh. Skrall's axes. Tell him."], ["keeper", "The Penitent Surgeon. The gentlest hands in Tsáragor, finally doing gentle work."]],
    },
    talk: [["Every death adds a thread.", "My stitches never come apart. That's the problem."], ["He walks at the front. He doesn't know me.", "Draghul fuses iron into flesh. Such clean work. I hate that I envy it."], ["Thread and needle, captain. For mending now.", "Bring me your wounded. Only your wounded."]],
    react: { pact: "Clean work, iron in flesh. Clean, and wrong.", fall: { halvek: "The bear. I'm sorry. I was always sorry." } },
  };
  S.sistervale = {
    short: "Sister Vale", doing: "writing on a slate, then wiping it clean",
    deploy: ["(Her lips move. The enemy goes still.)", "(She writes on her slate: SING.)"],
    s1: [["keeper", "Sister Vale. A cantor who sings without sound. Her lips move and the enemy stops."], ["narrator", "She writes on her slate and turns it towards you: YOU ARE LOUD. I LIKE THAT."], ["keeper", "That's a compliment, captain. She doesn't hand out many."]],
    s2: [["narrator", "She writes for a long time. Then she shows you."], ["narrator", "I GAVE MY VOICE SO THEY WOULD FREE MY SISTERS. THE ABBOT TOOK THE VOW HIMSELF. HE KEPT THEM ANYWAY."], ["narrator", "She wipes it, and writes one more line: SILENCE IS A PROMISE ONLY ONE SIDE KEEPS."]],
    s3: {
      hymn: [["narrator", "She turns the silence against its makers. Wherever she sings, the abbey's servants cannot speak either."], ["keeper", "The Hollow Hymn. Fair's fair."]],
      cantor: [["narrator", "She leads the Last Penitent's procession, and for once the procession goes somewhere it chose."], ["keeper", "Cantor of the Procession. Silent, and still the best singer I've heard."]],
      unsung: [["narrator", "She writes: NOTHING CAN SILENCE ME NOW. I HAVE NOTHING LEFT TO TAKE."], ["narrator", "WHEN THEY RING THE BELLS, I WILL STAND UNDER THEM."], ["keeper", "The Unsung. Remember her, captain, when the bells come up."]],
    },
    talk: [["(She writes: SING.)", "(She taps her slate, smiling.)"], ["(She writes: MY SISTERS. NINE. I STILL COUNT THEM.)", "(She wipes the slate before you can read it.)"], ["(She writes: LOUDER.)", "(She hums. You can't hear it. You feel it.)"]],
    react: { boss: { abbot: "(She writes one word on her slate and turns it towards him: FATHER.)" }, fall: { penitent: "(She writes nothing. She just holds the slate to her chest.)" } },
  };
  S.pale = {
    short: "The Confessor", doing: "listening to someone who isn't speaking",
    deploy: ["Kneel. Confess.", "Every sin has a price."],
    s1: [["me", "I take confessions, captain. Before the silencing. The abbey wants to know what each voice is worth."], ["keeper", "The Pale Confessor. Bloodless. Polite. Never seen him eat. Never seen him pay, either."], ["me", "Six confessions. The seventh is already kneeling."]],
    s2: [["me", "I confessed my mother. Took her last words, wrote down her price, signed it."], ["me", "She forgave me. In her confession. She forgave me while I wrote."], ["me", "That was the hardest sin I ever had to record."]],
    s3: {
      absolver: [["me", "I don't record any more. I forgive."], ["me", "I don't know if that's in my power. I do it anyway."], ["keeper", "The Pale Absolver. The abbey's going to miss its accountant."]],
      due: [["me", "Isel taught me every sin has a price. I collect."], ["me", "From the abbey now. Every confession it took, I'm billing back."], ["keeper", "Heretic's Due. Same ledger, new debtor."]],
      inquisitor: [["me", "The Saint confessed at the end. They always do."], ["me", "Do you want to know what she said? She said she was hungry. That's all. Just hungry."], ["keeper", "The Pale Inquisitor. He put a god on trial and won. He doesn't look happy about it."]],
    },
    talk: [["Kneel. Confess.", "Every voice has a price."], ["She forgave me while I wrote.", "I have the page still. Her handwriting at the bottom."], ["Every sin has a price.", "I'm listening, captain. I'm always listening."]],
    react: { boss: { saint: "Saint. Confess." }, pact: "Write that one down, captain. You'll be asked about it." },
  };
  S.rhett = {
    short: "Rhett", doing: "grinning, slightly grey around the edges",
    deploy: ["Back again. Did you miss me?", "Can't die. Might as well fight."],
    s1: [["me", "Rhett! Rhett the Gravebound. Pleasure. I'm dead, by the way. Don't let it put you off."], ["keeper", "Sixty-four years dead and still drinking on credit. Stitches himself up at my bar. Smells like a fish market in summer. Don't mention it."], ["me", "Rhett Gareth, of House Sunderlin, if you want it proper. I pledged my soul to Talora. Markets, fair bargains. She looked me over and sent me back. Imagine that. Rejected by a goddess."]],
    s2: [["me", "My old watch is in a grave on the abbey road. Sixty-four years now. Twenty-two of us went in. One keeps coming back out. Me."], ["me", "Every time something kills me, it keeps a piece of my soul. A bear called Grond has three. A she-devil called Tigress has one. Tore me to shreds, back when she rode with the Golden Guard."], ["me", "Funny thing about being rejected by a goddess. Ruins your confidence. Doesn't do much for your stitching either."]],
    s3: {
      peace: [["me", "They're at rest now. I'll stand watch for the living."], ["me", "Marked the grave myself. Twenty-two names. I spelled two of them wrong. They won't mind."], ["keeper", "At Peace. He sleeps now. Snores, too. Dead men shouldn't snore. This one does."]],
      lord: [["me", "Up, brothers. The watch isn't over."], ["narrator", "Behind him, two grey shapes in old company colours."], ["keeper", "The Grave-Lord. I've set three places. They don't eat. It's polite."]],
      risen: [["me", "The grave keeps sending me back. I've stopped arguing."], ["me", "Seventh time this month. I've started keeping a tally on my arm."], ["keeper", "The Grave-Risen. He's not counting the deaths any more. Just the jokes."]],
    },
    talk: [["Back again. Did you miss me?", "Dead, captain. Not boring."], ["Twenty-two. One came back.", "Talora wouldn't have me. Don't ask why."], ["Grond has three of me.", "And the tiger has one. I want them back."], ["The watch isn't over.", "Ask me how many times I've died. Go on."]],
    react: { boss: { saint: "Another saint. They never want me either." }, fall: { penitent: "Don't worry. He'll be back. No — wait, that's me." } },
  };
  S.alwen = {
    short: "Alwen", doing: "polishing a finger bone with a soft cloth",
    deploy: ["Pick a relic. Any relic.", "Saints on our side, captain. Small ones."],
    s1: [["me", "Alwen. Relics, captain. Saints' bones, holy fingers, very reasonable prices."], ["keeper", "She sells them to Faraday's council. Charms against the plague. They don't work. They sell."], ["me", "Every relic was somebody's bone once. I keep that in mind when I sell them. It helps with the pricing."]],
    s2: [["me", "I sold a reliquary last spring. Fine work. A saint's finger, the label said."], ["me", "There was a ring on the finger. My mother's ring. I'd know it anywhere."], ["me", "I bought it back at triple the price. I'm a terrible merchant."]],
    s3: {
      saint: [["me", "A true relic is given, never kept."], ["me", "I'm giving them away. To the families, when I can find them."], ["keeper", "Relic-Saint. Faraday's council is furious. I've never liked her more."]],
      keeper: [["me", "I keep them now. Safe. With their names, where I can find the names."], ["me", "My mother's ring is on the top shelf. Next to her."], ["keeper", "Keeper of Relics. A shrine to people, not saints."]],
      thief: [["me", "Six relics? You have a collector's eye. So do I."], ["me", "I robbed the Reliquary Warden blind. Every shelf. He's still sorting the empty ones."], ["keeper", "The Relic-Thief. Best robbery I've ever heard of."]],
    },
    talk: [["Very reasonable prices.", "Every relic was somebody once."], ["My mother's ring. On a finger. Labelled saint.", "I check every ring now. Every one."], ["They're home now, some of them.", "A relic is a person you couldn't save."]],
    react: { boss: { warden: "Your shelves, old man. I've priced every one." }, burn: "Throwing away a card? I'd have bought it." },
  };
  S.penitent = {
    short: "The Penitent", doing: "kneeling, hood up, mouthing three names",
    deploy: ["(He strikes his own chest, once. Penance.)", "For whoever I was."],
    s1: [["me", "I was someone. The book says so."], ["keeper", "The account book has three names for him. He doesn't know which is his."], ["me", "Three times, captain. Three different men. I'd like to be one of them. Just one."]],
    s2: [["me", "I remember the bells. The night they came down."], ["me", "One of the men in the book was a knight who guarded them. One was a monk who rang them."], ["me", "One of them took them down, captain. I think it was me. I don't know which me."]],
    s3: {
      aldric: [["me", "Ser Aldric of the Bellward. I remember the oath now."], ["me", "I buried the bells. To keep them safe from her. I swore to guard them until someone was brave enough to ring them."], ["keeper", "The knight. He wears it well, I'll say that. It was made for somebody else's shoulders."]],
      hask: [["me", "Brother Hask. I rang the bells. I'll ring them for you."], ["me", "I rang the last toll. She took my voice for it. My hands remember the rope."], ["keeper", "The ringer. When the time comes, captain, he's the one who knows how."]],
      nameless: [["me", "Then I am no one. No one has nothing to lose."], ["me", "No one has nothing left to sell, captain. Do you know how free that is?"], ["keeper", "The Nameless. He laughed when he said it. First time I've heard him laugh."]],
    },
    talk: [["I was someone. Three times.", "Penance, captain. For whoever I was."], ["The bells. I remember the bells.", "One of me took them down."], ["I know who I am now.", "My hands remember the rope."]],
    react: { boss: { abbot: "You took my bells. I remember you now." }, fall: { sistervale: "Sister… sing for me. I'll hear it." } },
  };
})();
/* ── end Act III elite stories ── */

/* ── ts-elite-stories: the named mercenaries, Brakkus, and connections ── */
(function () {
  const S = (window.TS_ELITE_STORY = window.TS_ELITE_STORY || {});
  S.mara = {
    short: "Mara Vesk", doing: "watching how you treat the wounded",
    deploy: ["Nobody gets left behind. Nobody.", "Colours or no colours, I fight."],
    s1: [["me", "Mara Vesk. I threw my colours in the mud rather than serve a company that sells its wounded."], ["me", "Prove you don't, captain, and I'll follow you anywhere."], ["keeper", "She's watching how you treat your fallen. Everyone in here is, a little. She's just honest about it."]],
    s2: [["me", "You've met Garran, then. The toll-man. Missing an ear."], ["me", "He sold my wounded to the Collector to make his count. Eleven men on carts. I came back for them and found an empty road."], ["me", "I took his ear. I meant to take more. My hand shook."]],
    s3: {
      soldout: [["me", "Sold out, they call me. I took the merchant's coin and the road's lessons."], ["me", "Turns out a woman who won't sell her wounded can still sell her silence. I hate that I learned it."], ["keeper", "Some convictions bend. They don't always break."]],
      standard: [["me", "I raised a banner again. Yours."], ["me", "Don't make me regret it, captain. I've thrown one in the mud already. I know the way."], ["keeper", "The Standard. She carries it like it weighs more than it does."]],
      heartless: [["me", "Heartless. They mean it as an insult."], ["me", "Hearts get people sold. I've stopped carrying mine where anyone can reach it."], ["keeper", "She's not heartless. She's just keeping it somewhere safe."]],
    },
    talk: [["Prove you don't sell your wounded.", "Colours are just cloth. People aren't."], ["Eleven men on carts.", "My hand shook. I still feel it."], ["Nobody left behind.", "I'm watching, captain. Still."]],
    react: { pact: "I saw that.", rob: "Robbing a wounded man. I thought better of you.", fall: { garran: "…Get up, Vale. I'm not finished with you." } },
  };
  S.isel = {
    short: "Isel", doing: "humming names under her breath",
    deploy: ["Sing their names.", "I'll remember you. All of you."],
    s1: [["me", "Isel, of the Ash Choir. What's left of it."], ["me", "We sang the old hymns, the ones that name the dead. Sing their names and they're not gone yet."], ["keeper", "She knows the hymns the abbey's trying to forget. Remember that, captain. I'll remind you."]],
    s2: [["me", "Sereth burned my choir. Twenty voices."], ["me", "I was outside, singing to the sick in the next village. I saw the smoke from the road."], ["me", "I sing all twenty names every night. It takes a long time. I don't mind."]],
    s3: {
      voice: [["me", "Every time I burn, the choir sings louder."], ["me", "There are forty of us now. New voices. They learned the names."], ["keeper", "Voice of the Choir. The choir came back. Not the same one. A new one, singing the old names."]],
      reconciled: [["me", "Sereth and I share the fire now."], ["me", "He knew the tune, captain. He'd kept a hymn sheet all these years."], ["keeper", "The Reconciled. Forgiveness is a choir of two, sometimes."]],
      heretic: [["me", "The Confessor showed me the heresy. It burns beautifully."], ["me", "If names are holy, captain, then the abbey is the worst blasphemer there is."], ["keeper", "The Ash Heretic. Dangerous ideas, and a lovely voice to sing them with."]],
    },
    talk: [["Sing their names.", "Somebody has to remember them."], ["Twenty names. Every night.", "I saw the smoke from the road."], ["The names are holy.", "When they ring the bells, I'll sing."]],
    react: { rob: "Sing his name later. Somebody should.", burn: "That card had a name, once.", fall: { sereth: "Sereth! Not like this. Not in silence." } },
  };
  S.torren = {
    short: "Torren", doing: "sitting with his back to the wall, shield at his feet",
    deploy: ["I've got you. Stay behind.", "The shield holds."],
    s1: [["me", "Torren Grey. I held a bridge once, alone, so my company could get away."], ["me", "Get my people across, captain, and I'll march again."], ["keeper", "They didn't get away. He doesn't know that part yet. Don't you tell him."]],
    s2: [["me", "They were sold. Three miles past my bridge. Wren's men were waiting."], ["me", "And Orric Ironhand kept the Riverside gate shut while it happened. I've seen the order."], ["me", "The man who sold them sits in Faraday's council. I know his name now."]],
    s3: {
      shield: [["me", "Not a scratch on you, captain. That's my job."], ["me", "I couldn't shield my own. I'll shield you."], ["keeper", "The Captain's Shield. He picked a new company to save. Lucky you."]],
      last: [["me", "One more bridge. One more time alone."], ["me", "It's what I'm good at, captain. Holding. Being left."], ["keeper", "The Last. He'll hold until there's nobody behind him. That's the tragedy of it."]],
      sold: [["me", "I'm going to Faraday. With the name."], ["me", "Don't follow me, captain. Some debts you pay alone."], ["keeper", "Sold. That's what they called his company. He's making it mean something else. He didn't come back."]],
    },
    talk: [["Get my people across.", "The shield holds."], ["Three miles past my bridge.", "I know his name. I say it every night."], ["Behind me, captain.", "Still holding."]],
    react: { boss: { castellan: "His gate. Orric's gate. My company died outside it." }, fall: { orric: "…I forgave him. I never told him. I should have told him." } },
  };
  S.nara = {
    short: "Nara", doing: "sharing her meat with whatever beast is nearest",
    deploy: ["Easy, easy. Now — go!", "Run with them. They know the way."],
    s1: [["me", "Nara Fen. Wolf-sister. Show me beasts are more than tools, captain, and I'll follow you anywhere."], ["keeper", "Only person in Tsáragor who can't be bought. Wren hates her. I like her a great deal."], ["me", "Coin's for people who've forgotten what's worth having."]],
    s2: [["me", "The Black-Maw Matriarch. You've fought her."], ["me", "My mother's handlers raised her. A cub, all paws. The collectors took her and fed her on abbey corpses until she became that."], ["me", "I've been hunting my own family's wolf for three years."]],
    s3: {
      hunt: [["me", "Veska and I hunt together again. No bounties."], ["me", "Six winters, then a seventh. We'll see about the eighth."], ["keeper", "The Hunt. Two women who stopped selling what they love."]],
      mother: [["me", "She had cubs, the Matriarch. Three. Before the end."], ["me", "I'm raising them. They won't eat what she ate. Ever."], ["keeper", "The Mother. Breaking a line the collectors started."]],
      pack: [["me", "I don't run with the pack any more, captain. I am the pack."], ["keeper", "The Pack. Rimefang lets her sleep in his spot by the fire. That's the highest honour he knows."]],
    },
    talk: [["Beasts are more than tools.", "Coin's for people who've forgotten what's worth having."], ["My family's wolf.", "Three years hunting her."], ["The pack's well.", "They're more than tools. You've proved it."]],
    react: { boss: { matriarch: "Easy, girl. Easy. I'm sorry." }, pact: "No beast would make that bargain.", fall: { varric: "Rimefang! Up, old wolf. Up!" } },
  };
  S.brakkus = {
    short: "Brakkus", doing: "turning his rune-arm towards the fire",
    deploy: ["He'll feel us coming.", "The runes are awake. So am I."],
    s1: [["me", "I knew him, captain. Skrall. Before he became what he is."], ["keeper", "The waterboy. I remember a boy who carried water for Helion's company. He's grown."], ["me", "I'll find all of them. Skrall, Tigress, Anders. Helion last."]],
    s2: [["me", "You want to know about the abbey gates? Fine."], ["me", "Helion sold us. Fighters, cooks, wives, children. One page, three hundred names, and he signed at the bottom."], ["me", "The buyers came in through the river gate and he walked out of the fire with gold on his shoulders. That's what Draghul paid him."], ["me", "I was at the water barrels, and then I was in the reeds. I was the waterboy. Nobody counts the waterboy. That's the only reason I'm alive."]],
    s3: {
      pupil: [["me", "The old man let me live. Said I wasn't ready."], ["me", "I'm learning his way, captain. Fast and low. I'll need it for Tigress."], ["keeper", "Skrall's Pupil. He fights like the man he hunts. I hope that's all he takes from him."]],
      avenged: [["me", "One name crossed off. Three to go."], ["me", "And I'm afraid of the last one, captain. Helion was kind to me. He taught me to swim."], ["keeper", "The Waterboy Avenged. Vengeance doesn't feel the way he hoped. It never does."]],
      draghul: [["me", "The runes reached my throat last night. I've stopped scratching at them."], ["me", "He talks to me now, captain. In my mother's voice."], ["keeper", "Draghul's Own. Helion would be proud. That's the worst thing I can say about it."]],
    },
    talk: [["He'll feel us coming.", "The runes are quiet tonight."], ["Nobody counts the waterboy.", "Helion taught me to swim. Remember that, when you meet him."], ["Three to go.", "The iron sings. I don't always sing back."]],
    react: { pact: "Don't. I know what he charges.", fall: { mara: "She'd have hated this. Dying in iron's shadow." } },
  };

  // The pair connections are now three-part arcs: TS_DATA.eliteArcs (js/data.js), told by the engine above.
})();
/* ── end named mercenary stories and connections ── */

/* ── ts-elite-stories: connections with Wren, captains and Helion ── */
(function () {
  const L = (window.TS_ELITE_LINKS = window.TS_ELITE_LINKS || []);
  const hist = () => (typeof M !== "undefined" && Array.isArray(M.history) ? M.history : []);
  const wrenHere = () => true; // the loop puts Wren back at his table every night
  const ledCaptain = (co, k) => hist().some((h) => h && h.company === co && h.captain === k);
  L.push(
    { key: "ysolda+wren", a: "ysolda", when: wrenHere, lines: [
      ["narrator", "Ysolda crosses to the corner table and sets a ledger in front of Factor Wren. His own supply ledger. Chains, wax, rope, by the crate."],
      ["elite:ysolda", "Every crate I packed for your escort. Signed in your hand, counted in mine."],
      ["wren", "Thank you, Ysolda. You were always accurate. It's why I hired you."],
      ["wren", "I'll keep this copy, if you don't mind. Mine has a few errors."],
      ["keeper", "He thanked him. Worst thing I've heard said at that table. And I've heard plenty."]] },
    { key: "tamsin+wren", a: "tamsin", when: (s) => wrenHere() && !!(s.links || {})["tamsin+ysolda"], lines: [
      ["narrator", "Tamsin waits until the Boar is half empty. Then he lays Ysolda's copy of the bond on Factor Wren's table, seal up."],
      ["wren", "Ah. Ysolda kept copies. Of course he did."],
      ["wren", "I buy a great many debts, Tamsin. Somebody has to keep them honest."],
      ["elite:tamsin", "You bought a nine-year-old girl."],
      ["wren", "I bought paper. What the Collector did with it is between him and the abbey."],
      ["narrator", "Tamsin takes out his red ink and writes Wren's name in his own ledger, on the page where he keeps the debts he means to collect."]] },
    { key: "sistervale+ilse", a: "sistervale", when: () => ledCaptain(1, 2), lines: [
      ["narrator", "Sister Vale and Ilse Varro share a bench by the hearth: the Silent Abbot's daughter-in-faith, and his real one."],
      ["cap:1:2", "He never once spoke my name. Twenty years. He took a vow of silence the week I was born, did you know that?"],
      ["narrator", "Sister Vale writes on her slate: HE SPOKE IT TO ME. EVERY NIGHT. AT VESPERS. HE PRAYED FOR YOU."],
      ["cap:1:2", "…He never told me."],
      ["narrator", "She writes: HE WAS SILENT. THAT WAS THE POINT. AND THE CRUELTY."],
      ["keeper", "Loud daughter. Quiet daughter. Same father. Same grave to visit. They go together, in the spring."]] },
    { key: "rhett+mercy", a: "rhett", when: () => ledCaptain(2, 2), lines: [
      ["elite:rhett", "They say the Saint wouldn't take you, Old Mercy. Talora wouldn't take me."],
      ["cap:2:2", "Three times I walked into her plague pits. Three times I walked out. Didn't even get a cough."],
      ["elite:rhett", "Pledged my soul to her, fair and square. She looked me over like a bad carpet and sent me back. Sixty-four years ago now."],
      ["cap:2:2", "Rejected by a goddess. There's a club for that, you know. It meets here, it seems."],
      ["keeper", "Two men the abbey didn't want. I'll take them. The Boar isn't picky. Never has been."]] },
    { key: "brakkus+helion", a: "brakkus", when: (s) => !!s.brakkusHelion, lines: [
      ["brakkus", "He remembered me, keeper. At the gates. Helion. I told him who I was, and he smiled."],
      ["brakkus", "He said: 'You learned to swim, then.' Like we were back at the river and nothing had happened in between."],
      ["keeper", "And?"],
      ["brakkus", "And I didn't cross his name off. Not yet. I'm afraid that when I do, I'll miss him."],
      ["keeper", "Then you're still the waterboy, a little. Good. Somebody in this story ought to be."]] },
  );
})();
/* ── end extra connections ── */

/* ── ts-elite-stories: after chapter 7, Mother Wax knows whose candles they are ── */
(function () {
  const L = (window.TS_ELITE_LINKS = window.TS_ELITE_LINKS || []);
  L.push({
    key: "motherwax+fallen",
    a: "motherwax",
    when: () => window.tsChapterUnlocked?.(7, true) && (window.tsFallenCompanies?.() || []).length > 0,
    // built when it plays, from your own Chronicles
    get lines() {
      const fallen = (window.tsFallenCompanies?.() || []).slice(0, 4);
      return [
        ["narrator", "Mother Wax has cleared a shelf at the back of the Boar. I didn't argue."],
        ["elite:motherwax", "I keep a candle for every voice she takes, dear. I always have. I just didn't know whose they were."],
        ["elite:motherwax", "Now I do. The keeper read me the pages."],
        ...fallen.map((f, i) => ["elite:motherwax", i === 0 ? `This one is ${f.name}. It gutters when the door opens, as if someone's coming back.` : i === 1 ? `${f.name}. ${f.companyName}. Still warm.` : `${f.name}.`]),
        ["narrator", "She doesn't light one for you. She sets a new candle on the shelf, unlit, and leaves the matches beside it."],
        ["keeper", "She does that for every captain who reads the pages. I've stopped asking what it means."],
      ];
    },
  });
})();

/* ── ts-elite-echoes: an elite you've met in an earlier loop remembers how it ended ──
   When an elite fight starts, the elite says one line about your last meeting
   (recruited, spared or killed, from M.tsHeroes, which keeps the latest fate per
   profile). Once per elite per run. Lines: TS_DATA.eliteEchoes (data.js). */
(function () {
  const KIND = { recruited: "recruit", spared: "spare", "relic claimed": "kill" };
  TS_EVENTS.on("battle:start", () => {
    if (window.__tsNoEchoes || !B || R?.active?.type !== "elite") return;
    const eid = B.encounter?.champion;
    const kind = KIND[M?.tsHeroes?.[eid]];
    const q = kind && TS_DATA.eliteEchoes?.[eid]?.[kind];
    if (!q || (R.tsEchoes ||= {})[eid]) return;
    R.tsEchoes[eid] = kind;
    const key = "elite:" + eid;
    const card = TS_DATA.elites?.[eid]?.card;
    const SPK = (window.tsStorySpeakers ??= {});
    SPK[key] ??= { name: window.TS_ELITE_STORY?.[eid]?.short || C[card]?.name || eid, img: CARD_ART[card] };
    setTimeout(() => window.tsStorySay?.(q.map(([w, t]) => [w === "me" ? key : w, t])), 400);
  });
})();
/* ── end ts-elite-echoes ── */
