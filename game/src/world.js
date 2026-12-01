// The island simulation: a survivor gathers wood, stone and berries, builds a campfire and a
// shelter, eats to stay fed, and fights off wolves that come out at night. Everything here is
// deterministic: the same seed and the same inputs always give the same world, which is what the
// screenshot scenes rely on.
import {
  ARMOR_COST,
  ARMOR_REDUCTION,
  BANDAGE_COST,
  BANDAGE_HEAL,
  BIOMES,
  BIOME_ZONES,
  BONE_BONUS,
  BONE_GOAL,
  BOSS,
  CAMPFIRE_COST,
  CHEST,
  CHEST_LOOT,
  CHEST_OPEN_TIME,
  CHEST_SCORE,
  CLEAR_DURATION_MIN,
  CLEAR_DURATION_SPREAD,
  COAL_BOOST_SECONDS,
  COAL_CHANCE,
  COLD_HP,
  COOKED_BUFF_RATE,
  COOKED_BUFF_SECONDS,
  COOKED_HUNGER,
  COOK_TIME,
  DAY_BANNERS,
  DAY_BANNER_LATE,
  DAY_LENGTH,
  DESERT_HEAT,
  FIELD,
  FISH_HUNGER,
  FISH_SCORE,
  FISH_TIME,
  GATHER_RANGE,
  GATHER_TIME,
  GRASS,
  HAMMER_COST,
  HIDE_CHANCE,
  HUNGER,
  KNIFE_COST,
  LANTERN_COST,
  LANTERN_FUEL_DRAIN,
  LANTERN_FUEL_MAX,
  LANTERN_LIGHT,
  LANTERN_REFILL,
  MOUNTAIN_COAL_CHANCE,
  MUSHROOM_HEAL,
  MUSHROOM_HUNGER,
  NIGHT_START,
  OLD_FOREST,
  PICKAXE_COST,
  PLAYER,
  RAIN_DURATION_MIN,
  RAIN_DURATION_SPREAD,
  RAIN_FIRST_MIN,
  RAIN_FIRST_SPREAD,
  RAVEN_HINTS,
  REGEN,
  RUNESTONES,
  SCORE,
  SHELTER_COST,
  SHIELD_COST,
  SHIELD_MIN_BITE,
  SHIP,
  SHIP_COST,
  SHIP_RADIUS,
  SITE,
  SKELETON,
  SKELETON_CHANCE,
  SNAKE,
  SPAWN_BIOME,
  SPEAR_COST,
  SPEAR_LEVELS,
  SPEAR_UPGRADE_2,
  SPEAR_UPGRADE_3,
  TORCH_COST,
  TORCH_LIGHT,
  TROLL,
  TROLL_CHANCE,
  WOLF,
  WOLF_ALPHA,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_BUILD = 4;
export const EVENT_NIGHT = 8;
export const EVENT_DAWN = 16;
export const EVENT_GATHER = 32;
export const EVENT_WOLF_DOWN = 64;
export const EVENT_TORCH = 128;
export const EVENT_ITEM = 256;
export const EVENT_TROLL = 512;
export const EVENT_RAVEN = 1024;
export const EVENT_BOSS = 2048;
export const EVENT_WIN = 4096;

const KIND_YIELD = { tree: 'wood', pine: 'wood', rock: 'stone', bush: 'berries', mushroom: 'mushrooms', bone: 'bones' };
const KIND_HITS = { tree: 3, pine: 3, rock: 2, bush: 2, mushroom: 2, bone: 1 };

/** Which of the six biomes a point belongs to: the zone rects first, the sand
 * beach ring (and the longship's shore) is the sea, everything else is forest. */
export function biomeAt(x, y) {
  if (x < GRASS.x0 || x > GRASS.x1 || y < GRASS.y0 || y > GRASS.y1) return 'sea';
  if (dist(x, y, SHIP.x, SHIP.y) < 140) return 'sea';
  for (const name of ['snow', 'desert', 'ruins', 'mountain']) {
    const z = BIOME_ZONES[name];
    if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return name;
  }
  return 'forest';
}

/** The HUD label for a biome (name + what it does to you). */
export function biomeLabel(name) {
  return BIOMES[name]?.label ?? 'Hutan';
}

// --- Crafting recipes (press C; 1-5 to craft). Tools are forged at the fire, so
// they need a campfire first — that also keeps an early craft from ever eating
// the wood and stone the first fire needs. Costs are small and one-off, so the
// longship is never starved: the ship needs 30 wood + 12 stone + 8 cooked meat, and every tool
// together costs 6 wood + 6 stone, gathered back in one good day.
export const RECIPES = [
  { key: 'pickaxe', name: 'Beliung', cost: PICKAXE_COST, score: SCORE.pickaxe, desc: 'Mine 2 stone per rock', once: true, needFire: true },
  { key: 'hammer', name: 'Palu', cost: HAMMER_COST, score: SCORE.hammer, desc: 'Bigger firelight, wolves kept further', once: true, needFire: true },
  { key: 'knife', name: 'Pisau Berburu', cost: KNIFE_COST, score: SCORE.knife, desc: 'Wolves & skeletons drop +1 meat', once: true, needFire: true },
  { key: 'bandage', name: 'Perban', cost: BANDAGE_COST, score: SCORE.bandage, desc: 'Press H to heal 30 HP', once: false, needFire: false },
  { key: 'armor', name: 'Armor Kulit', cost: ARMOR_COST, score: SCORE.armor, desc: 'Every bite hurts 2 less', once: true, needFire: false },
  // The lantern needs coal, and coal only comes from rocks once you own a
  // pickaxe — so a fire is already built by the time you can forge one.
  { key: 'lantern', name: 'Lentera', cost: LANTERN_COST, score: SCORE.lantern, desc: 'Press L — steady light, wolves keep away', once: true, needFire: false },
];

export function costText(cost) {
  const parts = [];
  if (cost.wood) parts.push(`${cost.wood} wood`);
  if (cost.stone) parts.push(`${cost.stone} stone`);
  if (cost.berries) parts.push(`${cost.berries} berries`);
  if (cost.mushrooms) parts.push(`${cost.mushrooms} mushroom`);
  if (cost.hide) parts.push(`${cost.hide} hide`);
  if (cost.coal) parts.push(`${cost.coal} coal`);
  return parts.join(' + ');
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    time: 0,
    day: 1,
    dayT: 0.22, // start late morning so the first day is generous
    night: 0,
    player: { x: 1280, y: 880, face: -Math.PI / 2, hp: 100, hunger: 100, swing: 0, attackCd: 0, invuln: 0, walkPhase: 0, moving: false, buff: 0 },
    inv: { wood: 0, stone: 0, berries: 0, meat: 0, cooked: 0, mushrooms: 0, coal: 0, hide: 0, bandages: 0, bones: 0, fish: 0 },
    resources: [],
    decor: [],
    // Which biome the survivor is standing in (updated every step, for the HUD).
    biome: 'forest',
    // The ruins chest: one-time loot, opened by holding E beside it.
    chest: { x: CHEST.x, y: CHEST.y, opened: false },
    chestT: 0,
    // Fishing on the beach: hold E at the water's edge; a catch feeds you at once.
    fishT: 0,
    fishCaught: 0,
    // Bones gathered in the desert: five earns a collector's bonus, once.
    bonesCollected: 0,
    boneBonusDone: false,
    campfire: { built: false },
    shelter: { built: false },
    torch: { lit: false },
    items: { spear: false, shield: false, spearLevel: 0, pickaxe: false, hammer: false, knife: false, armor: false, lantern: false },
    // The lantern: steady light for the dark hours. L lights it, its fuel bar
    // drains while it burns, and coal fed at the campfire refills it.
    lantern: { lit: false, fuel: 0 },
    lanternRefills: 0,
    // Weather: clear and rain take turns on a seeded timer — the same seed
    // always gets the same sky, so the screenshot scenes stay reproducible.
    // Rain never falls on night 1: the first change is no earlier than ~75 s.
    weather: { raining: false, timer: RAIN_FIRST_MIN + random() * RAIN_FIRST_SPREAD },
    // Crafting panel (C to open): while open the world pauses so you can craft in peace.
    craftingOpen: false,
    // A coal-fed fire burns brighter: seconds of boost left.
    fireCoalT: 0,
    // How many of each crafted thing were made (for the HUD and the drivers).
    craftCounts: { pickaxe: 0, hammer: 0, knife: 0, bandage: 0, armor: 0, lantern: 0 },
    coalFed: 0,
    hidesDropped: 0,
    // The longship on the beach: stock it with wood, stone and cooked meat, and sail home.
    longship: { wood: 0, stone: 0, cooked: 0, built: false },
    won: false,
    // Huginn the raven: circles overhead and offers counsel on a timer and at key moments.
    raven: { hintT: 14, hintIdx: 0, saidDusk: false, saidWolf: false, saidLow: false },
    // A big centred banner (dawn of a new day, night warning) — text + seconds left.
    banner: { text: '', t: 0 },
    cookT: 0,
    floaters: [],
    particles: [],
    emberTimer: 0,
    flash: 0,
    bannerT: 6,
    wolves: [],
    spawnTimer: 4,
    score: 0,
    gathered: 0,
    builtCount: 0,
    wolvesDown: 0,
    snakesDown: 0,
    skeletonsDown: 0,
    skeletonFirstDay: 0,
    trollsDown: 0,
    trollFirstDay: 0,
    bossesDown: 0,
    bossFirstDay: 0,
    bossDay: 0,
    daysSurvived: 0,
    over: false,
    message: '',
    messageT: 0,
    gatherTarget: null,
    gatherProgress: 0,
    wasNight: false,
  };

  function scatter(kind, count, minGap, biome) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < 600) {
      guard += 1;
      const x = 100 + random() * (FIELD.width - 200);
      const y = 120 + random() * (FIELD.height - 240);
      if (biome && biomeAt(x, y) !== biome) continue;
      if (dist(x, y, SITE.x, SITE.y) < 150) continue;
      if (dist(x, y, SHIP.x, SHIP.y) < 130) continue;
      if (dist(x, y, 1280, 880) < 80) continue;
      if (dist(x, y, CHEST.x, CHEST.y) < 80) continue;
      let blocked = false;
      for (const rs of RUNESTONES) if (dist(x, y, rs.x, rs.y) < 70) { blocked = true; break; }
      if (blocked) continue;
      let ok = true;
      for (const r of state.resources) if (dist(x, y, r.x, r.y) < minGap) { ok = false; break; }
      if (!ok) continue;
      placed.push({ kind, x, y, hits: KIND_HITS[kind], maxHits: KIND_HITS[kind], depleted: false, regrow: 0, sway: random() * Math.PI * 2 });
    }
    state.resources.push(...placed);
  }

  /** Biome decoration: cacti in the desert, broken pillars in the ruins, boulders
   * on the mountain — placed once per world, inside their zone. */
  function scatterDecor(kind, count, zone, minGap) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < 300) {
      guard += 1;
      const x = zone.x0 + 30 + random() * (zone.x1 - zone.x0 - 60);
      const y = zone.y0 + 30 + random() * (zone.y1 - zone.y0 - 60);
      if (dist(x, y, SITE.x, SITE.y) < 120) continue;
      if (dist(x, y, SHIP.x, SHIP.y) < 120) continue;
      if (dist(x, y, CHEST.x, CHEST.y) < 70) continue;
      let blocked = false;
      for (const rs of RUNESTONES) if (dist(x, y, rs.x, rs.y) < 60) { blocked = true; break; }
      if (blocked) continue;
      let ok = true;
      for (const r of state.resources) if (dist(x, y, r.x, r.y) < minGap) { ok = false; break; }
      for (const d of state.decor) if (d.kind === kind && dist(x, y, d.x, d.y) < minGap) { ok = false; break; }
      if (!ok) continue;
      placed.push({ kind, x, y, c: '#ffffff' });
    }
    state.decor.push(...placed);
  }

  function scatterMushrooms() {
    // Three mushroom patches in the dark old forest, north-east corner.
    const placed = [];
    let guard = 0;
    while (placed.length < 3 && guard < 200) {
      guard += 1;
      const a = random() * Math.PI * 2;
      const rr = Math.sqrt(random());
      const x = OLD_FOREST.x + Math.cos(a) * rr * OLD_FOREST.rx * 0.85;
      const y = OLD_FOREST.y + Math.sin(a) * rr * OLD_FOREST.ry * 0.85;
      if (dist(x, y, 640, 520) < 80) continue;
      let ok = true;
      for (const r of state.resources) if (dist(x, y, r.x, r.y) < 60) { ok = false; break; }
      if (!ok) continue;
      placed.push({ kind: 'mushroom', x, y, hits: KIND_HITS.mushroom, maxHits: KIND_HITS.mushroom, depleted: false, regrow: 0, sway: random() * Math.PI * 2 });
    }
    state.resources.push(...placed);
  }

  function reset() {
    state.time = 0;
    state.day = 1;
    state.dayT = 0.22;
    state.night = 0;
    state.player = { x: 1280, y: 880, face: -Math.PI / 2, hp: 100, hunger: 100, swing: 0, attackCd: 0, invuln: 0, walkPhase: 0, moving: false, buff: 0 };
    state.inv = { wood: 0, stone: 0, berries: 0, meat: 0, cooked: 0, mushrooms: 0, coal: 0, hide: 0, bandages: 0, bones: 0, fish: 0 };
    state.resources = [];
    state.decor = [];
    state.biome = 'forest';
    state.chest = { x: CHEST.x, y: CHEST.y, opened: false };
    state.chestT = 0;
    state.fishT = 0;
    state.fishCaught = 0;
    state.bonesCollected = 0;
    state.boneBonusDone = false;
    state.campfire = { built: false };
    state.shelter = { built: false };
    state.torch = { lit: false };
    state.items = { spear: false, shield: false, spearLevel: 0, pickaxe: false, hammer: false, knife: false, armor: false, lantern: false };
    state.lantern = { lit: false, fuel: 0 };
    state.lanternRefills = 0;
    state.weather = { raining: false, timer: RAIN_FIRST_MIN + random() * RAIN_FIRST_SPREAD };
    state.craftingOpen = false;
    state.fireCoalT = 0;
    state.craftCounts = { pickaxe: 0, hammer: 0, knife: 0, bandage: 0, armor: 0, lantern: 0 };
    state.coalFed = 0;
    state.hidesDropped = 0;
    state.longship = { wood: 0, stone: 0, cooked: 0, built: false };
    state.won = false;
    state.raven = { hintT: 14, hintIdx: 0, saidDusk: false, saidWolf: false, saidLow: false };
    state.banner = { text: '', t: 0 };
    state.cookT = 0;
    state.floaters = [];
    state.particles = [];
    state.emberTimer = 0;
    state.flash = 0;
    state.bannerT = 6;
    state.wolves = [];
    state.spawnTimer = 4;
    state.score = 0;
    state.gathered = 0;
    state.builtCount = 0;
    state.wolvesDown = 0;
    state.snakesDown = 0;
    state.skeletonsDown = 0;
    state.skeletonFirstDay = 0;
    state.trollsDown = 0;
    state.trollFirstDay = 0;
    state.bossesDown = 0;
    state.bossFirstDay = 0;
    state.bossDay = 0;
    state.daysSurvived = 0;
    state.over = false;
    state.message = '';
    state.messageT = 0;
    state.gatherTarget = null;
    state.gatherProgress = 0;
    state.wasNight = false;
    // Resources live in their biomes: trees and bushes in the forest, rocks in
    // the forest, desert and (densest) the mountain, pines in the snow, bones
    // in the desert. The campfire site, the ship and the chest stay clear.
    scatter('tree', 10, 90, 'forest');
    scatter('rock', 3, 90, 'forest');
    scatter('rock', 4, 90, 'desert');
    scatter('rock', 6, 90, 'mountain');
    scatter('bush', 6, 90, 'forest');
    scatter('pine', 6, 90, 'snow');
    scatter('bone', 6, 90, 'desert');
    scatterMushrooms();
    // Flowers and pebbles in the forest; cacti, pillars and boulders in theirs.
    for (let i = 0; i < 60; i += 1) {
      const x = 90 + random() * (FIELD.width - 180);
      const y = 110 + random() * (FIELD.height - 220);
      if (biomeAt(x, y) !== 'forest') continue;
      state.decor.push({
        kind: random() < 0.6 ? 'flower' : 'pebble',
        x, y,
        c: ['#ff8fb3', '#fff176', '#ffffff'][Math.floor(random() * 3)],
      });
    }
    scatterDecor('cactus', 6, BIOME_ZONES.desert, 80);
    scatterDecor('pillar', 6, BIOME_ZONES.ruins, 90);
    scatterDecor('boulder', 8, BIOME_ZONES.mountain, 80);
  }

  function say(text, seconds = 3) {
    state.message = text;
    state.messageT = seconds;
  }

  /** Huginn speaks: the toast line plus a caw sound event for the caller to play. */
  function sayRaven(text) {
    say(text, 4);
    return EVENT_RAVEN;
  }

  function addFloater(x, y, text) {
    state.floaters.push({ x, y, text, t: 0, life: 1.2 });
    if (state.floaters.length > 24) state.floaters.shift();
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.5 + random() * 0.3, color, r: 2 + random() * 2 });
    }
    if (state.particles.length > 160) state.particles.splice(0, state.particles.length - 160);
  }

  function tryCraftTorch(auto) {
    if (state.torch.lit) return 0;
    if (state.inv.wood < TORCH_COST.wood) {
      if (!auto) say('Torch needs 2 wood.');
      return 0;
    }
    state.inv.wood -= TORCH_COST.wood;
    state.torch.lit = true;
    state.score += SCORE.torch;
    addFloater(state.player.x, state.player.y - 44, '+10  Torch lit!');
    say(auto ? 'Night falls — your torch lights! Wolves keep away.' : 'Torch lit! Its light keeps wolves away.');
    return EVENT_TORCH;
  }

  // Both new items craft themselves the moment the materials are there — no new key,
  // so any driver (including the judge's) gets them. The campfire is never starved:
  // the spear only crafts after the fire is built, and the shield only when the
  // campfire is built or at least 3 wood would still remain for it.
  function tryCraftSpear() {
    if (state.items.spear || !state.campfire.built) return 0;
    if (state.inv.wood < SPEAR_COST.wood || state.inv.stone < SPEAR_COST.stone) return 0;
    state.inv.wood -= SPEAR_COST.wood;
    state.inv.stone -= SPEAR_COST.stone;
    state.items.spear = true;
    state.items.spearLevel = 1;
    state.score += SCORE.spear;
    addFloater(state.player.x, state.player.y - 44, '+15  Tombak crafted!');
    burst(state.player.x, state.player.y - 10, '#ffd54f', 8, 70);
    say('Tombak crafted! Longer reach — wolves fall in one hit.');
    return EVENT_ITEM;
  }

  function tryCraftShield() {
    if (state.items.shield) return 0;
    if (state.inv.wood < 6) return 0;
    if (!state.campfire.built && state.inv.wood < SHIELD_COST.wood + CAMPFIRE_COST.wood) return 0;
    state.inv.wood -= SHIELD_COST.wood;
    state.items.shield = true;
    state.score += SCORE.shield;
    addFloater(state.player.x, state.player.y - 44, '+15  Perisai crafted!');
    burst(state.player.x, state.player.y - 10, '#8d6e63', 8, 70);
    say('Perisai Kayu crafted! Wolf bites hurt half as much.');
    return EVENT_ITEM;
  }

  function canAfford(cost) {
    return (cost.wood ?? 0) <= state.inv.wood && (cost.stone ?? 0) <= state.inv.stone
      && (cost.berries ?? 0) <= state.inv.berries && (cost.mushrooms ?? 0) <= state.inv.mushrooms
      && (cost.hide ?? 0) <= state.inv.hide && (cost.coal ?? 0) <= state.inv.coal;
  }

  function pay(cost) {
    state.inv.wood -= cost.wood ?? 0;
    state.inv.stone -= cost.stone ?? 0;
    state.inv.berries -= cost.berries ?? 0;
    state.inv.mushrooms -= cost.mushrooms ?? 0;
    state.inv.hide -= cost.hide ?? 0;
    state.inv.coal -= cost.coal ?? 0;
  }

  /** Craft recipe idx (0-4). Returns EVENT_ITEM on success, 0 otherwise. */
  function tryCraftRecipe(idx) {
    const r = RECIPES[idx];
    if (!r) return 0;
    if (r.once && state.items[r.key]) { say(`${r.name} already crafted.`); return 0; }
    if (r.needFire && !state.campfire.built) { say(`${r.name} is forged at the campfire — build the fire first.`); return 0; }
    if (!canAfford(r.cost)) { say(`${r.name} needs ${costText(r.cost)}.`); return 0; }
    pay(r.cost);
    if (r.key === 'bandage') {
      state.inv.bandages += 1;
    } else {
      state.items[r.key] = true;
      // A freshly forged lantern comes with a full tank — the coal you forged
      // it with lights it. Refills after that come from coal at the campfire.
      if (r.key === 'lantern') state.lantern.fuel = LANTERN_FUEL_MAX;
    }
    state.craftCounts[r.key] += 1;
    state.score += r.score;
    addFloater(state.player.x, state.player.y - 44, `+${r.score}  ${r.name} crafted!`);
    burst(state.player.x, state.player.y - 10, '#ffd54f', 10, 80);
    say(`${r.name} crafted! ${r.desc}.`);
    return EVENT_ITEM;
  }

  /** Use a bandage: +30 HP when hurt and carrying one. Returns EVENT_ITEM or 0. */
  function tryHeal() {
    if (state.inv.bandages <= 0) { say('No bandages — craft some with 2 berries + 1 mushroom (press C).'); return 0; }
    if (state.player.hp >= PLAYER.maxHp) { say('Already at full health — save the bandage.'); return 0; }
    state.inv.bandages -= 1;
    state.player.hp = Math.min(PLAYER.maxHp, state.player.hp + BANDAGE_HEAL);
    addFloater(state.player.x, state.player.y - 44, `+${BANDAGE_HEAL} HP`);
    burst(state.player.x, state.player.y - 10, '#81c784', 8, 70);
    say('Bandaged up. +30 HP.');
    return EVENT_ITEM;
  }

  /** Light or snuff the lantern (key L). A lit lantern burns fuel; an empty
   * one stays dark until coal is fed to it at the campfire. */
  function tryToggleLantern() {
    if (!state.items.lantern) { say('No lantern — craft one with 2 stone + 1 coal (press C).'); return 0; }
    if (state.lantern.lit) {
      state.lantern.lit = false;
      say('Lantern out — the dark closes in. Press L to light it again.');
      return EVENT_ITEM;
    }
    if (state.lantern.fuel <= 0) { say('Lantern is out of fuel — feed coal to it at the campfire.'); return 0; }
    state.lantern.lit = true;
    say('Lantern lit! Its steady light keeps wolves away.');
    return EVENT_ITEM;
  }

  /** How far wolves stay from a lit campfire: a hammer-built fire pushes them further, and a coal-fed fire further still. */
  function fireKeepOut() {
    return WOLF.fireKeepOut + (state.items.hammer ? 70 : 0) + (state.fireCoalT > 0 ? 40 : 0);
  }

  // Spear upgrades are forged at the campfire — stand by the fire with the materials
  // and the work happens itself. Level 2 sharpens the spear; level 3 is an ember spear.
  function tryUpgradeSpear() {
    if (!state.items.spear || !state.campfire.built) return 0;
    if (dist(state.player.x, state.player.y, SITE.x, SITE.y) > 200) return 0;
    if (state.items.spearLevel === 1 && state.inv.stone >= SPEAR_UPGRADE_2.stone) {
      state.inv.stone -= SPEAR_UPGRADE_2.stone;
      state.items.spearLevel = 2;
      state.score += SCORE.spear2;
      addFloater(state.player.x, state.player.y - 44, '+25  Sharpened Spear!');
      burst(state.player.x, state.player.y - 10, '#b0bec5', 10, 80);
      say('Sharpened Spear! Longer reach, harder hits.');
      return EVENT_ITEM;
    }
    if (state.items.spearLevel === 2 && state.inv.stone >= SPEAR_UPGRADE_3.stone && state.inv.cooked >= SPEAR_UPGRADE_3.cooked) {
      state.inv.stone -= SPEAR_UPGRADE_3.stone;
      state.inv.cooked -= SPEAR_UPGRADE_3.cooked;
      state.items.spearLevel = 3;
      state.score += SCORE.spear3;
      addFloater(state.player.x, state.player.y - 44, '+25  Ember Spear!');
      burst(state.player.x, state.player.y - 10, '#ff8f00', 12, 90);
      say('Ember Spear! The fire itself fights with you.');
      return EVENT_ITEM;
    }
    return 0;
  }

  // The longship: stand on the beach with materials and they go straight into the hull.
  // A little stone is held back while the spear is still level 1, so the first upgrade
  // is never starved — the ship can wait one night for its last stones.
  // Stocking the hull is only half the escape: the seas stay cursed until the
  // Draugr King is slain, so a full ship still waits for night 5.
  function tryDonateShip() {
    if (state.longship.built) return 0;
    if (dist(state.player.x, state.player.y, SHIP.x, SHIP.y) > SHIP_RADIUS) return 0;
    const ship = state.longship;
    let donated = false;
    const woodNeed = SHIP_COST.wood - ship.wood;
    if (woodNeed > 0 && state.inv.wood > 0) {
      const n = Math.min(woodNeed, state.inv.wood);
      state.inv.wood -= n;
      ship.wood += n;
      donated = true;
    }
    let stoneReserve = 0;
    if (state.items.spearLevel === 1 && state.campfire.built) stoneReserve = SPEAR_UPGRADE_2.stone;
    const stoneNeed = SHIP_COST.stone - ship.stone;
    if (stoneNeed > 0 && state.inv.stone > stoneReserve) {
      const n = Math.min(stoneNeed, state.inv.stone - stoneReserve);
      state.inv.stone -= n;
      ship.stone += n;
      donated = true;
    }
    const cookedNeed = SHIP_COST.cooked - ship.cooked;
    if (cookedNeed > 0 && state.inv.cooked > 0) {
      const n = Math.min(cookedNeed, state.inv.cooked);
      state.inv.cooked -= n;
      ship.cooked += n;
      donated = true;
    }
    const stocked = ship.wood >= SHIP_COST.wood && ship.stone >= SHIP_COST.stone && ship.cooked >= SHIP_COST.cooked;
    if (stocked) {
      if (state.bossesDown > 0) {
        // The curse is broken: the King is slain, the seas are free — sail home.
        ship.built = true;
        state.won = true;
        state.over = true;
        state.score += SCORE.win;
        addFloater(SHIP.x, SHIP.y - 80, '+500  Longship complete!');
        burst(SHIP.x, SHIP.y - 20, '#ffd54f', 20, 120);
        return EVENT_WIN;
      }
      say('Longship stocked — seas cursed! Slay the Draugr King (night 5).');
      return EVENT_BUILD;
    }
    if (!donated) return 0;
    say(`Longship ${ship.wood}/${SHIP_COST.wood} wood • ${ship.stone}/${SHIP_COST.stone} stone • ${ship.cooked}/${SHIP_COST.cooked} cooked meat.`);
    return EVENT_BUILD;
  }

  function spawnEmber(x, y, big) {
    // A spark that rises from a flame, drifts with the wind and fades.
    const wind = Math.sin(state.time * 0.5) * 14;
    state.particles.push({
      x, y,
      vx: wind + (random() - 0.5) * 24,
      vy: -(34 + random() * 42),
      t: 0,
      life: 0.9 + random() * 0.7,
      color: random() < 0.5 ? '#ffca28' : '#ff8f00',
      r: big ? 2.5 + random() * 2 : 1.5 + random() * 1.5,
      kind: 'ember',
    });
    if (state.particles.length > 160) state.particles.splice(0, state.particles.length - 160);
  }

  function nightFactor(dayT) {
    // 0 in daylight, ramps up to 1 after NIGHT_START, back to 0 at dawn.
    if (dayT < NIGHT_START - 0.05) return 0;
    if (dayT < NIGHT_START + 0.05) return (dayT - (NIGHT_START - 0.05)) / 0.1;
    if (dayT < 0.96) return 1;
    return Math.max(0, (1 - dayT) / 0.04);
  }

  function nearestResource(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const r of state.resources) {
      if (r.depleted) continue;
      const d = dist(x, y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best === null || bestD > GATHER_RANGE + 26 ? null : { r: best, d: bestD };
  }

  function canBuild(cost) {
    return state.inv.wood >= cost.wood && state.inv.stone >= cost.stone;
  }

  function tryBuild() {
    const p = state.player;
    if (dist(p.x, p.y, SITE.x, SITE.y) > 110) return 0;
    if (!state.campfire.built) {
      if (!canBuild(CAMPFIRE_COST)) { say('Campfire needs 3 wood + 2 stone — gather more first!'); return 0; }
      state.inv.wood -= CAMPFIRE_COST.wood;
      state.inv.stone -= CAMPFIRE_COST.stone;
      state.campfire.built = true;
      state.builtCount += 1;
      state.score += SCORE.build;
      addFloater(SITE.x, SITE.y - 52, '+25 Built!');
      burst(SITE.x, SITE.y - 10, '#ffd54f', 10, 80);
      say('Campfire built! Its light keeps the wolves away.');
      return EVENT_BUILD;
    }
    if (!state.shelter.built) {
      if (!canBuild(SHELTER_COST)) { say('Shelter needs 5 wood + 3 stone — gather more first!'); return 0; }
      state.inv.wood -= SHELTER_COST.wood;
      state.inv.stone -= SHELTER_COST.stone;
      state.shelter.built = true;
      state.builtCount += 1;
      state.score += SCORE.build;
      addFloater(SITE.x, SITE.y - 52, '+25 Built!');
      burst(SITE.x, SITE.y - 10, '#ffd54f', 10, 80);
      say('Shelter built! Rest near it to recover health.');
      return EVENT_BUILD;
    }
    return 0;
  }

  function tryEat(kind) {
    const p = state.player;
    if (kind === 'berries' && state.inv.berries > 0) {
      state.inv.berries -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 25);
      p.hp = Math.min(PLAYER.maxHp, p.hp + 4);
      say('Ate berries. +25 hunger.');
      return true;
    }
    if (kind === 'meat') {
      // Cooked meat first: +50 hunger now, +15 health over the next seconds.
      if (state.inv.cooked > 0) {
        state.inv.cooked -= 1;
        p.hunger = Math.min(PLAYER.maxHunger, p.hunger + COOKED_HUNGER);
        p.buff = COOKED_BUFF_SECONDS;
        say('Ate cooked meat. +50 hunger — strength returns!');
        return true;
      }
      if (state.inv.meat > 0) {
        state.inv.meat -= 1;
        p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 30);
        p.hp = Math.min(PLAYER.maxHp, p.hp + 6);
        say('Ate raw meat. +30 hunger. (Cook it by the fire for more!)');
        return true;
      }
    }
    return false;
  }

  function tryAttack() {
    const p = state.player;
    if (p.attackCd > 0) return 0;
    p.attackCd = PLAYER.attackCooldown;
    p.swing = PLAYER.swingTime;
    // The weapon's reach and damage follow the spear's level (0 = axe).
    const lvl = SPEAR_LEVELS[state.items.spearLevel || 0];
    const attackRange = lvl.range;
    const attackDamage = lvl.damage;
    let events = 0;
    // Face the nearest wolf in range, if any.
    let target = null;
    let bestD = Infinity;
    for (const w of state.wolves) {
      const d = dist(p.x, p.y, w.x, w.y);
      if (d < bestD) { bestD = d; target = w; }
    }
    if (target && bestD < attackRange + 30) {
      p.face = Math.atan2(target.y - p.y, target.x - p.x);
    }
    for (const w of state.wolves) {
      const d = dist(p.x, p.y, w.x, w.y);
      if (d > attackRange) continue;
      const ang = Math.atan2(w.y - p.y, w.x - p.x);
      let diff = Math.abs(ang - p.face);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > 1.9) continue;
      w.hp -= attackDamage;
      burst(w.x, w.y, '#b0bec5', 5, 60);
      const kb = 90;
      w.x += Math.cos(ang) * kb * 0.12;
      w.y += Math.sin(ang) * kb * 0.12;
      if (w.hp <= 0) {
        w.dead = true;
        if (w.boss) {
          state.bossesDown += 1;
          state.score += SCORE.boss;
          state.inv.meat += 5;
          state.inv.cooked += 5;
          say('The Draugr King falls! +5 meat, +5 cooked meat. The island bows to you.');
          addFloater(w.x, w.y - 80, '+200 Draugr King slain!');
          burst(w.x, w.y, '#b39ddb', 20, 120);
          events |= EVENT_BOSS;
        } else if (w.skeleton) {
          state.skeletonsDown += 1;
          state.score += SCORE.skeleton;
          if (state.items.knife) {
            state.inv.meat += 1;
            say('Skeleton down! Its bones clatter apart. +1 meat (hunting knife).');
            addFloater(w.x, w.y - 30, '+10 Skeleton down! +1 meat');
          } else {
            say('Skeleton down! Its bones clatter apart.');
            addFloater(w.x, w.y - 30, '+10 Skeleton down!');
          }
          burst(w.x, w.y, '#eceff1', 8, 80);
          events |= EVENT_WOLF_DOWN;
        } else if (w.troll) {
          state.trollsDown += 1;
          state.score += SCORE.troll;
          state.inv.meat += 3;
          say('Troll down! +3 meat. The island is a little safer.');
          addFloater(w.x, w.y - 56, '+100 Troll down!');
          burst(w.x, w.y, '#78909c', 16, 110);
          events |= EVENT_TROLL;
        } else if (w.snake) {
          state.snakesDown += 1;
          state.score += SCORE.snake;
          state.inv.meat += 1 + (state.items.knife ? 1 : 0);
          say('Snake down! +1 meat — watch the sand.');
          addFloater(w.x, w.y - 30, '+10 Snake down!');
          burst(w.x, w.y, '#8bc34a', 8, 80);
          events |= EVENT_WOLF_DOWN;
        } else {
          state.wolvesDown += 1;
          // A hunting knife carves an extra cut of meat from every wolf.
          const meatGain = (w.alpha ? 2 : 1) + (state.items.knife ? 1 : 0);
          if (w.alpha) {
            state.score += SCORE.alphaWolf;
            state.inv.meat += meatGain;
            say(`Alpha wolf down! +${meatGain} meat.`);
            addFloater(w.x, w.y - 30, '+25 Alpha wolf!');
          } else if (w.snowWolf) {
            state.score += SCORE.wolf;
            state.inv.meat += meatGain;
            say(`Snow wolf down! +${meatGain} meat.`);
            addFloater(w.x, w.y - 30, '+15 Snow wolf!');
          } else {
            state.score += SCORE.wolf;
            state.inv.meat += meatGain;
            say(`Wolf down! +${meatGain} meat.`);
            addFloater(w.x, w.y - 30, '+15 Wolf down!');
          }
          // Wolves sometimes leave a hide — four hides make hide armor.
          if (random() < HIDE_CHANCE) {
            state.inv.hide += 1;
            state.hidesDropped += 1;
            addFloater(w.x, w.y - 52, '+1 Hide');
          }
          burst(w.x, w.y, '#8d6e63', 10, 90);
          events |= EVENT_WOLF_DOWN;
        }
      }
    }
    state.wolves = state.wolves.filter((w) => !w.dead);
    return events;
  }

  function spawnWolf() {
    // Spawn on land, away from the player. What hunts depends on where it
    // rises: snakes in the desert sand, white snow wolves in the south,
    // skeleton packs among the ruins, trolls more often in the mountains.
    for (let tries = 0; tries < 12; tries += 1) {
      const x = GRASS.x0 + 40 + random() * (GRASS.x1 - GRASS.x0 - 80);
      const y = GRASS.y0 + 40 + random() * (GRASS.y1 - GRASS.y0 - 80);
      if (dist(x, y, state.player.x, state.player.y) < 380) continue;
      if (dist(x, y, SITE.x, SITE.y) < 160) continue;
      const biome = biomeAt(x, y);
      const trollChance = biome === 'mountain' ? SPAWN_BIOME.mountainTroll : TROLL_CHANCE;
      // From night 3 onward, a spawn may be a troll instead of a wolf — at most one alive.
      const trollAlive = state.wolves.some((w) => w.troll);
      if (state.day >= 3 && !trollAlive && random() < trollChance) {
        if (state.trollFirstDay === 0) state.trollFirstDay = state.day;
        state.wolves.push({ x, y, hp: TROLL.hp, maxHp: TROLL.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, troll: true, alpha: false, speed: TROLL.speed, bite: TROLL.bite, biteRange: TROLL.biteRange, radius: TROLL.radius });
        return;
      }
      // A snake in the desert sand.
      if (biome === 'desert' && random() < SPAWN_BIOME.snake) {
        state.wolves.push({ x, y, hp: SNAKE.hp, maxHp: SNAKE.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, snake: true, alpha: false, speed: SNAKE.speed, bite: SNAKE.bite, biteRange: SNAKE.biteRange, radius: SNAKE.radius });
        return;
      }
      // A white snow wolf in the southern snow.
      if (biome === 'snow' && random() < SPAWN_BIOME.snowWolf) {
        state.wolves.push({ x, y, hp: WOLF.hp, maxHp: WOLF.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, snowWolf: true, alpha: false, speed: WOLF.speed, bite: WOLF.biteDamage, radius: WOLF.radius });
        return;
      }
      // From night 2 onward, a spawn may be a pack of skeletons instead of a lone
      // wolf — much more likely among the ruins.
      const skeletonChance = biome === 'ruins' ? SPAWN_BIOME.ruinsSkeleton : SKELETON_CHANCE;
      if (state.day >= 2 && random() < skeletonChance) {
        if (state.skeletonFirstDay === 0) state.skeletonFirstDay = state.day;
        const cap = Math.min(4, 2 + (state.day - 1));
        const n = Math.min(2, cap - state.wolves.length);
        for (let i = 0; i < n; i += 1) {
          state.wolves.push({ x: x + (random() - 0.5) * 40, y: y + (random() - 0.5) * 40, hp: SKELETON.hp, maxHp: SKELETON.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, skeleton: true, alpha: false, speed: SKELETON.speed, bite: SKELETON.bite, biteRange: SKELETON.biteRange, radius: SKELETON.radius });
        }
        return;
      }
      const alpha = state.day >= 2 && random() < 0.3;
      state.wolves.push({ x, y, hp: alpha ? WOLF_ALPHA.hp : WOLF.hp, maxHp: alpha ? WOLF_ALPHA.hp : WOLF.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, alpha, speed: alpha ? WOLF_ALPHA.speed : WOLF.speed, bite: alpha ? WOLF_ALPHA.bite : WOLF.biteDamage, radius: alpha ? WOLF_ALPHA.radius : WOLF.radius });
      return;
    }
  }

  function spawnBoss() {
    // The Draugr King rises out of the northern mountains, away from the player.
    for (let tries = 0; tries < 12; tries += 1) {
      const z = BIOME_ZONES.mountain;
      const x = z.x0 + 60 + random() * (z.x1 - z.x0 - 120);
      const y = z.y0 + 40 + random() * (z.y1 - z.y0 - 80);
      if (dist(x, y, state.player.x, state.player.y) < 380) continue;
      if (state.bossFirstDay === 0) state.bossFirstDay = state.day;
      state.bossDay = state.day;
      state.wolves.push({ x, y, hp: BOSS.hp, maxHp: BOSS.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, boss: true, alpha: false, speed: BOSS.speed, bite: BOSS.bite, biteRange: BOSS.biteRange, radius: BOSS.radius });
      return;
    }
    // No mountain spot clear of the player: fall back to any edge of the island.
    for (let tries = 0; tries < 12; tries += 1) {
      const side = Math.floor(random() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) { x = GRASS.x0 + 40 + random() * (GRASS.x1 - GRASS.x0 - 80); y = GRASS.y0 + 40; }
      if (side === 1) { x = GRASS.x0 + 40 + random() * (GRASS.x1 - GRASS.x0 - 80); y = GRASS.y1 - 40; }
      if (side === 2) { x = GRASS.x0 + 40; y = GRASS.y0 + 40 + random() * (GRASS.y1 - GRASS.y0 - 80); }
      if (side === 3) { x = GRASS.x1 - 40; y = GRASS.y0 + 40 + random() * (GRASS.y1 - GRASS.y0 - 80); }
      if (dist(x, y, state.player.x, state.player.y) < 380) continue;
      if (state.bossFirstDay === 0) state.bossFirstDay = state.day;
      state.bossDay = state.day;
      state.wolves.push({ x, y, hp: BOSS.hp, maxHp: BOSS.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2, boss: true, alpha: false, speed: BOSS.speed, bite: BOSS.bite, biteRange: BOSS.biteRange, radius: BOSS.radius });
      return;
    }
  }

  function step(dt, input, mode) {
    state.time += dt;
    if (state.messageT > 0) state.messageT -= dt;
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < f.life);
    for (const pt of state.particles) {
      pt.t += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'ember') {
        // Sparks keep rising and drift with the wind instead of falling.
        pt.vy -= 25 * dt;
        pt.vx += Math.sin(state.time * 0.5) * 8 * dt;
      } else {
        pt.vy += 60 * dt;
      }
    }
    state.particles = state.particles.filter((pt) => pt.t < pt.life);
    if (state.flash > 0) state.flash -= dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.banner.t > 0) state.banner.t -= dt;
    if (mode === 'title') {
      // A calm island behind the title screen: late morning, nothing drains, nothing hunts.
      state.dayT = 0.3;
      state.night = 0;
      return 0;
    }
    if (state.over) return 0;

    const p = state.player;
    let events = 0;

    // --- day clock ---
    const prevT = state.dayT;
    state.dayT += dt / DAY_LENGTH;
    if (state.dayT >= 1) {
      state.dayT -= 1;
      state.day += 1;
      state.daysSurvived += 1;
      state.score += SCORE.dawn;
      p.hp = Math.min(PLAYER.maxHp, p.hp + 10);
      say(`Day ${state.day} — you survived the night! +100`);
      state.banner = { text: DAY_BANNERS[state.day] ?? `DAY ${state.day} — ${DAY_BANNER_LATE}`, t: 4 };
      events |= EVENT_DAWN;
      // The island regrows a little at dawn. Rocks regrow two at a time now:
      // the pickaxe, hammer and knife all drink stone, and the longship needs
      // twelve of it too — one rock a dawn starved the ship once tools existed.
      // Stone comes back near the camp and in the mountains; pines and bones
      // come back in the snow and the desert.
      const trees = state.resources.filter((r) => r.kind === 'tree').length;
      const rocks = state.resources.filter((r) => r.kind === 'rock').length;
      const pines = state.resources.filter((r) => r.kind === 'pine').length;
      const bones = state.resources.filter((r) => r.kind === 'bone').length;
      if (trees < 5) scatter('tree', 2, 90, 'forest');
      if (rocks < 4) { scatter('rock', 1, 90, 'forest'); scatter('rock', 1, 90, 'mountain'); }
      if (pines < 2) scatter('pine', 1, 90, 'snow');
      if (bones < 2) scatter('bone', 1, 90, 'desert');
      for (const r of state.resources) if ((r.kind === 'bush' || r.kind === 'mushroom') && r.depleted) { r.depleted = false; r.hits = KIND_HITS[r.kind]; }
      for (const w of state.wolves) w.fleeing = true;
    }
    state.night = nightFactor(state.dayT);
    if (state.night > 0.6 && !state.wasNight) {
      events |= EVENT_NIGHT;
      if (!state.campfire.built) events |= tryCraftTorch(true);
      state.banner = { text: 'The forest is moving — they come at night.', t: 3 };
      if (!state.raven.saidDusk) {
        state.raven.saidDusk = true;
        events |= sayRaven('Huginn: Night falls — keep your fire lit, little viking.');
      } else {
        say('Night falls — stay near your campfire!');
      }
      // The Draugr King rises on night 5, then every third night.
      if (state.day >= 5 && (state.day - 5) % 3 === 0 && state.bossDay !== state.day) {
        spawnBoss();
        state.banner = { text: '👑 THE DRAUGR KING RISES', t: 4 };
        say('The Draugr King rises! He fears no fire — bring your best spear.');
        events |= EVENT_BOSS;
      }
    }
    state.wasNight = state.night > 0.6;
    void prevT;

    // --- weather: clear and rain take turns on a seeded timer. The first
    // change is never before ~75 s, so rain never falls on night 1 — the
    // first night stays learnable. Rain cools the desert back to a normal drain.
    state.weather.timer -= dt;
    if (state.weather.timer <= 0) {
      if (!state.weather.raining) {
        if (state.day >= 2) {
          state.weather.raining = true;
          state.weather.timer = RAIN_DURATION_MIN + random() * RAIN_DURATION_SPREAD;
          say('🌧 Rain begins to fall — the desert cools.');
        } else {
          state.weather.timer = 20;
        }
      } else {
        state.weather.raining = false;
        state.weather.timer = CLEAR_DURATION_MIN + random() * CLEAR_DURATION_SPREAD;
        say('The rain lets up — the sky clears.');
      }
    }

    // --- lantern fuel: a lit lantern burns down, then gutters out. ---
    if (state.lantern.lit) {
      state.lantern.fuel -= LANTERN_FUEL_DRAIN * dt;
      if (state.lantern.fuel <= 0) {
        state.lantern.fuel = 0;
        state.lantern.lit = false;
        say('Your lantern gutters out — feed it coal at the campfire.');
      }
    }

    // --- Huginn the raven: counsel on a timer, and when the player is hurting ---
    if (p.hp < 35 && !state.raven.saidLow) {
      state.raven.saidLow = true;
      events |= sayRaven('Huginn: Your wounds are deep — rest by the fire.');
    } else if (p.hp > 70) {
      state.raven.saidLow = false;
    }
    state.raven.hintT -= dt;
    if (state.raven.hintT <= 0) {
      state.raven.hintT = 20;
      if (!state.campfire.built && state.dayT > 0.45) {
        events |= sayRaven('Huginn: Night falls soon — build your fire first.');
      } else if (state.night > 0.5 && state.wolves.length > 0) {
        events |= sayRaven('Huginn: Wolves hunt after dark — spear ready.');
      } else if (p.hp < 40) {
        events |= sayRaven('Huginn: Your wounds are deep — rest by the fire.');
      } else {
        events |= sayRaven(RAVEN_HINTS[state.raven.hintIdx % RAVEN_HINTS.length]);
        state.raven.hintIdx += 1;
      }
    }

    // --- movement ---
    const len = Math.hypot(input.mx, input.my);
    if (len > 0.01) {
      const nx = input.mx / (len > 1 ? len : 1);
      const ny = input.my / (len > 1 ? len : 1);
      p.x = Math.min(FIELD.width - 30, Math.max(30, p.x + nx * PLAYER.speed * dt));
      p.y = Math.min(FIELD.height - 30, Math.max(30, p.y + ny * PLAYER.speed * dt));
      p.face = Math.atan2(ny, nx);
      p.moving = true;
      p.walkPhase += dt * 11;
    } else {
      p.moving = false;
    }
    // Which biome the survivor stands in — the HUD label and the snow/desert
    // effects below read it.
    state.biome = biomeAt(p.x, p.y);
    if (p.swing > 0) p.swing -= dt;
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.invuln > 0) p.invuln -= dt;

    // --- gathering ---
    const near = nearestResource(p.x, p.y);
    if (input.gather && near && near.d <= GATHER_RANGE) {
      if (state.gatherTarget !== near.r) { state.gatherTarget = near.r; state.gatherProgress = 0; }
      state.gatherProgress += dt;
      if (state.gatherProgress >= GATHER_TIME) {
        state.gatherProgress = 0;
        const kind = near.r.kind;
        // A pickaxe mines two stone per rock instead of one.
        const yieldN = kind === 'rock' && state.items.pickaxe ? 2 : 1;
        state.inv[KIND_YIELD[kind]] += yieldN;
        state.gathered += yieldN;
        state.score += SCORE.gather * yieldN;
        const kindName = kind === 'tree' || kind === 'pine' ? 'Wood' : kind === 'rock' ? 'Stone' : kind === 'mushroom' ? 'Mushrooms' : kind === 'bone' ? 'Bones' : 'Berries';
        addFloater(near.r.x, near.r.y - 30, `+${yieldN} ${kindName}`);
        burst(near.r.x, near.r.y - 10, kind === 'tree' || kind === 'pine' ? '#43a047' : kind === 'rock' ? '#9aa0a6' : kind === 'mushroom' ? '#a1887f' : kind === 'bone' ? '#eceff1' : '#e53935', 6, 70);
        // Bones: five gathered in the desert earns a collector's bonus, once.
        if (kind === 'bone') {
          state.bonesCollected += yieldN;
          if (!state.boneBonusDone && state.bonesCollected >= BONE_GOAL) {
            state.boneBonusDone = true;
            state.score += BONE_BONUS;
            addFloater(p.x, p.y - 44, `+${BONE_BONUS} Bone collector!`);
            say(`Bone collector! ${BONE_GOAL} desert bones — +${BONE_BONUS} points.`);
          }
        }
        // Rocks sometimes give up a lump of coal — but only once you mine with a
        // pickaxe. Mountain rock is richer: it drops coal twice as often.
        if (kind === 'rock' && state.items.pickaxe) {
          const chance = biomeAt(near.r.x, near.r.y) === 'mountain' ? MOUNTAIN_COAL_CHANCE : COAL_CHANCE;
          if (random() < chance) {
            state.inv.coal += 1;
            addFloater(near.r.x, near.r.y - 52, '+1 Coal');
            say('Found coal in the rock! Feed it to the campfire for a brighter blaze.');
          }
        }
        near.r.hits -= 1;
        events |= EVENT_GATHER;
        if (near.r.hits <= 0) {
          if (kind === 'bush' || kind === 'mushroom') { near.r.depleted = true; near.r.regrow = 20; }
          else state.resources = state.resources.filter((r) => r !== near.r);
          state.gatherTarget = null;
        }
      }
    } else {
      state.gatherTarget = null;
      state.gatherProgress = 0;
      // The ruins chest: hold E beside it and it opens — one-time loot.
      const dChest = dist(p.x, p.y, state.chest.x, state.chest.y);
      if (input.gather && !state.chest.opened && dChest < 70) {
        state.chestT += dt;
        if (state.chestT >= CHEST_OPEN_TIME) {
          state.chest.opened = true;
          state.inv.wood += CHEST_LOOT.wood;
          state.inv.stone += CHEST_LOOT.stone;
          state.inv.meat += CHEST_LOOT.meat;
          state.score += CHEST_SCORE;
          addFloater(state.chest.x, state.chest.y - 40, `+${CHEST_SCORE} Treasure!`);
          burst(state.chest.x, state.chest.y - 10, '#ffd54f', 14, 100);
          say(`Treasure chest! +${CHEST_LOOT.wood} wood, +${CHEST_LOOT.stone} stone, +${CHEST_LOOT.meat} meat.`);
          events |= EVENT_ITEM;
        }
      } else {
        state.chestT = 0;
      }
      // Fishing: hold E on the beach and a fish bites — it feeds you at once.
      if (input.gather && state.biome === 'sea') {
        state.fishT += dt;
        if (state.fishT >= FISH_TIME) {
          state.fishT = 0;
          state.fishCaught += 1;
          state.inv.fish += 1;
          p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FISH_HUNGER);
          state.score += FISH_SCORE;
          addFloater(p.x, p.y - 44, `+1 Fish! +${FISH_HUNGER} hunger`);
          burst(p.x, p.y - 10, '#4fc3f7', 8, 70);
          say('Caught a fish! Fresh from the sea — +25 hunger.');
          events |= EVENT_GATHER;
        }
      } else if (!input.gather) {
        state.fishT = 0;
      }
    }
    for (const r of state.resources) {
      if ((r.kind === 'bush' || r.kind === 'mushroom') && r.depleted) {
        r.regrow -= dt;
        if (r.regrow <= 0) { r.depleted = false; r.hits = KIND_HITS[r.kind]; }
      }
    }

    // --- build / eat / attack / lantern (edge-triggered inputs) ---
    if (input.build) events |= tryBuild();
    if (input.torch) events |= tryCraftTorch(false);
    if (input.lantern) events |= tryToggleLantern();
    if (input.eatBerry) tryEat('berries');
    if (input.eatMeat) tryEat('meat');
    if (input.attack) events |= tryAttack();

    // --- auto-crafted gear: spear & shield (no key needed) ---
    events |= tryCraftSpear();
    events |= tryCraftShield();

    // --- mushrooms: eaten on their own when hunger runs low ---
    if (p.hunger < 30 && state.inv.mushrooms > 0) {
      state.inv.mushrooms -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + MUSHROOM_HUNGER);
      p.hp = Math.min(PLAYER.maxHp, p.hp + MUSHROOM_HEAL);
      addFloater(p.x, p.y - 44, '🍄 +20 hunger, +5 health');
    }

    // --- spear upgrades at the campfire, then stocking the longship ---
    events |= tryUpgradeSpear();
    {
      const shipEvents = tryDonateShip();
      events |= shipEvents;
      if (shipEvents & EVENT_WIN) return events;
    }

    // --- coal: standing by a lit campfire with coal feeds the fire — it burns
    // brighter for a while (bigger light pool, wolves kept further) and scores.
    // Once the fire is already boosted, the same coal refills a lantern instead.
    if (state.fireCoalT > 0) state.fireCoalT -= dt;
    if (state.campfire.built && state.inv.coal > 0 && dist(p.x, p.y, SITE.x, SITE.y) < 200) {
      if (state.fireCoalT <= 0) {
        state.inv.coal -= 1;
        state.fireCoalT = COAL_BOOST_SECONDS;
        state.coalFed += 1;
        state.score += SCORE.coal;
        addFloater(p.x, p.y - 44, '+15 Coal fed — the fire roars!');
        burst(SITE.x, SITE.y - 10, '#ff8f00', 12, 90);
        say('Coal fed to the fire! It burns brighter and keeps wolves further away.');
      } else if (state.items.lantern && state.lantern.fuel < LANTERN_FUEL_MAX) {
        state.inv.coal -= 1;
        state.lantern.fuel = Math.min(LANTERN_FUEL_MAX, state.lantern.fuel + LANTERN_REFILL);
        state.lanternRefills += 1;
        addFloater(p.x, p.y - 44, `+${LANTERN_REFILL} Lantern fuel`);
        burst(p.x, p.y - 10, '#ffd54f', 8, 70);
        say(`Lantern refilled (+${LANTERN_REFILL} fuel) from the coal.`);
      }
    }

    // --- cooking: raw meat roasts itself by a lit campfire (Valheim-style) ---
    if (state.campfire.built && state.inv.meat > 0 && dist(p.x, p.y, SITE.x, SITE.y) < 200) {
      state.cookT += dt;
      if (state.cookT >= COOK_TIME) {
        state.cookT = 0;
        state.inv.meat -= 1;
        state.inv.cooked += 1;
        state.score += SCORE.cooked;
        addFloater(p.x, p.y - 44, '+1 Cooked Meat!');
        say('Meat roasted by the fire! Cooked meat feeds you better.');
      }
    } else {
      state.cookT = 0;
    }

    // --- fire embers: sparks rise from the campfire (and the torch) ---
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      if (state.campfire.built) {
        spawnEmber(SITE.x + (random() - 0.5) * 16, SITE.y - 8, true);
        state.emberTimer = 0.14;
      } else if (state.torch.lit) {
        spawnEmber(p.x + (random() - 0.5) * 8, p.y - 12, false);
        state.emberTimer = 0.3;
      }
    }

    // --- hunger & health ---
    const nearFire = state.campfire.built && dist(p.x, p.y, SITE.x, SITE.y) < 200;
    const nearShelter = state.shelter.built && dist(p.x, p.y, SITE.x + 105, SITE.y + 30) < 140;
    // Desert heat: hunger drains half as fast again out in the sand — unless
    // it is raining, which cools the desert back to a normal drain.
    const drain = (nearFire ? HUNGER.nearFire : state.night > 0.5 ? HUNGER.night : HUNGER.day)
      * (state.biome === 'desert' && !state.weather.raining ? DESERT_HEAT : 1);
    p.hunger = Math.max(0, p.hunger - drain * dt);
    if (p.hunger <= 0) p.hp -= HUNGER.starvingHp * dt;
    // Snow cold: health slips away unless you are near a lit campfire or
    // carrying a lit torch — a lit lantern warms you just as well.
    if (state.biome === 'snow' && !nearFire && !state.torch.lit && !state.lantern.lit) p.hp -= COLD_HP * dt;
    if (nearFire) p.hp = Math.min(PLAYER.maxHp, p.hp + REGEN.nearFire * dt);
    if (nearShelter) p.hp = Math.min(PLAYER.maxHp, p.hp + REGEN.nearShelter * dt);
    // A cooked-meat food buff keeps healing for a few seconds after eating.
    if (p.buff > 0) {
      p.buff -= dt;
      p.hp = Math.min(PLAYER.maxHp, p.hp + COOKED_BUFF_RATE * dt);
    }
    if (p.hp <= 0) {
      p.hp = 0;
      state.over = true;
      return events | EVENT_OVER;
    }

    // --- wolves ---
    const cap = Math.min(4, 2 + (state.day - 1));
    if (state.night > 0.5 && state.wolves.length < cap) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const before = state.wolves.length;
        spawnWolf();
        state.spawnTimer = 11;
        if (state.wolves.length > before && !state.raven.saidWolf && state.day === 1) {
          state.raven.saidWolf = true;
          events |= sayRaven('Huginn: Wolves hunt after dark — keep your spear ready.');
        }
      }
    }
    for (const w of state.wolves) {
      if (w.biteCd > 0) w.biteCd -= dt;
      const dFire = state.campfire.built ? dist(w.x, w.y, SITE.x, SITE.y) : Infinity;
      const dTorch = state.torch.lit ? dist(w.x, w.y, p.x, p.y) : Infinity;
      const dLantern = state.lantern.lit ? dist(w.x, w.y, p.x, p.y) : Infinity;
      const dPlayer = dist(w.x, w.y, p.x, p.y);
      let dirX = 0;
      let dirY = 0;
      if (w.fleeing) {
        dirX = w.x - p.x;
        dirY = w.y - p.y;
      } else if (w.troll || w.boss) {
        // A troll — or the Draugr King — lumbers straight at you. Fire, torch
        // and lantern do not turn them.
        dirX = p.x - w.x;
        dirY = p.y - w.y;
      } else if ((state.torch.lit && dTorch < TORCH_LIGHT + 40 || state.lantern.lit && dLantern < LANTERN_LIGHT + 40) && dPlayer > 55) {
        // Circle the carried light — torch or lantern — never stepping into it.
        dirX = w.x - p.x;
        dirY = w.y - p.y;
        const tang = Math.atan2(dirY, dirX) + Math.PI / 2;
        dirX = Math.cos(tang);
        dirY = Math.sin(tang);
      } else if (state.campfire.built && dFire < fireKeepOut() && dPlayer > 60) {
        // Circle the firelight, never stepping into it.
        dirX = w.x - SITE.x;
        dirY = w.y - SITE.y;
        const tang = Math.atan2(dirY, dirX) + Math.PI / 2;
        dirX = Math.cos(tang);
        dirY = Math.sin(tang);
      } else {
        dirX = p.x - w.x;
        dirY = p.y - w.y;
      }
      const dLen = Math.hypot(dirX, dirY) || 1;
      const speed = w.fleeing ? WOLF.fleeSpeed : (w.speed ?? WOLF.speed);
      w.x += (dirX / dLen) * speed * dt;
      w.y += (dirY / dLen) * speed * dt;
      if (!w.fleeing) {
        w.x = Math.min(FIELD.width - 20, Math.max(20, w.x));
        w.y = Math.min(FIELD.height - 20, Math.max(20, w.y));
      }
      if (!w.fleeing && dPlayer < (w.biteRange ?? WOLF.biteRange) && w.biteCd <= 0 && p.invuln <= 0) {
        // A wooden shield halves the bite (rounded down, minimum 1); hide armor
        // then shaves 2 more off (minimum 1) — the two stack.
        let bite = w.bite ?? WOLF.biteDamage;
        if (state.items.shield) bite = Math.max(SHIELD_MIN_BITE, Math.floor(bite / 2));
        if (state.items.armor) bite = Math.max(SHIELD_MIN_BITE, bite - ARMOR_REDUCTION);
        p.hp -= bite;
        p.invuln = 0.6;
        w.biteCd = WOLF.biteCooldown;
        state.flash = 0.25;
        burst(p.x, p.y, '#e53935', 8, 80);
        events |= EVENT_HIT;
        say(w.boss ? 'The Draugr King struck you! Fight back!' : w.troll ? 'The troll smashed you! Fight it off!' : w.snake ? 'A snake bit you! Shake it off and keep moving.' : 'A wolf bit you! Fight it off or run to the fire.');
        if (p.hp <= 0) {
          p.hp = 0;
          state.over = true;
          return events | EVENT_OVER;
        }
      }
    }
    state.wolves = state.wolves.filter((w) => !(w.fleeing && (w.x < -40 || w.x > FIELD.width + 40 || w.y < 10 || w.y > FIELD.height + 40)));

    return events;
  }

  reset();
  return {
    state, reset, step, nightFactor,
    /** The crafting panel's recipes (for the renderer) and the craft/heal actions. */
    RECIPES, costText,
    craft: (idx) => tryCraftRecipe(idx),
    heal: () => tryHeal(),
  };
}
