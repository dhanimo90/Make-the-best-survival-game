// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one full day (day + night). */
export const DAY_LENGTH = 75;
/** Fraction of the day when night begins (0.6 = after 45 s of daylight). */
export const NIGHT_START = 0.6;

export const PLAYER = {
  radius: 16,
  speed: 235,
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
/** The stone-ringed spot where the campfire (and then the shelter) is built. */
export const SITE = { x: 640, y: 372 };

export const WOLF = {
  radius: 15,
  speed: 150,
  fleeSpeed: 265,
  hp: 2,
  biteDamage: 9,
  biteCooldown: 1.1,
  biteRange: 32,
  /** Wolves will not step inside this radius of a lit campfire. */
  fireKeepOut: 190,
};

export const WOLF_ALPHA = { speed: 175, hp: 3, bite: 12, radius: 17 };

/** The troll — Valheim's big brute. From night 3 onward, slow, huge, hits like a cart. */
export const TROLL = { speed: 70, hp: 6, bite: 18, biteRange: 50, radius: 30 };
/** Chance a night spawn (day 3+) is a troll instead of a wolf, while none lives. */
export const TROLL_CHANCE = 0.3;

/** Skeletons — fast, fragile, they hunt in packs from night 2. No meat, just bones. */
export const SKELETON = { speed: 185, hp: 1, bite: 6, biteRange: 30, radius: 13 };
/** Chance a night spawn (day 2+) is a skeleton pack instead of a lone wolf. */
export const SKELETON_CHANCE = 0.45;

/** The Draugr King — the boss. Night 5, then every third night. Fire will not turn him. */
export const BOSS = { speed: 90, hp: 12, bite: 20, biteRange: 56, radius: 34 };

/** The longship on the beach: build it, stock it, and sail home — the way to win. */
export const SHIP = { x: 250, y: 630 };
export const SHIP_COST = { wood: 20, stone: 8, cooked: 5 };
/** Standing within this radius of the ship adds carried materials to it. */
export const SHIP_RADIUS = 120;

/** The old forest in the north-east corner: dark ground where mushrooms grow. */
export const OLD_FOREST = { x: 1100, y: 165, rx: 150, ry: 70 };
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
  { x: 175, y: 215, lore: "ᚱ Runestone: 'Only the brave feast in Valhalla.'" },
  { x: 1105, y: 300, lore: "ᚱ Runestone: 'The fire keeps the dark at bay.'" },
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
};
/** Fallback banner for day 4 and beyond. */
export const DAY_BANNER_LATE = 'The island remembers...';

/** Hunger drains this fast per second (night is hungrier, a campfire is kinder). */
export const HUNGER = { day: 0.9, night: 1.25, nearFire: 0.45, starvingHp: 2 };
export const REGEN = { nearFire: 1.5, nearShelter: 1.0 };

export const SCORE = { gather: 5, build: 25, wolf: 15, alphaWolf: 25, skeleton: 10, troll: 100, boss: 200, cooked: 10, torch: 10, spear: 15, spear2: 25, spear3: 25, shield: 15, win: 500, dawn: 100 };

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
