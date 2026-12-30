/* Tales of Tsaragor — js/game/89-field-notes.js
   Field notes for the first runs (2026-12-18). Part 89, loads before 55-ui-scale.js.

   The first time something new happens (your first fight, a card ready for its deed, Blood Paid,
   a hired answer to your style, a rite, the inn…), a small note slides in at the bottom left:
   one plain rule, one line from the Keeper. Each note shows once per profile.
   "Got it" closes it; "No more notes" turns them all off (Options › Reading brings them back,
   and can show them all again). Notes never cover a dialogue: they wait for it to close. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const set = (fn) => TS_STORE.update("story", fn);
  const seen = (k) => !!story().notes?.[k];
  const off = () => !!(typeof O !== "undefined" && O.noNotes) || window.__autoKeep || window.__tsNoNotes;

  // key: [title, rule, keeper's line]
  const N = {
    road: ["The road", "Pick where you go next on the map. Fights give cards and gold, elites give more and are harder, inns let you rest or train, and road stops are a gamble. The boss waits at the end.", "Every road ends at the same place. How you get there is yours."],
    fields: ["The six fields", "Units go into fields. From the turn after it arrives, a unit can attack once a turn: click it, then an enemy unit or their commander. Units you give no order stay put, and an enemy unit you attack strikes back. Bring the commander's health to 0 to win.", "Put the strong ones where the danger is. Simple. Nobody does it."],
    energy: ["Energy and the hand", "Cards cost Energy, which refills every turn. Cards you don't play are discarded at End Turn. Right-click a card to keep it for next turn instead.", "Keep one good card back. Spend the rest."],
    hold: ["Hold", "A unit that stays in the same field counts its turns there (Held). Hold effects switch on once it has held long enough. Moving it starts the count again.", "The line that doesn't move is the line that wins. Murrow knew that."],
    deeds: ["Deeds", "Every card has a deed: Guards take hits, archers deal damage, cavalry kill. A card that has done its deed is Ready, and only Ready cards can train. Train them at an inn, or after a fight.", "A card earns its stripes. Nobody gets them for turning up."],
    blood: ["Blood Paid", "Some Plague cards cost your captain's health. Everything you pay is counted for the battle as Blood Paid, and other cards grow stronger with it.", "She likes it when you bleed for her. Count what you give."],
    rot: ["Rot", "Rot hurts a unit at the start of every turn and doesn't go away on its own. Stack it, and let it work.", "Slow. Patient. It always gets there."],
    answer: ["They've heard about you", "Word of how you fight travels ahead. This enemy was hired against your strongest style. It only pushes back: beat it for 10 gold.", "You fight the same way twice, somebody starts taking notes."],
    elite: ["Elites", "Elite fights are harder and their commander can join your company. Elites don't train like other cards: each one has rites, things to do in a run that open their paths. Nobody tells you the rites. Listen on the road.", "They've all sat at my bar. Each of them wants something. Find out what."],
    corruption: ["Corruption", "Draghul's iron is in your company now (✠). At Corruption 3 your units gain +1 Attack and your captain loses 5 maximum health. Some choices on the road wash it out. Whatever you end the run with stays with you.", "It doesn't hurt. That's how you know."],
    rite: ["A rite revealed", "You've learned how one of an elite's paths is earned. It's marked in the Codex and on the map panel now, and the road leans that way.", "Somebody told you something they shouldn't. Use it."],
    inn: ["The inn", "You always rest, and your Ready cards always train. On top of that you get one thing for the evening. Talking at the fire is free.", "Beds upstairs, fire down here. Don't try to do everything. Nobody can."],
    stop: ["Road stops", "Road stops are small stories. Who rides with you changes what's said, and sometimes what's on offer.", "Same road, different company, different story."],
    boss: ["The boss", "Each act ends with a boss. Beat it to go on, and take one of its rewards.", "They're waiting. They've always been waiting."],
    loss: ["You fell", "A lost run still counts. Your captain, your elites and the Keeper remember. Start again at the Horned Boar.", "Sit down. Drink. It's the same night again. It always is."],
  };
  window.tsFieldNotes = N;

  const queue = [];
  let showing = null;
  function busy() {
    const m = document.getElementById("modal");
    return (m && !m.classList.contains("hidden")) || !!document.querySelector(".tsb-talk, .tsa4-scene, .tsin, .tsintro");
  }
  function note(k) {
    if (off() || seen(k) || !N[k] || queue.includes(k) || showing === k) return;
    queue.push(k);
    pump();
  }
  window.tsFieldNote = note;
  function pump() {
    if (showing || !queue.length || off()) return;
    if (busy()) return void setTimeout(pump, 900);
    const k = queue.shift();
    if (seen(k)) return pump();
    showing = k;
    set((s) => { s.notes = { ...(s.notes || {}), [k]: Date.now() }; });
    const [t, rule, line] = N[k];
    const el = document.createElement("aside");
    el.className = "tsfn";
    el.setAttribute("role", "status");
    el.innerHTML = `<small>FIELD NOTE</small><h4>${esc(t)}</h4><p>${esc(rule)}</p><i>“${esc(line)}”</i><div><button type="button" data-a="ok">Got it</button><button type="button" data-a="off">No more notes</button></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("in"));
    const close = () => { el.classList.remove("in"); setTimeout(() => el.remove(), 300); showing = null; setTimeout(pump, 500); };
    el.querySelector('[data-a="ok"]').onclick = close;
    el.querySelector('[data-a="off"]').onclick = () => { if (typeof O !== "undefined") { O.noNotes = true; try { persist(OPT_KEY, O); } catch (e) {} } queue.length = 0; close(); };
  }
  window.tsResetFieldNotes = () => set((s) => { s.notes = {}; });

  const ev = (e, f) => TS_EVENTS.on(e, (a) => { try { f(a || {}); } catch (x) { console.warn("field notes", e, x); } });
  const inRun = () => R && !R.tsPrologue;

  ev("map:shown", () => { setTimeout(() => { if (inRun() && document.querySelector("#app .campaign-node")) note("road"); }, 700); });
  ev("battle:rendered", () => {
    if (!inRun() || !B) return;
    note("fields");
    if (B.turn >= 2) note("energy");
    const al = (B.allies || []).filter((u) => u.hp > 0);
    if (al.some((u) => (Number(u.tsHeld) || 0) >= 1)) note("hold");
    if ((Number(B.tsBloodPaid) || 0) > 0) note("blood");
    if ((B.foes || []).some((f) => f.hp > 0 && f.tsRot > 0)) note("rot");
    if ((B.foes || []).some((f) => f.hp > 0 && C[f.cardId || f.id]?.tsAnswer)) note("answer");
    if (R.active?.type === "elite") note("elite");
    if (R.active?.type === "boss") note("boss");
  });
  ev("battle:won", () => {
    if (!inRun()) return;
    setTimeout(() => {
      const recs = R.tsVet || {};
      if (Object.values(recs).some((l) => (l || []).some((x) => x?.ready))) note("deeds");
    }, 300);
  });
  ev("stop:shown", ({ type }) => {
    if (!inRun()) return;
    if (type === "camp") note("inn");
    else if (type === "event") note("stop");
  });
  ev("run:end", ({ win }) => { if (!win && R && !R.tsPrologue) setTimeout(() => note("loss"), 1500); });
  // a rite revealed (78-stop-voices stores them in story.riteKnown)
  let rites = Object.keys(story().riteKnown || {}).length;
  const riteCheck = () => {
    const n = Object.keys(story().riteKnown || {}).length;
    if (n > rites && inRun()) note("rite");
    rites = n;
  };
  ["map:shown", "stop:shown", "battle:won"].forEach((e) => ev(e, riteCheck));
  ev("dialogue:closed", () => { riteCheck(); setTimeout(pump, 400); });
  ev("modal:closed", () => setTimeout(pump, 400));
})();
/* ── end ts-field-notes ── */

