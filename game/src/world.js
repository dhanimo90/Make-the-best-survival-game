// The island simulation: a survivor gathers wood, stone and berries, builds a campfire and a
// shelter, eats to stay fed, and fights off wolves that come out at night. Everything here is
// deterministic: the same seed and the same inputs always give the same world, which is what the
// screenshot scenes rely on.
import {
  CAMPFIRE_COST,
  DAY_LENGTH,
  FIELD,
  GATHER_RANGE,
  GATHER_TIME,
  HUNGER,
  NIGHT_START,
  PLAYER,
  REGEN,
  SCORE,
  SHELTER_COST,
  SITE,
  WOLF,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_BUILD = 4;
export const EVENT_NIGHT = 8;
export const EVENT_DAWN = 16;
export const EVENT_GATHER = 32;
export const EVENT_WOLF_DOWN = 64;

const KIND_YIELD = { tree: 'wood', rock: 'stone', bush: 'berries' };
const KIND_HITS = { tree: 3, rock: 2, bush: 2 };

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    time: 0,
    day: 1,
    dayT: 0.22, // start late morning so the first day is generous
    night: 0,
    player: { x: 640, y: 520, face: -Math.PI / 2, hp: 100, hunger: 100, swing: 0, attackCd: 0, invuln: 0 },
    inv: { wood: 0, stone: 0, berries: 0, meat: 0 },
    resources: [],
    decor: [],
    campfire: { built: false },
    shelter: { built: false },
    wolves: [],
    spawnTimer: 4,
    score: 0,
    gathered: 0,
    builtCount: 0,
    wolvesDown: 0,
    daysSurvived: 0,
    over: false,
    message: '',
    messageT: 0,
    gatherTarget: null,
    gatherProgress: 0,
    wasNight: false,
  };

  function scatter(kind, count, minGap) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < 400) {
      guard += 1;
      const x = 100 + random() * (FIELD.width - 200);
      const y = 120 + random() * (FIELD.height - 220);
      if (dist(x, y, SITE.x, SITE.y) < 150) continue;
      if (dist(x, y, 640, 520) < 80) continue;
      let ok = true;
      for (const r of state.resources) if (dist(x, y, r.x, r.y) < minGap) { ok = false; break; }
      if (!ok) continue;
      placed.push({ kind, x, y, hits: KIND_HITS[kind], maxHits: KIND_HITS[kind], depleted: false, regrow: 0, sway: random() * Math.PI * 2 });
    }
    state.resources.push(...placed);
  }

  function reset() {
    state.time = 0;
    state.day = 1;
    state.dayT = 0.22;
    state.night = 0;
    state.player = { x: 640, y: 520, face: -Math.PI / 2, hp: 100, hunger: 100, swing: 0, attackCd: 0, invuln: 0 };
    state.inv = { wood: 0, stone: 0, berries: 0, meat: 0 };
    state.resources = [];
    state.decor = [];
    state.campfire = { built: false };
    state.shelter = { built: false };
    state.wolves = [];
    state.spawnTimer = 4;
    state.score = 0;
    state.gathered = 0;
    state.builtCount = 0;
    state.wolvesDown = 0;
    state.daysSurvived = 0;
    state.over = false;
    state.message = '';
    state.messageT = 0;
    state.gatherTarget = null;
    state.gatherProgress = 0;
    state.wasNight = false;
    scatter('tree', 7, 90);
    scatter('rock', 5, 90);
    scatter('bush', 5, 90);
    for (let i = 0; i < 26; i += 1) {
      state.decor.push({
        kind: random() < 0.6 ? 'flower' : 'pebble',
        x: 90 + random() * (FIELD.width - 180),
        y: 110 + random() * (FIELD.height - 200),
        c: ['#ff8fb3', '#fff176', '#ffffff'][Math.floor(random() * 3)],
      });
    }
  }

  function say(text, seconds = 3) {
    state.message = text;
    state.messageT = seconds;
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
    if (kind === 'meat' && state.inv.meat > 0) {
      state.inv.meat -= 1;
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 30);
      p.hp = Math.min(PLAYER.maxHp, p.hp + 6);
      say('Ate cooked meat. +30 hunger.');
      return true;
    }
    return false;
  }

  function tryAttack() {
    const p = state.player;
    if (p.attackCd > 0) return 0;
    p.attackCd = PLAYER.attackCooldown;
    p.swing = PLAYER.swingTime;
    let events = 0;
    // Face the nearest wolf in range, if any.
    let target = null;
    let bestD = Infinity;
    for (const w of state.wolves) {
      const d = dist(p.x, p.y, w.x, w.y);
      if (d < bestD) { bestD = d; target = w; }
    }
    if (target && bestD < PLAYER.attackRange + 30) {
      p.face = Math.atan2(target.y - p.y, target.x - p.x);
    }
    for (const w of state.wolves) {
      const d = dist(p.x, p.y, w.x, w.y);
      if (d > PLAYER.attackRange) continue;
      const ang = Math.atan2(w.y - p.y, w.x - p.x);
      let diff = Math.abs(ang - p.face);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > 1.9) continue;
      w.hp -= 1;
      const kb = 90;
      w.x += Math.cos(ang) * kb * 0.12;
      w.y += Math.sin(ang) * kb * 0.12;
      if (w.hp <= 0) {
        w.dead = true;
        state.wolvesDown += 1;
        state.score += SCORE.wolf;
        state.inv.meat += 1;
        say('Wolf down! +1 meat.');
        events |= EVENT_WOLF_DOWN;
      }
    }
    state.wolves = state.wolves.filter((w) => !w.dead);
    return events;
  }

  function spawnWolf() {
    // At a random edge, away from the player.
    for (let tries = 0; tries < 12; tries += 1) {
      const side = Math.floor(random() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) { x = 40 + random() * (FIELD.width - 80); y = 60; }
      if (side === 1) { x = 40 + random() * (FIELD.width - 80); y = FIELD.height - 60; }
      if (side === 2) { x = 60; y = 60 + random() * (FIELD.height - 120); }
      if (side === 3) { x = FIELD.width - 60; y = 60 + random() * (FIELD.height - 120); }
      if (dist(x, y, state.player.x, state.player.y) < 380) continue;
      state.wolves.push({ x, y, hp: WOLF.hp, biteCd: 0, fleeing: false, phase: random() * Math.PI * 2 });
      return;
    }
  }

  function step(dt, input, mode) {
    state.time += dt;
    if (state.messageT > 0) state.messageT -= dt;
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
      events |= EVENT_DAWN;
      // The island regrows a little at dawn.
      const trees = state.resources.filter((r) => r.kind === 'tree').length;
      const rocks = state.resources.filter((r) => r.kind === 'rock').length;
      if (trees < 5) scatter('tree', 2, 90);
      if (rocks < 3) scatter('rock', 1, 90);
      for (const r of state.resources) if (r.kind === 'bush' && r.depleted) { r.depleted = false; r.hits = KIND_HITS.bush; }
      for (const w of state.wolves) w.fleeing = true;
    }
    state.night = nightFactor(state.dayT);
    if (state.night > 0.6 && !state.wasNight) {
      say('Night falls — stay near your campfire!');
      events |= EVENT_NIGHT;
    }
    state.wasNight = state.night > 0.6;
    void prevT;

    // --- movement ---
    const len = Math.hypot(input.mx, input.my);
    if (len > 0.01) {
      const nx = input.mx / (len > 1 ? len : 1);
      const ny = input.my / (len > 1 ? len : 1);
      p.x = Math.min(FIELD.width - 30, Math.max(30, p.x + nx * PLAYER.speed * dt));
      p.y = Math.min(FIELD.height - 30, Math.max(70, p.y + ny * PLAYER.speed * dt));
      p.face = Math.atan2(ny, nx);
    }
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
        state.inv[KIND_YIELD[kind]] += 1;
        state.gathered += 1;
        state.score += SCORE.gather;
        near.r.hits -= 1;
        events |= EVENT_GATHER;
        if (near.r.hits <= 0) {
          if (kind === 'bush') { near.r.depleted = true; near.r.regrow = 20; }
          else state.resources = state.resources.filter((r) => r !== near.r);
          state.gatherTarget = null;
        }
      }
    } else {
      state.gatherTarget = null;
      state.gatherProgress = 0;
    }
    for (const r of state.resources) {
      if (r.kind === 'bush' && r.depleted) {
        r.regrow -= dt;
        if (r.regrow <= 0) { r.depleted = false; r.hits = KIND_HITS.bush; }
      }
    }

    // --- build / eat / attack (edge-triggered inputs) ---
    if (input.build) events |= tryBuild();
    if (input.eatBerry) tryEat('berries');
    if (input.eatMeat) tryEat('meat');
    if (input.attack) events |= tryAttack();

    // --- hunger & health ---
    const nearFire = state.campfire.built && dist(p.x, p.y, SITE.x, SITE.y) < 200;
    const nearShelter = state.shelter.built && dist(p.x, p.y, SITE.x + 105, SITE.y + 30) < 140;
    const drain = nearFire ? HUNGER.nearFire : state.night > 0.5 ? HUNGER.night : HUNGER.day;
    p.hunger = Math.max(0, p.hunger - drain * dt);
    if (p.hunger <= 0) p.hp -= HUNGER.starvingHp * dt;
    if (nearFire) p.hp = Math.min(PLAYER.maxHp, p.hp + REGEN.nearFire * dt);
    if (nearShelter) p.hp = Math.min(PLAYER.maxHp, p.hp + REGEN.nearShelter * dt);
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
        spawnWolf();
        state.spawnTimer = 11;
      }
    }
    for (const w of state.wolves) {
      if (w.biteCd > 0) w.biteCd -= dt;
      const dFire = state.campfire.built ? dist(w.x, w.y, SITE.x, SITE.y) : Infinity;
      const dPlayer = dist(w.x, w.y, p.x, p.y);
      let dirX = 0;
      let dirY = 0;
      if (w.fleeing) {
        dirX = w.x - p.x;
        dirY = w.y - p.y;
      } else if (state.campfire.built && dFire < WOLF.fireKeepOut && dPlayer > 60) {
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
      const speed = w.fleeing ? WOLF.fleeSpeed : WOLF.speed;
      w.x += (dirX / dLen) * speed * dt;
      w.y += (dirY / dLen) * speed * dt;
      if (!w.fleeing) {
        w.x = Math.min(FIELD.width - 20, Math.max(20, w.x));
        w.y = Math.min(FIELD.height - 20, Math.max(50, w.y));
      }
      if (!w.fleeing && dPlayer < WOLF.biteRange && w.biteCd <= 0 && p.invuln <= 0) {
        p.hp -= WOLF.biteDamage;
        p.invuln = 0.6;
        w.biteCd = WOLF.biteCooldown;
        events |= EVENT_HIT;
        say('A wolf bit you! Fight it off or run to the fire.');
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
  return { state, reset, step, nightFactor };
}
