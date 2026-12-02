/* Tales of Tsaragor — render pipelines.
   A screen is drawn by one core function plus named steps that features add, instead of
   features wrapping the draw function. Loaded before the game.

     const P = TS_PIPELINE("battle", coreDraw);
     P.step("captain panel", { after() { … } });    // decorate the page after drawing
     P.step("sync armor",    { before() { … } });   // update state before drawing
     P.step("relief order",  { around(next) { …; next(); … } });  // needs both, sharing locals
     P.run();                                        // draw

   Order: steps behave exactly like wrappers added in the same order. A later step's
   `before` runs earlier; a later step's `after` runs later; `around` nests.
   P.list() shows the steps in order, P.off(name) / P.on(name) switch one off for
   debugging, and P.timings() reports the slowest steps of the last draws. */
window.TS_PIPELINE = function (pipelineName, core) {
  const steps = [];
  let composed = null;
  const time = {};
  function step(name, def) {
    const kind = def.around ? "around" : def.before ? "before" : "after";
    const fn = def.around || def.before || def.after;
    if (typeof fn !== "function") throw new Error("TS_PIPELINE " + pipelineName + ": step " + name + " needs before, after or around");
    // one kind per step: a second one would be silently ignored (use around for both)
    if (["around", "before", "after"].filter((k) => def[k]).length > 1) throw new Error("TS_PIPELINE " + pipelineName + ": step " + name + " has more than one of before, after, around; use around for code on both sides");
    steps.push({ name, kind, fn, off: false });
    composed = null;
  }
  function timed(s, f) {
    return function () {
      const t = performance.now();
      try { return f.apply(this, arguments); }
      finally { const d = performance.now() - t; const e = (time[s.name] ||= { n: 0, ms: 0 }); e.n++; e.ms += d; }
    };
  }
  function compose() {
    let fn = core;
    for (const s of steps) {
      if (s.off) continue;
      const inner = fn, f = timed(s, s.fn);
      if (s.kind === "after") fn = function () { const r = inner(); f(); return r; };
      else if (s.kind === "before") fn = function () { f(); return inner(); };
      else fn = function () { return f(inner); };
    }
    return fn;
  }
  function run() {
    if (!composed) composed = compose();
    return composed();
  }
  const set = (name, off) => { for (const s of steps) if (s.name === name) s.off = off; composed = null; };
  return {
    step,
    run,
    list: () => steps.map((s, i) => `${i + 1}. [${s.kind}] ${s.name}${s.off ? " (off)" : ""}`),
    off: (name) => set(name, true),
    on: (name) => set(name, false),
    timings: () => Object.entries(time).map(([name, e]) => ({ name, calls: e.n, avgMs: +(e.ms / e.n).toFixed(3) })).sort((a, b) => b.avgMs - a.avgMs),
  };
};
