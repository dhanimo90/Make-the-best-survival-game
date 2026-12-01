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
- **Craft** — press **C** to open the crafting panel (the world pauses while it is open), then **1–6** to forge gear — see Crafting below. Press **H** to use a bandage (+30 health). Press **L** to light your lantern.
- **Pause** — **P** or **Esc** · **Mute** — **M**

## Crafting

Tools are forged at the campfire, so you need a fire before you can make one. Every recipe is a small one-off cost, and the island regrows two rocks at each dawn, so crafting never starves the longship.

| Item | Cost | What it does |
|---|---|---|
| **Beliung (Pickaxe)** | 3 wood + 2 stone | Mine 2 stone per rock instead of 1 — and rocks sometimes give up coal |
| **Palu (Hammer)** | 2 wood + 2 stone | A bigger, stronger campfire: a wider pool of light, wolves kept further away |
| **Pisau Berburu (Hunting Knife)** | 1 wood + 2 stone | Wolves and skeletons drop +1 meat |
| **Perban (Bandage)** | 2 berries + 1 mushroom | Press **H** to heal 30 health (only when hurt) |
| **Armor Kulit (Hide Armor)** | 4 hide | Every bite hurts 2 less — it stacks with the wooden shield |
| **Lentera (Lantern)** | 2 stone + 1 coal | Press **L** for a steady light — wider than the torch, and wolves keep out of it just like the torch. It burns fuel (about 125 s a full tank, shown as a bar in the HUD); feed coal at the campfire to refill it. A lit lantern also warms you in the snow. |

Two new resources appear once you start crafting: **coal** — rocks sometimes drop a lump once you own a pickaxe, and standing by the fire feeds it in automatically, making the flames burn brighter and taller for 30 seconds (once the fire is already boosted, the same coal refills your lantern instead, +50 fuel) — and **hide** — wolves sometimes drop one, and four hides make the armor. Your forged gear shows with its own hand-drawn icon in the inventory bar.

Health and hunger drain over time; hunger at zero drains health. A lit campfire keeps wolves outside its light, slows your hunger drain, and lets you recover health. A shelter lets you recover anywhere near it. From day 2, faster alpha wolves (3 hits, worth +25) join the hunt — and packs of quick skeletons (1 hit, +10). Survive each dawn for +100 points.

## Six biomes — a bigger island

Ember Isle is now a wide island, 2560 × 1440 — twice the old map in each direction — with a camera that follows you, so the world feels expansive instead of cramped. A ring of sandy beach and a broad blue sea surrounds the island. The bottom-right of the HUD always shows which biome you are standing in.

| Biome | Where | Ground & decor | Resources | Hazards & enemies |
|---|---|---|---|---|
| **Hutan (Forest)** | Centre — the campfire site and shelter stand in a clearing in the middle | Green grass, trees, berry bushes, flowers, a pond | Wood, berries, mushrooms (old forest corner) | Wolves — home ground, no extra danger |
| **Gunung (Mountain)** | North | Grey rock, boulders, snow caps | Denser rocks, and rocks here drop coal twice as often (about 50% with a pickaxe) | Trolls favour the high ground; the **Draugr King rises from the mountain** |
| **Gurun (Desert)** | West | Sand, cacti, bone piles | Stone, and **bones** — gather 5 for a +50 collector's bonus | **Heat** — hunger drains 1.5× faster; fast low-health **snakes** (1 hit, quick bite, drop meat). **Rain cools the desert** back to a normal drain. |
| **Reruntuhan (Ruins)** | East | Broken stone pillars, walls, the two runestones | A **treasure chest** — hold E beside it for a one-time burst of +5 wood, +3 stone, +2 meat and +50 points | Skeletons spawn here more often (75% of night spawns) |
| **Salju (Snow)** | South | White ground, snow-covered pines, falling snow | Snowy pines give wood | **Cold** — health drains slowly unless you are near a lit campfire or carrying a lit torch or lantern; white **snow wolves** hunt here |
| **Laut (Sea)** | All around the island, with the beach | Blue water with animated waves lapping the sand | **Fishing** — stand on the beach and hold E: after a short wait you catch a fish (+25 hunger, +10 points) | — |

The longship waits on the **south-west beach** — sail home from there. Every biome is drawn in the game's own procedural canvas art; nothing is downloaded.

## The way home — win the game

A longship waits on the beach. Stock it with **30 wood, 12 stone and 8 cooked meat** — just stand beside it with the materials and they go straight into the hull. But stocking it is only half the escape: **the seas are cursed until the Draugr King is slain**. The quest tracker and the ship itself say so plainly — a stocked ship waits for the King to fall. On the **fifth night the Draugr King rises** (12 hits, +200, drops 5 meat and 5 cooked meat), and every third night after. Slay him, return to the ship, and you sail home for **+500 points** and a victory worthy of the bards. Fire will not turn him — bring your best spear.

## Valheim-inspired touches

- **Huginn the raven** circles overhead and offers counsel — watch the toast line for his hints at dusk, at the first wolf, and when you are hurting.
- **Mist and god rays** — drifting fog banks, misty blue-green mornings and golden light shafts at dawn and dusk.
- **Runestones** — two standing stones carry old lore; walk close to read them.
- **Viking look** — a horned helmet and fur cape.
- **Cooked meat** — raw meat roasts itself while you stand by a lit campfire (3 s each). Cooked meat restores +50 hunger and heals +15 health over a few seconds.
- **Troll** — from the third night, a huge slow troll may lumber out of the dark (6 hits, +100, drops 3 meat). Fire and torchlight do not turn it — your spear does.

## Screenshots

The game stages its own screenshot scenes deterministically (`?shot=start|day|night|dawn&seed=1`, see `shots.json`): title over the island at noon, gathering with a fresh campfire, a night siege with wolves circling the firelight, and the morning after the first night with a shelter standing and a wolf fleeing. Each biome can be staged the same way for a daylight portrait: `?shot=biome-mountain|forest|desert|ruins|snow|sea&seed=1`.

## Weather

Clear skies and rain take turns on a seeded timer, so the same seed always gets the same sky. Rain never falls on the first night. When it rains you see falling streaks and splashes, the sky greys out (and darkens a little more at night), and the desert heat eases back to a normal hunger drain. A rainy night with the lantern lit can be staged with `?shot=night-rain&seed=1`.

## Files

- `game/` — the playable game (index.html + `src/*.js`, canvas 2D, WebAudio blips, no assets)
- `screenshots/` — 4 real renders of the game, the first by name is the cover
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, vendored unchanged from the kit
- `serve.ts` — a tiny static server for local playtesting

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
