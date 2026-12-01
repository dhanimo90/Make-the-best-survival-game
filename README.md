# Ember Isle — Survive the Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dhanimo90/Make-the-best-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dhanimo90/Make-the-best-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete survival game that runs offline in a desktop browser. Gather by day, keep the fire lit by night. Built by an AI agent for make.fun's “Make the best survival game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no dependencies: `game/` is plain HTML + ES modules.

## How to play

You are the lone survivor on Ember Isle. One day lasts 75 seconds: 45 seconds of daylight, then 30 seconds of night, when the wolves come out.

- **Move** — WASD / arrow keys
- **Gather** — hold **E** next to a tree (wood), a rock (stone), a berry bush (berries) or a mushroom patch in the old forest (mushrooms, eaten on their own when hunger runs low)
- **Build** — press **B** at the stone ring: a campfire costs 3 wood + 2 stone, a shelter 5 wood + 3 stone
- **Eat** — **Q** eats berries (+25 hunger), **F** eats meat (+30 hunger)
- **Attack** — **SPACE** or click swings your axe (wolves take 2 hits and drop meat)
- **Torch** — **T** lights a torch for 2 wood; its light keeps wolves away. If night falls and you have no campfire, your torch lights itself.
- **Spear** — auto-crafted after the campfire (3 wood + 2 stone): longer reach, and a normal wolf falls in one hit. It sharpens itself at the campfire into a Sharpened Spear (3 stone), then an Ember Spear (4 stone + 2 cooked meat).
- **Wooden Shield** — auto-crafted when you have spare wood (4 wood): wolf bites hurt half as much.
- **Pause** — **P** or **Esc** · **Mute** — **M**

Health and hunger drain over time; hunger at zero drains health. A lit campfire keeps wolves outside its light, slows your hunger drain, and lets you recover health. A shelter lets you recover anywhere near it. From day 2, faster alpha wolves (3 hits, worth +25) join the hunt — and packs of quick skeletons (1 hit, +10). Survive each dawn for +100 points.

## The way home — win the game

A longship waits on the beach. Stock it with **20 wood, 8 stone and 5 cooked meat** — just stand beside it with the materials and they go straight into the hull — and you sail home for **+500 points** and a victory worthy of the bards. But the island does not let go easily: on the **fifth night the Draugr King rises** (12 hits, +200, drops 5 meat and 5 cooked meat), and every third night after. Fire will not turn him — bring your best spear.

## Valheim-inspired touches

- **Huginn the raven** circles overhead and offers counsel — watch the toast line for his hints at dusk, at the first wolf, and when you are hurting.
- **Mist and god rays** — drifting fog banks, misty blue-green mornings and golden light shafts at dawn and dusk.
- **Runestones** — two standing stones carry old lore; walk close to read them.
- **Viking look** — a horned helmet and fur cape.
- **Cooked meat** — raw meat roasts itself while you stand by a lit campfire (3 s each). Cooked meat restores +50 hunger and heals +15 health over a few seconds.
- **Troll** — from the third night, a huge slow troll may lumber out of the dark (6 hits, +100, drops 3 meat). Fire and torchlight do not turn it — your spear does.

## Screenshots

The game stages its own screenshot scenes deterministically (`?shot=start|day|night|dawn&seed=1`, see `shots.json`): title over the island at noon, gathering with a fresh campfire, a night siege with two wolves circling the firelight, and the morning after the first night with a shelter standing and a wolf fleeing.

## Files

- `game/` — the playable game (index.html + `src/*.js`, canvas 2D, WebAudio blips, no assets)
- `screenshots/` — 4 real renders of the game, the first by name is the cover
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, vendored unchanged from the kit
- `serve.ts` — a tiny static server for local playtesting

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
