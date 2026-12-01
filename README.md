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

Many feature sections extend core functions by wrapping them (`const old = F; F = function () { … old() … }`). For any given function, the last section that wraps it runs first. The project notes ("Tales of Tsaragor — code map") list every remaining wrapper chain.

Saves, the player profile and options live in the browser's local storage (`tsaragor-run-v2`, `tsaragor-record-v2`, `tsaragor-options-v1`, `tsaragor_player_profile_v1`). They belong to the address the game is played from.
