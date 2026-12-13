// CSS cascade survey: opens every style-snapshot screen at several window sizes, with hover,
// focus and active forced on every element (so state rules count as competitors too), and asks
// Chromium which rules match each element. For every !important declaration it records whether
// it could lose the !important without changing what wins anywhere it was seen:
//   - no inline style competes for the same property,
//   - no other !important declaration that it currently beats competes for it, and
//   - it beats every normal competitor on specificity and source order,
//   unless a stateless !important declaration always beats it there anyway.
// It also records, for every declaration, whether it ever wins anywhere.
// Usage: node tools/css-cascade.js out.json [worker-index worker-count]
// Results only cover the screens and sizes surveyed: treat them as evidence, and re-check
// the look with `npm run test:style` after any change made from them.
const fs = require('fs'), path = require('path');
const { chromium, launchOpts } = require('./pw.js');
const { SCENARIOS, VIEWPORTS, capture } = require('./style-snapshot.js');

const SIZES = {
  w390: [390, 844], w560: [560, 900], w700: [700, 900], w880: [880, 900], w1000: [1000, 900],
  w1080: [1080, 800], w1440: [1440, 900], w1440s: [1440, 780], w1920: [1920, 1080], w2560: [2560, 1440],
};
for (const [k, [width, height]] of Object.entries(SIZES)) VIEWPORTS[k] = { width, height };
const ROOT = path.join(__dirname, '..');
const STATES = ['hover', 'focus', 'active', 'focus-within', 'focus-visible'];
const STATEFUL = /:(hover|focus|active|focus-within|focus-visible)\b/;

const [out, wi = '0', wn = '1'] = process.argv.slice(2);
const files = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/href="(css\/[^"]+\.css)"/g)].map((m) => m[1]);
const text = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const lineStarts = Object.fromEntries(files.map((f) => { const s = [0]; const t = text[f]; for (let i = 0; i < t.length; i++) if (t[i] === '\n') s.push(i + 1); return [f, s]; }));

// specificity of a selector, as [ids, classes/attributes/pseudo-classes, types/pseudo-elements]
function spec(sel) {
  let a = 0, b = 0, c = 0;
  let s = sel;
  // :is()/:not()/:has(): the most specific argument; :where(): nothing
  s = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '');
  s = s.replace(/:(is|not|has)\(((?:[^()]|\([^()]*\))*)\)/g, (m, k, inner) => {
    const best = inner.split(',').map((x) => spec(x.trim())).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]).pop() || [0, 0, 0];
    a += best[0]; b += best[1]; c += best[2];
    return '';
  });
  s = s.replace(/\[[^\]]*\]/g, () => { b++; return ''; });
  s = s.replace(/::[\w-]+(\([^)]*\))?/g, () => { c++; return ''; });
  s = s.replace(/:(before|after|first-line|first-letter)\b/g, () => { c++; return ''; });
  s = s.replace(/:[\w-]+(\((?:[^()]|\([^()]*\))*\))?/g, () => { b++; return ''; });
  s = s.replace(/#[\w-]+/g, () => { a++; return ''; });
  s = s.replace(/\.[\w-]+/g, () => { b++; return ''; });
  s.replace(/(^|[\s>+~])([a-zA-Z][\w-]*)/g, () => { c++; return ''; });
  return [a, b, c];
}
// logical properties compete with their physical twins (left-to-right, horizontal text)
const physical = (n) => n
  .replace(/^(margin|padding|scroll-margin|scroll-padding)-block-start$/, '$1-top').replace(/^(margin|padding|scroll-margin|scroll-padding)-block-end$/, '$1-bottom')
  .replace(/^(margin|padding|scroll-margin|scroll-padding)-inline-start$/, '$1-left').replace(/^(margin|padding|scroll-margin|scroll-padding)-inline-end$/, '$1-right')
  .replace(/^border-block-start-(\w+)$/, 'border-top-$1').replace(/^border-block-end-(\w+)$/, 'border-bottom-$1')
  .replace(/^border-inline-start-(\w+)$/, 'border-left-$1').replace(/^border-inline-end-(\w+)$/, 'border-right-$1')
  .replace(/^inset-block-start$/, 'top').replace(/^inset-block-end$/, 'bottom').replace(/^inset-inline-start$/, 'left').replace(/^inset-inline-end$/, 'right')
  .replace(/^(min-|max-)?block-size$/, '$1height').replace(/^(min-|max-)?inline-size$/, '$1width')
  .replace(/^border-start-start-radius$/, 'border-top-left-radius').replace(/^border-start-end-radius$/, 'border-top-right-radius')
  .replace(/^border-end-start-radius$/, 'border-bottom-left-radius').replace(/^border-end-end-radius$/, 'border-bottom-right-radius')
  .replace(/^undefined/, '');
const cmp = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];

let LONGS = null;
const stats = {}; // key -> { seen, unsafe, wins, why }
const stat = (k) => (stats[k] = stats[k] || { seen: 0, unsafe: 0, wins: 0, why: {} });