/* ── ts-free-corner (2026-12-27): in a battle, notes stand where nothing important is ──
   Field notes, "New keyword" notes and the lines spoken over a battle look for the emptiest spot
   on the screen: never on your hand, on units, on Energy or on the buttons if there's room elsewhere.
   They move out of the way when a unit is placed under them. */
(function () {
  const NOTES = ".tsfn, .kwh-first, .tsn-caption";
  // what must stay readable, and how much covering it costs
  const KEEP = [
    [".battle .hand > .hand-card", 6], [".battle .formation-slot.occupied, .battle .tsx-intent", 6],
    [".battle .tsx-energy", 6], [".battle .battle-actions > button, .battle .ts-cap-actions", 6],
    [".battle .player-vitals, .battle .player-commander, .battle .enemy-plan, .battle .tsx-mid, .battle .tsx-icons", 5],
    [".battle .ts-cap-panel, .battle .war-preparations-control, .battle .ts-pile-dock", 3],
    [".battle .formation-slot:not(.occupied)", 0.15], [".tsr-ach-toast", 4], ["#toast.ts-on", 9],
  ];
  const inBattle = () => typeof screen !== "undefined" && B && innerWidth > 900 && !!document.querySelector("#app section.battle");
  const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; };
  function place(el) {
    if (!el.isConnected || !inBattle()) return;
    const size = el.getBoundingClientRect(), w = size.width, h = size.height;
    if (!w || !h) return;
    const keep = [];
    for (const [q, cost] of KEEP) document.querySelectorAll(q).forEach((x) => { const b = box(x); if (b.r > b.x && b.b > b.y) keep.push([b, cost]); });
    document.querySelectorAll(NOTES).forEach((x) => { if (x !== el && x.dataset.tsFree) keep.push([box(x), 9]); });
    const cost = (x, y) => { const me = { x, y, r: x + w, b: y + h }; return keep.reduce((s, [b, c]) => s + over(me, b) * c, 0) / (w * h); };
    // stay put unless something important is underneath by now
    if (el.dataset.tsFree) { const [x, y] = el.dataset.tsFree.split(",").map(Number); if (cost(x, y) < 0.3) return; }
    let best = null;
    const m = 12, stepX = Math.max(8, (innerWidth - w - 2 * m) / 48), stepY = Math.max(8, (innerHeight - h - 2 * m) / 36);
    for (let y = m; y <= innerHeight - h - m + 1; y += stepY)
      for (let x = m; x <= innerWidth - w - m + 1; x += stepX) {
        // on a tie the lower and the more central spot wins
        const c = cost(x, y) + Math.abs(x + w / 2 - innerWidth / 2) / innerWidth * 0.05 + (innerHeight - y) / innerHeight * 0.03;
        if (!best || c < best.c) best = { c, x, y };
      }
    if (!best) return;
    const z = window.tsZoomOf?.(el) || 1;
    el.dataset.tsFree = Math.round(best.x) + "," + Math.round(best.y);
    const set = (k, v) => el.style.setProperty(k, v, "important");
    set("left", best.x / z + "px"); set("top", best.y / z + "px"); set("right", "auto"); set("bottom", "auto");
    set("transform", "none"); set("animation", "none");
  }
  window.tsPlaceNote = place;
  const all = () => document.querySelectorAll(NOTES).forEach((el) => { try { place(el); } catch (e) { console.warn("ts-free-corner", e); } });
  new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && n.matches(NOTES)))) all(); }).observe(document.body, { childList: true });
  window.tsPlaceNotes = all;
  let due = false;
  TS_EVENTS.on("battle:rendered", () => {
    if (due || !document.querySelector(NOTES)) return;
    due = true;
    setTimeout(() => { due = false; all(); }, 60);
  });
  addEventListener("resize", () => { document.querySelectorAll(NOTES).forEach((el) => delete el.dataset.tsFree); all(); });
})();
/* ── end ts-free-corner ── */
