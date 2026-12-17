/* Tales of Tsaragor — js/game/58-map-panorama.js: the act as a panorama.
   On a wide screen the road map runs left to right across the whole window, and a bar at the
   bottom holds the choice in front of you: the stop you're looking at (with March), the roads
   of the coming stretch or the road you're on, and the contract. Crossroads are one marker
   (three lines in, three out) instead of nine crossing lines, the path you walked is gold,
   and the stops you can reach glow. The earlier layers still draw the map; this one moves
   their stops into place and draws the roads again. A narrow window keeps the tall map. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ART = ["assets/2406e40da2a0.webp", "assets/1a7e804da608.webp", "assets/75eb0a304870.webp"];
  const wide = () => window.matchMedia("(min-width: 1100px)").matches;
  const SVG = "http://www.w3.org/2000/svg";
  const btnOf = (sec, id) => sec.querySelector(`.campaign-parchment .campaign-node[onclick*="travel('${id}')"]`);
  const traitName = (n) => (window.tsRoadTraits || {})[n.trait]?.name || "";
  const traitText = (n) => (window.tsRoadTraits || {})[n.trait]?.text || "";
  // a crossroads comes before a row whose every stop can be reached from every road
  const crossBefore = (route, r) => r > 0 && route[r].length > 1 && route[r - 1].length > 1 && route[r].every((n) => (n.from || []).length >= route[r - 1].length);

  function place(sec) {
    const route = R.route, parch = sec.querySelector(".campaign-parchment");
    let c = 0;
    const col = [], cross = {};
    route.forEach((row, r) => {
      if (crossBefore(route, r)) cross[r] = c++;
      col[r] = c++;
    });
    const C = c, L = 5, RR = 5;
    const X = (k) => L + (k / Math.max(1, C - 1)) * (100 - L - RR);
    const Y = (n, row) => (row.length === 1 ? 50 : [21, 50, 79][n.lane] ?? 50);
    const pt = {};
    route.forEach((row, r) => row.forEach((n) => {
      pt[n.id] = [X(col[r]), Y(n, row)];
      const b = btnOf(sec, n.id);
      if (b) { b.style.setProperty("--nx", pt[n.id][0] + "%"); b.style.setProperty("--ny", pt[n.id][1] + "%"); }
    }));
    // the roads, drawn again
    let svg = parch.querySelector("svg.tsmp-roads-svg");
    if (!svg) {
      svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("class", "tsmp-roads-svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      parch.insertBefore(svg, parch.firstChild);
    }
    const open = (n) => btnOf(sec, n.id)?.classList.contains("available");
    const lines = [];
    const line = (a, b, cls) => lines.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${cls}"></line>`);
    const kind = (a, b) => (a.done && b.done ? "taken" : a.done && open(b) ? "open" : b.fog && !b.done ? "fog" : "future");
    parch.querySelectorAll(".tsmp-x, .tsmp-road").forEach((e) => e.remove());
    route.forEach((row, r) => {
      if (!r) return;
      const prev = route[r - 1];
      if (cross[r] != null) {
        const xp = [X(cross[r]), 50];
        const walked = prev.some((a) => a.done) && row.some((b) => b.done);
        const here = prev.some((a) => a.done) && !row.some((b) => b.done);
        prev.forEach((a) => line(pt[a.id], xp, a.done ? (walked || here ? "taken" : "future") : "future"));
        row.forEach((b) => line(xp, pt[b.id], kind({ done: prev.some((a) => a.done) }, b)));
        parch.insertAdjacentHTML("beforeend", `<span class="tsmp-x${walked ? " done" : ""}${here ? " here" : ""}" style="--nx:${xp[0]}%;--ny:50%" title="Crossroads: pick one of three roads"></span>`);
        // the road names, at the start of each road
        row.forEach((n) => {
          if (!n.roadName) return;
          const t = traitName(n);
          parch.insertAdjacentHTML("beforeend", `<span class="tsmp-road${n.fog && !n.done ? " fog" : ""}" style="--nx:${pt[n.id][0]}%;--ny:${pt[n.id][1]}%" title="${esc(t ? t + ": " + traitText(n) : "")}">${esc(n.roadName)}${t ? `<i>${esc(t)}</i>` : ""}</span>`);
        });
        return;
      }
      row.forEach((b) => (b.from || []).forEach((l) => {
        const a = prev.find((n) => n.lane === l) || (prev.length === 1 ? prev[0] : null);
        if (a) line(pt[a.id], pt[b.id], kind(a, b));
      }));
    });
    svg.innerHTML = lines.join("");
    parch.style.setProperty("--tsmp-art", `url("${new URL(ART[R.act] || ART[0], location.href).href}")`);
  }

  /* the bar under the map */
  const glyph = (sec, n) => (n.fog && !n.done ? "?" : btnOf(sec, n.id)?.querySelector(".campaign-marker")?.textContent || "?");
  function stretchOf(route, r) {
    // the rows from r up to the next crossroads (or the finale)
    const out = [];
    for (let k = r; k < route.length && route[k].length > 1; k++) {
      if (k > r && crossBefore(route, k)) break;
      out.push(k);
    }
    return out;
  }
  function roadsHTML(sec) {
    const route = R.route;
    const avail = route.flat().filter((n) => btnOf(sec, n.id)?.classList.contains("available"));
    if (!avail.length) return `<small>The road</small><p class="tsmp-note">Nowhere to march from here.</p>`;
    const r = avail[0].row;
    const stops = (n, rows) => rows.map((k) => route[k].find((x) => x.lane === n.lane)).filter(Boolean)
      .map((x) => `<span class="tsmp-g${x.done ? " done" : ""}">${esc(glyph(sec, x))}</span>`).join("");
    const roadBtn = (n, rows, go) =>
      `<button type="button" class="tsmp-pick${go ? "" : " info"}" ${go ? `data-go="${esc(n.id)}"` : "disabled"}>` +
      `<b>${esc(n.roadName || "")}</b>${traitName(n) ? `<i title="${esc(traitText(n))}">${esc(traitName(n))}</i>` : ""}<span class="tsmp-gs">${stops(n, rows)}</span></button>`;
    if (route[r].length === 1) return `<small>The finale</small><p class="tsmp-note">Every road ends here. Beat it to open the road to the next act.</p>`;
    if (r === 0) {
      const first = route.findIndex((row, k) => crossBefore(route, k));
      const rows = first > 0 ? stretchOf(route, first) : [];
      return `<small>Start with a fight · then the crossroads opens three roads</small><div class="tsmp-picks">${first > 0 ? route[first].map((n) => roadBtn(n, rows, false)).join("") : ""}</div>`;
    }
    if (crossBefore(route, r)) {
      const rows = stretchOf(route, r);
      return `<small>Crossroads · pick a road for the next stretch</small><div class="tsmp-picks">${route[r].map((n) => roadBtn(n, rows, avail.includes(n))).join("")}</div>`;
    }
    // on the road: where it goes, and any side path
    const here = route[r - 1].find((n) => n.done) || avail[0];
    let start = r;
    while (start > 0 && !crossBefore(route, start)) start--;
    const rows = stretchOf(route, start);
    const mine = avail.find((n) => n.lane === here.lane);
    const side = avail.filter((n) => n.lane !== here.lane);
    return `<small>On ${esc(here.roadName || "the road")}${traitName(here) ? ` · ${esc(traitName(here))}` : ""}</small>` +
      `<div class="tsmp-picks">${mine ? roadBtn(mine, rows, true) : ""}${side.map((n) => `<button type="button" class="tsmp-pick side" data-go="${esc(n.id)}"><b>Side path</b><i>to ${esc(n.roadName || "another road")}</i><span class="tsmp-gs">${stops(n, rows.filter((k) => k >= n.row))}</span></button>`).join("")}</div>`;
  }
  function extras(sec) {
    // the elite rites and bonds the old sidebar lists, behind a button
    const side = sec.querySelector(".campaign-sidebar");
    const panels = side ? [...side.querySelectorAll(".tsr-panel")] : [];
    const btn = sec.querySelector(".tsmp-rites");
    if (!btn) return;
    btn.hidden = !panels.length;
    btn.textContent = panels.some((p) => p.classList.contains("tse-bonds")) && panels.length > 1 ? "Elite rites & bonds" : panels[0]?.classList.contains("tse-bonds") ? "Bonds" : "Elite rites";
  }
  function bar(sec) {
    const el = document.createElement("div");
    el.className = "tsmp-bar";
    const next = sec.querySelector(".tsmc-next");
    if (next) el.appendChild(next);
    el.insertAdjacentHTML("beforeend", `<section class="tsmp-roads">${roadsHTML(sec)}</section><section class="tsmp-side"></section>`);
    const side = el.querySelector(".tsmp-side");
    const strip = sec.querySelector(".ts-contract-strip");
    if (strip) { side.insertAdjacentHTML("beforeend", "<small>Your contract</small>"); side.appendChild(strip); }
    else side.insertAdjacentHTML("beforeend", `<p class="tsmp-note">No contract on this act.</p>`);
    side.insertAdjacentHTML("beforeend", `<button type="button" class="tsmp-rites" hidden></button><div class="tsmp-pop" hidden></div>`);
    sec.appendChild(el);
    el.querySelector(".tsmp-roads").addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]");
      if (b) btnOf(sec, b.dataset.go)?.click();
    });
    el.querySelector(".tsmp-roads").addEventListener("mouseover", (e) => {
      const b = e.target.closest("[data-go]");
      if (b) btnOf(sec, b.dataset.go)?.dispatchEvent(new Event("mouseenter"));
    });
    side.querySelector(".tsmp-rites").addEventListener("click", () => {
      const pop = side.querySelector(".tsmp-pop");
      if (!pop.hidden) { pop.hidden = true; return; }
      pop.innerHTML = [...sec.querySelectorAll(".campaign-sidebar .tsr-panel")].map((p) => p.outerHTML).join("");
      pop.hidden = false;
    });
    extras(sec);
    setTimeout(() => extras(sec), 0);
  }

  function build() {
    const sec = document.querySelector("#app section.ts-campaign-layout.tsmc");
    if (!sec || sec.classList.contains("tsmp") || !R?.route || !wide()) return;
    sec.classList.add("tsmp");
    place(sec);
    bar(sec);
  }
  const priorMap = map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    try { build(); } catch (e) { console.error("Map panorama:", e); }
    return r;
  };
  TS_EVENTS.on("map:shown", () => { const sec = document.querySelector("#app section.tsmp"); if (sec) setTimeout(() => extras(sec), 0); });
  // crossing the wide/narrow line redraws the map in the other form
  let was = wide();
  window.addEventListener("resize", () => {
    const now = wide();
    if (now !== was && typeof screen === "string" && screen === "map") { was = now; try { map(); } catch (e) {} }
    was = now;
  });
})();
/* ── end ts-map-panorama ── */
