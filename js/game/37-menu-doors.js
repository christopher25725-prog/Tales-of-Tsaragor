/* Tales of Tsaragor — js/game/37-menu-doors.js: the main menu as three ways in.
   The title is centred over the campfire painting, with three large painted cards under it:
   with a run going, Continue (glowing), the Horned Boar and New contract; without one, the
   Horned Boar (glowing), the Chronicles of the Fallen and the Codex. Everything else is a row
   of links along the bottom. The game's own menu() only draws an empty frame
   (section.main-menu); this fills it. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ACT_ART = ["assets/2406e40da2a0.webp", "assets/1a7e804da608.webp", "assets/75eb0a304870.webp"];
  const BOAR_ART = "assets/9ca6556be592.webp", CAMP_ART = "assets/5790be2a2f6b.webp";
  const ROMAN = ["I", "II", "III"];
  const live = () => !!(typeof R !== "undefined" && R && !R.over);
  const story = () => { try { return TS_STORE.get("story") || {}; } catch (e) { return {}; } };

  function portrait() {
    try { return PORTRAIT_ART["cap_" + CAPTAIN_KEYS[R.company][R.captain]] || ""; } catch (e) { return ""; }
  }
  function card(o) {
    return `<button type="button" class="tsmd-card${o.hot ? " tsmd-hot" : ""}" data-go="${o.go}">` +
      `<span class="tsmd-art" style="background-image: url('${o.art}')"></span><span class="tsmd-veil"></span>` +
      (o.face ? `<img class="tsmd-face" src="${esc(o.face)}" alt="">` : "") +
      `<span class="tsmd-text"><small>${esc(o.kicker)}</small><b>${esc(o.name)}</b><i>${esc(o.line)}</i><em>${esc(o.cta)}</em></span></button>`;
  }
  function cards() {
    const tales = window.tsTales?.()?.have;
    const talesLine = tales ? `${tales} tale${tales === 1 ? "" : "s"} on your tab.` : "";
    const boar = (hot) => ({ go: "boar", hot, art: BOAR_ART, kicker: hot ? "WREN IS WAITING" : "BETWEEN RUNS", name: "The Horned Boar",
      line: [talesLine, hot ? "A contract and a pen at the corner table." : "The Keeper, your guests and the back room."].filter(Boolean).join(" "), cta: "Go inside →" });
    if (live()) {
      const act = Math.min(2, Math.max(0, R.act || 0));
      const where = R.finalPending ? "THE FINAL CHOICE" : R.row >= 0 && R.route ? `STAGE ${R.row + 1} OF ${R.route.length}` : "THE ROAD AHEAD";
      const actName = (window.TS_DATA?.acts?.[act]?.name || "").replace(/^The /, "the ");
      return [
        { go: "resume", hot: true, art: ACT_ART[act], face: portrait(), kicker: `ACT ${ROMAN[act]} · ${where}`, name: "Continue",
          line: `${CO[R.company]?.name || "Your company"} on ${actName}. ♥ ${R.hp}/${R.max}, ${R.gold} gold.`, cta: "Back to the road →" },
        boar(false),
        { go: "new", art: CAMP_ART, kicker: "REPLACES YOUR RUN", name: "New contract", line: "Choose a company and a captain, and sign Wren's contract.", cta: "Choose a company →" },
      ];
    }
    const h = (typeof M !== "undefined" && M?.history) || [];
    const last = h[0];
    const lastLine = last ? `${typeof last.company === "number" ? CO[last.company]?.name || "A company" : "A company"} ${last.win ? "came back." : "never did."} ${h.length} compan${h.length === 1 ? "y" : "ies"} in the book.` : "Every company that leaves the Boar is written down here.";
    return [
      boar(true),
      { go: "history", art: CAMP_ART, kicker: "CHRONICLES OF THE FALLEN", name: "The book", line: lastLine, cta: "Read the chronicles →" },
      { go: "codex", art: ACT_ART[0], kicker: "WHAT YOU'VE MET", name: "Codex", line: "Cards, foes, patrons and happenings from the road.", cta: "Open the codex →" },
    ];
  }

  function go(what, sec) {
    if (what === "resume") return resume();
    if (what === "boar") return window.tsBoar ? tsBoar() : newGame();
    if (what === "new") {
      // the very first contract is still offered at the Boar, with its prologue
      if (story().seen?.prologue) window.__tsBoarPass = true;
      return newGame();
    }
    if (what === "history") return history();
    if (what === "codex") return codex();
    if (what === "options") return options();
    if (what === "end") return endGame();
    if (what === "profile") {
      if (window.tsProfile) return window.tsProfile();
      // its file didn't load (a server hiccup): reload once, which fetches it again
      try { toast("The profile didn't load. Reloading…"); } catch (e) {}
      return setTimeout(() => location.reload(), 600);
    }
  }

  function build() {
    const sec = document.querySelector("#app section.main-menu");
    if (!sec || sec.querySelector(".tsmd")) return;
    sec.classList.add("tsmd-on");
    const list = cards();
    const shown = new Set(list.map((c) => c.go));
    let prof = "";
    try { const P = TS_STORE.profiles(); prof = P.list.find((p) => p.id === P.active)?.name || ""; } catch (e) {}
    const links = [
      ["codex", "Codex"], ["history", "Chronicles of the Fallen"], ["options", "Options"],
      ["profile", prof ? `Profile: ${prof}` : "Profile"], // the profile screen loads later (39-profile.js)
      ["end", "Leave the road"],
    ].filter((l) => l && !shown.has(l[0]));
    const box = document.createElement("div");
    box.className = "tsmd";
    box.innerHTML =
      `<div class="tsmd-title"><span>Tales of</span><h1>Tsaragor</h1><p>The Bellless Abbey</p></div>` +
      `<div class="tsmd-cards">${list.map(card).join("")}</div>` +
      `<nav class="tsmd-links" aria-label="More">${links.map(([k, t]) => `<button type="button" data-go="${k}">${esc(t)}</button>`).join("")}</nav>`;
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]");
      if (!b) return;
      try { go(b.dataset.go, sec); } catch (err) {
        console.error("Menu " + b.dataset.go, err);
        try { toast("That didn't open: " + (err && err.message) + " — tell Claude this line."); } catch (e2) {}
      }
    });
    sec.appendChild(box);
    // the thin gold frame around the screen
    if (!sec.querySelector(":scope > .tsu-frame")) sec.insertAdjacentHTML("beforeend", '<i class="tsu-frame" aria-hidden="true"></i>');
  }

  const priorMenu = menu;
  window.menu = menu = function () {
    const r = priorMenu.apply(this, arguments);
    try { build(); } catch (e) { console.error("Menu:", e); }
    return r;
  };
  // the first screen of all is the menu too: its frame was drawn before this file loaded
  if (document.querySelector("#app section.main-menu")) try { build(); } catch (e) {}
})();
/* ── end ts-menu-doors ── */
