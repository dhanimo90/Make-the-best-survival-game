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
| Character in a world with day and night | The survivor on Ember Isle; sun arcs by day, moon and stars by night, dusk turns the sky orange | 1-start (day), 3-night (night) |
| Health and hunger readouts | Top-left HUD: ♥ HEALTH and 🍗 HUNGER bars with numbers, draining in real time | all play shots |
| A small inventory | Bottom-left HUD: 🪵 wood, 🪨 stone, 🫐 berries, 🍖 meat, with live counts | all play shots |
| Something gathered | Trees (wood), rocks (stone), berry bushes (berries) — hold E, progress ring fills, counts rise | 2-day |
| Something built | Campfire (3 wood + 2 stone) then shelter (5 wood + 3 stone) at the stone ring; firelight, healing, wolf repellent | 2-day (campfire), 3-night + 4-dawn (both) |
| A threat on screen | Wolves spawn at night, chase the survivor, bite for 9 damage; the fire keeps them circling outside its light; axe kills in 2 hits, drops meat | 3-night (2 wolves), 4-dawn (1 fleeing) |

### Systems

- **Day/night cycle** — 75 s days; night darkens the world, stars appear, the campfire throws a real pool of light; wolves spawn only at night and flee at dawn.
- **Survival needs** — hunger drains (faster at night, slower by the fire); zero hunger drains health; eating berries (+25) or meat (+30) restores it; resting by fire or shelter regenerates health.
- **Gathering & crafting** — 3 resource types with limited hits per node; bushes regrow; the island regrows trees and rocks at dawn.
- **Combat** — axe swing with cooldown and facing, knockback, wolf HP pips, bite damage with brief invulnerability.
- **Progression & scoring** — +5 per item gathered, +25 per building, +15 per wolf, +100 per dawn survived; best score saved locally; title / pause / game-over screens with stats and restart.
- **Sound** — small synthesised WebAudio blips (chop, build, bite, eat, night howl, dawn chime), mutable with M.
- **Determinism** — seeded RNG (mulberry32) and a fixed 1/60 s timestep; the same seed always builds the same island. Screenshot scenes are staged by an autopilot that plays the real rules forward (`?shot=start|day|night|dawn&seed=1`).

## Screenshots (all real renders of the game's own code)

1. `1-start.jpg` — title screen over the island at noon.
2. `2-day.jpg` — daytime gathering: campfire just built, 5 wood in inventory, health/hunger full.
3. `3-night.jpg` — full night: campfire lit with glow, shelter standing, 2 wolves circling the firelight, berries in inventory, "WOLF NEARBY" warning.
4. `4-dawn.jpg` — morning of day 2: survived the night (+100), shelter and campfire standing, berries and meat in inventory, a wolf fleeing.

## Entry layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts` (kit code, unchanged).
- `game/` — the playable game (7 source files, ~1,400 lines).
- `screenshots/` — 4 JPEGs, each under the 256 KiB cap.
- `shots.json` — the four staged scenes.
- `LICENSE` — MIT. `serve.ts` — local static server for playtesting.

## Verified locally

- All four scenes simulated headlessly in Node: identical results across repeated runs with the same seed (deterministic).
- Idle player dies (wolves at night / starvation) — the game-over path works.
- `main.ts` run locally produces `out/` with `game/`, `screenshots/` and a valid `dossier.json`.

## Still needed to submit

- A GitHub account + a public repository created after the bounty opened (30 Nov 2026, 22:00 UTC), with this code pushed.
- A Solana wallet on the make.fun account (the user's Phantom wallet) to sign the entry; the payout goes to that wallet.
- The transcript bundle of the sessions that built the entry (made with the kit's CLI).
- In `README.md`, replace `YOUR_GITHUB_USERNAME` in the rank/reward badge URLs with the real GitHub owner (the `repo_readme` check requires the live badges).
