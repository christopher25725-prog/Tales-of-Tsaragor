/* Tales of Tsaragor — js/game/36-map-chart.js: the act on one screen, and the moment between acts.
   The map: on a wide screen the chart is fitted to the window (no scrolling), the stops are
   icons, and the three acts sit in a rail on the left with the contract under them. On the right
   a "next stop" card says what a stop holds (hover or focus any stop) with a March button,
   above the usual sidebar, which scrolls on its own. A narrow screen keeps the tall map.
   Between the acts: after an act's finale (and its rewards), before the next act's contract
   board, a screen with the three act paintings: the one just cleared, the one ahead, the last
   one dark. Earlier layers still draw the map as before; this one rearranges what they drew. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ART = ["assets/2406e40da2a0.webp", "assets/1a7e804da608.webp", "assets/75eb0a304870.webp"];
  const ACT_N = ["I", "II", "III"];
  const actInfo = (i) => (window.TS_DATA?.acts || [])[i] || {};
  const nodeById = (id) => R?.route?.flat().find((n) => n.id === id);

  /* what a stop holds, in a line */
  const ABOUT = {
    battle: "A fight on the road. Win, and pick a card for your deck.",
    elite: "A hardened band. Win for a rare card, gold and a trinket.",
    camp: "Rest to heal 8, train a card, or cut one from your deck.",
    shop: "Buy cards and trinkets, or pay to have a card removed.",
    event: "Something waits on the road. It may help you, or cost you.",
    boss: "The act's finale. Beat it to open the road to the next act.",
  };
  function about(n, btn) {
    // a happening's stop (red road, plague cart, gold, claw marks, wax, the Messenger, a grave) says its own line
    if (!n.done && !n.fog && /\btsh-/.test(btn.className) && btn.title) return btn.title;
    if (n.monster && !n.done) return "A monster's lair. Hunt it down; it fights like nothing else on the road.";
    if (n.fog && !n.done) return "Hidden in fog. You'll only know what it is when you get there.";
    if (n.dstop && window.tsDStopInfo?.[n.dstop]) return "A stop on the road, with a choice of its own.";
    return ABOUT[n.type] || (btn.getAttribute("title") || "").split(" — ")[0];
  }
  function roadLine(n) {
    const T = window.tsRoadTraits || {};
    const name = n.roadName || "";
    const trait = n.trait && T[n.trait];
    if (!name && !trait) return "";
    return [name ? "On " + name : "", trait ? `${trait.name}: ${trait.text}` : ""].filter(Boolean).join(" · ");
  }

  /* remember, per act, where it started and who waited at the end */
  function track() {
    if (!R) return;
    R.tsActStart = R.tsActStart || {};
    if (!R.tsActStart[R.act]) R.tsActStart[R.act] = { wins: R.wins || 0, deck: R.deck.length, trinkets: (R.trinkets || []).length, gold: R.gold };
    const boss = R.route?.[R.route.length - 1]?.[0];
    if (boss?.tsBossId) (R.tsActBoss = R.tsActBoss || {})[R.act] = boss.tsBossId;
  }
  const bossName = (id) => { try { return TS_BOSSES.name(id) || ""; } catch (e) { return ""; } };
  // the finale's boss is only known for sure once it's fought: note it before the act turns over
  const priorFinish = finishReward;
  window.finishReward = finishReward = function () {
    try {
      const id = R?.reward?.boss && (R.active?.tsBossId || R.tsBossReward?.act === R.act && R.tsBossReward.id);
      if (id) (R.tsActBoss = R.tsActBoss || {})[R.act] = id;
    } catch (e) {}
    return priorFinish.apply(this, arguments);
  };

  /* ════════ the map ════════ */
  function rail() {
    const stops = R.route.length, done = R.route.flat().filter((n) => n.done).length;
    const acts = [0, 1, 2].map((i) => {
      const a = actInfo(i);
      const st = i < R.act ? "done" : i === R.act ? "here" : "ahead";
      const sub = st === "done" ? (bossName(R.tsActBoss?.[i]) ? `${esc(bossName(R.tsActBoss[i]))} beaten` : "The finale won")
        : st === "here" ? `${done} of ${stops} stops` : esc(a.tagline || "");
      const tag = st === "done" ? "✓ Cleared" : st === "here" ? "● You are here" : "Ahead";
      return `<div class="tsmc-act tsmc-${st}"><span class="tsmc-thumb" style="background-image: url('${ART[i]}')"></span><span><small>ACT ${ACT_N[i]}</small><b>${esc(a.name || "")}</b><i>${sub}</i><em>${tag}</em></span></div>`;
    });
    return `<aside class="tsmc-rail"><small class="tsmc-cap">THE COMPANY'S ROAD</small>${acts.join('<span class="tsmc-link"></span>')}</aside>`;
  }

  let picked = null;
  function show(btn) {
    const card = document.querySelector(".tsmc-next");
    const n = nodeById((btn?.getAttribute("onclick") || "").match(/travel\('([^']+)'\)/)?.[1]);
    if (!card || !n) return;
    picked = btn;
    document.querySelectorAll(".tsmc-picked").forEach((b) => b.classList.remove("tsmc-picked"));
    btn.classList.add("tsmc-picked");
    const name = btn.querySelector(".campaign-node-name")?.textContent || "";
    const mark = btn.querySelector(".campaign-marker")?.textContent || "";
    const stake = btn.querySelector(".tsm-stake")?.textContent || "";
    const open = btn.classList.contains("available");
    const state = n.done ? "TRAVELLED" : open ? "NEXT STOP" : "FURTHER ALONG";
    const road = roadLine(n);
    card.innerHTML =
      `<small>${state}${n.type === "boss" ? "" : ` · STAGE ${n.row + 1}`}</small>` +
      `<div class="tsmc-nhead"><span class="tsmc-nmark">${esc(mark)}</span><span><b>${esc(name)}</b>${stake ? `<i>${esc(stake)}</i>` : ""}</span></div>` +
      `<p>${esc(about(n, btn))}</p>${road ? `<p class="tsmc-road">${esc(road)}</p>` : ""}` +
      (open ? `<button class="primary tsmc-march">March to the ${esc(name.toLowerCase() === "finale" ? "finale" : name)} →</button>` : "");
    card.classList.toggle("tsmc-open", open);
    const go = card.querySelector(".tsmc-march");
    if (go) go.onclick = () => btn.click();
  }

  function build() {
    const sec = document.querySelector("#app section.ts-campaign-layout");
    if (!sec || sec.classList.contains("tsmc") || !R?.route) return;
    track();
    sec.classList.add("tsmc");
    sec.insertAdjacentHTML("afterbegin", rail());
    const strip = sec.querySelector(".ts-contract-strip");
    if (strip && window.matchMedia("(min-width: 1100px)").matches) sec.querySelector(".tsmc-rail").appendChild(strip);
    const side = sec.querySelector(".campaign-sidebar");
    if (side) side.insertAdjacentHTML("afterbegin", `<section class="tsmc-next" aria-live="polite"></section>`);
    const nodes = [...sec.querySelectorAll(".campaign-parchment .campaign-node")];
    for (const b of nodes) {
      b.addEventListener("mouseenter", () => show(b));
      b.addEventListener("focus", () => show(b));
    }
    // start on a stop you can reach; the finale if nothing else
    show(nodes.find((b) => b.classList.contains("available")) || nodes.find((b) => b.classList.contains("boss-node")));
    const parch = sec.querySelector(".campaign-parchment");
    parch?.addEventListener("mouseleave", () => {
      const first = nodes.find((b) => b.classList.contains("available"));
      if (first && picked !== first) show(first);
    });
    fit();
  }
  function fit() {
    const sec = document.querySelector("#app section.tsmc");
    if (!sec) return;
    sec.style.setProperty("--tsmc-top", Math.max(0, sec.getBoundingClientRect().top + window.scrollY) / (window.tsZoomOf?.(sec) || 1) + "px");
  }
  window.addEventListener("resize", fit);

  const priorMap = map;
  window.map = map = function () {
    tsUnfogMarked(); // happenings' stops are never hidden in fog
    const r = priorMap.apply(this, arguments);
    tsApplyMapMarks(); // the marks of happenings, contracts and strangers (10-map.js)
    try { build(); } catch (e) { console.error("Map chart:", e); }
    return r;
  };

  /* ════════ between the acts ════════ */
  function panel(i, state) {
    const a = actInfo(i);
    let top = `<small>ACT ${ACT_N[i]}${state === "next" ? " · NEXT" : state === "ahead" ? " · AHEAD" : ""}</small><h2>${esc(a.name || "")}</h2>`;
    let mid = "", foot = "";
    if (state === "done") {
      const s0 = R.tsActStart?.[i], s1 = R.tsActStart?.[i + 1] || { wins: R.wins, deck: R.deck.length, trinkets: (R.trinkets || []).length };
      const boss = R.tsActBoss?.[i];
      const after = boss && window.TS_DATA?.bosses?.[boss]?.after?.[0]?.[1];
      mid = `<span class="tsba-stamp">Cleared</span>`;
      const facts = [];
      if (s0) {
        facts.push(`⚔ ${Math.max(0, (s1.wins || 0) - s0.wins)} victories`);
        const dc = s1.deck - s0.deck; facts.push(`${dc >= 0 ? "+" : ""}${dc} cards`);
        const dt = s1.trinkets - s0.trinkets; if (dt > 0) facts.push(`+${dt} trinket${dt === 1 ? "" : "s"}`);
      }
      if (bossName(boss)) facts.push(`${esc(bossName(boss))} beaten`);
      foot = (after ? `<p class="tsba-quote">"${esc(after)}"</p>` : "") + (facts.length ? `<div class="tsba-facts">${facts.map((f) => `<span>${f}</span>`).join("")}</div>` : "");
    } else if (state === "next") {
      foot = `<p class="tsba-quote">${esc(a.tagline || "")}.</p><p>${esc(ACTS?.[i]?.story || "")}</p>`;
    } else {
      foot = `<p class="tsba-quote">Nobody on the road will say what waits there.</p>`;
    }
    return `<article class="tsba-panel tsba-${state}" style="background-image: url('${ART[i]}')"><div class="tsba-veil"></div><div class="tsba-head">${top}</div>${mid}<div class="tsba-foot">${foot}</div></article>`;
  }
  window.tsBetweenActs = function () {
    if (!R || R.act < 1) return;
    screen = "between";
    try { header(); } catch (e) {}
    const done = R.act - 1;
    const panels = [0, 1, 2].map((i) => panel(i, i <= done ? "done" : i === R.act ? "next" : "ahead"));
    const route = (i) => `<span class="tsba-road ${i < R.act ? "tsba-walked" : ""}" aria-hidden="true"></span>`;
    const lead = R.act === 1
      ? ["THE RIVERSIDE ROAD IS OPEN", "The road turns east.", "One act behind you, two ahead. The company counts its dead and its coin, and marches on."]
      : ["THE ASHEN MARCH IS BEHIND YOU", "The bells are silent ahead.", "Two acts behind you, one ahead. Whatever waits at the abbey, it has been waiting a long time."];
    $("#app").innerHTML =
      `<section class="tsba"><div class="tsba-top"><div><small>${lead[0]}</small><h1>${lead[1]}</h1><p>${lead[2]}</p></div>` +
      `<p class="tsba-now">♥ ${R.hp}/${R.max} after a night's rest<br>${R.deck.length} cards · ${(R.trinkets || []).length} trinkets · ${R.gold} gold</p></div>` +
      `<div class="tsba-row">${panels[0]}${route(1)}${panels[1]}${route(2)}${panels[2]}</div>` +
      `<div class="tsba-acts"><button onclick="showDeck()">Inspect deck</button><button class="primary" onclick="tsBetweenGo()">March into ${esc(actInfo(R.act).name || "the next act")} →</button></div></section>`;
    window.scrollTo?.(0, 0);
  };
  let priorIntro = null;
  window.tsBetweenGo = function () {
    if (!R) return;
    (R.tsBetween = R.tsBetween || {})[R.act] = true;
    save();
    priorIntro?.();
  };
  priorIntro = actIntro;
  window.actIntro = actIntro = function () {
    if (R && R.act >= 1 && !R.tsBetween?.[R.act]) {
      track();
      return window.tsBetweenActs();
    }
    return priorIntro.apply(this, arguments);
  };
})();
/* ── end ts-map-chart ── */
