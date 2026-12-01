# Dossier — Ember Isle: Survive the Night

Entry for make.fun bounty **"Make the best survival game"**
(`best-survival-game-20261130-2200`, $100 USDC, 50 places paid, no entry fee).
Deadline: Tue 1 Dec 2026, 22:00 UTC (Wed 2 Dec 2026, 05:00 WIB).

## The game

A complete, original 2D survival game that runs offline in a desktop browser from static
files (`game/index.html` + ES modules, canvas 2D, synthesised WebAudio sounds, zero network
requests, zero dependencies). One day is 75 seconds: 45 seconds of daylight, 30 seconds of
night. The survivor gathers, builds, eats, fights, and tries to see another dawn.

### Required elements — where they appear

| Requirement (bounty brief) | In the game | Screenshot |
|---|---|---|
| Character in a world with day and night | The survivor on Ember Isle; sun arcs by day, moon and stars by night, dusk turns the sky orange | 1-start (day), 0-night (night) |
| Health and hunger readouts | Top-left HUD: ♥ HEALTH and 🍗 HUNGER bars with numbers, draining in real time | all play shots |
| A small inventory | Bottom-left HUD: 🪵 wood, 🪨 stone, 🫐 berries, 🍖 meat, with live counts | all play shots |
| Something gathered | Trees (wood), rocks (stone), berry bushes (berries) — hold E, progress ring fills, counts rise | 2-day |
| Something built | Campfire (3 wood + 2 stone) then shelter (5 wood + 3 stone) at the stone ring; firelight, healing, wolf repellent | 2-day (campfire), 0-night + 4-dawn (both) |
| A threat on screen | Wolves spawn at night, chase the survivor, bite for 9 damage; the fire keeps them circling outside its light; axe kills in 2 hits, drops meat | 0-night (wolf at the firelight), 4-dawn (1 fleeing) |

### Systems

- **Day/night cycle** — 75 s days; night darkens the world, stars appear, the campfire throws a real pool of light; wolves spawn only at night and flee at dawn.
- **Survival needs** — hunger drains (faster at night, slower by the fire); zero hunger drains health; eating berries (+25) or meat (+30) restores it; resting by fire or shelter regenerates health.
- **Gathering & crafting** — 3 resource types with limited hits per node; bushes regrow; the island regrows trees and two rocks at dawn. Press **C** to open the crafting panel and forge gear at the campfire: pickaxe (2 stone per rock, rocks may drop coal), hammer (bigger firelight, wider wolf-repel radius), hunting knife (+1 meat from wolves and skeletons), bandages (press **H** to heal 30), hide armor (4 hide, every bite hurts 2 less), and the lantern (2 stone + 1 coal, press **L** for a steady light that repels wolves like the torch; fuel drains while lit and coal at the campfire refills it). Coal feeds the fire automatically when you stand by it; wolves sometimes drop hide.
- **Weather** — clear skies and rain take turns on a seeded timer (the same seed always gets the same sky); rain never falls on night 1. Rain is visible as falling streaks and splashes, greys the sky, and cools the desert heat back to a normal hunger drain.
- **Combat** — axe swing with cooldown and facing, knockback, wolf HP pips, bite damage with brief invulnerability.
- **Six biomes on a wide island** — the world is 2560 × 1440 with a camera that follows the player (title screen frames the island heart), a sandy beach ring and a broad animated sea around it. Mountain (north: dense rocks, ~50% coal drops with a pickaxe, trolls favour it, the Draugr King rises from it); forest (centre: campfire clearing, trees, bushes, mushrooms); desert (west: heat makes hunger drain 1.5× faster — rain cools it back to normal, bones — gather 5 for a +50 bonus — and fast 1-HP snakes); ruins (east: broken pillars, the two runestones, a one-time treasure chest +5 wood / +3 stone / +2 meat / +50 points, skeletons spawn here at a 75% rate); snow (south: snowy pines give wood, cold drains health unless near a lit fire or a lit torch or lantern, white snow wolves); sea (beach fishing — hold E for a fish, +25 hunger, +10 points). A HUD pill names the biome the player stands in, and the quest tracker points at fishing, the ruins chest and the desert bones.
- **Progression & scoring** — +5 per item gathered, +25 per building, +15 per wolf, +100 per dawn survived; best score saved locally; title / pause / game-over screens with stats and restart.
- **Sound** — small synthesised WebAudio blips (chop, build, bite, eat, night howl, dawn chime), mutable with M.
- **Determinism** — seeded RNG (mulberry32) and a fixed 1/60 s timestep; the same seed always builds the same island. Screenshot scenes are staged by an autopilot that plays the real rules forward (`?shot=start|day|night|dawn&seed=1`).

## Screenshots (all real renders of the game's own code)

