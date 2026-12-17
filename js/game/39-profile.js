/* Tales of Tsaragor — js/game/39-profile.js: the profile on one page, and achievements as medals.
   The Record: a band with your portrait (chosen by your starting choice in the prologue, with
   the thing you carried out as a badge), the profile's name and standing, and four big numbers;
   then the twelve captains with their faces, the bosses, your nemeses and the smaller numbers.
   Achievements: categories on the left, earned ones as red seals and locked ones as rings that
   fill with progress, the last three earned at the top, and the one you pick in a panel.
   Reads the same records as 13-records.js (tsRecords, the "profile" store, tsAchievements). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
  const ROMAN = ["I", "II", "III"];
  const story = () => { try { return TS_STORE.get("story") || {}; } catch (e) { return {}; } };
  const date = (t) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "");
  const when = (t) => {
    if (!t) return "";
    const d = Math.floor((Date.now() - t) / 864e5);
    return d <= 0 ? "Today" : d === 1 ? "Yesterday" : date(t);
  };

  /* your portrait: who you were before the Horned Boar, and what you carried out */
  const FACE = {
    merc: ["assets/66adb60f6090.webp", "A sword in the Golden Captain's company"],
    cult: ["assets/a15c58ffaf19.webp", "A follower of the quiet goddess"],
    prisoner: ["assets/41cd66711c2d.webp", "Somebody's property"],
    none: ["assets/2d416a3e3995.webp", "A stranger at the Horned Boar"],
  };
  const KEEP = { coin: ["assets/a535db8971fa.webp", "A gold coin with the Golden Captain's face worn off it"], bell: ["assets/58db361ad40c.webp", "A small bell with no tongue"], nail: ["assets/3f746c47b530.webp", "An iron nail that is still, somehow, warm"] };
  window.tsProfileArt = { FACE, KEEP };
  function portrait(big) {
    const o = story().origin || {};
    const f = FACE[o.who] || FACE.none, k = KEEP[o.carried];
    return `<span class="tspf-face${big ? " tspf-big" : ""}" title="${esc(f[1])}"><img src="${f[0]}" alt="${esc(f[1])}">` +
      (k ? `<img class="tspf-keep" src="${k[0]}" alt="${esc(k[1])}" title="${esc(k[1])}">` : "") + `</span>`;
  }

  let tab = "record", cat = null, pick = null;
  const priorTab = window.tsProfileTab;
  window.tsProfileTab = (t) => { tab = t; try { priorTab?.(t); } catch (e) { window.tsProfile(); } };

  function head(S, o, hist) {
    const P = (() => { try { return TS_STORE.profiles(); } catch (e) { return null; } })();
    const me = P?.list?.find((p) => p.id === P.active);
    const runs = Math.max(o.runs || 0, hist.length), wins = Math.max(o.wins || 0, hist.filter((h) => h.win).length);
    let iron = null; try { iron = window.tsIron?.(); } catch (e) {}
    const first = hist.reduce((m, h) => (h.date && (!m || h.date < m) ? h.date : m), story().origin?.at || 0);
    const line = [iron?.total ? iron.name : "", `Chapter ${(() => { try { return window.tsStoryChapter?.() || 1; } catch (e) { return 1; } })()} of 9`, first ? `on the road since ${date(first)}` : ""].filter(Boolean).join(" · ");
    const origin = (FACE[story().origin?.who] || FACE.none)[1];
    const big = [[runs, "companies sent"], [wins, "came back"], [Math.max(S.battles || 0, o.battles || 0), "battles won"], [S.bestAct ? "Act " + ROMAN[Math.min(2, S.bestAct - 1)] : "—", "furthest"]];
    const ach = window.tsAchievements || [], got = ach.filter((a) => S.ach?.[a[0]]).length;
    return `<section class="tspf-band">${portrait(true)}<div class="tspf-who"><small>THE MERCENARY'S RECORD</small><h1>${esc(me?.name || "Default")}</h1>` +
      `<p>${esc(line)}</p><i>${esc(origin)}</i><button class="tspf-switch" onclick="tsProfiles()">Switch profile ▾</button></div>` +
      `<div class="tspf-big">${big.map(([a, b]) => `<div><b>${a}</b><small>${b.toUpperCase()}</small></div>`).join("")}</div></section>` +
      `<nav class="tspf-tabs"><button class="${tab === "record" ? "on" : ""}" onclick="tsProfileTab('record')">The Record</button><button class="${tab === "ach" ? "on" : ""}" onclick="tsProfileTab('ach')">Achievements <small>${got}/${ach.length}</small></button><span></span><button onclick="history()">Chronicles of the Fallen →</button></nav>`;
  }

  function record(S, o, hist) {
    const caps = [];
    let led = 0;
    for (let co = 0; co < 4; co++) {
      const row = [];
      for (let k = 0; k < 3; k++) {
        const c = S.captains?.[co + ":" + k] || {};
        const runs = Math.max(o.captains?.[co + ":" + k] || 0, c.runs || 0), wins = c.wins || 0, best = c.bestAct || 0;
        if (runs) led++;
        let art = "";
        try { art = PORTRAIT_ART["cap_" + CAPTAIN_KEYS[co][k]] || ""; } catch (e) {}
        const pips = [0, 1, 2].map((i) => `<i class="${i < best ? "on" : ""}"></i>`).join("");
        row.push(`<div class="tspf-cap${runs ? "" : " tspf-off"}"><img src="${esc(art)}" alt=""><span><b>${esc(window.tsCaptainName?.(co, k) || CO[co].caps[k][0])}</b>` +
          `<small>${esc(CO[co].caps[k][0])} · ${runs ? `${runs} run${runs === 1 ? "" : "s"} · ${wins} won` : "Never led"}</small><em>${pips}${runs && best ? ` Act ${ROMAN[Math.min(2, best - 1)]}` : ""}</em></span></div>`);
      }
      caps.push(`<div class="tspf-corow"><h3>${esc(CO[co].name)}</h3>${row.join("")}</div>`);
    }
    const ids = (() => { try { return TS_BOSSES.ids(); } catch (e) { return []; } })();
    const bossArt = window.TS_DATA?.bossPortraits || {};
    const beaten = ids.filter((id) => S.bosses?.[id]).length;
    const bosses = ids.map((id) => {
      const n = S.bosses?.[id] || 0, name = (() => { try { return TS_BOSSES.name(id); } catch (e) { return id; } })();
      const art = bossArt[id];
      return `<div class="tspf-boss${n ? "" : " tspf-off"}">${art ? `<img src="${esc(art)}" alt="">` : `<span>♜</span>`}<span><b>${esc(name)}</b><small>${n ? `Beaten ×${n}` : "Not yet beaten"}</small></span></div>`;
    }).join("");
    const killers = Object.entries(S.killers || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const fav = Object.entries(o.cards || {}).filter(([id]) => C[id]).sort((a, b) => b[1] - a[1])[0];
    const more = [
      ["Cards played", (o.cardsPlayed || 0).toLocaleString()], ["Gold earned", (S.gold || 0).toLocaleString()], ["Monsters slain", sum(S.monsters)],
      ["Elites recruited", sum(S.elites?.recruit)], ["Contracts done", S.contracts || 0], ["Elite upgrades", sum(S.upgrades)],
      ["Fastest win", S.fastest ? "Turn " + S.fastest : "—"], ["Most played", fav ? C[fav[0]].name : "—"], ["Elites spared", sum(S.elites?.spare)],
    ];
    return `<div class="tspf-rec"><section class="tspf-caps"><small class="tspf-k">THE TWELVE CAPTAINS · ${led} LED</small>${caps.join("")}` +
      `<small class="tspf-k tspf-gap">MORE NUMBERS</small><div class="tspf-more">${more.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join("")}</div></section>` +
      `<section class="tspf-side"><small class="tspf-k">BOSSES · ${beaten} OF ${ids.length} BEATEN</small><div class="tspf-bosses">${bosses}</div>` +
      `<small class="tspf-k tspf-gap">NEMESES</small>${killers.length ? killers.map(([n, c]) => `<div class="tspf-nem"><span>✕</span><b>${esc(n)}</b><i>ended ${c} run${c === 1 ? "" : "s"}</i></div>`).join("") : `<p class="tspf-empty">No one has ended one of your runs yet.</p>`}</section></div>`;
  }

  function medals(S, o) {
    const ACH = window.tsAchievements || [];
    const cats = [...new Set(ACH.map((a) => a[1]))];
    const has = (a) => !!S.ach?.[a[0]];
    const recent = ACH.filter(has).sort((a, b) => S.ach[b[0]] - S.ach[a[0]]).slice(0, 3);
    if (!cat || (cat !== "All" && !cats.includes(cat))) cat = recent[0]?.[1] || cats[0] || "All";
    const list = cat === "All" ? ACH : ACH.filter((a) => a[1] === cat);
    if (!pick || !list.some((a) => a[0] === pick)) pick = (list.find((a) => !has(a) && a[6]) || list[0])?.[0];
    const prog = (a) => { if (has(a) || !a[6]) return null; try { const [n, m] = a[6](S, o); return m ? [Math.min(n, m), m] : null; } catch (e) { return null; } };
    const seal = (a, size) => {
      const p = prog(a), r = size / 2 - 2, c = 2 * Math.PI * r;
      const arc = p ? `<svg aria-hidden="true" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e0b862" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${((c * p[0]) / p[1]).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>` : "";
      return `<span class="tspf-seal${has(a) ? " on" : ""}" style="width: ${size}px; height: ${size}px">${esc(a[5] || "◇")}${arc}</span>`;
    };
    const left = [["All", ACH.filter(has).length, ACH.length], ...cats.map((c) => { const l = ACH.filter((a) => a[1] === c); return [c, l.filter(has).length, l.length]; })]
      .map(([c, a, b]) => `<button class="${c === cat ? "on" : ""}" data-cat="${esc(c)}"><span>${esc(c)}</span><i>${a}/${b}</i></button>`).join("");
    const grid = list.map((a) => {
      const p = prog(a);
      return `<button class="tspf-medal${has(a) ? " on" : ""}${a[0] === pick ? " sel" : ""}" data-pick="${esc(a[0])}">${seal(a, 72)}<b>${esc(a[2])}</b>${p ? `<i>${p[0]} / ${p[1]}</i>` : ""}</button>`;
    }).join("");
    const a = ACH.find((x) => x[0] === pick);
    const p = a && prog(a);
    const detail = a ? `<aside class="tspf-detail">${seal(a, 116)}<h3>${esc(a[2])}</h3><p>${esc(a[3])}</p>` +
      (has(a) ? `<em>Earned · ${esc(when(S.ach[a[0]]))}</em>` : p ? `<b>${p[0]} / ${p[1]}</b><em>Not yet</em>` : `<em>Not yet</em>`) + `<small>${esc(a[1])}</small></aside>` : "";
    const rec = recent.length ? `<div class="tspf-recent"><small class="tspf-k">RECENTLY EARNED</small>${recent.map((r) => `<button data-pick="${esc(r[0])}" data-cat="${esc(r[1])}">${seal(r, 40)}<span><b>${esc(r[2])}</b><i>${esc(when(S.ach[r[0]]))}</i></span></button>`).join("")}</div>` : "";
    return `${rec}<div class="tspf-ach"><nav class="tspf-cats">${left}</nav><section class="tspf-grid"><h2>${esc(cat)} <small>${list.filter(has).length} of ${list.length}</small></h2><div>${grid}</div></section>${detail}</div>`;
  }

  window.tsProfile = function () {
    screen = "profile";
    try { closeModal(); } catch (e) {}
    try { header(); } catch (e) {}
    let S = {}, o = {}, hist = [];
    try { S = (window.tsRecords ? window.tsRecords() : {}) || {}; } catch (e) { console.error("Profile records", e); }
    try { o = TS_STORE.get("profile") || {}; } catch (e) {}
    try { hist = Array.isArray(M?.history) ? M.history.filter(Boolean) : []; } catch (e) {}
    // each part on its own: one bad record must never stop the whole page from opening
    const errs = [];
    const safe = (fn, label) => { try { return fn(); } catch (e) { console.error("Profile " + label, e); errs.push(label + ": " + (e && e.message)); return ""; } };
    const body = safe(() => head(S, o, hist), "header") + (tab === "ach" ? safe(() => medals(S, o), "achievements") : safe(() => record(S, o, hist), "record"));
    const note = errs.length ? `<p class="tspf-error">Part of your record couldn't be read (${esc(errs.join(" · "))}). Tell Claude this line.</p>` : "";
    $("#app").innerHTML = `<section class="ts-profile tsr-profile tspf">${body}${note}<button class="tspf-back" onclick="menu()">← Main menu</button></section>`;
    const sec = document.querySelector("#app .tspf");
    sec?.addEventListener("click", (e) => {
      const c = e.target.closest("[data-cat]"), m = e.target.closest("[data-pick]");
      if (!c && !m) return;
      if (c) cat = c.dataset.cat;
      if (m) pick = m.dataset.pick;
      const y = window.scrollY;
      window.tsProfile();
      window.scrollTo(0, y);
    });
  };
})();
/* ── end ts-profile-v3 ── */
