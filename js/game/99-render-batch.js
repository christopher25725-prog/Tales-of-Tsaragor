/* Tales of Tsaragor — js/game/99-render-batch.js
   One redraw per action (2026-12-21). Part 99, loads before 55-ui-scale.js.

   Many features wrap the same game actions, and each wrapper ends with renderBattle().
   So starting a turn redrew the whole battle screen 7 times in a row (about 100 ms, a
   visible hitch), playing a card twice, deploying a unit three times. Only the last
   redraw is ever seen.

   While one of these actions runs, renderBattle() now only notes that a redraw is due;
   when the outermost action returns, the battle screen is drawn once. Timers that run
   later (the enemy turn, animations) draw as before. Nothing changes if the battle has
   ended in the meantime (B gone or another screen up). The "battle:rendered" event still fires
   for every redraw asked for, so rules that check the board after each change work as before.

   window.tsRenderBatch.stats() shows how many redraws were saved;
   window.tsRenderBatch.off() switches the batching off, .morph(false) the morphing (below). */
(function () {
  let depth = 0, pending = false, saved = 0, drawn = 0, enabled = true;
  const real = window.renderBattle;
  if (typeof real !== "function") return;

  const onBattle = () => typeof B !== "undefined" && B && (typeof screen === "undefined" || screen === "battle") && document.querySelector("#app section.battle");

  /* ── morph instead of rebuild (2026-12-21) ──
     Every redraw used to replace the whole battle screen, so the browser restyled and laid out
     ~450 fresh elements each time. Now the redraw is built in a hidden copy of #app (put in front
     of the real one, so every "#app …" lookup in the drawing code finds the copy), and the real
     screen is then changed only where the copy differs (idiomorph). Unchanged cards keep their
     styles, pictures and hover state.
     Effects that change an element a moment after the redraw (a glyph that fades, a class taken
     off after an animation) still did so on the copy's element; those later changes are passed
     on to the real element for a few seconds. */
  let morphOn = typeof Idiomorph !== "undefined", building = false, temp = null, live = null, morphs = 0, morphMs = 0;
  let mirrorObs = null, mirrorTimer = 0;
  const relic = window.relicRender;
  if (typeof relic === "function") {
    window.relicRender = relicRender = function () {
      if (building && morphOn && !temp) {
        const app = document.getElementById("app");
        if (app && app.querySelector(":scope > section.battle")) {
          live = app;
          temp = document.createElement("main");
          temp.id = "app";
          temp.style.display = "none";
          temp.setAttribute("aria-hidden", "true");
          app.parentNode.insertBefore(temp, app);
        }
      }
      return relic.apply(this, arguments);
    };
  }
  // While a redraw is being built, the old screen is still in the page. Lookups that would find
  // it ("is the hand rule already there?") must not, or the new screen would come out without it.
  const D = Document.prototype, E = Element.prototype;
  const dqs = D.querySelector, dqsa = D.querySelectorAll, eqs = E.querySelector, eqsa = E.querySelectorAll;
  const outside = (n) => !live || !live.contains(n);
  const asList = (arr) => { arr.item = (i) => arr[i] ?? null; return arr; };
  const hides = (self) => building && temp && live && (self === document || (self !== live && self.contains && self.contains(live)));
  D.querySelector = function (sel) {
    if (!hides(this)) return dqs.call(this, sel);
    for (const n of dqsa.call(this, sel)) if (outside(n)) return n;
    return null;
  };
  D.querySelectorAll = function (sel) {
    if (!hides(this)) return dqsa.call(this, sel);
    return asList([...dqsa.call(this, sel)].filter(outside));
  };
  E.querySelector = function (sel) {
    if (!hides(this)) return eqs.call(this, sel);
    for (const n of eqsa.call(this, sel)) if (outside(n)) return n;
    return null;
  };
  E.querySelectorAll = function (sel) {
    if (!hides(this)) return eqsa.call(this, sel);
    return asList([...eqsa.call(this, sel)].filter(outside));
  };
  function stopMirror() {
    if (mirrorObs) mirrorObs.disconnect();
    mirrorObs = null;
    clearTimeout(mirrorTimer);
  }
  function mirror(root, pair) {
    stopMirror();
    mirrorObs = new MutationObserver((list) => {
      for (const m of list) {
        const L = pair.get(m.target);
        if (!L || !L.isConnected) continue;
        if (m.type === "attributes") {
          const n = m.attributeName;
          if (n === "class") {
            const was = new Set((m.oldValue || "").split(/\s+/).filter(Boolean)), now = new Set(m.target.classList);
            for (const c of was) if (!now.has(c)) L.classList.remove(c);
            for (const c of now) if (!was.has(c)) L.classList.add(c);
          } else if (m.target.hasAttribute(n)) L.setAttribute(n, m.target.getAttribute(n));
          else L.removeAttribute(n);
        } else if (m.type === "childList") {
          for (const a of m.addedNodes) L.appendChild(a);
        }
      }
    });
    mirrorObs.observe(root, { subtree: true, attributes: true, attributeOldValue: true, childList: true });
    mirrorTimer = setTimeout(stopMirror, 3000);
  }
  // the morph copies attributes, not click handlers set from code (el.onclick = …): bring those over
  // too, and drop the ones the new screen no longer has (2026-12-30)
  const HANDLERS = ["onclick", "onkeydown", "onchange", "oninput", "onmouseenter", "onmouseleave"];
  function handlers(oldNode, newNode) {
    if (oldNode === newNode) return;
    for (const h of HANDLERS) if (!newNode.hasAttribute(h) && oldNode[h] !== newNode[h]) oldNode[h] = newNode[h];
  }
  window.tsRenderHidden = (el) => !!(temp && el && temp.contains(el));
  function finish() {
    // let the layout helpers that normally decorate the screen after a redraw do it on the copy
    for (const f of window.tsPostRender || []) { try { f(); } catch (e) { console.warn("[render-morph] post-render", e); } }
    const t = temp, app = live;
    temp = live = null;
    t.remove();
    if (!app || !app.isConnected) return;
    const started = performance.now();
    const frag = document.createDocumentFragment();
    while (t.firstChild) frag.appendChild(t.firstChild);
    const pair = new WeakMap();
    try {
      Idiomorph.morph(app, frag, { morphStyle: "innerHTML", callbacks: { afterNodeMorphed: (oldNode, newNode) => { if (newNode && newNode.nodeType === 1) { pair.set(newNode, oldNode); handlers(oldNode, newNode); } } } });
      mirror(frag, pair);
    } catch (e) {
      // something the morph can't handle: draw the old way from now on
      console.warn("[render-morph] falling back to full redraws", e);
      morphOn = false;
      stopMirror();
      real();
    }
    morphs++;
    morphMs += performance.now() - started;
  }
  function draw(args, self) {
    building = true;
    try { return real.apply(self, args); }
    finally {
      if (temp) finish();
      building = false;
    }
  }

  function batched() {
    if (enabled && depth > 0) {
      if (pending) saved++;
      pending = true;
      // the game rules that listen for a redraw (Draghul, the Watch's Warrant, pacts, records…)
      // still hear about every one, at the same moment as before; only the drawing waits
      if (typeof B !== "undefined" && B && window.TS_EVENTS) TS_EVENTS.emit("battle:rendered");
      return;
    }
    drawn++;
    return draw(arguments, this);
  }
  window.renderBattle = renderBattle = batched;

  function flush() {
    if (!pending) return;
    pending = false;
    if (onBattle()) { drawn++; draw([], null); }
  }

  // wrap an action so that the redraws inside it collapse into one at the end
  function batch(name) {
    const inner = window[name];
    if (typeof inner !== "function" || inner.tsBatched) return;
    const wrapped = function () {
      depth++;
      try { return inner.apply(this, arguments); }
      finally {
        depth--;
        if (depth === 0) flush();
      }
    };
    wrapped.tsBatched = true;
    window[name] = wrapped;
    // classic scripts declare these as global functions; rebind the global name too
    try { (0, eval)(name + " = window." + name); } catch (e) {}
  }

  const ACTIONS = ["newTurn", "play", "endTurn", "allyTarget", "enemyTarget", "tsSelectDeployment", "resolveSpell", "useCaptainAbility", "relicCycle", "attack"];
  // wrap last, after every feature has added its own wrappers (some do so on load)
  function install() { ACTIONS.forEach(batch); }
  if (document.readyState === "complete") setTimeout(install, 0);
  else window.addEventListener("load", () => setTimeout(install, 0), { once: true });

  window.tsRenderBatch = {
    stats: () => ({ drawn, saved, morphs, morphAvgMs: morphs ? +(morphMs / morphs).toFixed(2) : 0, morphOn }),
    morph: (on) => { morphOn = !!on && typeof Idiomorph !== "undefined"; },
    stale: () => enabled && depth > 0 && pending,
    off: () => { enabled = false; },
    on: () => { enabled = true; },
  };
})();
/* ── end ts-render-batch ── */
