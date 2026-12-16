/* ════════════════════════════════════════════════════════════════════
   ts-keyword-help — what every keyword means, where you meet it
   1. Hovering a card (hand, field, reward, deck, codex) shows a column of
      the keywords on it, beside the big preview.
   2. The first time a keyword turns up in one of your battles, a note
      explains it once (remembered in the options, so for every profile).
   3. How to Play lists every keyword, the companies' own included.
   One glossary: the basics here plus window.tsEliteKeywords, which the
   elites and the four company reworks fill.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const BASE = {
    Guard: "Enemy units must attack your Guard units before anything else they could reach. Tactics that deal damage directly ignore Guard.",
    Sneak: "Ignores enemy Guard when attacking.",
    Deploy: "Happens once, when this unit enters the field.",
    Charge: "Can attack on the turn it is deployed.",
    Deathrattle: "Happens when this unit dies or is sacrificed.",
    Death: "Happens when this unit dies or is sacrificed.",
    Hunt: "Ignores Guard and goes for the weakest enemy unit. Ready Hunt units attack on their own at the end of your turn.",
    Devour: "Whenever this unit kills a unit, its commander heals that much.",
    Retain: "Stays in your hand at the end of your turn, and doesn't count against the cards you may keep.",
    Exhaust: "Once played, it's gone for the rest of this battle.",
    Armor: "Soaks up damage before Health does.",
    Sacrifice: "Some of your cards sacrifice your own units: the unit dies on purpose, and anything that triggers on a death triggers.",
    Handler: "A Beastmaster who can give Commands to the beasts standing next to them.",
  };
  // the cards say "Trophies" and "Snare"/"Snared"; these point at the glossary word
  const ALIAS = { Trophies: "Trophy", Commands: "Command", Snared: "Snare", Rises: "Rise", held: "Hold", role: "Combined Arms", roles: "Combined Arms" };
  const glossary = () => Object.assign({}, BASE, window.tsEliteKeywords || {});

  // keywords named in a piece of text, in the order they first appear
  function find(text) {
    if (!text) return [];
    const G = glossary(), hits = [];
    const words = [...Object.keys(G), ...Object.keys(ALIAS).filter((k) => ALIAS[k])].sort((a, b) => b.length - a.length);
    let rest = String(text).replace(/\s+/g, " ");
    for (const w of words) {
      const re = new RegExp("(^|[^A-Za-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![a-z])", "g");
      let m;
      while ((m = re.exec(rest))) {
        const key = ALIAS[w] || w;
        if (G[key] && !hits.some((h) => h.key === key)) hits.push({ key, at: m.index });
        // blank it out so "Last Stand" doesn't also count as "Stand", or "Hit and Run" as "Run"
        rest = rest.slice(0, m.index + m[1].length) + " ".repeat(w.length) + rest.slice(m.index + m[1].length + w.length);
        re.lastIndex = m.index + 1;
      }
    }
    return hits.sort((a, b) => a.at - b.at).map((h) => h.key);
  }
  const textOfCard = (id) => (typeof C !== "undefined" && C[id] ? C[id].text || "" : "");
  // the rules part of a rendered card, plus any state chips on its field (not the name or the lore)
  function textOfEl(el) {
    if (!el) return "";
    const parts = [];
    el.querySelectorAll(".ts-card-info, .ts-keywords, .ts-card-rules, .trinket-card p:not(.card-lore), .tsm-effect").forEach((n) => parts.push(n.textContent));
    if (!parts.length) {
      const c = el.cloneNode(true);
      c.querySelectorAll("h3, .card-lore, .type, small").forEach((n) => n.remove());
      parts.push(c.textContent);
    }
    const slot = el.closest?.(".formation-slot");
    slot?.querySelectorAll(".tsr-chip").forEach((n) => parts.push(n.textContent));
    return parts.join(" · ");
  }
  window.tsKeywords = { glossary, find, explain: (k) => glossary()[k] || "" };

  /* ── 1. beside the big preview ── */
  let box = null;
  const getBox = () => {
    if (!box) {
      box = document.createElement("aside");
      box.id = "kw-help";
      box.setAttribute("aria-hidden", "true");
      box.hidden = true;
      document.body.appendChild(box);
    }
    return box;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const slugOf = (k) => String(k).toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  function showFor(panel) {
    const b = getBox();
    const src = typeof previewSource !== "undefined" ? previewSource : null;
    let keys = find(textOfEl(src));
    if (!keys.length && src?.dataset?.entry) keys = find(textOfCard(src.dataset.entry));
    if (!keys.length || panel.hidden) { b.hidden = true; return; }
    const G = glossary();
    b.innerHTML = keys.slice(0, 6).map((k) => `<div class="kwh-item"><b class="ts-kw-${slugOf(k)}">${esc(k)}</b><p>${esc(G[k])}</p></div>`).join("");
    b.hidden = false;
    remember(keys);
    // beside the preview, on the side away from the card you're pointing at
    const zz = window.tsZoomOf?.(b) || 1;
    const p = panel.getBoundingClientRect(), s = src?.getBoundingClientRect?.() || p, m = 10;
    const w = b.getBoundingClientRect().width || 260 * zz;
    const right = p.left >= s.left;
    let x = right ? p.right + m : p.left - w - m;
    if (x + w > innerWidth - m || x < m) x = right ? p.left - w - m : p.right + m;
    if (x < m || x + w > innerWidth - m) x = Math.max(m, Math.min(innerWidth - w - m, p.left + m));
    const h = b.getBoundingClientRect().height;
    const y = Math.max(m, Math.min(p.top, innerHeight - h - m));
    b.style.left = Math.round(x) / zz + "px";
    b.style.top = Math.round(y) / zz + "px";
  }
  // whichever panel the preview uses (it can be rebuilt), watch it once
  const watched = new WeakSet();
  function watch(panel) {
    if (!panel || watched.has(panel)) return;
    watched.add(panel);
    new MutationObserver(() => {
      if (panel.hidden) { if (box) box.hidden = true; return; }
      requestAnimationFrame(() => showFor(panel));
    }).observe(panel, { attributes: true, attributeFilter: ["hidden", "style"], childList: true });
  }
  if (typeof showArtPreview === "function") {
    const prior = showArtPreview;
    window.showArtPreview = showArtPreview = function () {
      const r = prior.apply(this, arguments);
      const panel = document.getElementById("art-preview");
      if (panel && !watched.has(panel)) { watch(panel); if (!panel.hidden) showFor(panel); }
      return r;
    };
  }

  /* ── 2. the first time a keyword turns up in your battles ── */
  const seen = () => { try { return new Set((typeof O !== "undefined" && O.kwSeen) || []); } catch (e) { return new Set(); } };
  function remember(keys) {
    if (typeof O === "undefined") return;
    const s = seen(), before = s.size;
    keys.forEach((k) => s.add(k));
    if (s.size === before) return;
    O.kwSeen = [...s];
    try { persist(OPT_KEY, O); } catch (e) {}
  }
  const queue = [];
  let note = null, timer = null;
  function showNext() {
    if (note || !queue.length) return;
    const k = queue.shift(), G = glossary();
    if (!G[k] || seen().has(k)) return showNext();
    remember([k]);
    note = document.createElement("div");
    note.className = "kwh-first";
    note.setAttribute("role", "status");
    note.innerHTML = `<small>New keyword</small><b class="ts-kw-${slugOf(k)}">${esc(k)}</b><p>${esc(G[k])}</p><button type="button" aria-label="Got it">Got it</button>`;
    document.body.appendChild(note);
    const close = () => {
      clearTimeout(timer);
      if (!note) return;
      const n = note;
      note = null;
      n.classList.add("kwh-out");
      setTimeout(() => { n.remove(); showNext(); }, 220);
    };
    note.querySelector("button").onclick = close;
    timer = setTimeout(close, Math.max(7000, 2500 + G[k].length * 45));
  }
  function scanBattle() {
    if (typeof B === "undefined" || !B || R?.over || R?.tsPrologue) return;
    const s = seen();
    const texts = [
      ...(B.hand || []).map(textOfCard),
      ...(B.allies || []).filter((u) => u.hp > 0).map((u) => textOfCard(u.cardId || u.id)),
      ...(B.foes || []).filter((u) => u.hp > 0).map((u) => textOfCard(u.cardId || u.id)),
      ...[...document.querySelectorAll(".battle .tsr-chip")].map((n) => n.textContent),
    ];
    for (const k of find(texts.join(" · "))) if (!s.has(k) && !queue.includes(k)) queue.push(k);
    showNext();
  }
  if (window.TS_RENDER?.battle?.step) TS_RENDER.battle.step("ts-keyword-first", { after() { try { scanBattle(); } catch (e) {} } });
  // a battle left behind takes its note with it
  window.TS_EVENTS?.on?.("battle:end", () => { queue.length = 0; });

  /* ── 3. How to Play lists them all ──
     The basics go into the Keywords chapter, the elites' into Elite keywords, and the companies
     get a chapter of their own right after the basics, each company starting on a fresh page. */
  const BASICS = ["Armor", "Exhaust", "Death", "Sacrifice"];
  const COMPANIES = [
    ["Murrow's Wings", ["Combined Arms", "Hold"]],
    ["The Scarlet Plague", ["Rot", "Fallen", "Blood Paid"]],
    ["The Forsaken", ["Spiked", "Shatter", "Alone", "Trophy", "Scarred", "Equipment"]],
    ["Beastmasters", ["Handler", "Command", "Gang Up", "Grows Up", "Maul", "Trample", "Hibernate", "Roar", "Untamed", "Pounce", "Hit and Run"]],
  ];
  const ENEMIES = ["Pike Wall", "Unbreakable", "Reap", "Last Charge", "Bone Ward"];
  const kwRows = (keys, G) => keys.filter((k) => G[k]).map((k) => `<div class="kwh-row"><span class="ts-manual-kw ts-kw-${slugOf(k)}">${esc(k)}</span><p>${esc(G[k])}</p></div>`).join("");
  const chapter = (man, re) => [...man.querySelectorAll("h3")].find((h) => re.test(h.textContent.trim()));
  // the keyword list that follows a chapter heading
  const listAfter = (h) => { let n = h?.nextElementSibling; while (n && !n.matches("h3")) { if (n.matches(".ts-manual-keywords")) return n; n = n.nextElementSibling; } return null; };
  if (typeof helpBase === "function") {
    const prior = helpBase;
    window.helpBase = helpBase = function () {
      const r = prior.apply(this, arguments);
      try {
        const man = document.querySelector(".dialog .ts-field-manual") || document.querySelector(".ts-field-manual");
        const G = glossary();
        if (man && !man.querySelector(".kwh-manual")) {
          listAfter(chapter(man, /^Keywords$/i))?.insertAdjacentHTML("beforeend", kwRows(BASICS, G));
          const elites = chapter(man, /^Elite keywords$/i);
          listAfter(elites)?.insertAdjacentHTML("beforeend", kwRows(ENEMIES, G));
          const pages = COMPANIES.map(([name, keys], i) => {
            const rows = kwRows(keys, G);
            return rows ? `<p class="kwh-manual-co${i ? " tsbk-break" : ""}">${esc(name)}</p><div class="ts-manual-keywords kwh-manual">${rows}</div>` : "";
          }).join("");
          const html = `<h3>Company keywords</h3>${pages}`;
          if (elites) elites.insertAdjacentHTML("beforebegin", html);
          else man.insertAdjacentHTML("beforeend", html);
        }
      } catch (e) { console.warn("keyword manual", e); }
      return r;
    };
  }
})();