1. `1-start.jpg` — title screen over the island at noon; the six biomes are named on the title text.
2. `2-day.jpg` — daytime gathering near the old forest: campfire just built, 5 wood in inventory, ruins and chest visible to the east, the sea at the right edge.
3. `0-night.jpg` — full night (the cover): campfire lit with its radial pool of light, shelter standing, a wolf at the edge of the firelight, "1 WOLF — SPACE TO ATTACK" warning, quest steps for fishing, the chest and the bones.
4. `4-dawn.jpg` — morning of day 2: survived the night (+100), "Beliung crafted!" toast, desert bones and cacti to the west, snow pines to the south, campfire and shelter standing.

Each biome also stages a daylight portrait with `?shot=biome-mountain|forest|desert|ruins|snow|sea&seed=1` (captured in the test folder, outside the dossier).

## Entry layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts` (kit code, unchanged).
- `game/` — the playable game (7 source files, ~4,261 lines).
- `screenshots/` — 4 JPEGs, each under the 256 KiB cap.
- `shots.json` — the four staged scenes.
- `LICENSE` — MIT. `serve.ts` — local static server for playtesting.

## Verified locally

- All four scenes simulated headlessly in Node (seed 1, deterministic — identical results across repeated runs): start 0, day 115, night 280, dawn 425 (longship-gate baseline was 0/125/300/450; the small dip comes from the seeded weather timer reshuffling the island layout and the lantern's 2 stone + 1 coal cost).
- Autopilot multi-day runs, 5 seeds each (seeds 1–5, repeated for seeds 6–10 with the same result): 3-day average 1352, 4-day 1873, 5-day 2956 — and **no wins before day 5**: the longship now costs 30 wood + 12 stone + 8 cooked meat, and the seas stay cursed until the Draugr King is slain, so every winning run fights the boss on night 5 and sails on day 5 (10/10 wins across seeds 1–10, each with 1 boss kill; the lantern was crafted in every run). The win check still passes with the full +500 and the boss check still passes (boss on night 5, killed, +200 score, +5 meat / +5 cooked, 92 HP after).
- Weather proof (focused checks, seed 1): rain never falls on night 1; the rain schedule is deterministic per seed (identical rain state at t=100/150/200 across two runs: raining, clear, raining); desert hunger lost in 10 s is 9 with rain (forest rate) vs 13.5 dry.
- Lantern proof (focused check, seed 1): crafted for 2 stone + 1 coal with a full tank (fuel 100); L lights it; fuel drains 0.8/s (92 after 10 s lit); a wolf 250 px out stays 254 px away with the lantern lit vs closing to 3 px (biting) without it; coal at the campfire refills it (fuel 20 → 70, 1 coal spent, refills 1).
- Headless Chrome (`chrome-check.mjs`): 0 page errors, 0 external requests; title → play, pause/resume and the crafting panel all work; the 4 dossier screenshots regenerated from the new world (cover still `0-night.jpg`), a night-rain shot with the lantern lit captured at `ember-test/night-rain.jpg` (rain streaks and splashes visible, radial night darkness intact, lantern fuel bar in the HUD), and 6 daylight biome portraits captured.
- Boss-gate proof (focused check): a fully stocked ship standing by for 10 s does **not** win while the King lives; once he is slain, the same ship sails (+500). The gate is visible in-game: the quest tracker shows "Longship stocked — seas cursed!" plus a "Slay the Draugr King — he rises on night 5" step, and the ship's label reads "Longship stocked — seas cursed! Slay the Draugr King 👑" (screenshot `ember-test/gate.jpg`).
- Per-biome effects proved by focused scripted checks (seed 1): desert heat — hunger lost in 10 s is 9 in the forest vs 13.5 in the desert (exactly 1.5×); snow cold — 15 HP lost in 10 s with no warmth, 0 with a lit torch, 0 near a lit fire; fishing — 1 fish caught on the beach, hunger 50 → 72, +10 score; ruins chest — opened once (+50, +5 wood / +3 stone / +2 meat), second try +0; mountain coal — 4 coal in 12 rock ticks (33%, earlier run 6/12 = 50%) vs 1 in 6 in the forest; boss spawn — the Draugr King rises from the mountain zone; bone bonus — 5 bones gathered, +50 bonus fires (+75 score total); spawn tally over 4 nights — snakes only in the desert, snow wolves only in the snow, skeletons spawn in the ruins at a 75% rate per spawn point (vs 45% elsewhere).
- Headless Chrome (`chrome-check.mjs`): 0 page errors, 0 external requests; title → play, pause/resume and the crafting panel all work; the 4 dossier screenshots regenerated from the new wider world (cover still `0-night.jpg`), and 6 daylight biome portraits captured.
- Idle player dies (wolves at night / starvation) — the game-over path works.
- `main.ts` run locally produces `out/` with `game/`, `screenshots/` and a valid `dossier.json`.

## Still needed to submit

- A GitHub account + a public repository created after the bounty opened (30 Nov 2026, 22:00 UTC), with this code pushed.
- A Solana wallet on the make.fun account (the user's Phantom wallet) to sign the entry; the payout goes to that wallet.
- The transcript bundle of the sessions that built the entry (made with the kit's CLI).
- In `README.md`, replace `YOUR_GITHUB_USERNAME` in the rank/reward badge URLs with the real GitHub owner (the `repo_readme` check requires the live badges).
