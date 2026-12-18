/* Tales of Tsaragor — js/game/84-card-text.js
   Tidy card text (2026-12-18). Part 84, loads after 83-dev-tools.js, runs last on every card().

   Card text had grown messy: a keyword shown as a badge and again in the rules text ("Charge" badge
   over "Untamed. Charge. Pounce."), keyword explanations repeating the badge (Erase + "Venom: any
   unit it damages dies"), the same sentence twice, and a few lines of flavour in the rules box.
   One pass, on the finished card HTML:
     · every sentence that is only a keyword ("Charge." "Toll (1)." "Hit and Run.") becomes a badge,
       once, and leaves the rules text;
     · a sentence that only explains a badge the card already shows is dropped;
     · a sentence that repeats an earlier one is dropped;
     · flavour lines move to the card's lore (the art preview shows it). */
(function () {
  const KW = () => {
    const g = Object.keys(window.tsKeywords?.glossary?.() || {});
    return [...new Set([...g, "Erase", "Untamed", "Pounce", "Hit and Run", "Gang Up", "Grows Up", "Maul", "Trample", "Hibernate", "Roar", "Spiked", "Shatter", "Scarred", "Handler", "Penance", "Unbreakable", "Bone Ward", "Pike Wall", "Last Stand", "Last Charge", "Sneak", "Guard", "Charge", "Hunt", "Rise", "Retain", "Exhaust", "Rally", "Stitch", "Desertion", "Reap", "Hymn"])];
  };
  let kwRe = null;
  const kwOnly = () => (kwRe ||= new RegExp("^(" + KW().sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(\\s*\\(\\d+\\))?\\s*[.,]?$", "i"));
  const slug = (k) => String(k).toLowerCase().replace(/\(.*$/, "").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  const plain = (h) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  // a sentence that only explains a badge already on the card
  const EXPLAINS = {
    erase: /^(venom|erase)\s*:\s*any unit (it|she|he) damages dies( at once)?\.?$/i,
    guard: /^enemies must attack (it|this unit) first\.?$/i,
    sneak: /^ignores? (enemy )?guard( when attacking)?\.?$/i,
    charge: /^can attack (on )?the turn it (arrives|is deployed)\.?$/i,
    retain: /^(stays|is kept) in your hand at the end of (your|the) turn\.?$/i,
  };
  // flavour that had crept into the rules box (moved to lore)
  const REWORD = [[/^Only Armor saves it\.?$/i, "Armor still blocks it."]];
  const FLAVOUR = [/^something always follows him through\.?$/i, /^fifteen years, and not a day on you\.?$/i, /^the buyers' men\.?$/i, /^he keeps the buyers' accounts\.?$/i,
    /^one of the fevered\.?$/i, /^it doesn't feel the blows\.?$/i, /^built for companies that won't stay dead\.?$/i, /^it doesn't flinch\.?$/i, /^it can't hear you\.?$/i, /^the faraday watch, doing its job\.?$/i, /^carries the account book\.?$/i, /^built for wide companies: it rides down the weakest\.?$/i,
    /^they don't speak, and they don't stop\.?$/i, /^an old soldier whose shield bears no heraldry\.?$/i, /^called back out of the black water by the bells\.?$/i, /^the plague that faraday pays to keep away\.?$/i, /^pulled out of one of wren's wagons with wax still in their ears\.?$/i];

  function tidy(html, id) {
    if (!html || html.indexOf("ts-card-rules") < 0) return html;
    return html.replace(/(<div class="ts-card-info">)((?:<div class="ts-keywords">[\s\S]*?<\/div>)?)((?:<p class="ts-card-rules">[\s\S]*?<\/p>)+)/, (m, info, row, ps) => {
      const have = new Set([...row.matchAll(/class="ts-keyword[^"]*">([^<]+)</g)].map((x) => x[1].replace(/:$/, "").replace(/\s*\(\d+\)$/, "").trim().toLowerCase()));
      const add = [];
      const seen = new Set();
      const moved = [];
      const out = [...ps.matchAll(/<p class="ts-card-rules">([\s\S]*?)<\/p>/g)].map((pm) => {
        // split into sentences outside tags
        const parts = pm[1].split(/(?<=[.!?])\s+(?![^<]*>)/);
        const keep = [];
        for (const s of parts) {
          const t = plain(s);
          if (!t) continue;
          const low = t.toLowerCase().replace(/\s+/g, " ");
          const k = t.match(kwOnly());
          if (k) {
            const name = k[1].replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bAnd\b/, "and");
            const key = name.toLowerCase();
            if (!have.has(key) && !add.some((a) => a.toLowerCase().startsWith(key))) add.push(name + (k[2] ? " " + k[2].trim() : ""));
            continue;
          }
          if (Object.entries(EXPLAINS).some(([b, re]) => have.has(b) && re.test(t))) continue;
          if (FLAVOUR.some((re) => re.test(t))) { moved.push(t); continue; }
          // "Wither: Health damage…" under a Wither badge: the badge already names it
          const lab = t.match(/^([A-Z][A-Za-z ]+?)\s*:\s/);
          if (lab && have.has(lab[1].toLowerCase()) && !/^(deploy|death|deathrattle|alone|hold|held|fallen|rot|trophy|rally|penance|bone ward|toll|fuse|devour)$/i.test(lab[1])) {
            const rest = s.replace(new RegExp("^((?:<[^>]+>)*)" + lab[1] + "((?:<[^>]+>)*)\\s*:\\s*"), "$1$2").replace(/<span[^>]*>\s*<\/span>/g, "");
            const r = plain(rest);
            if (r && !seen.has(r.toLowerCase())) { seen.add(r.toLowerCase()); keep.push(rest.replace(/^((?:<[^>]+>)*)([a-z])/, (m0, tags, c) => tags + c.toUpperCase())); }
            continue;
          }
          if (seen.has(low)) continue;
          seen.add(low);
          const rw = REWORD.find(([re]) => re.test(t));
          keep.push(rw ? rw[1] : s);
        }
        // the same trigger twice ("Deploy: a. Deploy: b.") becomes one line ("Deploy: a, and b.")
        const merged = [], at = {};
        for (const s of keep) {
          const t = plain(s);
          const m2 = t.match(/^(Deploy|Death|Alone|Held|Hold \(\d+\)|Combined Arms \(\d+\)|Fallen \(\d+\)|Start of your turn)\s*:?\s+(.+)$/);
          if (m2 && at[m2[1]] !== undefined) {
            const rest = s.replace(new RegExp("^((?:<[^>]+>)*)" + m2[1].replace(/[()]/g, "\\$&") + "((?:<\\/[^>]+>)*)\\s*:?\\s*"), "$1$2").replace(/<span[^>]*>\s*<\/span>/g, "").trim();
            const i = at[m2[1]];
            const low1 = rest.replace(/^((?:<[^>]+>)*)([A-Z][a-z]+)/, (q, tags, w) => tags + (KW().some((k) => k.split(" ")[0] === w) ? w : w.toLowerCase()));
            merged[i] = merged[i].replace(/\.\s*$/, "").replace(/, and (?![\s\S]*, and )/, ", ") + ", and " + low1;
            continue;
          }
          if (m2) at[m2[1]] = merged.length;
          merged.push(s);
        }
        return merged.length ? `<p class="ts-card-rules">${merged.join(" ")}</p>` : "";
      }).join("");
      if (moved.length && id && typeof CARD_LORE !== "undefined" && !String(CARD_LORE[id] || "").includes(moved[0])) CARD_LORE[id] = (CARD_LORE[id] ? CARD_LORE[id] + " " : "") + moved.join(" ");
      const extra = add.map((w) => `<span class="ts-keyword ts-keyword-${slug(w)} ts-kw-${slug(w)}">${w}</span>`).join(" ");
      if (extra) row = row ? row.replace(/<\/div>$/, " " + extra + "</div>") : `<div class="ts-keywords">${extra}</div>`;
      return info + row + out;
    });
  }
  const prior = window.card;
  window.card = card = function (id) {
    const html = prior.apply(this, arguments);
    try { return tidy(html, id); } catch (e) { return html; }
  };
  window.tsTidyCardText = tidy;
})();
/* ── end ts-card-text ── */
