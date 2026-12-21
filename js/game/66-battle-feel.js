/* ════════════════════════════════════════════════════════════════════
   ts-battle-feel — hits you can feel
   Purely decorative, like 08-display's effects layer: after each battle
   render it compares health, armour and attack with the last look and
   plays what changed:
   - a damage number over the unit, captain or enemy commander
     (red for blows, green for Rot, grey for armour soaked up, gold for Attack gained);
   - the hit card jolts and flashes; a big blow to your captain shakes the board;
   - armour that breaks cracks apart;
   - short synthesised sounds for hits, armour, breaks and deaths, when Effects are on.
   Off with "Animations off", the reduced-motion option or the device setting.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const motion = () =>
    !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) &&
    !(typeof O !== "undefined" && (O.motion || O.turnAnimations === false));
  const soundOn = () => typeof O !== "undefined" && !!O.sound;

  /* ── sound: small synthesised effects, no files ── */
  let ac = null;
  function ctx() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; } catch (e) { return null; }
  }
  let lastSound = 0;
  function noise(a, dur, type, freq, gain, at = 0) {
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = type; f.frequency.value = freq; g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start(a.currentTime + at);
  }
  function tone(a, f0, f1, dur, gain, type = "sine", at = 0) {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    hit: (a, k) => { noise(a, 0.12, "lowpass", 900, 0.22 * k); tone(a, 140, 55, 0.16, 0.18 * k); },
    big: (a) => { noise(a, 0.22, "lowpass", 700, 0.3); tone(a, 110, 38, 0.3, 0.26); },
    armor: (a) => { tone(a, 1900, 1500, 0.09, 0.05, "triangle"); tone(a, 2600, 2100, 0.07, 0.035, "triangle", 0.03); },
    shatter: (a) => { noise(a, 0.25, "highpass", 2200, 0.16); tone(a, 1400, 300, 0.18, 0.05, "square"); },
    rot: (a) => { noise(a, 0.18, "bandpass", 420, 0.12); },
    death: (a) => { tone(a, 90, 30, 0.45, 0.22); noise(a, 0.3, "lowpass", 400, 0.14, 0.02); },
    buff: (a) => { tone(a, 520, 780, 0.12, 0.05, "triangle"); },
  };
  function play(name, k = 1) {
    if (!soundOn()) return;
    const now = performance.now();
    if (now - lastSound < 45) return; // a burst of changes makes one sound, not a roar
    lastSound = now;
    const a = ctx();
    if (a) try { SOUNDS[name](a, Math.min(1.4, k)); } catch (e) {}
  }

  /* ── pictures ── */
  let layer = null;
  function getLayer() {
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "tsbf-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }
    return layer;
  }
  function number(r, text, kind, delay = 0, low = false) {
    if (!r) return;
    const n = document.createElement("div");
    n.className = "tsbf-num " + kind;
    n.textContent = text;
    n.style.cssText = `left:${r.left + r.width / 2 + (Math.random() * 24 - 12)}px;top:${r.top + r.height * (low ? 0.66 : 0.4)}px;animation-delay:${delay}ms`;
    getLayer().appendChild(n);
    setTimeout(() => n.remove(), 1500 + delay);
  }
  // perf 2026-12-21: jolts are queued and started together after one reflow (each used to
  // force its own layout, between the reads of the next unit's position)
  let jolts = null;
  function jolt(el, cls, ms) {
    if (!el) return;
    if (jolts) { jolts.push([el, cls, ms]); return; }
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }
  function startJolts() {
    const list = jolts || [];
    jolts = null;
    if (!list.length) return;
    list.forEach(([el, cls]) => el.classList.remove(cls));
    void document.body.offsetWidth;
    list.forEach(([el, cls, ms]) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); });
  }
  // the red wash over the screen: its own element (a class on body restyled the whole page)
  function redwash() {
    const w = document.createElement("div");
    w.className = "tsbf-wash";
    getLayer().appendChild(w);
    setTimeout(() => w.remove(), 600);
  }
  function crack(r) {
    const c = document.createElement("div");
    c.className = "tsbf-crack";
    c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    for (let i = 0; i < 9; i++) {
      const s = document.createElement("i");
      s.style.setProperty("--a", i * 40 + Math.random() * 20 + "deg");
      s.style.setProperty("--d", 40 + Math.random() * 50 + "px");
      c.appendChild(s);
    }
    getLayer().appendChild(c);
    setTimeout(() => c.remove(), 900);
  }

  /* ── reading the board ── */
  function slots(fn) {
    const m = new Map();
    document.querySelectorAll(`#app button.unit-button[onclick^="${fn}("]`).forEach((b) => {
      const k = /\((\d+)\)/.exec(b.getAttribute("onclick") || "");
      if (k) m.set(+k[1], b.closest(".formation-slot") || b);
    });
    return m;
  }
  function read() {
    if (typeof screen === "undefined" || screen !== "battle" || typeof B === "undefined" || !B || !B.allies) return null;
    const units = new Map();
    const take = (list, side, els) => (list || []).forEach((u, i) => {
      if (!u || u.uid == null) return;
      const el = els.get(i);
      units.set(side + u.uid, { side, hp: u.hp, armor: u.armor || 0, atk: u.atk, rot: u.tsRot || 0, el, name: C[u.cardId || u.id]?.name || "" });
    });
    take(B.allies, "a", slots("allyTarget"));
    take(B.foes, "f", slots("enemyTarget"));
    return {
      B, turn: B.turn, units, hp: B.hp, enemy: B.enemy,
      me: document.querySelector("#app .player-portrait") || document.querySelector("#app .player-commander"),
      foe: document.querySelector("#app .enemy-leader-portrait") || document.querySelector("#app .enemy-commander"),
      board: document.querySelector("#app section.battle") || document.querySelector("#app .battle"),
    };
  }
  const rect = (el) => { const r = el?.getBoundingClientRect?.(); return r && r.width > 2 ? r : null; };

  function compare(p, s) {
    const fx = motion();
    let delay = 0, loud = 0, death = false, armorSound = false, shatter = false, rotSound = false, buff = false;
    // read every position before anything is added to the page
    const rects = new Map();
    for (const [k, u] of s.units) {
      const o = p.units.get(k);
      if (o && (o.hp !== u.hp || o.armor !== u.armor || u.atk > o.atk)) rects.set(k, rect(u.el));
    }
    const hurtNow = p.hp - s.hp, dealtNow = (p.enemy ?? 0) - (s.enemy ?? 0);
    const meRect = hurtNow > 0 ? rect(s.me) : null, foeRect = dealtNow > 0 ? rect(s.foe) : null;
    jolts = [];
    for (const [k, u] of s.units) {
      const o = p.units.get(k);
      if (!o) continue;
      const r = rects.get(k) || null;
      const lost = o.hp - u.hp, soaked = o.armor - u.armor;
      if (lost > 0) {
        const rotTick = o.rot > 0 && s.turn !== p.turn && lost <= o.rot + 1;
        if (fx) {
          number(r, "−" + lost, rotTick ? "rot" : lost >= 6 ? "hit big" : "hit", delay);
          jolt(u.el, rotTick ? "tsbf-rotted" : "tsbf-hit", 420);
          delay += 60;
        }
        if (rotTick) rotSound = true; else loud = Math.max(loud, lost);
      }
      if (soaked > 0) {
        if (fx) number(r, "−" + soaked + " ⛨", "armor", delay + 40, lost > 0);
        armorSound = true;
        if (u.armor === 0 && o.armor >= 2) {
          shatter = true;
          if (fx && r) crack(r);
        }
      }
      if (u.atk > o.atk && u.hp > 0 && lost <= 0) {
        if (fx) number(r, "+" + (u.atk - o.atk) + " ⚔", "buff", delay);
        buff = true;
      }
    }
    for (const k of p.units.keys()) if (!s.units.has(k)) death = true;
    // your captain
    const hurt = p.hp - s.hp;
    if (hurt > 0) {
      if (fx) {
        number(meRect, "−" + hurt, hurt >= 8 ? "hit big captain" : "hit captain");
        jolt(s.me, "tsbf-hit", 420);
        if (hurt >= 5 && s.board) jolt(s.board, hurt >= 10 ? "tsbf-shake-big" : "tsbf-shake", 450);
        if (hurt >= 5) redwash();
      }
      loud = Math.max(loud, hurt + 3);
    }
    // the enemy commander
    const dealt = (p.enemy ?? 0) - (s.enemy ?? 0);
    if (dealt > 0) {
      if (fx) {
        number(foeRect, "−" + dealt, dealt >= 8 ? "hit big" : "hit");
        jolt(s.foe, "tsbf-hit", 420);
      }
      loud = Math.max(loud, dealt);
    }
    startJolts();
    if (death) play("death");
    else if (loud >= 8) play("big");
    else if (loud > 0) play("hit", 0.6 + loud / 10);
    else if (shatter) play("shatter");
    else if (rotSound) play("rot");
    else if (armorSound) play("armor");
    else if (buff) play("buff");
    if (shatter && (death || loud)) setTimeout(() => play("shatter"), 90);
  }

  let prev = null, queued = false;
  function tick() {
    queued = false;
    const s = read();
    if (!s) { prev = null; return; }
    if (!prev || prev.B !== s.B) { prev = s; return; }
    try { compare(prev, s); } catch (e) { console.warn("battle feel", e); } finally { if (jolts) startJolts(); }
    prev = s;
  }
  function start() {
    const app = document.getElementById("app");
    if (!app) return;
    new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(tick); } }).observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.tsBattleFeel = { play };
})();
