/* ── ts-ending: the final choice as paintings that open up ──
   The old final choice (01-core finalChoice plus the buttons that 16-story,
   20-ring-the-bells and 28-iron add on final:choice) stays in the page, hidden.
   This file reads its buttons and shows each ending as a tall painting: the one
   under the mouse opens, the rest stay narrow strips. "Choose this ending" clicks
   the original button, so every ending keeps its own handler.

   Later endings (the origin roads) can add themselves through
   window.tsEndingRoads.push(() => ({ key, title, line, art, locked, kicker, note, choose })),
   returning null when the road shouldn't show. */
(function () {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const KNOWN = {
    bells: { title: "Ring the bells.", line: "Wake the dead, and never stop ringing.", name: "Ring the Bells", art: "assets/6f6d363b2602.webp", pos: "center", tone: "#e0b862" },
    expose: { title: "Expose the contract.", line: "Carry the evidence to Faraday.", name: "The Truth Told", art: "assets/70c2ab591396.webp", pos: "center", tone: "#e6dac2" },
    sell: { title: "Demand payment.", line: "Sell your silence.", name: "Silence Bought", art: "assets/a2326da0881a.webp", pos: "38% center", tone: "#cdbd9c" },
    helion: { title: "Take Helion's bargain.", line: "Kill the Saint with him, and serve Draghul.", name: "Helion's Bargain", art: "assets/ae674cbc57ab.webp", pos: "45% center", tone: "#e0a040" },
    iron: { title: "Claim the iron.", line: "Make Helion kneel, and take Draghul's throne yourself.", name: "Draghul's Own", art: "assets/6260ce305a3b.webp", pos: "18% center", tone: "#e8705f" },
  };
  const ORDER = ["bells", "expose", "sell", "helion", "iron"];
  window.tsEndingRoads = window.tsEndingRoads || [];

  // how often each ending has been reached: the records, or the run history when records are off
  const seenCount = (k) => {
    const rec = window.tsRecords?.()?.endings?.[k] || 0;
    const hist = (M?.history || []).filter((h) => h?.win && h.ending === k).length;
    return Math.max(rec, hist);
  };
  const keyOf = (b) => {
    const oc = b.getAttribute("onclick") || "";
    if (/tsRingTheBells/.test(oc)) return "bells";
    const m = oc.match(/finishRun\(\s*true\s*,\s*['"](\w+)['"]/);
    return m ? m[1] : null;
  };
  // a button the game adds that this file doesn't know: split "Title. The rest." in two
  const split = (t) => { const i = t.indexOf(". "); return i > 0 ? [t.slice(0, i + 1), t.slice(i + 2)] : [t, ""]; };

  let open = null, src = null, obs = null;

  function roads() {
    const box = src?.querySelector(".actions");
    if (!box) return [];
    const list = [];
    for (const b of box.querySelectorAll("button")) {
      const k = keyOf(b) || "x" + list.length;
      const K = KNOWN[k];
      const [t, l] = K ? [K.title, K.line] : split(b.textContent.trim());
      list.push({ key: k, title: t, line: l, name: K?.name || "", art: K?.art || "assets/75eb0a304870.webp", pos: K?.pos, tone: K?.tone || "#e6dac2", seen: K ? seenCount(k) : 0, choose: () => b.click() });
    }
    list.sort((a, b) => (ORDER.indexOf(a.key) + 1 || 99) - (ORDER.indexOf(b.key) + 1 || 99));
    // the bells, while Sef is missing: shown, but closed
    const hint = box.querySelector(".tsb-bells-hint");
    if (hint && !list.some((r) => r.key === "bells"))
      list.push({ key: "bells", locked: true, title: KNOWN.bells.title, line: hint.textContent.trim(), art: KNOWN.bells.art, kicker: "Locked · the bells need someone who can hear the dead", tag: "Ring the bells" });
    for (const f of window.tsEndingRoads) {
      try { const r = f(); if (r && r.key) list.push(Object.assign({ art: "assets/75eb0a304870.webp", tone: "#e6dac2" }, r)); } catch (e) { console.error(e); }
    }
    return list;
  }

  function stripHTML(r, i, n) {
    const num = r.locked ? "" : ROMAN[n] || "";
    const tag = r.tag || r.title.replace(/\.$/, "");
    const kicker = r.kicker || (num ? num + " · " : "") + (r.seen ? `${r.name} · seen ${r.seen}×` : "An ending you haven't seen");
    return `<div class="tsen-strip${r.locked ? " locked" : ""}${r.seen || r.locked ? "" : " new"}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(r.title)}">
<img class="tsen-art" src="${esc(r.art)}" alt="" style="object-position:${esc(r.pos || "center")}"><div class="tsen-shade"></div>
<div class="tsen-tag">${r.locked ? `<span class="tsen-num">✦</span>` : `<span class="tsen-num">${num}</span>`}<span class="tsen-vt">${esc(tag)}</span></div>
<div class="tsen-more"><span class="tsen-k" style="${r.locked ? "" : `color:${esc(r.tone)}`}">${esc(kicker)}</span>
<h2>${esc(r.title)}</h2><p>${esc(r.line)}</p>${r.note ? `<small>${esc(r.note)}</small>` : ""}
${r.locked ? "" : `<button class="tsen-go cxt-b" data-go="${i}">Choose this ending →</button>`}</div></div>`;
  }

  function draw() {
    const app = document.getElementById("app");
    if (!src || !app || !app.contains(src) || screen !== "final") return;
    const list = roads();
    if (!list.length) { src.classList.remove("tsen-src"); app.querySelector(".tsen")?.remove(); return; }
    const pick = list.findIndex((r) => r.key === open && !r.locked);
    let at = pick >= 0 ? pick : list.findIndex((r) => r.key === "bells" && !r.locked);
    if (at < 0) at = list.findIndex((r) => !r.locked && !r.seen);
    if (at < 0) at = list.findIndex((r) => !r.locked);
    open = list[at]?.key ?? null;
    const h = src.querySelector("h1")?.innerHTML || "", sm = src.querySelector("small")?.innerHTML || "", p = src.querySelector("article > p")?.innerHTML || "";
    const all = new Set([...Object.keys(KNOWN), ...list.map((r) => r.key)]);
    const found = [...all].filter((k) => seenCount(k) > 0).length;
    let n = 0;
    const strips = list.map((r, i) => stripHTML(r, i, r.locked ? n : n++)).join("");
    let sec = app.querySelector(":scope > .tsen");
    if (!sec) { sec = document.createElement("section"); sec.className = "tsen"; src.after(sec); }
    sec.innerHTML = `<div class="tsen-head"><span class="tsen-k">${sm}</span><h1>${h}</h1><p>${p}</p></div>
<div class="tsen-strips">${strips}</div>
<div class="tsen-foot">Move along the paintings to look down each road · endings found ${found} of ${all.size}</div>`;
    const els = [...sec.querySelectorAll(".tsen-strip")];
    const show = (el) => { els.forEach((e) => e.classList.toggle("open", e === el)); open = list[+el.dataset.i]?.key ?? open; };
    if (els[at]) els[at].classList.add("open");
    els.forEach((el) => {
      el.addEventListener("mouseenter", () => show(el));
      el.addEventListener("focus", () => show(el));
      el.addEventListener("click", (ev) => { if (!ev.target.closest(".tsen-go")) show(el); });
      el.addEventListener("keydown", (ev) => { if ((ev.key === "Enter" || ev.key === " ") && !ev.target.closest(".tsen-go")) { ev.preventDefault(); const r = list[+el.dataset.i]; if (el.classList.contains("open") && !r.locked) r.choose?.(); else show(el); } });
    });
    sec.querySelectorAll(".tsen-go").forEach((b) => b.addEventListener("click", (ev) => { ev.stopPropagation(); list[+b.dataset.go]?.choose?.(); }));
    src.classList.add("tsen-src");
  }

  const prior = window.finalChoice;
  window.finalChoice = finalChoice = function () {
    open = null;
    const r = prior.apply(this, arguments);
    obs?.disconnect();
    src = screen === "final" ? document.querySelector("#app > .journey-stop") : null;
    if (src) {
      draw();
      // Iron and others add their buttons a moment later: redraw when they do
      const box = src.querySelector(".actions");
      if (box) { obs = new MutationObserver(() => draw()); obs.observe(box, { childList: true }); }
    }
    return r;
  };
})();
/* ── end ts-ending ── */
