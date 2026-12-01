// Every tuning number and colour in one place. The world is a big island
// (2560x1440) seen through a 1280x720 viewport; the camera follows the
// survivor, so the island reads wide and the sea stretches around it.
export const FIELD = { width: 2560, height: 1440 };
/** The camera's view: what one screen shows of the world. */
export const VIEWPORT = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one full day (day + night). */
export const DAY_LENGTH = 75;
/** Fraction of the day when night begins (0.6 = after 45 s of daylight). */
export const NIGHT_START = 0.6;

export const PLAYER = {
  radius: 16,
  speed: 300,
  maxHp: 100,
  maxHunger: 100,
  attackRange: 78,
  attackCooldown: 0.35,
  swingTime: 0.25,
};

export const GATHER_TIME = 0.55; // seconds of holding E per item gathered
export const GATHER_RANGE = 58;

export const CAMPFIRE_COST = { wood: 3, stone: 2 };
export const SHELTER_COST = { wood: 5, stone: 3 };
export const TORCH_COST = { wood: 2 };
export const SPEAR_COST = { wood: 3, stone: 2 };
export const SHIELD_COST = { wood: 4 };
/** Crafting recipes (press C to open the crafting panel; 1-5 to craft, C to close). */
export const PICKAXE_COST = { wood: 3, stone: 2 };
export const HAMMER_COST = { wood: 2, stone: 2 };
export const KNIFE_COST = { stone: 2, wood: 1 };
export const BANDAGE_COST = { berries: 2, mushrooms: 1 };
export const ARMOR_COST = { hide: 4 };
/** The lantern: steady light for the dark hours. Cheap on purpose — 2 stone
 * and 1 lump of coal, so a survivor with a pickaxe can carry light by night 2. */
export const LANTERN_COST = { stone: 2, coal: 1 };
/** The lantern's light pool: wider than the torch (210), narrower than a lit
 * campfire (380) — a real tool, not a second sun. */
export const LANTERN_LIGHT = 260;
/** Lantern fuel: a full tank burns this long, and one coal at the fire refills this much. */
export const LANTERN_FUEL_MAX = 100;
export const LANTERN_FUEL_DRAIN = 0.8; // per second while lit: ~125 s a tank
export const LANTERN_REFILL = 50;
/** Weather: rain comes and goes on a seeded timer (deterministic per seed).
 * The first change never lands before ~75 s — rain never falls on night 1. */
export const RAIN_FIRST_MIN = 75;
export const RAIN_FIRST_SPREAD = 30;
export const RAIN_DURATION_MIN = 25;
export const RAIN_DURATION_SPREAD = 20;
export const CLEAR_DURATION_MIN = 40;
export const CLEAR_DURATION_SPREAD = 30;
/** Chance a rock tick drops coal (only with a pickaxe) / a wolf drops a hide. */
export const COAL_CHANCE = 0.25;
export const HIDE_CHANCE = 0.3;
/** A bandage heals this much HP (press H, only when hurt and carrying one). */
export const BANDAGE_HEAL = 30;
/** Hide armor shaves this much off every bite (after the shield's halving), minimum 1. */
export const ARMOR_REDUCTION = 2;
/** A coal-fed fire burns brighter for this many seconds. */
export const COAL_BOOST_SECONDS = 30;
/** Spear reach / damage by level: 0 = axe, 1 = spear, 2 = sharpened, 3 = ember. */
export const SPEAR_LEVELS = [
  { range: 78, damage: 1 },
  { range: 120, damage: 2 },
  { range: 135, damage: 3 },
  { range: 150, damage: 4 },
];
/** Upgrades are forged at the campfire: level 2 needs stone, level 3 stone + cooked meat. */
export const SPEAR_UPGRADE_2 = { stone: 3 };
export const SPEAR_UPGRADE_3 = { stone: 4, cooked: 2 };
/** A normal wolf (2 HP) dies in one spear hit, an alpha (3 HP) in two. */
export const SPEAR_RANGE = 120;
export const SPEAR_DAMAGE = 2;
/** A wooden shield halves a wolf bite (rounded down, minimum 1). */
export const SHIELD_MIN_BITE = 1;
/** Wolves will not step inside this radius of a lit torch (carried by the player). */
export const TORCH_LIGHT = 130;
/** The stone-ringed spot where the campfire (and then the shelter) is built —
 * the middle of the forest clearing, at the island's heart. */
export const SITE = { x: 1280, y: 720 };

