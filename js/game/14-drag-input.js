/* Tales of Tsaragor — js/game/14-drag-input.js
   Drag a card to play it, drag a unit to attack, trinket art v2.
   Part 14 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 21161–21473 of js/game.js. */
/* ── ts-drag-play: drag a card from the hand onto the battlefield ──
   Units drop on an open field of your formation, targeted tactics on a
   unit or commander, other tactics anywhere above the hand. Clicking
   still works exactly as before. */
(function () {
  const VALID = /^(tsSelectDeployment|enemyTarget|allyTarget)\(/;
  let d = null, eatClick = false;
  const idxOf = (hc) => {
    const m = /play\((\d+)\)/.exec(hc?.querySelector(".unit-button")?.getAttribute("onclick") || "");
    return m ? +m[1] : -1;
  };
  const cardEl = (i) => [...document.querySelectorAll("#app .hand .hand-card")].find((hc) => idxOf(hc) === i);
  const dropAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.closest(".hand, #modal")) return null;
      const t = el.closest("[onclick]");
      if (t && VALID.test(t.getAttribute("onclick"))) {
        // a card that only hits units doesn't light up the commander
        const c = d && C[d.id];
        const unitsOnly = c && (c.unitOnly || c.target === "foeUnit" || ["targetShot", "decisiveStrike", "wideSwing"].includes(c.effect));
        return unitsOnly && /^enemyTarget\(-1\)/.test(t.getAttribute("onclick")) ? null : t;
      }
    }
    return null;
  };
  function mark() {
    cardEl(d.i)?.classList.add("tsr-dragging");
  }
  function start() {
    const c = C[d.id];
    if (battleCardCost(d.id) > B.energy) {
      toast("Not enough energy.");
      d = null;
      return false;
    }
    const src = d.el.querySelector(".card") || d.el;
    const r = src.getBoundingClientRect();
    const g = src.cloneNode(true);
    // armor tactics (Hold Fast, Broken Shield Drill) pick an ally through their own play handler (03)
    d.mode = c.type === "unit" ? "unit" : isAllyEffect(c) || isEnemyEffect(c) || c.effect === "armor" ? "target" : "free";
    if (d.mode === "unit" && tsDeployChoice !== d.i) play(d.i);
    if (d.mode === "target" && targeting?.i !== d.i) play(d.i);
    if ((d.mode === "unit" && tsDeployChoice !== d.i) || (d.mode === "target" && targeting?.i !== d.i)) {
      d = null; // play() refused and already said why
      return false;
    }
    d.on = true;
    g.classList.add("tsr-drag-ghost");
    g.removeAttribute("data-inspect");
    const set = (k, v) => g.style.setProperty(k, v, "important");
    // the ghost lives in #app, which may be zoomed (55-ui-scale.js): positions on screen ÷ zoom
    const zz = (d.zz = window.tsZoomOf?.(document.getElementById("app")) || 1);
    set("position", "fixed");
    set("width", r.width / zz + "px");
    set("height", r.height / zz + "px");
    set("max-width", "none");
    set("left", d.x / zz + "px");
    set("top", d.y / zz + "px");
    set("margin", "0");
    (document.getElementById("app") || document.body).appendChild(g);
    d.g = g;
    document.body.classList.add("tsr-drag-active");
    if (typeof hideArtPreview === "function") hideArtPreview();
    mark();
    return true;
  }
  function move(x, y) {
    d.g.style.setProperty("left", x / (d.zz || 1) + "px", "important");
    d.g.style.setProperty("top", y / (d.zz || 1) + "px", "important");
    const t = d.mode === "free" ? null : dropAt(x, y);
    if (t !== d.hover) {
      d.hover?.classList.remove("tsr-drop-hover");
      t?.classList.add("tsr-drop-hover");
      d.hover = t;
    }
    if (d.mode === "free") {
      const hand = document.querySelector("#app .hand")?.getBoundingClientRect();
      document.body.classList.toggle("tsr-drop-free", !!hand && y < hand.top - 10);
    }
  }
  function finish(x, y, cancelled) {
    const s = d;
    d = null;
    s.g?.remove();
    s.hover?.classList.remove("tsr-drop-hover");
    document.body.classList.remove("tsr-drag-active", "tsr-drop-free");
    if (!B) return;
    if (!cancelled) {
      if (s.mode === "free") {
        const hand = document.querySelector("#app .hand")?.getBoundingClientRect();
        if (hand && y < hand.top - 10) return play(s.i);
      } else {
        const t = dropAt(x, y);
        if (t) return t.click();
      }
    }
    // dropped somewhere that does nothing: put the card back
    if (s.mode === "unit" && tsDeployChoice === s.i) tsCancelDeployment();
    else if (s.mode === "target" && targeting?.i === s.i) cancelTarget();
    else renderBattle();
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !B || B.tsKeepMode || d) return;
      const hc = e.target.closest?.("#app .hand .hand-card");
      if (!hc || e.target.closest(".cycle")) return;
      const i = idxOf(hc);
      if (i < 0 || !B.hand[i]) return;
      d = { i, id: B.hand[i], x: e.clientX, y: e.clientY, el: hc, on: false, pid: e.pointerId };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) return;
        if (!start()) return;
      }
      e.preventDefault();
      move(e.clientX, e.clientY);
    },
    { capture: true, passive: false },
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) {
        d = null;
        return;
      }
      finish(e.clientX, e.clientY, false);
      eatClick = true;
      setTimeout(() => (eatClick = false), 0);
    },
    true,
  );
  document.addEventListener(
    "pointercancel",
    (e) => {
      if (d && e.pointerId === d.pid) d.on ? finish(0, 0, true) : (d = null);
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      if (!eatClick) return;
      eatClick = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  // images inside cards must not start the browser's own drag
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest?.("#app .hand")) e.preventDefault();
  });
  // keep the dragged card marked when the battle redraws mid-drag
  TS_RENDER.battle.step("drag-play", {
    after() {
    const r = undefined;
    if (d?.on) mark();
    return r;
  }
  });
})();
/* ── end ts-drag-play ── */

