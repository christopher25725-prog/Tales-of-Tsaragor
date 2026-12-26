/* Tales of Tsaragor — js/game/57-pages.js: long dialogs become books you page through.
   The Keeper's Tab, How to Play and Options used to be one long window you scrolled. Now:
   - tsBook(opts) turns a dialog's sections into page spreads that fit the window. Ribbons on
     top jump to a section (or, with toc, a contents page on the left lists the chapters);
     the corners, the arrow keys or the page buttons turn pages. Nothing scrolls.
   - The Keeper's Tab and How to Play are drawn by their own code as before and then poured
     into a book here, so their text stays in one place.
   - Options is drawn here: three columns of levers, volume notches, the enemy turn speed,
     and the music credits on a page of their own.
   Every one of them closes with its Back button, Escape, or a click outside. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
  const remembered = {}; // book key → the section it was last open on
  let book = null; // the open book's state

  const dialogEl = () => document.querySelector("#modal .dialog");
  const isOpen = () => !!book && book.dialog.isConnected && !document.getElementById("modal")?.classList.contains("hidden");

  /* ════════ the book ════════
     opts: { key, cls, kicker, title, head (html), sections: [{ name, nodes: [Element] }],
             toc: bool, back: { label, fn }, start: { section } | { node } } */
  window.tsBook = function (opts) {
    const dialog = dialogEl();
    if (!dialog) return;
    for (const s of opts.sections) s.nodes.forEach((n) => n.remove());
    dialog.className = "dialog wide tsbk " + (opts.cls || "") + (opts.toc ? " tsbk-toc" : "");
    dialog.innerHTML =
      (opts.toc ? "" : `<nav class="tsbk-tabs" aria-label="Sections">${opts.sections.map((s, i) => `<button type="button" data-sec="${i}">${esc(s.name)}</button>`).join("")}</nav>`) +
      `<div class="tsbk-book"><div class="tsbk-paper">` +
      `<div class="tsbk-head"><div><small>${esc(opts.kicker || "")}</small><h2>${esc(opts.title || "")}</h2></div><div class="tsbk-right">${opts.head || ""}</div></div>` +
      `<div class="tsbk-spread"></div>` +
      `<div class="tsbk-foot"><button type="button" class="tsbk-prev"></button><span class="tsbk-at"></span><button type="button" class="tsbk-next"></button></div>` +
      `</div><button type="button" class="tsbk-corner tsbk-corner-l" aria-label="Previous page"></button><button type="button" class="tsbk-corner tsbk-corner-r" aria-label="Next page"></button></div>` +
      `<div class="tsbk-backrow"><button type="button" class="tsbk-back">${esc(opts.back?.label || "Back")}</button></div>`;
    book = { opts, dialog, spreads: [], at: 0 };
    dialog.querySelector(".tsbk-back").onclick = () => leave();
    dialog.querySelector(".tsbk-prev").onclick = dialog.querySelector(".tsbk-corner-l").onclick = () => turn(-1);
    dialog.querySelector(".tsbk-next").onclick = dialog.querySelector(".tsbk-corner-r").onclick = () => turn(1);
    dialog.querySelector(".tsbk-tabs")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sec]");
      if (b) jumpTo(+b.dataset.sec);
    });
    paginate();
    let start = 0;
    const st = opts.start || (remembered[opts.key] != null ? { section: remembered[opts.key] } : null);
    if (st?.node) start = Math.max(0, book.spreads.findIndex((s) => s.pages.some((p) => p.includes(st.node))));
    else if (st?.section != null) {
      const i = typeof st.section === "number" ? st.section : opts.sections.findIndex((s) => s.name === st.section);
      start = Math.max(0, book.spreads.findIndex((s) => s.sec === i));
    }
    show(start);
    return book;
  };

  function perSpread(spread) {
    return book.opts.toc || spread.clientWidth < 760 ? 1 : 2;
  }
  // pour every section's blocks into pages that fit; each section starts on a new spread
  function paginate() {
    const spread = book.dialog.querySelector(".tsbk-spread");
    const per = perSpread(spread);
    spread.innerHTML = "";
    spread.style.setProperty("--tsbk-per", per);
    if (book.opts.toc) spread.insertAdjacentHTML("beforeend", `<nav class="tsbk-page tsbk-contents" aria-label="Chapters"></nav>`);
    const page = document.createElement("div");
    page.className = "tsbk-page tsbk-measure";
    spread.appendChild(page);
    const full = () => page.scrollHeight > page.clientHeight + 1;
    const spreads = [];
    book.opts.sections.forEach((s, si) => {
      const pages = [];
      let cur = [];
      page.innerHTML = "";
      for (const n of s.nodes) {
        // a block marked tsbk-break starts a fresh page
        if (n.classList?.contains("tsbk-break") && cur.length) {
          pages.push(cur);
          page.innerHTML = "";
          cur = [];
        }
        page.appendChild(n);
        if (full() && cur.length) {
          n.remove();
          pages.push(cur);
          page.innerHTML = "";
          cur = [];
          page.appendChild(n);
        }
        cur.push(n);
      }
      if (cur.length || !pages.length) pages.push(cur);
      page.innerHTML = "";
      for (let i = 0; i < pages.length; i += per) spreads.push({ sec: si, part: i / per, parts: Math.ceil(pages.length / per), pages: pages.slice(i, i + per) });
    });
    page.remove();
    book.spreads = spreads;
    book.per = per;
  }
  function show(i) {
    const { dialog, opts, spreads } = book;
    book.at = i = Math.max(0, Math.min(spreads.length - 1, i));
    const sp = spreads[i], spread = dialog.querySelector(".tsbk-spread");
    spread.querySelectorAll(".tsbk-page:not(.tsbk-contents)").forEach((p) => p.remove());
    for (let k = 0; k < book.per; k++) {
      const p = document.createElement("div");
      p.className = "tsbk-page";
      (sp.pages[k] || []).forEach((n) => p.appendChild(n));
      if (!sp.pages[k]?.length) p.classList.add("tsbk-blank");
      spread.appendChild(p);
    }
    remembered[opts.key] = sp.sec;
    if (opts.toc) {
      dialog.querySelector(".tsbk-contents").innerHTML = opts.sections.map((s, k) =>
        `<button type="button" data-sec="${k}" class="${k === sp.sec ? "on" : ""}"><i>${ROMAN[k] || k + 1}</i><b>${esc(s.name)}</b><span></span><em>${spreads.findIndex((x) => x.sec === k) + 1}</em></button>`).join("");
      dialog.querySelector(".tsbk-contents").onclick = (e) => { const b = e.target.closest("[data-sec]"); if (b) jumpTo(+b.dataset.sec); };
    }
    dialog.querySelectorAll(".tsbk-tabs [data-sec]").forEach((b) => b.classList.toggle("on", +b.dataset.sec === sp.sec));
    const name = (k) => opts.sections[spreads[k].sec].name;
    const label = (k, dir) => (k < 0 || k >= spreads.length ? "" : spreads[k].sec === sp.sec ? (dir < 0 ? "Previous page" : "Next page") : (opts.toc ? (ROMAN[spreads[k].sec] || "") + " · " : "") + name(k));
    const prev = dialog.querySelector(".tsbk-prev"), next = dialog.querySelector(".tsbk-next");
    prev.textContent = label(i - 1, -1) ? "◂ " + label(i - 1, -1) : "";
    next.textContent = label(i + 1, 1) ? label(i + 1, 1) + " ▸" : "";
    prev.disabled = i === 0;
    next.disabled = i === spreads.length - 1;
    dialog.querySelector(".tsbk-corner-l").hidden = i === 0;
    dialog.querySelector(".tsbk-corner-r").hidden = i === spreads.length - 1;
    dialog.querySelector(".tsbk-at").textContent =
      (opts.toc ? `Chapter ${ROMAN[sp.sec] || sp.sec + 1} of ${ROMAN[opts.sections.length - 1] || opts.sections.length}` : `${name(i)}`) +
      (sp.parts > 1 ? ` · page ${sp.part + 1} of ${sp.parts}` : "");
  }
  const turn = (d) => isOpen() && show(book.at + d);
  const jumpTo = (sec) => show(book.spreads.findIndex((s) => s.sec === sec));
  function leave() {
    const fn = book?.opts.back?.fn;
    book = null;
    if (fn) fn(); else closeModal();
  }
  window.tsBookLeave = () => isOpen() && leave();

  // keys: arrows and page keys turn, Escape goes back
  document.addEventListener("keydown", (e) => {
    if (!isOpen() || e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { turn(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { turn(-1); e.preventDefault(); }
    else if (e.key === "Escape") { leave(); e.preventDefault(); }
  });
  // a click outside the book (or the Options board) goes back
  document.getElementById("modal")?.addEventListener("click", (e) => {
    if (e.target.id !== "modal") return;
    if (isOpen()) leave();
    else if (dialogEl()?.classList.contains("tsop")) closeModal();
  });
  // a new window size: pour the pages again, keeping the first block in view
  let again = 0;
  const repour = () => {
    if (!isOpen()) return;
    clearTimeout(again);
    again = setTimeout(() => {
      if (!isOpen()) return;
      const first = book.spreads[book.at]?.pages.flat()[0];
      book.spreads.forEach((s) => s.pages.flat().forEach((n) => n.remove()));
      paginate();
      show(Math.max(0, book.spreads.findIndex((s) => s.pages.some((p) => p.includes(first)))));
    }, 120);
  };
  window.addEventListener("tsz:change", repour);
  window.addEventListener("resize", repour);
  // anything else drawn into the modal closes the book
  new MutationObserver(() => { if (book && !book.dialog.isConnected) book = null; }).observe(document.getElementById("modal") || document.body, { childList: true });

  /* ════════ the Keeper's Tab ════════ */
  const priorTab = window.tsKeeperTab;
  if (priorTab) window.tsKeeperTab = function (focus) {
    const r = priorTab.apply(this, arguments);
    try {
      const root = document.querySelector("#modal .tsk-tab");
      if (!root) return r;
      const count = root.querySelector(".tsk-count"), how = root.querySelector(".tsk-how"), quote = root.querySelector(":scope > .tsk-intro");
      const tales = (count?.textContent.match(/(\d+)\s+tales?/) || [])[1] ?? "0";
      const told = count?.querySelector("i")?.textContent.replace(/^\s*·\s*/, "") || "";
      const sections = [];
      let cur = null;
      for (const el of [...root.children]) {
        if (el.matches("h3")) { cur = { name: el.textContent.trim(), nodes: [el] }; sections.push(cur); continue; }
        if (!cur) continue;
        if (el.matches(".tsk-items, .tsk-guests")) cur.nodes.push(...el.children);
        else cur.nodes.push(el);
      }
      if (quote && sections[0]) { quote.classList.add("tsbk-quote"); sections[0].nodes.splice(1, 0, quote); }
      let start = null;
      if (focus === "guests") start = { section: "A guest for the road" };
      else if (focus) { const n = root.querySelector(`.tsk-item[data-id="${CSS.escape(String(focus))}"]`); if (n) start = { node: n }; }
      tsBook({
        key: "keeper", cls: "tsbk-keeper", kicker: "The Horned Boar · at the bar", title: "The Keeper's Tab", sections, start,
        head: `<div class="tsbk-tales"><span>On your tab</span><b>${esc(tales)} tale${tales === "1" ? "" : "s"}</b>${told ? `<i>${esc(told)}</i>` : ""}</div>${how ? `<p class="tsbk-how">${esc(how.textContent.trim())}</p>` : ""}`,
        back: { label: "Back to the bar" },
      });
    } catch (e) { console.error("Keeper's Tab book:", e); }
    return r;
  };

  /* ════════ How to Play ════════ */
  const priorHelp = window.help;
  window.help = help = function () {
    const fromOptions = !!document.querySelector("#modal .tsop:not(.hidden)") && !document.getElementById("modal")?.classList.contains("hidden");
    const r = priorHelp.apply(this, arguments);
    try {
      const d = dialogEl();
      if (!d) return r;
      d.querySelectorAll(".actions, .rule, .close").forEach((n) => n.remove());
      const art = d.querySelector(".ts-manual-art");
      const all = [...d.querySelectorAll(".ts-field-manual > *, .dialog > *")].filter((n) => !n.matches(".ts-field-manual, small, h2"));
      const sections = [];
      let cur = null;
      for (const el of all) {
        if (el === art) continue;
        if (el.matches("h3")) {
          const k = sections.length;
          const head = document.createElement("div");
          head.className = "tsbk-chap";
          head.innerHTML = `<small>Chapter ${ROMAN[k] || k + 1}</small>`;
          head.appendChild(el);
          el.textContent = el.textContent.replace(/^New:\s*/i, "").trim().replace(/^./, (c) => c.toUpperCase());
          cur = { name: el.textContent, nodes: [head] };
          sections.push(cur);
          continue;
        }
        if (!cur) continue;
        if (el.matches(".ts-manual-keywords")) [...el.children].forEach((k) => { k.classList.add("tsbk-kw"); cur.nodes.push(k); });
        else cur.nodes.push(el);
      }
      if (art && sections[0]) { art.classList.add("tsbk-art"); sections[0].nodes.splice(1, 0, art); }
      const combat = sections.find((s) => /^Cards/.test(s.name));
      if (combat && typeof card === "function" && C.guard) {
        const fig = document.createElement("figure");
        fig.className = "tsbk-anatomy";
        fig.innerHTML = `<div class="tsbk-anat-card">${card("guard")}</div>` +
          `<figcaption class="a-cost"><b>Energy</b>Its cost. Energy refills each turn.</figcaption>` +
          `<figcaption class="a-text"><b>Effect</b>Keywords and what it does.</figcaption>` +
          `<figcaption class="a-atk"><b>Attack · Health</b>The damage it deals, and the hits it can take.</figcaption>`;
        fig.querySelectorAll("[tabindex]").forEach((n) => n.removeAttribute("tabindex"));
        combat.nodes.splice(1, 0, fig);
      }
      tsBook({
        key: "manual", cls: "tsbk-manual", toc: true, kicker: "Field manual · Tales of Tsaragor", title: "How to Play", sections,
        back: fromOptions ? { label: "Back to Options", fn: () => options() } : { label: "Close the manual" },
      });
    } catch (e) { console.error("Field manual:", e); }
    return r;
  };

  /* ════════ Options ════════ */
  let page = "main";
  function lever(id, label, desc, on, act) {
    return `<div class="tsop-row"><div><b>${esc(label)}</b><span>${esc(desc)}</span></div>` +
      `<button type="button" class="tsop-lever ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="${act}" id="${id}"><i></i></button></div>`;
  }
  function render() {
    const d = dialogEl();
    if (!d) return;
    d.className = "dialog tsop";
    const close = `<div class="tsbk-backrow"><button type="button" class="tsbk-back" data-act="${page === "main" ? "close" : "main"}">${page === "main" ? "Back" : "Back to Options"}</button></div>`;
    if (page === "credits") {
      const list = window.tsMusicCredits || [];
      d.innerHTML = `<div class="tsop-board"><small>Game settings</small><h2>Music credits</h2><ul class="tsop-credits">${list.map((c) => `<li><b>${esc(c.title)}</b> by ${esc(c.who)} · <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.lic)}</a></li>`).join("")}</ul><p class="tsop-note">Free music from OpenGameArt.org. The bard's songs were made for this game.</p></div>${close}`;
      return;
    }
    if (page === "saves") {
      const n = TS_STORE.profiles().list.length;
      d.innerHTML = `<div class="tsop-board"><small>Game settings</small><h2>Your saves</h2><p class="tsop-note">Your saves live only in this browser. A backup is one file with ${n === 1 ? "your profile" : `all ${n} profiles`}: runs, unlocks, story, records and options.</p>` +
        (restoring
          ? `<p class="tsop-note"><b>Restore the backup from ${esc(restoring.when)}?</b> It replaces every profile and save you have now.</p><div class="tsop-links"><button type="button" data-act="restore-yes">Replace my saves with this backup <span>▸</span></button><button type="button" data-act="restore-no">Keep my saves as they are <span>▸</span></button></div>`
          : `<div class="tsop-links"><button type="button" data-act="backup">Back up to a file <span>▸</span></button><button type="button" data-act="restore">Restore from a file <span>▸</span></button></div>`) +
        `<p class="tsop-note" role="status">${esc(saveMsg)}</p></div>${close}`;
      return;
    }
    const vol = Math.round((O.musicVolume ?? 0.28) * 10);
    const sp = O.enemySpeed === 0 ? 0 : O.enemySpeed === 2 ? 2 : 1;
    let playing = "";
    try { playing = MUSIC_TRACKS[wantedMusic() || "menu"]?.title || ""; } catch (e) {}
    const loops = (() => { try { return Object.values(MUSIC_TRACKS).filter((t) => t.src).length; } catch (e) { return 0; } })();
    d.innerHTML = `<div class="tsop-board"><small>Game settings</small><h2>Options</h2><div class="tsop-cols">` +
      `<section><h3>Sound</h3>` +
        lever("tsop-sound", "Sound effects", "Swords, coins and doors.", !!O.sound, "sound") +
        lever("music-options-toggle", "Soundtrack", `${loops || "Instrumental"} loops, chosen by where you are.`, !!O.music, "music") +
        `<div class="tsop-row tsop-vol"><div><b>Music volume</b><span id="music-volume-label">${vol * 10}%</span></div>` +
        `<div class="tsop-pips" role="slider" tabindex="0" aria-label="Music volume" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${vol}">${Array.from({ length: 10 }, (_, i) => `<button type="button" tabindex="-1" data-vol="${i + 1}" style="--i:${i}" class="${i < vol ? "on" : ""}" aria-label="${(i + 1) * 10}%"></button>`).join("")}</div></div>` +
        (playing ? `<p class="tsop-now">Now playing · <b id="music-current-track">${esc(playing)}</b></p>` : "") +
        `<div class="tsop-links"><button type="button" data-act="saves">Back up your saves <span>▸</span></button></div>` +
      `</section><section><h3>Battle</h3>` +
        lever("tsop-motion", "Combat animations", "Cards lunge, hits shake.", !O.motion, "motion") +
        `<div class="tsop-row tsop-seg-row"><div><b>Battle speed</b><span>Enemy turns and your own attacks.</span></div><div class="tsop-seg" role="radiogroup" aria-label="Battle speed">` +
          [[1, "1×"], [2, "2×"], [0, "Skip"]].map(([v, t]) => `<button type="button" role="radio" aria-checked="${sp === v}" class="${sp === v ? "on" : ""}" data-speed="${v}">${t}</button>`).join("") + `</div></div>` +
        lever("ts-turn-animation-toggle", "Turn animations", "The banner when a turn begins.", O.turnAnimations !== false, "turns") +
        lever("tsop-bigcards", "Large hand cards", "Bigger cards in your hand and bigger Attack and Health numbers.", !!O.bigCards, "bigCards") +
      `</section><section><h3>Reading</h3>` +
        lever("tsop-intro", "Intro when the game starts", "The short opening before the main menu. Click or press any key to skip it.", !O.noIntro, "intro") +
        lever("tsop-cursor", "Game cursor", "An iron-and-gold pointer instead of your desktop's.", !O.noCursor, "cursor") +
        lever("tsop-notes", "Field notes", "Short notes the first time something new happens on the road. Turning this on again shows every note once more.", !O.noNotes, "notes") +
        lever("tsop-large", "Larger reading text", "For story scenes and card text.", !!O.largeText, "largeText") +
        `<div class="tsop-links"><button type="button" data-act="help">How to Play <span>▸</span></button><button type="button" data-act="credits">Music credits <span>▸</span></button><button type="button" onclick="tsIntro(true)">Watch the intro <span>▸</span></button></div>` +
      `</section></div><p class="tsop-note">Preferences, captain unlocks and your current run are saved in this browser. <button type="button" class="tsop-dev" data-act="dev">Developer mode</button></p></div>${close}`;
  }
  // Options → Your saves: every profile to one file and back
  let restoring = null, saveMsg = "";
  function backupSaves() {
    try {
      const n = new Date(), p = (v) => String(v).padStart(2, "0"), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([TS_STORE.backupAll()], { type: "application/json" }));
      a.download = `Tales of Tsaragor backup ${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      saveMsg = "Saved to your Downloads folder.";
    } catch (e) { saveMsg = "The backup couldn't be made: " + e.message; }
    render();
  }
  function pickBackup() {
    const i = document.createElement("input");
    i.type = "file"; i.accept = ".json,application/json";
    i.onchange = async () => {
      if (!i.files[0]) return;
      try {
        const json = await i.files[0].text(), b = TS_STORE.readBackup(json), when = new Date(b.exported);
        restoring = { json, when: isNaN(when) ? "that file" : when.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }) };
        saveMsg = "";
      } catch (e) { restoring = null; saveMsg = "That file isn't a Tales of Tsaragor backup. Nothing was changed."; }
      if (page === "saves") render();
    };
    i.click();
  }
  function restoreSaves() {
    try { TS_STORE.restoreAll(restoring.json); return location.reload(); }
    catch (e) { restoring = null; saveMsg = "The backup couldn't be restored. Your saves are unchanged."; render(); }
  }
  function act(e) {
    const t = e.target.closest("[data-act], [data-vol], [data-speed]");
    if (!t) return;
    if (t.dataset.vol) { setMusicVolume(+t.dataset.vol * 10); return render(); }
    if (t.dataset.speed != null) { O.enemySpeed = +t.dataset.speed; persist(OPT_KEY, O); return render(); }
    switch (t.dataset.act) {
      case "sound": case "motion": case "largeText": O[t.dataset.act] = !O[t.dataset.act]; persist(OPT_KEY, O); prefs(); return render();
      case "music": toggleMusic(); return render();
      case "turns": O.turnAnimations = O.turnAnimations === false; persist(OPT_KEY, O); return render();
      case "intro": O.noIntro = !O.noIntro; persist(OPT_KEY, O); return render();
      case "cursor": O.noCursor = !O.noCursor; document.body.classList.toggle("ts-cursor", !O.noCursor); persist(OPT_KEY, O); return render();
      case "notes": O.noNotes = !O.noNotes; if (!O.noNotes) window.tsResetFieldNotes?.(); persist(OPT_KEY, O); return render();
      case "bigCards": O.bigCards = !O.bigCards; persist(OPT_KEY, O); prefs(); if (typeof B !== "undefined" && B) renderBattle(); return render();
      case "help": return help();
      case "credits": page = "credits"; return render();
      case "saves": page = "saves"; restoring = null; saveMsg = ""; return render();
      case "backup": return backupSaves();
      case "restore": return pickBackup();
      case "restore-yes": return restoreSaves();
      case "restore-no": restoring = null; saveMsg = "Nothing was changed."; return render();
      case "main": page = "main"; return render();
      case "close": return closeModal();
      case "dev": closeModal(); return tsDevHub();
    }
  }
  window.options = options = function () {
    page = "main";
    modal("");
    const d = dialogEl();
    if (!d) return;
    render();
    d.addEventListener("click", act);
    d.addEventListener("keydown", (e) => {
      const pips = e.target.closest?.(".tsop-pips");
      if (pips && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
        const v = Math.round((O.musicVolume ?? 0) * 10) + (/Right|Up/.test(e.key) ? 1 : -1);
        setMusicVolume(Math.max(0, Math.min(10, v)) * 10);
        render();
        dialogEl()?.querySelector(".tsop-pips")?.focus();
        e.preventDefault();
      }
    });
  };
  // Escape on the Options board: from a sub-page back to Options, else close
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || !dialogEl()?.classList.contains("tsop") || document.getElementById("modal")?.classList.contains("hidden")) return;
    if (page === "main") closeModal(); else { page = "main"; render(); }
    e.preventDefault();
  });
  // Escape closes every other window too, the way its ✕ does. A window without a ✕ wants an answer and stays.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const m = document.getElementById("modal");
    if (!m || m.classList.contains("hidden")) return;
    const x = m.querySelector(".dialog > .close, .dialog .close");
    if (!x || !x.offsetWidth) return;
    x.click();
    e.preventDefault();
  });
  // the old option() re-opened the dialog; keep it pointing here
  window.option = option = function (k) { O[k] = !O[k]; persist(OPT_KEY, O); prefs(); options(); };
})();
/* ── end ts-pages ── */
