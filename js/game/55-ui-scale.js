/* Tales of Tsaragor — js/game/55-ui-scale.js: the interface grows with big monitors.
   The screens were laid out for about 1440×840. On a bigger window they used to sit small in
   the middle with tiny text, so the whole interface is zoomed by the window's size against
   that reference (1440×840: 1920×1080 → 1.29, 2560×1440 → 1.71, a 1080p browser window of
   1920×950 → 1.13; never below 1, at most 2.2).

   What zooms: the header, every screen in #app, dialogs, the dialogue box, the subtitles,
   toasts, achievement pop-ups and the hover preview. In a battle the board still fits its
   units to the rows it has (08-display), so the units stay the same size on screen while the
   bars, the hand and the buttons grow. Battle effects are drawn on the page body with
   positions on screen, so they need nothing; the drag ghost and the attack arrow live in
   #app and divide by the zoom (14-drag-input).

   The CSS's window units (vh, vw) are written as var(--vh, 1vh) etc. Inside a zoomed part
   --vh is 1vh divided by the zoom, so "the full window height" stays the window's height.
   Code that turns a position on screen into a CSS length divides by tsZoomOf(el). */
(function () {
  "use strict";
  const REF_W = 1440, REF_H = 840, MAX = 2.2;
  const root = document.documentElement;
  let z = 1;
  function measure() {
    const w = window.innerWidth, h = window.innerHeight;
    // phones and small windows keep their own layouts
    const next = w <= 900 ? 1 : Math.max(1, Math.min(MAX, w / REF_W, h / REF_H));
    z = Math.round(next * 100) / 100;
    root.style.setProperty("--tsz", String(z));
    document.body?.classList.toggle("tsz-on", z > 1);
  }
  measure();
  window.addEventListener("resize", () => { measure(); window.dispatchEvent(new Event("tsz:change")); });
  window.tsZoom = () => z;
  // the zoom that applies to an element (1 outside the zoomed parts)
  window.tsZoomOf = (el) => {
    if (z === 1 || !el) return 1;
    const zoomed = el.closest?.("body > header, #modal .dialog, .tsb-talk, .tsn-caption, #toast, .tsr-ach-toast, #art-preview, #app");
    if (!zoomed) return 1;
    return z;
  };

  /* moving between screens: the new screen fades in instead of a hard cut. Only when the
     screen itself changes (map → stop → battle …), not on every redraw of the same screen. */
  let lastScreen = null;
  const app = document.getElementById("app");
  if (app) new MutationObserver(() => {
    const now = typeof screen === "string" ? screen : null;
    if (now === lastScreen) return;
    lastScreen = now;
    const sec = app.firstElementChild;
    // not with reduced motion (the game's option or the device's), nor in dev mode
    if (!sec || document.body.classList.contains("ts-dev-active") || (typeof O !== "undefined" && O.motion)) return;
    sec.classList.add("tsfx-in");
    setTimeout(() => sec.classList.remove("tsfx-in"), 400);
  }).observe(app, { childList: true });

  // this is the last script: every screen is in its finished form now, so show the page
  requestAnimationFrame(() => document.documentElement.classList.remove("ts-booting"));
})();
/* ── end ts-ui-scale ── */