export const WOLF = {
  radius: 15,
  speed: 190,
  fleeSpeed: 320,
  hp: 2,
  biteDamage: 9,
  biteCooldown: 1.1,
  biteRange: 32,
  /** Wolves will not step inside this radius of a lit campfire. */
  fireKeepOut: 190,
};

export const WOLF_ALPHA = { speed: 210, hp: 3, bite: 12, radius: 17 };

/** The troll — Valheim's big brute. From night 3 onward, slow, huge, hits like a cart. */
export const TROLL = { speed: 85, hp: 6, bite: 18, biteRange: 50, radius: 30 };
/** Chance a night spawn (day 3+) is a troll instead of a wolf, while none lives. */
export const TROLL_CHANCE = 0.3;

/** Skeletons — fast, fragile, they hunt in packs from night 2. No meat, just bones. */
export const SKELETON = { speed: 220, hp: 1, bite: 6, biteRange: 30, radius: 13 };
/** Chance a night spawn (day 2+) is a skeleton pack instead of a lone wolf. */
export const SKELETON_CHANCE = 0.45;

/** The Draugr King — the boss. Night 5, then every third night. Fire will not turn him. */
export const BOSS = { speed: 110, hp: 12, bite: 20, biteRange: 56, radius: 34 };

/** The longship on the south-west beach: build it, stock it, and sail home.
 * Stocking alone is not enough — the seas stay cursed until the Draugr King
 * (night 5) is slain, so a fast crew still has to face the late game. */
export const SHIP = { x: 600, y: 1120 };
export const SHIP_COST = { wood: 30, stone: 12, cooked: 8 };
/** Standing within this radius of the ship adds carried materials to it. */
export const SHIP_RADIUS = 120;

/** The island, as dani approved it: mountain across the north, forest in the
 * centre (the camp clearing at its heart), desert west, ruins east, snow
 * across the south, and the sea all around with a wide sandy beach ring.
 * The beach ring is SAND; the grass interior is GRASS. */
export const SAND = { x0: 400, y0: 280, x1: 2160, y1: 1160 };
export const GRASS = { x0: 480, y0: 360, x1: 2080, y1: 1080 };
/** Six biomes: the island is split into zones, each with its own ground, resources
 * and dangers. Rects are in island coordinates; anything inside the grass but
 * outside every rect is forest. The sea is the sand beach ring (outside the
 * grass rect) plus the shore around the longship. */
export const BIOMES = {
  forest: { name: 'Hutan', label: 'Hutan — forest, home ground', color: '#69a84f' },
  desert: { name: 'Gurun', label: 'Gurun — heat! hunger drains faster', color: '#e0b95c' },
  ruins: { name: 'Reruntuhan', label: 'Reruntuhan — skeletons haunt the old stones', color: '#9aa0a6' },
  mountain: { name: 'Gunung', label: 'Gunung — rich rock, better coal', color: '#7d838a' },
  snow: { name: 'Salju', label: 'Salju — freezing! stay near fire or torch', color: '#e9f0f5' },
  sea: { name: 'Laut', label: 'Laut — hold E on the beach to fish', color: '#2f7fc2' },
};
export const BIOME_ZONES = {
  mountain: { x0: 480, y0: 360, x1: 2080, y1: 560 },
  desert: { x0: 480, y0: 560, x1: 820, y1: 900 },
  ruins: { x0: 1740, y0: 560, x1: 2080, y1: 900 },
  snow: { x0: 480, y0: 900, x1: 2080, y1: 1080 },
};
/** Hunger drains this much faster in the desert heat. */
export const DESERT_HEAT = 1.5;
/** Health lost per second in the snow, unless near a lit campfire or a lit torch. */
export const COLD_HP = 1.5;
/** Fishing: hold E on the beach this long to catch one; it feeds you right away. */
export const FISH_TIME = 2.5;
export const FISH_HUNGER = 25;
export const FISH_SCORE = 10;
/** The ruins chest: one-time loot, opened by holding E beside it. */
export const CHEST = { x: 1900, y: 700 };
export const CHEST_LOOT = { wood: 5, stone: 3, meat: 2 };
export const CHEST_SCORE = 50;
export const CHEST_OPEN_TIME = 1.0;
/** Bones: gather 5 in the desert for a collector's bonus. */
export const BONE_GOAL = 5;
export const BONE_BONUS = 50;
/** Coal drops more often from mountain rock (with a pickaxe). */
export const MOUNTAIN_COAL_CHANCE = 0.5;

