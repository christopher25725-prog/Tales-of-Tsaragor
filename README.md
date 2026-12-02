# Tales of Tsaragor · The Bellless Abbey

A mercenary deckbuilding roguelike that runs in the browser. Pick a company and a captain, then march the Riverside Road through three acts of battles, elites, camps, shops and bosses.

**Play:** open `index.html` in a browser, or use the GitHub Pages site for this repository.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The page shell: header, game area, and links to the stylesheet and script. |
| `css/styles.css` | All styles, in one sheet. Sections are labelled with the feature they came from. |
| `js/game.js` | The whole game. It starts with the **core game** section (data, state, screens, battle engine), followed by feature sections in load order. |
| `assets/` | Card art, portraits, backgrounds and music. Files are named by a short content id. |

**Events.** Features that only react to what happens (story, captions, records, achievements, the Horned Boar) listen to game events instead of wrapping functions: `TS_EVENTS.on("battle:won", (e) => …)`. The event list and payloads are documented at the top of `js/events.js`; the emitters are the last section of `js/game.js`. Prefer an event for new features. Dialogue (`tsStorySay`) is queued, so scenes play in the order they were asked for.

Many older feature sections extend core functions by wrapping them (`const old = F; F = function () { … old() … }`). For any given function, the last section that wraps it runs first. The project notes ("Tales of Tsaragor — code map") list every remaining wrapper chain.

**Saves.** Everything the game keeps in the browser goes through `TS_STORE` (`js/storage.js`): the run, the record of past runs, options, the player profile, the Chronicles/achievements and the story save. Use `TS_STORE.update(name, fn)` for partial changes, so features never overwrite each other's progress. Stores carry a version (`_v`) with migrations, a damaged save is kept aside as `<key>.damaged` and the store starts fresh, and `TS_STORE.exportAll()` / `importAll()` make a full backup. Saves belong to the address the game is played from.

## Testing

The game needs no build. The tests use Playwright (`npm install` once).

- `npm test`: syntax check, plus a smoke test that loads the game, checks the shared data in `js/data.js` is consistent, and opens the codex, the Horned Boar and a battle.
- `npm run test:runs`: plays full games with the bot. Choose the runs with `JOBS='[[company,captain,seed],...]'`; add `GUIDED=1` to rescue the bot from deaths, so it reaches the later acts.
- `npm run test:all`: both.

Set `CHROME_PATH` to use a specific Chrome instead of Playwright's bundled Chromium.

## Shared data

`js/data.js` holds names and story text used in several places: act names, captains, boss lines, monster lairs, and elite bios. Change them there. The smoke test fails if a retired name such as "Warlands" comes back.
