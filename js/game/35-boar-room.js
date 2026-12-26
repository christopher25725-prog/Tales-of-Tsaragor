/* Tales of Tsaragor — js/game/35-boar-room.js: the Horned Boar as a room.
   The hub is drawn as the tavern painting itself: the noticeboard, the Keeper's tab, the
   trophy wall and the back room are pins on the places in the painting, the people sit where
   they sit, and the way out (Wren's contract) is a bar along the bottom. Every earlier layer
   still builds its card as before; this one reads those cards and lays the room over them,
   so their buttons and text stay the single source. On a phone the painting is a banner and
   the places become a list. Later rooms (upstairs, the back room) can be screens of their own. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ART = "assets/9ca6556be592.webp", AW = 1672, AH = 941;

  // where things are in the painting, in percent of its width and height
  const PLACES = [
    { sel: ".tsb-board", key: "board", x: 27, y: 47, icon: "✎", where: "By the door" },
    { sel: ".tsb-trophies", key: "trophies", x: 66, y: 34, icon: "♜", where: "By the hearth" },
    { sel: ".tsb-tab", key: "tab", x: 80, y: 49, icon: "❧", where: "At the bar" },
    { sel: ".tsb-back", key: "back", x: 93, y: 31, icon: "✠", where: "Behind the bar" },
  ];
  const SEATS = { keeper: [86, 39], reiner: [72, 58], stravos: [51, 47] };
  const SPARE = [[43, 55], [57, 65], [33, 64], [45, 71], [24, 71], [62, 74]];
  const WREN = [13, 55];

  const firstLine = (t, n = 52) => {
    const s = String(t || "").trim().split(/(?<=[.!?])\s/)[0];
    return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
  };
  const text = (el, sel) => el?.querySelector(sel)?.textContent?.trim() || "";
  // a clone of the original button, so its own onclick keeps working
  const proxy = (from, cls, html, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.innerHTML = html;
    if (label) b.setAttribute("aria-label", label);
    b.onclick = (e) => { e.stopPropagation(); from?.click(); };
    return b;
  };

  function build() {
    const sec = document.querySelector("#app section.tsb-boar");
    if (!sec || sec.querySelector(".tsbr-stage")) return;
    sec.classList.add("tsbr");
    const stage = document.createElement("div");
    stage.className = "tsbr-stage";
    stage.innerHTML = `<img class="tsbr-art" src="${ART}" alt="">`;
    const pin = (node, x, y) => {
      node.style.setProperty("--x", x);
      node.style.setProperty("--y", y);
      if (x > 62) node.classList.add("tsbr-left");
      stage.appendChild(node);
    };

    // the places
    const list = [];
    for (const p of PLACES) {
      const card = sec.querySelector(".tsb-grid " + p.sel);
      const go = card?.querySelector(":scope > button");
      if (!go) continue;
      const name = text(card, "h3"), full = text(card, ":scope > p");
      const sub = p.key === "board" ? (/rumour:/.test(full) ? "You're following a rumour" : "Patrons and rumours from the road") : firstLine(full);
      const inner = `<span class="tsbr-dot">${p.icon}</span><span class="tsbr-label"><b>${esc(name)}</b><i>${esc(sub)}</i></span>`;
      pin(proxy(go, `tsbr-pin tsbr-place tsbr-${p.key}`, inner, `${name}: ${sub}`), p.x, p.y);
      list.push(proxy(go, `tsbr-go tsbr-${p.key}`, `<span>${p.icon}</span><b>${esc(name)}</b><i>${esc(p.where)}</i>`, name));
    }

    // the people at the tables
    const seats = [...sec.querySelectorAll(".tsb-grid .tsb-seat")];
    let spare = 0;
    const people = [];
    for (const s of seats) {
      const who = (s.getAttribute("onclick") || "").match(/tsBoarTalk\('([^']+)'\)/)?.[1] || "";
      const at = SEATS[who] || SPARE[spare++];
      const face = s.querySelector(".tsb-face")?.outerHTML || "";
      const name = text(s, "b"), doing = text(s, "i");
      if (at) pin(proxy(s, "tsbr-pin tsbr-person", `${face}<span class="tsbr-name">${esc(name)}</span>`, `${name}, ${doing}`), at[0], at[1]);
      people.push(proxy(s, "tsbr-who", `${face}<span>${esc(name)}</span>`, `${name}, ${doing}`));
    }

    // Wren at the corner table
    const wren = sec.querySelector(".tsb-grid .tsb-wren");
    const talk = [...(wren?.querySelectorAll(".actions button") || [])].find((b) => /tsBoarTalk\('wren'\)/.test(b.getAttribute("onclick") || ""));
    const sign = wren?.querySelector(".actions .primary");
    if (wren) {
      const face = wren.querySelector(".tsb-face")?.outerHTML || "";
      pin(talk
        ? proxy(talk, "tsbr-pin tsbr-person tsbr-wren", `${face}<span class="tsbr-name">Factor Wren</span>`, "Talk to Factor Wren")
        : proxy(sign, "tsbr-pin tsbr-place tsbr-letter", `<span class="tsbr-dot">✉</span><span class="tsbr-label"><b>A contract</b><i>Left on the corner table</i></span>`, "The contract on the corner table"),
      WREN[0], WREN[1]);
    }

    // the heading: the Keeper's story (or the welcome) under the name, and the places as a list
    const head = sec.querySelector(".tsb-head");
    const story = text(sec, ".tsb-grid .tsb-story p");
    const top = document.createElement("div");
    top.className = "tsbr-top";
    top.innerHTML =
      `<small>${esc(text(head, "small"))}</small><h1>${esc(text(head, "h1"))}</h1>` +
      `<p class="tsbr-story" title="Click to read it all">${esc(story || text(head, "p"))}</p>` +
      `<nav class="tsbr-list" aria-label="Around the room"></nav>`;
    const storyP = top.querySelector(".tsbr-story");
    storyP.onclick = () => storyP.classList.toggle("tsbr-open");
    list.forEach((b) => top.querySelector(".tsbr-list").appendChild(b));
    if (people.length) {
      const row = document.createElement("div");
      row.className = "tsbr-people";
      people.forEach((b) => row.appendChild(b));
      top.appendChild(row);
    }

    // the dock: what the company knows, the guests, and the way out
    const dock = document.createElement("div");
    dock.className = "tsbr-dock";
    const chap = sec.querySelector(".tsb-grid .tsb-chapter");
    if (chap) {
      const d = document.createElement("div");
      d.className = "tsbr-box tsbr-chapter";
      d.innerHTML = `<small>${esc(text(chap, "small"))}</small><b>${esc(text(chap, "h3"))}</b><p>${esc(text(chap, "p"))}</p>`;
      const more = chap.querySelector("button");
      if (more) d.appendChild(proxy(more, "tsbr-link", "Everything so far →"));
      dock.appendChild(d);
    }
    const guests = [...sec.querySelectorAll(".tsb-grid .tsh-guest")];
    if (guests.length) {
      const d = document.createElement("div");
      d.className = "tsbr-box tsbr-guests";
      d.innerHTML = `<small>GUESTS BY THE FIRE</small><div></div>`;
      for (const g of guests) {
        const name = g.getAttribute("title") || text(g, "span");
        const img = g.querySelector("img")?.getAttribute("src");
        const b = proxy(g, "tsbr-guest", img ? `<img src="${esc(img)}" alt="">` : `<span>${esc(name.slice(0, 1))}</span>`, name);
        b.title = name;
        d.lastChild.appendChild(b);
      }
      dock.appendChild(d);
    }
    if (wren) {
      const d = document.createElement("div");
      d.className = "tsbr-box tsbr-out";
      d.innerHTML = `${wren.querySelector(".tsb-face")?.outerHTML || ""}<div><small>${esc(text(wren, "small"))}</small><p>${esc(text(wren, ".tsb-wrenrow p"))}</p></div>`;
      const acts = document.createElement("div");
      acts.className = "tsbr-acts";
      if (sign) acts.appendChild(proxy(sign, "primary tsbr-sign", "Take the road →", "Take the contract"));
      const leave = [...wren.querySelectorAll(".actions button")].find((b) => /menu\(\)/.test(b.getAttribute("onclick") || ""));
      if (leave) acts.appendChild(proxy(leave, "tsbr-leave", "Leave"));
      d.appendChild(acts);
      dock.appendChild(d);
    }

    sec.prepend(stage);
    sec.append(top, dock);
    layout();
  }

  // the painting covers the room the way a background would, and the pins move with it
  function layout() {
    const sec = document.querySelector("#app section.tsbr");
    const stage = sec?.querySelector(".tsbr-stage");
    if (!stage) return;
    const r = sec.getBoundingClientRect();
    sec.style.setProperty("--tsbr-top", Math.max(0, r.top + window.scrollY) / (window.tsZoomOf?.(sec) || 1) + "px");
    if (window.matchMedia("(max-width: 900px)").matches) {
      stage.removeAttribute("style");
      return;
    }
    const w = sec.clientWidth, h = sec.clientHeight;
    const k = Math.max(w / AW, h / AH), sw = AW * k, sh = AH * k;
    const left = (w - sw) / 2, top = (h - sh) * 0.3;
    Object.assign(stage.style, { width: sw + "px", height: sh + "px", left: left + "px", top: top + "px" });
    // a pin whose spot is cropped off the edge stays just inside the room
    for (const p of stage.querySelectorAll(".tsbr-pin")) {
      const x = left + (sw * p.style.getPropertyValue("--x")) / 100;
      const clamped = Math.min(Math.max(x, 40), w - 40);
      p.style.setProperty("--dx", clamped - x + "px");
    }
  }
  window.addEventListener("resize", layout);
  window.addEventListener("tsz:change", layout); // again once the interface has its new size (55-ui-scale)
  window.tsBoarRoomLayout = layout;

  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    try { build(); } catch (e) { console.error("Boar room:", e); }
    return r;
  };
})();
/* ── end ts-boar-room ── */