/** A desert snake — fast, fragile, one hit, but its bite is quick. */
export const SNAKE = { speed: 240, hp: 1, bite: 6, biteRange: 26, radius: 10 };
/** Spawn odds by the biome the spawn point lands in. */
export const SPAWN_BIOME = { snake: 0.6, snowWolf: 0.6, ruinsSkeleton: 0.75, mountainTroll: 0.45 };

/** The old forest in the north-east of the clearing: dark ground where mushrooms grow. */
export const OLD_FOREST = { x: 1650, y: 620, rx: 150, ry: 70 };
/** Mushrooms: eaten on their own when hunger runs low, +20 hunger and +5 health. */
export const MUSHROOM_HUNGER = 20;
export const MUSHROOM_HEAL = 5;

/** Meat cooks itself near a lit campfire: seconds of standing by the fire per meat. */
export const COOK_TIME = 3;
/** Cooked meat: +50 hunger at once, then +15 health over 6 seconds (a Valheim food buff). */
export const COOKED_HUNGER = 50;
export const COOKED_BUFF_SECONDS = 6;
export const COOKED_BUFF_RATE = 2.5;

/** Standing stones with old lore. Walking close shows the stone's line in the prompt. */
export const RUNESTONES = [
  { x: 1800, y: 620, lore: "ᚱ Runestone: 'Only the brave feast in Valhalla.'" },
  { x: 1950, y: 800, lore: "ᚱ Runestone: 'The fire keeps the dark at bay.'" },
];

/** Huginn's counsel, in rotation when nothing urgent is happening. */
export const RAVEN_HINTS = [
  'Huginn: The island provides — gather, build, survive.',
  'Huginn: Stone and wood make a home. The fire makes it yours.',
  'Huginn: The runestones remember the old ones.',
  'Huginn: Berries fill the belly. Meat fills the soul.',
  'Huginn: A spear in hand is worth two in the bush.',
];

/** What the dawn banner says each new day. */
export const DAY_BANNERS = {
  2: 'DAY 2 — The forest stirs...',
  3: 'DAY 3 — Something large moves in the dark...',
  4: 'DAY 4 — The longship grows. Something stirs in the north…',
  5: 'DAY 5 — Tonight the Draugr King rises. Sharpen your spear.',
};
/** Fallback banner for day 4 and beyond. */
export const DAY_BANNER_LATE = 'The island remembers...';

/** Hunger drains this fast per second (night is hungrier, a campfire is kinder). */
export const HUNGER = { day: 0.9, night: 1.25, nearFire: 0.45, starvingHp: 2 };
export const REGEN = { nearFire: 1.5, nearShelter: 1.0 };

export const SCORE = { gather: 5, build: 25, wolf: 15, alphaWolf: 25, skeleton: 10, snake: 10, fish: 10, chest: 50, bones: 50, troll: 100, boss: 200, cooked: 10, torch: 10, spear: 15, spear2: 25, spear3: 25, shield: 15, pickaxe: 20, hammer: 20, knife: 15, bandage: 10, armor: 25, lantern: 20, coal: 15, win: 500, dawn: 100 };

export const PALETTE = {
  skyDay: ['#7ec8f7', '#bfe8ff'],
  /** Misty blue-green mornings, Valheim-style. */
  skyMist: ['#8fb8c9', '#cfe0d2'],
  skyDusk: ['#ff9a5c', '#ffd9a0'],
  skyNight: ['#0b1030', '#1c2a55'],
  sea: '#2f7fc2',
  sand: '#e8d29a',
  grass: '#69a84f',
  grassDark: '#55853f',
  pond: '#5fb3e6',
  treeTrunk: '#7a5230',
  treeLeaf: '#2f7d32',
  treeLeaf2: '#43a047',
  rock: '#9aa0a6',
  rockDark: '#757b82',
  bush: '#2e7d32',
  berry: '#e53935',
  playerSkin: '#f2c89b',
  playerShirt: '#d95f2b',
  playerHat: '#8d6e63',
  wolf: '#7d838c',
  wolfDark: '#5d636d',
  fireCore: '#ffd54f',
  fireMid: '#ff8f00',
  fireOuter: '#e64a19',
  fireGlow: '#ffaa3c',
  ember: '#ffca28',
  torchGlow: '#ffb74d',
  shelter: '#a1887f',
  shelterRoof: '#6d4c41',
  panel: 'rgba(12, 18, 32, 0.72)',
  panelEdge: 'rgba(255, 255, 255, 0.25)',
  text: '#f4f7fa',
  muted: '#c3ccd8',
  hp: '#e53935',
  hunger: '#fb8c00',
  barBack: 'rgba(0, 0, 0, 0.45)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ember-isle.best';