/* ── ts-trinket-art-v2: the trinkets' own pictures (replace the borrowed ones) ── */
(function () {
  if (typeof PORTRAIT_ART === "undefined") return;
  const ART = {
    t_garran_chain: "assets/8eb86239e1d9.webp",
    t_sereth_censer: "assets/003f8ef10d9e.webp",
    t_tr_bribe: "assets/4a7b7fd432e9.webp",
    t_tr_chest: "assets/328183b86f7d.webp",
    t_tr_collector: "assets/d5a2e5ce6f96.webp",
    t_tr_crown: "assets/1bd614380b67.webp",
    t_tr_flask: "assets/f9cb51233042.webp",
    t_tr_kettle: "assets/a806d4abc9ce.webp",
    t_tr_ledger: "assets/301864bb65d9.webp",
    t_tr_lens: "assets/33da8338f445.webp",
    t_tr_marshal: "assets/492c77f3704d.webp",
    t_tr_maw: "assets/5e525728ef42.webp",
    t_tr_pack: "assets/382c028c24ec.webp",
    t_tr_rotgut: "assets/8a8ecfb442b6.webp",
    t_tr_sack: "assets/bdafc73fdc41.webp",
    t_tr_veil: "assets/9a0c66fb47eb.webp",
    t_tr_warhorn: "assets/7267a4c59ec2.webp",
    t_tr_whiteflag: "assets/485b396b33f3.webp",
    t_ts_missing_pages: "assets/22492936e8de.webp",
    t_veska_bell: "assets/9c024dc64df1.webp"
  };
  Object.assign(PORTRAIT_ART, ART);
})();
/* ── end ts-trinket-art-v2 ── */

/* ── ts-drag-attack: drag from a ready unit to an enemy to attack ── */
(function () {
  let d = null, eatClick = false;
  const NS = "http://www.w3.org/2000/svg";
  const targetAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.closest(".hand, #modal, .allied-formation")) return null;
      const t = el.closest("[onclick]");
      if (t && /^enemyTarget\(/.test(t.getAttribute("onclick"))) return t;
    }
    return null;
  };
  function arrow() {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "tsr-attack-arrow");
    svg.innerHTML = '<defs><marker id="tsr-arrowhead" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#e7c873"/></marker></defs><line marker-end="url(#tsr-arrowhead)"/>';
    (document.getElementById("app") || document.body).appendChild(svg);
    return svg;
  }
  function start() {
    const u = B.allies[d.i];
    if (!u || !u.ready || targeting || tsDeployChoice != null) {
      if (u && !u.ready && !targeting) toast("This unit can attack next turn.");
      d = null;
      return false;
    }
    d.on = true;
    attack = d.i;
    renderBattle();
    d.svg = arrow();
    document.body.classList.add("tsr-drag-active");
    if (typeof hideArtPreview === "function") hideArtPreview();
    return true;
  }
  function move(x, y) {
    const l = d.svg.querySelector("line");
    // the arrow lives in #app, which may be zoomed (55-ui-scale.js)
    const zz = window.tsZoomOf?.(document.getElementById("app")) || 1;
    l.setAttribute("x1", d.ox / zz);
    l.setAttribute("y1", d.oy / zz);
    l.setAttribute("x2", x / zz);
    l.setAttribute("y2", y / zz);
    const t = targetAt(x, y);
    if (t !== d.hover) {
      d.hover?.classList.remove("tsr-drop-hover");
      t?.classList.add("tsr-drop-hover");
      d.hover = t;
    }
    d.svg.classList.toggle("on-target", !!t);
  }
  function finish(x, y, cancelled) {
    const s = d;
    d = null;
    s.svg?.remove();
    s.hover?.classList.remove("tsr-drop-hover");
    document.body.classList.remove("tsr-drag-active");
    if (!B) return;
    const t = cancelled ? null : targetAt(x, y);
    if (t && attack === s.i) return t.click();
    if (attack === s.i) {
      attack = null;
      renderBattle();
    }
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !B || B.tsKeepMode || d) return;
      const btn = e.target.closest?.('#app .allied-formation [onclick^="allyTarget("]');
      if (!btn || e.target.closest(".withdraw")) return;
      const i = +/allyTarget\((\d+)\)/.exec(btn.getAttribute("onclick"))[1];
      if (!B.allies[i]) return;
      const r = btn.getBoundingClientRect();
      d = { i, x: e.clientX, y: e.clientY, ox: r.left + r.width / 2, oy: r.top + r.height / 2, on: false, pid: e.pointerId };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) return;
        if (!start()) return;
      }
      e.preventDefault();
      move(e.clientX, e.clientY);
    },
    { capture: true, passive: false },
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!d || e.pointerId !== d.pid) return;
      if (!d.on) return void (d = null);
      finish(e.clientX, e.clientY, false);
      eatClick = true;
      setTimeout(() => (eatClick = false), 0);
    },
    true,
  );
  document.addEventListener(
    "pointercancel",
    (e) => {
      if (d && e.pointerId === d.pid) d.on ? finish(0, 0, true) : (d = null);
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      if (!eatClick) return;
      eatClick = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest?.("#app .allied-formation")) e.preventDefault();
  });
})();
/* ── end ts-drag-attack ── */
