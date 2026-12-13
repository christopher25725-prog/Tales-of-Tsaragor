// UI survey: opens every snapshot screen (plus a few in-battle drawers) at a desktop size and
// lists what makes a screen feel like a web page rather than a game: boxes that scroll,
// tables, native form controls, tiny text and default fonts. Writes a screenshot per screen.
// Usage: node tools/ui-survey.js out-dir [width height]
const fs = require('fs'), path = require('path');
const { chromium, launchOpts } = require('./pw.js');
const { SCENARIOS, VIEWPORTS, capture } = require('./style-snapshot.js');
const [out = 'ui-survey', W = '1920', H = '1080'] = process.argv.slice(2);
VIEWPORTS.survey = { width: +W, height: +H };
const DEV = (co, cap, act) => `tsDevHub(); tsDevCompany(${co}); tsDevCaptain(${cap}); tsDevAct(${act});`;
const STOP = (type) => `R.active = { id: 'snap', row: 9, lane: 1, type: '${type}', from: [0, 1, 2], done: false }; R.reward = null; showStop();`;
const EXTRA = {
  'battle-log': `${DEV(0, 0, 0)} ${STOP('battle')} return [3000, "document.querySelector('.tsx-tabs [data-tsx=log]')?.click()"];`,
  'battle-menu': `${DEV(0, 0, 0)} ${STOP('battle')} return [3000, "document.querySelector('.tsx-tabs [data-tsx=menu]')?.click()"];`,
  'guide': `${DEV(0, 0, 0)} help();`,
  'run-menu': `${DEV(1, 0, 0)} map(); requestMenu();`,
  'map-run': `${DEV(2, 1, 1)} map();`,
  'merchant-run': `${DEV(3, 0, 1)} ${STOP('shop')}`,
};
fs.mkdirSync(out, { recursive: true });
const probe = async (p) => {
  const r = await p.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && r.bottom > 0 && r.top < innerHeight; };
    const name = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = (el.className && typeof el.className === 'string') ? el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''; return s + (c ? '.' + c : ''); };
    const where = (el) => { const r = el.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); };
    const out = { scroll: [], tables: [], controls: [], tiny: 0, tinyEx: [], fonts: {}, pageScroll: document.documentElement.scrollHeight > innerHeight + 4 };
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el)) continue;
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 6) out.scroll.push(name(el) + ' @' + where(el) + ' (' + el.scrollHeight + '/' + el.clientHeight + ')');
      if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 6) out.scroll.push('X ' + name(el) + ' @' + where(el));
      if (el.tagName === 'TABLE') out.tables.push(name(el) + ' @' + where(el));
      if (/^(SELECT|INPUT|TEXTAREA)$/.test(el.tagName) && el.type !== 'hidden') out.controls.push(name(el) + '[' + (el.type || '') + '] @' + where(el));
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2);
      if (own) {
        const fs = parseFloat(cs.fontSize) * (window.tsZoomOf ? window.tsZoomOf(el) : 1);
        const fam = cs.fontFamily.split(',')[0].replace(/"/g, '').trim();
        out.fonts[fam] = (out.fonts[fam] || 0) + 1;
        if (fs < 11.5) { out.tiny++; if (out.tinyEx.length < 4) out.tinyEx.push(Math.round(fs * 10) / 10 + 'px "' + el.textContent.trim().slice(0, 40) + '"'); }
      }
    }
    return out;
  });
  r.png = await p.screenshot({ type: 'jpeg', quality: 60 });
  return r;
};
(async () => {
  const b = await chromium.launch(launchOpts());
  const all = { ...SCENARIOS, ...EXTRA };
  const report = {};
  for (const [name, code] of Object.entries(all)) {
    const c = await capture(b, name, code, 'survey', null, probe);
    const r = c.extra || {};
    if (r.png) fs.writeFileSync(path.join(out, name + '.jpg'), r.png);
    delete r.png;
    report[name] = { ...r, errors: c.errors };
    console.log(name.padEnd(18), 'scroll', (r.scroll || []).length, 'tables', (r.tables || []).length, 'controls', (r.controls || []).length, 'tiny', r.tiny, r.pageScroll ? 'PAGE-SCROLLS' : '', c.errors.length ? 'ERR ' + c.errors[0] : '');
  }
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await b.close();
})();