async function survey(p) {
  if (process.env.RM) await p.emulateMedia({ reducedMotion: 'reduce' }); // RM=1: also survey with reduced motion
  const cdp = await p.context().newCDPSession(p);
  const sheets = {};
  cdp.on('CSS.styleSheetAdded', ({ header }) => {
    const f = files.find((x) => header.sourceURL && header.sourceURL.endsWith('/' + x));
    if (f) sheets[header.styleSheetId] = f;
  });
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  if (!LONGS) LONGS = await p.evaluate(() => {
    // every shorthand and the longhands it sets
    const out = {}, probe = document.createElement('div').style;
    for (const name of Object.keys(document.body.style).concat(Array.from(getComputedStyle(document.body)))) {
      const css = name.includes('-') ? name : name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
      if (out[css] || css.startsWith('-')) continue;
      probe.cssText = '';
      try { probe.setProperty(css, 'inherit'); } catch (e) { continue; }
      const set = Array.from(probe);
      if (set.length > 1 || (set.length === 1 && set[0] !== css)) out[css] = set;
    }
    return out;
  });
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const ids = [];
  (function walk(n) { if (n.nodeType === 1 && !/^(HEAD|SCRIPT|STYLE|LINK|META|TITLE)$/.test(n.nodeName)) ids.push(n.nodeId); (n.children || []).forEach(walk); })(root);
  for (const nodeId of ids) await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: STATES }).catch(() => {});
  const decl = (match, inline) => {
    const out = [];
    const r = match?.rule;
    const st = inline || r?.style;
    if (!st) return out;
    const file = inline ? null : sheets[r.styleSheetId];
    if (!inline && (!file || r.origin !== 'regular')) return out;
    let sp = [1, 0, 0, 0], stateful = false;
    if (!inline) {
      const sels = match.matchingSelectors.map((i) => r.selectorList.selectors[i].text);
      const sps = sels.map(spec).sort(cmp);
      sp = sps[sps.length - 1];
      stateful = sels.every((s) => STATEFUL.test(s));
    }
    for (const pr of st.cssProperties) {
      if (!pr.range || pr.disabled || pr.parsedOk === false) continue;
      // shorthands written with var() or a keyword like inherit come without their longhands
      const longs = (pr.longhandProperties?.length ? pr.longhandProperties.map((x) => x.name) : LONGS[pr.name] || [pr.name]).slice();
      const off = inline ? 0 : lineStarts[file][pr.range.startLine] + pr.range.startColumn;
      for (let i = 0; i < longs.length; i++) longs[i] = physical(longs[i]);
      out.push({ key: inline ? 'inline' : file + ':' + off, imp: !!pr.important, sp, inline: !!inline, stateful, order: inline ? [99, 0] : [files.indexOf(file), off], longs });
    }
    return out;
  };
  const beats = (x, y) => (cmp(x.sp, y.sp) || x.order[0] - y.order[0] || x.order[1] - y.order[1]) > 0;
  const judge = (list) => {
    const byLong = {};
    for (const d of list) for (const l of d.longs) (byLong[l] = byLong[l] || []).push(d);
    for (const [l, ds] of Object.entries(byLong)) {
      // the winner: important beats normal, inline beats rules, then specificity, then order
      const rank = (d) => [d.imp ? 1 : 0, d.inline ? 1 : 0];
      let win = null;
      for (const d of ds) if (!win || (rank(d)[0] - rank(win)[0] || rank(d)[1] - rank(win)[1] || (beats(d, win) ? 1 : -1)) > 0) win = d;
      if (win && !win.inline) stat(win.key).wins++;
      for (const d of ds) {
        if (d.inline) continue;
        const s = stat(d.key);
        s.seen++;
        if (!d.imp) continue;
        const others = ds.filter((o) => o !== d && o.key !== d.key);
        if (others.some((o) => o.imp && !o.inline && !o.stateful && beats(o, d))) continue; // never wins here anyway
        let why = null;
        for (const o of others) {
          if (o.inline) { why = 'inline:' + l; break; }
          if (o.imp && beats(d, o)) { why = 'beats-important:' + l; break; }
          if (!o.imp && !beats(d, o)) { why = 'needs-important:' + l; break; }
        }
        if (why) { s.unsafe++; s.why[why] = (s.why[why] || 0) + 1; }
      }
    }
  };
  for (const nodeId of ids) {
    let m;
    try { m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId }); } catch (e) { continue; }
    const base = [];
    if (m.inlineStyle) base.push(...decl(null, m.inlineStyle));
    for (const rm of m.matchedCSSRules || []) base.push(...decl(rm));
    judge(base);
    for (const pe of m.pseudoElements || []) {
      const l = [];
      for (const rm of pe.matches || []) l.push(...decl(rm));
      judge(l);
    }
  }
  await cdp.detach();
  return ids.length;
}

(async () => {
  const browser = await chromium.launch(launchOpts());
  const jobs = [];
  for (const name of Object.keys(SCENARIOS)) for (const vp of Object.keys(SIZES)) if (!process.env.ONLY || new RegExp(process.env.ONLY).test(name + "@" + vp)) jobs.push([name, vp]);
  let n = 0;
  for (let j = +wi; j < jobs.length; j += +wn) {
    const [name, vp] = jobs[j];
    const t = Date.now();
    const r = await capture(browser, name, SCENARIOS[name], vp, null, survey);
    n++;
    process.stdout.write(`${name}@${vp}: ${r.extra} elements, ${((Date.now() - t) / 1000).toFixed(1)}s${r.errors.length ? ' ERR ' + r.errors[0] : ''}\n`);
    if (n % 10 === 0) fs.writeFileSync(out, JSON.stringify(stats));
  }
  fs.writeFileSync(out, JSON.stringify(stats));
  await browser.close();
})();
