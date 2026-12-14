# Tales of Tsaragor · The Bellless Abbey

A mercenary deckbuilding roguelike that runs in the browser. Pick a company and a captain, then march the Riverside Road through three acts of battles, elites, camps, shops and bosses.

**Play:** open `index.html` in a browser, or use the GitHub Pages site for this repository.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The page shell: header, game area, the stylesheet, and the scripts **in load order**. |
| `css/01-core.css` … `15-story-codex.css` | The styles, **in cascade order** (later files override earlier ones). Each file's header says what it holds; sections inside are labelled with the feature they came from. |
| `js/data.js` | Shared names and story text (`TS_DATA`): acts, captains, boss lines, monsters, elite bios. |
| `js/events.js` | The game events (`TS_EVENTS`) and their payloads. |
| `js/storage.js` | Every save (`TS_STORE`). |
| `js/render.js` | Render pipelines (`TS_PIPELINE`): a screen = a core draw function plus named steps. |
| `js/game/01-core.js` | The core game: cards, companies, the run, the road, battles, rewards, rendering. |
| `js/game/02-…` to `22-…` | Features in the order they extend the core: combat, elites and bosses, contracts, enemies, inn training and balance, display, bosses v2 and monsters (with the `TS_BOSSES` registry), the map, elites v2, trinkets and the hand, records, drag input, road stops and the shop, the story, elite stories, captain threads, the true ending (Ring the Bells), the codex, card deeds and veterans. Each file's header says what it holds. |
| `js/game/23-events-emitters.js` | Emits the game events. Must load after every feature file. |
| `js/game/24-prologue.js` | The prologue: the origin questions, the night Helion sold his camp (two battles), and stumbling into the Horned Boar. Loads **after** the emitters on purpose: its wrappers must be outermost, so a prologue battle never reaches the rewards, the records or the run history. |
| `js/game/25-happenings.js` | The happenings: rare characters, one or two per run (`tsHappening(id)`), and the guest wall at the Horned Boar. All built: Brakkus, Anders, the Crimson One, Tigress, Helion and the Golden Guard, the Shepherd, the Messenger and the Gravedigger (Brakkus lives in 16-story.js). |
| `js/game/26-happenings-codex.js` | Codex pages and achievements for the happenings, and upgrade paths that stay hidden in the codex until you unlock them. |
| `js/game/27-contracts.js` | Patron contracts: chains of three commissions from Stravos, Wren, the Faraday Watch, the buyers and Reiner, with targets on the map and a choice at the end. The board itself is in 05-dev-contracts.js. |
| `js/game/28-iron.js` | Lifetime Iron: the Corruption you end a run with carries into the next loop, with tiers (Iron-touched, Iron-sworn, Draghul's own), a new ending, Reiner weakening at the bar, and ways to wash it out. |
| `js/game/29-boar.js` | The Horned Boar as a hub: the noticeboard (patrons' memories, rumours that steer the next run's happenings), the back room (lifetime Iron, Draghul's gifts between runs), and short scenes between runs. |
| `js/game/30-keeper.js` | The Keeper's tab: tales earned every run, spent at the bar on things that stay unlocked. First shelf: a bed for a guest, so one guest from the wall rides with you (Anders, Tigress, the Messenger, the Gravedigger or a freed pilgrim), each with a boon from their story. Second shelf: the Regulars, six Boar cards (Last Orders, Reiner's Tankard, the Bard, the Keeper's Dog, a Barroom Brawler, the Cobbler) that turn up in rewards and with merchants once bought. Third shelf: patrons' cards, two per patron (Stravos, Wren, the Watch, the buyers, Reiner), on sale once you've seen that patron's work through. Fourth shelf: the company chest, an old-kit card per company that replaces one Measured Strike in its starting decks (can be left at home). Every tab card has two upgrade paths with their own art, trained at inns like company cards. |
| `js/game/31-trophies.js` | The trophy wall: sixteen trophies earned by achievements (bosses, happenings, the first win), hung on the Boar's wall once the Keeper clears it (bought on the tab). Each first hanging pays a tale. |
| `js/game/32-looks.js` | Card backs (for the battle piles) and card frames (edges and vellum of your own cards), bought on the Keeper's tab; some are earned first by a company win, Iron or a patron's work. |
| `js/game/33-roadstops.js` | Six new road stops bought on the Keeper's tab (a card game, the hanged man's cart, a travelling surgeon, a rival company, a fortune-teller, a recruiting sergeant); once bought, ordinary road stops sometimes become them. |
| `js/game/34-songs.js` | The bard's songs: the Horned Boar's own tune, and five more songs bought on the Keeper's tab. The bard picks one of yours each time you come back, or you ask for one. |
| `js/game/35-boar-room.js` | The Horned Boar as a room: the tavern painting fills the screen, the noticeboard, the Keeper's tab, the trophy wall and the back room are spots in it, the people sit at their tables, and Wren's contract waits in a bar along the bottom. On a phone the painting becomes a banner with the places as a list. |
| `js/game/36-map-chart.js` | The act on one screen: on a wide screen the map fits the window, the stops are icons, the three acts sit in a rail on the left, and a "next stop" card on the right says what a stop holds. Between the acts, a screen with the act just cleared, the act ahead and the last one. |
| `js/game/37-menu-doors.js` | The main menu as three ways in: the title over the campfire painting and three painted cards (Continue, the Horned Boar and New contract during a run; the Horned Boar, the Chronicles and the Codex otherwise), with the rest as links along the bottom. |
| `js/game/38-codex-home.js` | The Codex front page (how much is written down, a picture tile per part, recently found cards, what's closest to complete) and Heroes & Villains as a wall of framed portraits with the chosen one's entry beside it. |
| `js/game/39-profile.js` | The profile on one page: your portrait (from your starting choice in the prologue, with the thing you carried out as a badge), four big numbers, the twelve captains with their faces, the bosses, nemeses and smaller numbers; and the achievements as medals with categories, progress rings and a detail panel. |
| `js/game/40-run-end.js` | The end of a run as a page: a lost run shows the act where you fell behind everything, your captain marked FELL, what ended it, that act's road stop by stop with the fatal stop in red, the run's numbers, your best cards and the Keeper's line; a won run shows the same in gold, with the ending's name, the three acts cleared and the achievements earned as seals. |
| `js/game/41-company-select.js` | Choosing a company and captain as a line-up: the four companies as tabs in their own colours (Wings gold, Plague red, Forsaken blue, Beastmasters green) over a tinted painting, the three captains standing side by side (the chosen one larger, locked ones dark with who to win with), and a strip with the passive and active, the starting deck fanned out, the captain's record and Accept. |
| `js/game/42-codex-tabs.js` | The Codex's Cards, Enemies and Trinkets tabs. Cards as a binder: filters (company with progress, type, cost, rarity, found only), search and sort, a grid with unfound cards as blanks, and the picked card large with where it comes from and its training paths. Enemies as a bestiary: the acts and the strange roads as painted tabs, finales as tall portraits with your record, monster lairs as Wanted posters, the rank and file as round portraits, read on the right. Trinkets as a display case: a shelf per group with found counts and "+N more", the picked trinket large on the right. |
| `js/game/43-chronicles.js` | The Chronicles of the Fallen as a memorial wall: a band of numbers (expeditions, came back, deadliest foe, longest road, most-led captain), filters, and a portrait plaque per run (sepia for the fallen, colour and gold for the ones who came back, a stripe in the company colour), the picked run read on the right. "Read the whole entry" opens the Keeper's page for that run in the same dark colours: what ended it, the numbers, the whole last muster, trinkets, elites, veterans and what they beat. |
| `js/game/44-spoils.js` | The spoils after a battle. A normal fight: what it paid at the top, the cards to choose from, and your deck beside them (cards by cost with your choice lit up, units and tactics, what you've added this run); click a card to choose it, click again or Take to take it. An elite or a finale: the rare cards and the trinkets on one screen, pick one of each or none, then March on. A trinket on its own: round medallions with their text and lore, and what you already carry. |
| `js/game/45-merchant.js` | The travelling merchant as a market cart, all on one screen with Stravos's painting behind: the cards hang on a rope with paper price tags (half price and already-trained written on the tag; the tag is the Buy button), the curios lie on a red cloth as medallions, the services are wooden signs, and the purse and Return to the road sit bottom right. One of Stravos's lines is in a speech bubble. |
| `js/game/46-deck.js` | The company deck as one list: every copy is a row (cost, art, name and soldier's name, type and stats, Trained/Veteran/scar tags, and its deed as a bar), with filters (all, units, tactics, ready to train) and sorting (cost, name, deed). The picked card shows big on the right with its deed, its scar, and the ways it can be trained. |
| `js/game/47-journal.js` | The contract journal as a chapter book: the three acts on the left, a parchment page per act with one entry per stop (where it was, an icon for the kind of stop, its name, what happened, and the gold and health in the margin), and on the right the commission, who rides with you and the trinkets you carry (with where each was found). Every save notes where new journal lines and trinkets came from. The Trinkets button opens the same book. |
| `js/game/48-ending.js` | The final choice as paintings that open up: every ending the run can take is a tall painting, the one under the mouse opens with its text, how often you have reached it and "Choose this ending", the others stay narrow strips. Ring the Bells shows as a closed road while Sef is missing. Later endings can add themselves through `window.tsEndingRoads`. |
| `js/game/49-train-burn.js` | Training and burning cards. Training (the inn, the drill yard and the merchant's drillmaster): the cards that can train in a list on the left, the cards still working on their deed below them with bars, and the picked card next to each way it can be trained, with what changes and a "Train as …" button. Burning (the merchant) and retiring (the inn): the deck in a row along the bottom, the picked card held up over the fire, and what it changes (deck size, gold, cards of that cost). Every action still goes through the game's own functions. |
| `js/game/50-elite-fate.js` | An elite's fate after you beat them: their portrait down the left with their name, story and who they're tied to, and three panels on the right. Recruit shows their unit card, their oath and that their story goes on at the Horned Boar; Spare shows the gold and healing at your next battle; Kill shows the heirloom with its picture and effect. The buttons call the game's own tsChooseEliteFate. |
| `js/game/51-boss-reward.js` | Claiming a boss's signature card: the boss's portrait down the left with the name, subtitle and the three acts (done, next, later), and the signature cards in a row on the right. Clicking one picks it and a box below explains it, with the button that claims it. It watches #app, since the claim screen is drawn from several places. |
| `js/game/52-road-picks.js` | Choosing cards at road stops. Taking a new card: the stop's picture, story and price on the left (gold, health and deck before and after), the cards on the right, the picked one explained. Giving one of yours (staking, the surgeon, the shrine, selling): your deck in a row and the picked card held up on the table with what it costs or risks. The rival company's trade shows both sides at once (window.tsTradeView). The old buttons stay hidden and are the ones clicked. |
| `js/game/53-art-fill.js` | Own pictures for things that borrowed someone else's: the nine regular fight commanders, the ration cards, Gravebound, Wolf Pup, Final Offering, Hold the Gate, Grey Cloak Knife, Striped Cub, the second trained form of Merra, Brannoc, Hale and Gorm, and the dialogue portraits of "A memory" and "A grey cloak". Loaded last, so it wins. |
| `js/game/54-origin-endings.js` | The roads out of the loop: one ending per origin (give your voice, kill Helion, burn your page) and one for anyone (off the leash with Tigress). Each opens once a company's three captain stories are finished; the final screen, the Boar, the profile and the Messenger's letter count the stories |
| `js/game/55-ui-scale.js` | The interface grows with big monitors: every screen but the battle board (which fits itself) is zoomed by the window's size against 1440×880, and the CSS's window units are written so the zoom doesn't stretch them |
| `js/game/56-music.js` | The soundtrack: free tracks from OpenGameArt.org in the music slots (menu, Boar, inn, merchant, roads, fights, elites, lairs, bosses, victory, defeat, endings), with their credits in Options |
| `js/game/57-pages.js` | Long dialogs as books: the Keeper's Tab and How to Play turn pages instead of scrolling (ribbons or a contents page, arrow keys, corners), and Options is a three-column board with levers, volume notches, the enemy turn speed and a credits page |
| `js/game/58-map-panorama.js` | The road map as a panorama on wide screens: the act runs left to right, crossroads are one marker, the walked path is gold, and a bar below holds the next stop, the roads of the coming stretch and the contract |
| `js/game/59-enemy-variety.js` | 27 new enemies (answers to one big unit, fields that matter, threats to your captain, must-kill support, loot carriers that flee), six new road fights, and commander orders announced a turn ahead in road and elite fights |
| `js/game/60-wings-rework.js` | Murrow's Wings rebuilt around three styles, one per captain: Combined Arms (many roles), the Levy (Civilians that die and grow) and the Drill (units that hold their field grow); every card's two upgrades lean into a style |
| `js/game/61-plague-rework.js` | The Scarlet Plague rebuilt around three styles: Blood Rites (Blood Paid: health you pay feeds your cards), Martyrdom (Fallen: your dead and sacrificed make the rest stronger) and Rot (enemy units take Rot damage every turn); every card's two upgrades lean into a style |
| `js/game/62-forsaken-rework.js` | The Forsaken rebuilt around three styles: Iron Wall (Spiked and Shatter turn Armor into a trap), Lone Blades (units that fight Alone take Trophies from their kills) and Undying (Scarred units grow with every wound); equipment for each style |
| `js/game/63-beast-rework.js` | The Beastmasters rebuilt around three styles: the Pack (Wolves Gang Up, pups Grow Up), the Bear Tamer (Commands for bears next to a Handler; Maul, Trample, Hibernate, Roar) and the Untamed (no Handlers; Pounce and Hit and Run) |
| `assets/` | Card art, portraits, backgrounds and music. Files are named by a short content id. |

**Events.** Features that only react to what happens (story, captions, records, achievements, the Horned Boar) listen to game events instead of wrapping functions: `TS_EVENTS.on("battle:won", (e) => …)`. The event list and payloads are documented at the top of `js/events.js`; the emitters are `js/game/23-events-emitters.js`, which must stay the last feature script (only the prologue comes after it). Prefer an event for new features. Dialogue (`tsStorySay`) is queued, so scenes play in the order they were asked for.

**CSS.** Add styles for a screen to the file that holds that screen, and prefer a more specific selector over `!important`. Most of the remaining `!important`s fight inline styles, animations or older rules; consolidating a screen's rules (checked by `npm run test:style`) is how to remove them.

**Load order matters.** The `js/game/` files are plain scripts that share globals, so they work like one long file split into parts: keep their order in `index.html` (and the list in `sw.js`). `node tools/fingerprint.js` records how every global function is wired after load; compare it before and after any reshuffle.

**The battle screen.** `renderBattle()` runs `TS_RENDER.battle`: the core `drawBattle()` plus named steps that features add with `TS_RENDER.battle.step(name, { before | after | around })`. Don't wrap `renderBattle`; add a step. In the browser console, `TS_RENDER.battle.list()` shows the steps in order, `TS_RENDER.battle.off(name)` switches one off for debugging, and `TS_RENDER.battle.timings()` shows the slowest.

**Bosses.** Look bosses up through `TS_BOSSES` (`get`, `name`, `forAct`, `pick`, `ids`), not through the two definition tables behind it.

Many older feature sections extend core functions by wrapping them (`const old = F; F = function () { … old() … }`). For any given function, the last section that wraps it runs first. The project notes ("Tales of Tsaragor — code map") list every remaining wrapper chain.

**Saves.** Everything the game keeps in the browser goes through `TS_STORE` (`js/storage.js`): the run, the record of past runs, options, the player profile, the Chronicles/achievements and the story save. Use `TS_STORE.update(name, fn)` for partial changes, so features never overwrite each other's progress. Stores carry a version (`_v`) with migrations, a damaged save is kept aside as `<key>.damaged` and the store starts fresh, and `TS_STORE.exportAll()` / `importAll()` make a full backup. Saves belong to the address the game is played from.

## Testing

The game needs no build. The tests use Playwright (`npm install` once).

- `npm test`: syntax check, plus a smoke test that loads the game, checks the shared data in `js/data.js` is consistent, and opens the codex, the Horned Boar and a battle.
- `npm run test:runs`: plays full games with the bot. Choose the runs with `JOBS='[[company,captain,seed],...]'`; add `GUIDED=1` to rescue the bot from deaths, so it reaches the later acts.
- `npm run test:render`: plays 23 fixed battles (every captain, all nine bosses, elites) with frozen timers and compares the battle screen after each step (138 snapshots) with `tools/render-baseline.json`. When a visual change is intended, accept it with `node tools/render-snapshot.js --update`.
- `npm run test:style`: opens 41 screens at desktop and phone size and compares each one's screenshot and the computed style and position of every element with `tools/style-baseline.json` (82 snapshots). Run it for any CSS change; accept intended changes with `node tools/style-snapshot.js --update`. `node tools/style-snapshot.js dirA` and `--diff dirA dirB` show exactly which elements and properties changed.
- **Clean-up check**: run the style snapshots or the bot with `COV=<dir>` to record which code ran and which CSS rules matched, then `node tools/coverage-report.js <dir>` lists code that never ran and CSS that never matched. Never-ran is a hint, not proof: check each one before removing it.
- **CSS cascade survey**: `node tools/css-cascade.js out.json` opens every snapshot screen at ten window sizes with hover, focus and active forced, and records for each `!important` whether it already wins without it (and for each declaration whether it ever wins). Split it over workers with `node tools/css-cascade.js out.json 0 2` and `... 1 2`.
- **Happenings check**: `node tools/happenings-check.js out.json` forces each happening on, with fixed randomness, and records every map stop's look and every marked stop's scene in all three acts. Run it before and after touching the map or the stops; the two files should be identical.
- **Step trace**: `TRACE=trace.txt GUIDED=1 JOBS='[[2,2,9]]' node tools/runbot.js index.html out.json` writes the game state after every bot step. Runs without happenings are repeatable, so two versions can be compared step by step (`cmp`).
- **Codex check**: `node tools/codex-check.js out.json` opens every codex tab (and the codex home) on a fresh profile and on one with progress, and records everything visible. Compare before and after a codex change.
- `npm run css:coverage`: lists the CSS rules that match nothing on those screens (`css-coverage.md`). Candidates to check by hand, not to delete blindly.
- `npm run test:all`: all of the above.

Set `CHROME_PATH` to use a specific Chrome instead of Playwright's bundled Chromium.

## Shared data

`js/data.js` holds names and story text used in several places: act names, captains, boss lines, monster lairs, and elite bios. Change them there. The smoke test fails if a retired name such as "Warlands" comes back.

## Music credits

Free music from [OpenGameArt.org](https://opengameart.org), loudness-matched and converted to MP3. The bard's songs were made for this game.

- "Ashbringer" by William Hector (CC-BY 4.0)
- "Darkness March" by Alexandr Zhelanov (CC-BY 4.0)
- "Foreboding Ambiance" by Hitctrl (CC-BY 3.0)
- "Dark Descent (Extended Cut)" and "Blackmoor Colossus" (Colossal Boss Battle Theme) by Matthew Pablo (CC-BY 3.0)
- "Forging Flames" by Patrick Maney (CC-BY 3.0)
- "Stone Guardian" and "For the Black Lord" by Ronhul Maggot (CC-BY 4.0)
- "Taste My Blade", "Duel with the Angel Slayer", "Heart of the Swamp", "Destroy the Divine" and "Sacred Omen" from War of the Arcane by SketchyLogic (CC-BY 3.0)
- "The Old Tower Inn", "The Bard's Tale", "Market Day", "Exploration", "Battle", "Victory Theme" and "Defeat Theme" by RandomMind (CC0)
- "The Confrontation" by Umplix (CC0)
