/* Tales of Tsaragor — js/game/21-codex.js
   Codex v2: Companies & Captains, Heroes & Villains, Enemies.
   Part 21 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 23458–23657 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-codex-v2 — Companies & Captains, Heroes & Villains, Enemies
   ════════════════════════════════════════════════════════════════════
   Rebuilt after the story update. Captains carry their names and threads,
   the cast follows the story bible, and what you haven't met yet stays
   hidden. Enemies adds bosses, monster lairs and Skrall. */
(function () {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const rec = () => { try { return window.tsRecords ? window.tsRecords() : {}; } catch (e) { return {}; } };
  const story = () => TS_STORE.get("story");
  const flag = (k) => TS_STORE.update("story", (s) => { s[k] = true; });
  const hist = () => (Array.isArray(M?.history) ? M.history : []);
  const chapter = () => { try { return window.tsStoryChapter ? window.tsStoryChapter() : 1; } catch (e) { return 1; } };
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
  const img = (src, cls = "") => (src ? `<span class="cx-face ${cls}" style="background-image:url('${esc(src)}')"></span>` : `<span class="cx-face cx-blank ${cls}"></span>`);
  const ROMAN = ["I", "II", "III"];

  // remember the first time Draghul makes an offer
  TS_EVENTS.on("pact:chosen", () => flag("metDraghul"));

  /* ── captains ── */
  const CAPTAINS = TS_DATA.captains.map((co) => co.map((c) => [c.who, c.why, c.reckoning]));
  // one company at a time: four banners along the top pick it (the run's own company first)
  let coAt = null;
  window.tsCodexCompany = (i) => { coAt = i; codex("companies"); };
  function companies() {
    const S = rec(), caps = S.captains || {};
    if (coAt == null) coAt = typeof R !== "undefined" && R && Number.isInteger(R.company) ? R.company : 0;
    const crest = (i) => window.tsCompanyHeraldry?.[i];
    return `<nav class="cx-banners" aria-label="Companies">${CO.map((co, i) => `<button type="button" class="cx-banner cx-co${i} ${i === coAt ? "on" : ""}" onclick="tsCodexCompany(${i})">${crest(i) ? `<span class="cx-banner-crest" style="background-image:url('${esc(crest(i))}')"></span>` : ""}<b>${esc(co.name)}</b></button>`).join("")}</nav>` +
      CO.map((co, i) => i !== coAt ? "" : `<section class="cx-company">
        <div class="cx-co-head">${img(window.tsCompanyHeraldry?.[i], "cx-crest")}<div><small>Mercenary company</small><h3>${esc(co.name)}</h3><em>${esc(co.pitch || "")}</em><p>${esc(co.desc || "")}</p></div></div>
        <div class="cx-caps">${co.caps.map((cap, k) => {
          const r = caps[i + ":" + k] || { runs: 0, wins: 0, bestAct: 0 };
          const bio = CAPTAINS[i]?.[k] || [];
          const active = String(cap[1]).match(/(Active: .*|Redeploy: .*)$/)?.[0] || "";
          const passive = active ? String(cap[1]).slice(0, String(cap[1]).indexOf(active)).trim() : String(cap[1]);
          return `<article class="cx-cap">
            <div class="cx-cap-art">${captainPortrait(i, k, "")}</div>
            <div class="cx-cap-body">
              <small>${esc(cap[0])}</small><h4>${esc(window.tsCaptainName(i, k))}</h4>
              <p class="cx-who">${esc(bio[0] || "")}</p>
              <p><b>On the road:</b> ${esc(bio[1] || "")}</p>
              ${(() => {
                const th = window.tsCaptainThread ? window.tsCaptainThread(i, k) : { step: 0 };
                const dots = [1, 2, 3].map((n) => `<i class="${th.step >= n ? "on" : ""}"></i>`).join("");
                return `<div class="cx-prog"><span class="cx-dots" title="Their story: one step per run with them">${dots}</span></div>` +
                  (th.step >= 2 || r.bestAct >= 2 ? `<p class="cx-reck"><b>The reckoning:</b> ${esc(bio[2] || "")}</p>` : `<p class="cx-locked">Lead this captain to learn more.</p>`) +
                  (th.step >= 3 && th.summary ? `<p class="cx-after"><b>How it ended:</b> ${esc(th.summary)}</p>` : "");
              })()}
              <div class="cx-rules"><p><b>Passive</b> ${esc(passive)}</p>${active ? `<p><b>${esc(active.split(":")[0])}</b> ${esc(active.split(":").slice(1).join(":").trim())}</p>` : ""}</div>
              <p class="cx-rec">${r.runs ? `Led ${r.runs} time${r.runs > 1 ? "s" : ""} · best: Act ${ROMAN[Math.max(0, (r.bestAct || 1) - 1)] || r.bestAct}${r.wins ? ` · ${r.wins} victor${r.wins > 1 ? "ies" : "y"}` : ""}` : "Not yet led"}</p>
            </div></article>`;
        }).join("")}</div></section>`).join("");
  }

  /* ── heroes & villains ── */
  const BIO = Object.fromEntries(Object.entries(TS_DATA.elites).map(([id, e]) => [id, [e.bio, e.tie]]));
  const NAMED = Object.entries(TS_DATA.elites).filter(([, e]) => e.named).map(([id, e]) => [id, e.card, e.title]);
  const SPK = () => window.tsStorySpeakers || {};
  const prog = (id) => { try { return window.tsEliteProgress ? window.tsEliteProgress(id) : { met: 0 }; } catch (e) { return { met: 0 }; } };

  /* ── what you have seen: the codex only shows what you've met on the road ──
     An elite or named mercenary: recruited, spared or killed (or met at the Boar).
     A boss: fought (won or lost). A monster: its lair found. A rank-and-file enemy: it
     took the field in one of your battles. Kept in story.codex = { foes, bosses, monsters }.
     Saves from before this was tracked count the bosses beaten or lost to, the monsters
     slain and the rank and file of every act reached. The developer library shows all. */
  const ELITE_OF_CARD = Object.fromEntries(Object.entries(TS_DATA.elites).map(([id, e]) => [e.card, id]));
  const all = () => window.tsDevFullLibrary === true;
  function seenElite(id) {
    if (all() || prog(id).met >= 1) return true;
    const E = rec().elites || {};
    return !!(E.recruit?.[id] || E.spare?.[id] || E.kill?.[id]);
  }
  window.tsCodexSeenCard = (id) => all() || (M.seen || []).includes(id) || (ELITE_OF_CARD[id] ? seenElite(ELITE_OF_CARD[id]) : false);
  function seenFoes() {
    const c = story().codex || {}, S = rec(), h = hist();
    const bosses = { ...(S.bosses || {}), ...(c.bosses || {}) };
    for (const x of h) { const b = x?.rec?.where?.boss; if (b) bosses[b] = 1; }
    const reached = Math.max(S.bestAct || 0, ...h.map((x) => x?.act || 0));
    const foes = { ...(c.foes || {}) };
    if (!c.tracked) for (let a = 0; a < reached; a++) for (const u of TS_DATA.acts[a]?.units || []) foes[u] = 1; // only before the load-time backfill
    return { bosses, monsters: { ...(S.monsters || {}), ...(c.monsters || {}) }, foes };
  }
  // record what takes the field, and write it down when a battle starts, is won or the run ends
  const pending = { foes: new Set(), bosses: new Set(), monsters: new Set() };
  const flush = () => {
    if (document.body.classList.contains("ts-dev-active") || !(pending.foes.size + pending.bosses.size + pending.monsters.size)) return;
    TS_STORE.update("story", (st) => {
      const c = (st.codex ||= { foes: {}, bosses: {}, monsters: {} });
      for (const k of ["foes", "bosses", "monsters"]) { c[k] ||= {}; for (const id of pending[k]) c[k][id] = 1; pending[k].clear(); }
    });
  };
  // once per profile, on load: a profile with runs from before tracking keeps what it had seen
  // (the rank and file of every act reached); a new profile starts with nothing
  if (!(story().codex || {}).tracked) {
    const back = hist().length ? seenFoes().foes : {};
    TS_STORE.update("story", (st) => { st.codex = { foes: back, bosses: {}, monsters: {}, ...(st.codex || {}), tracked: true }; });
  }
  TS_EVENTS.on("battle:start", ({ bossId, monster }) => { if (bossId) pending.bosses.add(bossId); if (monster) pending.monsters.add(monster); flush(); });
  TS_EVENTS.on("battle:rendered", () => { for (const f of B?.foes || []) if (f && (f.cardId || f.id)) pending.foes.add(baseCardId(f.cardId || f.id)); });
  TS_EVENTS.on("battle:ending", flush);
  TS_EVENTS.on("run:ending", flush);
  const unknown = (label, hint, cls = "cx-elite") => `<article class="${cls} cx-unmet cx-unknown"><span class="cx-face cx-blank cx-port"><b>?</b></span><div class="cx-body"><small>${esc(label)}</small><h4>???</h4><p class="cx-locked">${esc(hint)}</p></div></article>`;
  function partnerName(L, id) {
    const other = L.a === id ? L.b : L.a;
    if (other) return (window.TS_ELITE_STORY?.[other]?.short) || other;
    const k = L.key || "";
    if (/wren/.test(k)) return "Factor Wren";
    if (/ilse/.test(k)) return window.tsCaptainName(1, 2);
    if (/mercy/.test(k)) return window.tsCaptainName(2, 2);
    if (/helion/.test(k)) return "Helion";
    return "someone";
  }
  function connections(id) {
    const heard = story().links || {};
    const list = (window.TS_ELITE_LINKS || []).filter((L) => L.a === id || L.b === id);
    if (!list.length) return "";
    const IS = { bond: "bound", rival: "rivals", peace: "at peace" };
    return `<p class="cx-links"><b>Connections:</b> ${list.map((L) => {
      const k = L.key || L.a + "+" + L.b;
      if (L.arc) {
        // three-part arcs: a dot per part heard, and how it ended
        const st = window.tsEliteArc?.(L.a, L.b) || { n: 0 };
        const dots = [1, 2, 3].map((i) => (i <= st.n ? "●" : "○")).join("");
        const FX = { bond: " (+1 Attack each while both are on the field)", rival: " (−1 Attack each while both are on the field)", peace: "" };
        const tip = st.n ? `${L.arc.title}: ${st.n} of 3 heard${st.is ? ", " + IS[st.is] + FX[st.is] : ""}` : "Not yet heard";
        return `<span class="${st.n ? "cx-heard" : ""} ${st.is ? "cx-" + st.is : ""}" title="${esc(tip)}">${esc(partnerName(L, id))} <i class="cx-arc">${dots}</i>${st.is ? ` <em>${IS[st.is]}</em>` : ""}</span>`;
      }
      return `<span class="${heard[k] ? "cx-heard" : ""}" title="${heard[k] ? "Heard at the Horned Boar" : "Not yet heard"}">${esc(partnerName(L, id))}${heard[k] ? " ✓" : ""}</span>`;
    }).join(" · ")}</p>`;
  }
  function progress(id, card) {
    const p = prog(id), seen = p.seen || [];
    const dots = [1, 2, 3].map((n) => `<i class="${seen.includes(n) ? "on" : ""}"></i>`).join("");
    const path = p.path && C["trained:" + card + ":" + p.path] ? `<span class="cx-path">${esc(C["trained:" + card + ":" + p.path].name)}</span>` : "";
    return `<div class="cx-prog"><span class="cx-dots" title="Stories heard at the Horned Boar">${dots}</span>${path}</div>`;
  }
  function fate(id) {
    const E = rec().elites || {}, r = E.recruit?.[id] || 0, sp = E.spare?.[id] || 0, k = E.kill?.[id] || 0;
    const bits = [r && `recruited ${r}×`, sp && `spared ${sp}×`, k && `killed ${k}×`].filter(Boolean);
    return bits.length ? `<p class="cx-rec">${bits.join(" · ")}</p>` : "";
  }
  function eliteCard(e) {
    if (!seenElite(e.id)) return unknown(`Act ${ROMAN[e.act]} elite · not yet met`, "Meet them on the road to learn more.");
    const p = prog(e.id), met = p.met >= 1, bio = BIO[e.id] || [e.lore, ""];
    const art = CARD_ART[e.card] || PORTRAIT_ART?.[e.portrait] || "";
    const ability = String(e.effect || e.ability || "").replace(/^[^:]+:\s*/, "");
    return `<article class="cx-elite ${met ? "" : "cx-unmet"}">
      ${img(art, "cx-port")}
      <div class="cx-body">
        <small>${esc(e.faction || "")} · Act ${ROMAN[e.act]}</small><h4>${esc(e.name)}</h4>
        <p class="cx-who">${esc(bio[0])}</p>
        ${met ? `<p>${esc(bio[1])}</p>${connections(e.id)}${progress(e.id, e.card)}` : `<p class="cx-locked">Meet them on the road to learn more.</p>`}
        <details><summary>Card, heirloom and encounter</summary>
          <p><b>As an ally:</b> ${esc(ability)}</p>
          <p><b>Heirloom · ${esc(e.heirloom || e.trinket || "")}:</b> ${esc(e.heirloomEffect || "")}</p>
          ${e.rule ? `<p><b>As an enemy:</b> ${esc(e.rule)}</p>` : ""}
          ${(e.deck || []).map((w, i) => `<p class="cx-wave">Wave ${i + 1}: ${w.map((id) => esc(C[id]?.name || id)).join(" · ")}</p>`).join("")}
        </details>
        ${fate(e.id)}
      </div></article>`;
  }
  function namedCard([id, card, title]) {
    if (!seenElite(id)) return unknown("Named mercenary · not yet met", id === "brakkus" ? "A stranger on the Act I road is looking for someone." : "Hire them to learn more.");
    const p = prog(id), met = p.met >= 1;
    const lore = BIO[id][0];
    return `<article class="cx-elite ${met ? "" : "cx-unmet"}">
      ${img(CARD_ART[card], "cx-port")}
      <div class="cx-body"><small>Named mercenary</small><h4>${esc(title)}</h4>
        <p class="cx-who">${esc(lore)}</p>
        ${met ? `<p>${esc(BIO[id][1])}</p>${connections(id)}${progress(id, card)}` : `<p class="cx-locked">${id === "brakkus" ? "A stranger on the Act I road is looking for someone." : "Hire them to learn more."}</p>`}
      </div></article>`;
  }
  function person(name, sub, src, text, locked) {
    return `<article class="cx-person ${locked ? "cx-unmet" : ""}">${img(locked ? "" : src, "cx-port")}<div class="cx-body"><small>${esc(locked ? "Not yet met" : sub)}</small><h4>${esc(locked ? "???" : name)}</h4><p>${locked ? `<span class="cx-locked">${esc(locked)}</span>` : esc(text)}</p></div></article>`;
  }
  function heroes() {
    const S = rec(), st = story(), sp = SPK(), h = hist();
    const exposed = h.some((x) => x?.win && x.ending === "expose");
    const metDraghul = !!st.metDraghul || h.some((x) => x?.ending === "helion");
    const metHelion = !!st.brakkusHelion || Object.keys(S.endings || {}).length > 0 || ["saint", "warden", "abbot"].some((b) => (S.bosses || {})[b]);
    const silence = chapter() >= 3;
    const roster = window.tsEliteRoster || [];
    return `<p class="cx-intro">The people of the Riverside road: the ones who drink at the Horned Boar, the ones who sell you, the ones who fight beside you, and the things waiting under the abbey. Entries fill in as you meet them.</p>
      <h3 class="cx-h">The Horned Boar</h3><div class="cx-people">
        ${person("The Keeper", "Of the Horned Boar · narrator", sp.keeper?.img, "Shaven head, sharp eyes. He sells stories at five silver a tale and never refunds. He has watched every company leave through his door, and he knows more about the abbey trade than a tavern keeper should." + (window.tsChapterUnlocked?.(7, true) ? " Now you know why: Wren's agents choose their companies at his corner table, on his word, and he takes thirty silver for each one." : "") + (window.tsChapterUnlocked?.(9, true) ? " His true name is Orsound of the Tolling, the god the abbey rang for before Ca'lestra. A sliver of him escaped the night Helion sold his camp and took the keys of an empty inn. The night he turned back, again and again, was yours." : ""))}
        ${person("Reiner", "At the bar, as always", sp.reiner?.img, "The fat regular who laughs at everyone who takes the contract. “You wanna get killed, boy? Just jump down the next well.” He is the only one who mourns every company, in his own way. Mostly by drinking to it." + (window.tsChapterUnlocked?.(9, true) ? " He has drunk at a god's bar for fifteen years. The god still hasn't let him off his tab." : window.tsChapterUnlocked?.(7, true) ? " He keeps a list too: everyone who owes him a drink. It's longer than the keeper's book." : ""))}
        ${person("Stravos of Riverside", "Carpet and tapestry merchant", sp.stravos?.img, "“The most well-regarded tapestry and carpet seller in Tsáragor”, by his own account. Vain, frightened and never without wine. Skrall killed his guards and took his goods, and he follows the companies down the road hoping to get them back. He keeps being right about the danger.", h.length ? "" : "Finish a run to meet him.")}
        ${person("Factor Silas Wren", exposed ? "Your employer · exposed" : "Your employer", sp.wren?.img, "A soft-spoken caravan factor in good gloves, who signs every contract and every bill of sale. He believes he is the reasonable one, and he never lies. He only leaves things out." + (exposed ? " His chair at the corner table is empty now." : ""))}
      </div>
      <h3 class="cx-h">Powers on the road</h3><div class="cx-people">
        ${person("Ca'lestra", "The exiled goddess of silence", "", "She takes ears, voices and names. Her servants never speak names aloud, the abbey took its bells down for her, and the dead she takes make no sound at all.", silence ? "" : "Follow the escort's trail to learn what the abbey serves.")}
        ${person("Draghul, the Paymaster Below", "The exiled god of iron", sp.draghul?.img, "A demon who tempts by paying better than anyone else. Faraday pays mercenaries in coin and sells them when they're used up. Draghul pays in power, and takes his price a piece at a time.", metDraghul ? "" : "He makes his offers when things are darkest.")}
        ${person("Helion, the Golden Captain", "Draghul's champion", sp.helion?.img, "Once the most admired mercenary in Tsáragor: handsome, honest, the captain who always brought his people home. That is exactly why Draghul wanted him. He waits at the abbey gates.", metHelion ? "" : "Reach the end of the road.")}
        ${person("Skrall the Ravager", "Of Helion's company", sp.skrall?.img || CARD_ART.ts_skrall, "An old man with a ponytail and a grin too wide for his face, whose hands become war-axes when Draghul sings to him. He doesn't kill those who don't fight.", (S.monsters || {}).skrall || prog("brakkus").met || st.el?.brakkus ? "" : "Stravos has a story about a man with axes for hands.")}
      </div>
      <h3 class="cx-h">Named mercenaries</h3><p class="cx-sub">Each company's reward pool holds one of them, and their stories change with the paths you train them into.</p>
      <div class="cx-elites">${NAMED.map(namedCard).join("")}</div>
      ${[0, 1, 2].map((a) => `<h3 class="cx-h">Elites of Act ${ROMAN[a]} · ${esc(TS_DATA.acts[a].name)}</h3><div class="cx-elites">${roster.filter((e) => e.act === a).map(eliteCard).join("")}</div>`).join("")}
      <h3 class="cx-h">From the short stories</h3><p class="cx-sub">Lore only. Their stories are told elsewhere.</p><div class="cx-people">
        ${person("Khaled al-Kazim", "Guardsman of Basharra", "", "A guardsman investigating earless victims, and the cult of Ca'lestra behind them.")}
        ${person("Samir", "Guardsman of Basharra", "", "Khaled's wary fellow guardsman, who fears what confronting Ca'lestra's followers will cost.")}
      </div>`;
  }

  /* ── enemies ── */
  const line = (q) => (q || []).map(([, t]) => t).join(" ");
  const BOSS = Object.fromEntries(Object.entries(TS_DATA.bosses).map(([id, b]) => [id, [line(b.before.filter(([w]) => w === "boss").length ? b.before.filter(([w]) => w === "boss") : b.before), line(b.after)]]));
  const ACT1_ART = TS_DATA.bossPortraits;
  const MON_ACT = Object.fromEntries(Object.entries(TS_DATA.monsters).map(([k, m]) => [k, m.acts]));
  const MON_QUOTE = Object.fromEntries(Object.entries(TS_DATA.monsters).map(([k, m]) => [k, [m.poster, m.quote]]));
  const UNITS = TS_DATA.acts.map((a) => a.units);
  const bosses = () => TS_BOSSES.all();
  function unitTile(id, seen) {
    const c = C[id]; if (!c) return "";
    if (!seen) return `<article class="cx-unit cx-unmet cx-unknown"><span class="cx-face cx-blank cx-uart"><b>?</b></span><div><h5>???</h5><p class="cx-locked">Not yet seen on the road.</p></div></article>`;
    const tags = [c.guard && "Guard", c.charge && "Charge", ...["Deploy", "Deathrattle", "Formation", "Ritual"].filter((w) => new RegExp("\\b" + w + "\\s*:", "i").test(c.text || ""))].filter(Boolean);
    return `<article class="cx-unit">${img(CARD_ART[id], "cx-uart")}<div><h5>${esc(c.name)}</h5><span class="cx-stat">⚔ ${c.atk} · ♥ ${c.hp}</span>${tags.map((t) => `<span class="cx-tag">${t}</span>`).join("")}<p>${esc(c.text || "No special ability.")}</p></div></article>`;
  }
  function enemies() {
    const S = rec(), B2 = bosses(), acts = [["castellan", "matriarch", "abbess"], ["collector", "marshal", "pitchmaster"], ["warden", "abbot", "saint"]];
    const seen = seenFoes();
    const actNames = TS_DATA.acts.map((x) => [x.name, x.tagline]);
    return `<p class="cx-intro">Everything the road sends against you: the rank and file of each act, the monsters in their lairs, and the bosses who wait at the end of each act. Defeat a boss to read what you find afterwards.</p>` +
      [0, 1, 2].map((a) => {
        const bossHtml = acts[a].map((id) => {
          const d = B2[id]; if (!d) return "";
          if (!all() && !seen.bosses[id]) return unknown(`Act ${ROMAN[a]} boss · not yet faced`, "Waits at the end of the act. Reach it to learn more.", "cx-boss");
          const beaten = (S.bosses || {})[id] || 0;
          const art = d.unitId && CARD_ART[d.unitId] || d.portrait || ACT1_ART[id] || "";
          const q = BOSS[id] || ["", ""];
          return `<article class="cx-boss">${img(art, "cx-bart")}<div class="cx-body"><small>Act ${ROMAN[a]} boss${d.hp ? " · " + d.hp + " health" : ""}</small><h4>${esc(d.name)}</h4>${d.subtitle ? `<em>${esc(d.subtitle)}</em>` : ""}<blockquote>“${esc(q[0])}”</blockquote><p>${esc(d.rule || "")}</p>${beaten ? (q[1] ? `<p class="cx-after">${esc(q[1])}</p>` : "") + `<p class="cx-rec">Defeated ${beaten}×</p>` : `<p class="cx-locked">Not yet defeated.</p>`}</div></article>`;
        }).join("");
        const mons = Object.entries(window.tsMonsters || {}).filter(([k]) => (MON_ACT[k] || []).includes(a)).map(([k, m]) => {
          if (!all() && !seen.monsters[k]) return unknown("Monster lair · not yet found", "Somewhere off the road. Follow the rumours to its lair.", "cx-boss cx-mon");
          const slain = (S.monsters || {})[k] || 0, q = MON_QUOTE[k];
          return `<article class="cx-boss cx-mon">${img(CARD_ART[m.unit], "cx-bart")}<div class="cx-body"><small>Monster lair · ${esc(m.lair)}</small><h4>${esc(m.name)}</h4>${q ? `<blockquote>“${esc(q[1])}”<cite>${esc(q[0])}</cite></blockquote>` : ""}<p>${esc(m.rule)}</p><p class="cx-rec">${slain ? `Slain ${slain}×` : "Not yet slain"}</p></div></article>`;
        }).join("");
        const enc = (typeof ENCOUNTERS !== "undefined" && Array.isArray(ENCOUNTERS[a]) ? ENCOUNTERS[a] : []).map((e) => e.name).filter(Boolean);
        return `<section class="cx-act"><h3 class="cx-h">Act ${ROMAN[a]} · ${esc(actNames[a][0])}</h3><p class="cx-sub">${esc(actNames[a][1])}</p>
          <h4 class="cx-h4">Bosses</h4><div class="cx-bosses">${bossHtml}</div>
          ${mons ? `<h4 class="cx-h4">Monsters</h4><div class="cx-bosses">${mons}</div>` : ""}
          <h4 class="cx-h4">Rank and file</h4><div class="cx-units">${UNITS[a].map((id) => unitTile(id, all() || seen.foes[id])).join("")}</div>
          ${enc.length ? `<p class="cx-enc"><b>Road encounters:</b> ${enc.map(esc).join(" · ")}</p>` : ""}</section>`;
      }).join("");
  }

  const VIEWS = { companies, heroes, enemies };
  const priorCodex = window.codex;
  window.codex = codex = function (tab) {
    const r = priorCodex.apply(this, arguments);
    const view = VIEWS[tab];
    if (!view) return r;
    try {
      const main = document.querySelector("#modal .ts-codex-dialog .ts-codex-main");
      if (!main) return r;
      while (main.nextSibling) main.nextSibling.remove();
      main.querySelectorAll(":scope > :not(.codex-tabs)").forEach((n) => n.remove());
      main.insertAdjacentHTML("afterend", `<div class="cx cx-${tab}">${view()}</div>`);
      const h2 = main.parentElement.querySelector(":scope > h2");
      if (h2) h2.textContent = "Codex · " + { companies: "Companies & Captains", heroes: "Heroes & Villains", enemies: "Enemies" }[tab];
    } catch (e) { console.error("Codex:", e); }
    return r;
  };
})();
/* ── end ts-codex-v2 ── */
