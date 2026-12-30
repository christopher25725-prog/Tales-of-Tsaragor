// Tales of Tsaragor service worker: makes the game installable, works offline, updates itself.
// The game code is fetched fresh when online (network first); art and music are kept the first
// time they are shown (cache first), so the 70 MB of assets are never downloaded all at once.
const SHELL = 'tsaragor-shell-v193';
const ASSETS = 'tsaragor-assets-v1';
const CORE = ['./', './index.html', './css/01-core.css', './css/02-early-fixes-formation.css', './css/03-map-cards.css', './css/04-combat-ui.css', './css/05-elites-bosses-rarity.css', './css/06-road-stops-legacy-layout.css', './css/07-battle-layout.css', './css/08-backgrounds-maps-encounters.css', './css/09-contracts-keywords-codex.css', './css/10-battle-fx.css', './css/11-battle-layout-c.css', './css/12-card-frames-phone.css', './css/13-woodcut-ui.css', './css/14-features-v2.css', './css/15-story-codex.css', './js/data.js', './js/events.js', './js/storage.js', './js/render.js', './js/game/01-core.js', './js/game/02-patches-ui-encounters.js', './js/game/03-patches-combat.js', './js/game/04-patches-elites-bosses.js', './js/game/05-dev-contracts.js', './js/game/06-patches-enemies-turns.js', './js/game/07-inn-training-balance.js', './js/game/08-display.js', './js/game/09-bosses-monsters.js', './js/game/10-map.js', './js/game/11-elites.js', './js/game/12-trinkets-hand.js', './js/game/13-records.js', './js/game/14-drag-input.js', './js/game/15-road-stops-shop.js', './js/game/16-story.js', './js/game/17-ui-extras.js', './js/game/18-elite-stories.js', './js/game/19-captain-threads.js', './js/game/20-ring-the-bells.js', './js/game/21-codex.js', './js/game/22-deeds.js', './js/game/23-events-emitters.js', './js/game/24-prologue.js', './js/game/25-happenings.js', './js/game/26-happenings-codex.js', './js/game/27-contracts.js', './js/game/28-iron.js', './js/game/29-boar.js', './js/game/30-keeper.js', './js/game/31-trophies.js', './js/game/32-looks.js', './js/game/33-roadstops.js', './js/game/34-songs.js', './js/game/35-boar-room.js', './js/game/36-map-chart.js', './js/game/37-menu-doors.js', './js/game/38-codex-home.js', './js/game/39-profile.js', './js/game/40-run-end.js', './js/game/41-company-select.js', './js/game/42-codex-tabs.js', './js/game/43-chronicles.js', './js/game/44-spoils.js', './js/game/45-merchant.js', './js/game/46-deck.js', './js/game/47-journal.js', './js/game/48-ending.js', './js/game/49-train-burn.js', './js/game/50-elite-fate.js', './js/game/51-boss-reward.js', './js/game/52-road-picks.js', './js/game/53-art-fill.js', './js/game/54-origin-endings.js', './js/game/55-ui-scale.js', './js/game/56-music.js', './js/game/57-pages.js', './js/game/58-map-panorama.js', './js/game/59-enemy-variety.js', './js/game/60-wings-rework.js', './js/game/61-plague-rework.js', './js/game/62-forsaken-rework.js', './js/game/63-beast-rework.js', './js/game/64-reward-inn.js', './js/game/65-keyword-help.js', './js/game/66-battle-feel.js', './js/game/67-rhett-soul.js', './js/game/68-trinket-rework.js', './js/game/69-tolls.js', './js/game/70-summon-placement.js', './js/game/71-elite-rework.js', './js/game/72-special-cards.js', './js/game/73-card-pass.js', './js/game/74-path-leans.js', './js/game/75-style-answers.js', './js/game/76-playtest.js', './js/game/77-memories.js', './js/game/78-stop-voices.js', './js/game/79-run-arcs.js', './js/game/79b-run-arcs-again.js', './js/game/80-fire-talk.js', './js/game/81-freedom.js', './js/game/82-act-four.js', './js/game/83-dev-tools.js', './js/game/84-card-text.js', './js/game/85-carried.js', './js/game/86-epilogue.js', './js/game/87-captain-arcs.js', './js/game/87b-captain-arcs-again.js', './js/game/88-intro.js', './js/game/89-field-notes.js', './js/game/90-lore.js', './js/game/91-endings.js', './js/game/92-true-ending.js', './js/game/93-after-morning.js', './js/game/94-codex-tolls.js', './js/game/95-elite-quests.js', './js/game/95b-quest-echoes.js', './js/game/96-codex-loop.js', './js/game/97-broken-rares.js', './js/game/98-black-wagon.js', './js/game/98b-hired-banner.js', './js/game/98c-helion.js', './js/game/98d-balance.js', './js/game/98e-trained-restore.js', './js/vendor/idiomorph.min.js', './js/game/99-render-batch.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './fonts/Cardo-Regular.woff', './fonts/CrimsonText-Italic.woff', './fonts/CrimsonText-SemiBold.woff', './fonts/CrimsonText-Regular.woff'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('tsaragor-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) { cache.put(req, res.clone()); return res; }
    // a server hiccup (503, 404 mid-deploy…): the saved copy beats a missing script
    return (await cache.match(req)) || res;
  } catch (e) {
    return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  // Music is streamed with range requests; let the browser handle those directly.
  if (req.headers.has('range')) return;
  if (/\/(assets|icons)\//.test(url.pathname)) return e.respondWith(cacheFirst(req));
  return e.respondWith(networkFirst(req));
});
