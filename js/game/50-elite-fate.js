/* ── ts-elite-fate: an elite's fate as three panels ──
   After an elite falls, 04-patches-elites-bosses shows section.ts-fate-screen (name, lore,
   three text buttons). This wraps rewards() and redraws that screen: the elite's portrait down
   the left with their name, story and who they're tied to; on the right three panels,
   Recruit (their unit card, their oath, their story going on), Spare (the gold and healing at
   the next battle) and Kill (the heirloom with its picture and effect). Each button calls the
   game's own tsChooseEliteFate. */
(function () {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || CARD_ART[baseCardId(k)])) || (typeof EMBEDDED_ASSETS !== "undefined" && C[k] && EMBEDDED_ASSETS[C[k].img]) || "";
  const HAND = `<svg width="64" height="64" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#9ec1e8" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11m0-1V5a1.5 1.5 0 0 1 3 0v5m0-.5V6a1.5 1.5 0 0 1 3 0v6m0-3.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.3 14.6a1.5 1.5 0 0 1 2.4-1.8L7 14.5"/></svg>`;

  // the person or group an elite is tied to: a face when it's someone we have a picture of
  function tie(e) {
    const [who, what] = String(e.link || "").split(" · ");
    if (!who) return "";
    const ro = window.tsEliteRoster || [];
    const other = ro.find((x) => x.short === who || x.name === who);
    let img = other ? other.uniquePortrait || art(other.card) : "";
    if (!img) {
      const id = Object.keys(C).find((k) => C[k]?.name === who && !String(k).startsWith("trained:"));
      if (id) img = art(id);
    }
    return `<div class="tsef-tie">${img ? `<img src="${esc(img)}" alt="">` : ""}<span>Tied to <b>${esc(who)}</b>${what ? " · " + esc(what) : ""}</span></div>`;
  }

  function panel(kind, kicker, top, title, lines, label) {
    return `<div class="tsef-p tsef-${kind}"><span class="tsef-k">${kicker}</span><div class="tsef-top">${top}</div><h2>${esc(title)}</h2><ul>${lines.map((l) => `<li>${l}</li>`).join("")}</ul><span class="tsef-gap"></span><button type="button" class="cxt-b tsef-go" onclick="tsChooseEliteFate('${kind}')">${esc(label)}</button></div>`;
  }

  function draw() {
    const sec = document.querySelector("#app > .ts-fate-screen");
    const e = (window.tsEliteRoster || []).find((x) => x.id === R?.reward?.champion);
    if (!sec || !e || sec.classList.contains("tsef")) return;
    const short = e.short || e.name;
    // what the screen calls them: the first name, or the whole name for "The …", "Mother …", "Sister …"
    const whole = /^(the|mother|sister|brother|father|old)\s/i.test(short);
    const Start = whole ? short : short.split(" ")[0];
    const first = whole ? short.replace(/^The /, "the ") : Start;
    const portrait = e.uniquePortrait || art(e.card);
    const tr = T[e.relic];
    const trArt = typeof PORTRAIT_ART !== "undefined" ? PORTRAIT_ART["t_" + e.relic] : "";
    const story = !!window.TS_ELITE_STORY?.[e.id];
    const tieLine = TS_DATA?.elites?.[e.id]?.tie || "";
    const recruit = panel("recruit", "Recruit", C[e.card] ? `<div class="tsef-card">${card(e.card)}</div>` : "", `${Start} joins you`, [
      "A unique unit for your deck",
      `${esc(String(e.quest || "").replace(/\.$/, ""))} · <b class="g">20 gold</b>`,
      ...(story ? [`${esc(Start)}'s story goes on at the Horned Boar`] : []),
    ], "Recruit " + first);
    const spare = panel("spare", "Spare", `<div class="tsef-ring">${HAND}</div>`, "You let them go", [
      `Their contacts bring <b class="g">12 gold</b> and <b class="h">3 healing</b> at your next battle`,
      `${esc(Start)} walks away. You may meet again`,
    ], "Spare " + first);
    const kill = panel("kill", "Kill · heirloom", trArt ? `<div class="tsef-medal"><img src="${esc(trArt)}" alt=""></div>` : "", tr?.name || e.trinket || "Their heirloom", [
      tr?.text ? esc(tr.text) : "A unique relic",
      `${esc(Start)}'s story ends here`,
    ], "Kill " + first);
    sec.className = "selection ts-fate-screen tsef";
    sec.innerHTML = `<div class="tsef-left">${portrait ? `<img class="tsef-face" src="${esc(portrait)}" alt="${esc(short)}">` : ""}<div class="tsef-shade"></div>
<div class="tsef-who"><span class="tsef-k">Elite defeated · one fate, one reward</span><h1>${esc(e.name)}</h1><p>${esc(e.lore || "")}${tieLine ? " " + esc(tieLine) : ""}</p>${tie(e)}</div></div>
<div class="tsef-right"><div class="tsef-head"><h2>What becomes of ${esc(short)}?</h2><p>You only get one. It's final for this run, and the Horned Boar will remember it.</p></div>
<div class="tsef-row">${recruit}${spare}${kill}</div></div>`;
  }

  const prior = window.rewards || rewards;
  window.rewards = rewards = function () {
    const r = prior.apply(this, arguments);
    if (R?.reward?.stage === "ts-elite-fate") draw();
    return r;
  };
  // after a won elite fight the old screen is drawn straight away, without rewards(): watch for it
  const app = document.getElementById("app");
  if (app) new MutationObserver(() => { if (R?.reward?.stage === "ts-elite-fate" && app.querySelector(":scope > .ts-fate-screen:not(.tsef)")) draw(); }).observe(app, { childList: true });
})();
/* ── end ts-elite-fate ── */
