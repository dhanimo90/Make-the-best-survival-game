// The screenshot scenes behind ?shot=start|day|night|dawn. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot — so
// the frame is what a short game really looks like, and the same seed always gives the same
// frame. Every scene shows the HUD: health and hunger bars, the day clock, the inventory, and
// a contextual prompt.
import { FIELD, SHIP, SHIP_COST, SITE, SKELETON, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
const DAY_SECONDS = 12;
const NIGHT_SECONDS = 44;
const DAWN_SECONDS = 59.5;
const SAMPLE = STEP;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * The autopilot's input for one step: move toward what the survivor needs most, gather when
 * close, build at the fire site when affordable, eat when hungry, swing the axe at wolves.
 */
function autopilot(state) {
  const p = state.player;
  const inv = state.inv;
  const input = { mx: 0, my: 0, gather: false, build: false, attack: false, eatBerry: false, eatMeat: false, torch: false };

  // 1. A wolf in weapon range: swing at it (reach grows with the spear's level).
  let wolf = null;
  let wolfD = Infinity;
  for (const w of state.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < wolfD) { wolfD = d; wolf = w; }
  }
  const spearLv = state.items.spearLevel || 0;
  const reach = [75, 120, 135, 150][spearLv];
  if (wolf && wolfD < reach) {
    input.attack = true;
    return input;
  }
  // 1b. Dusk approaching and no fire yet: light a torch if we can afford it.
  if (!state.torch.lit && state.inv.wood >= 2 && state.dayT > 0.42 && !state.campfire.built) {
    input.torch = true;
    return input;
  }
  // 2. A wolf closing in while we are weak: run for the fire.
  if (wolf && wolfD < 110 && p.hp < 35 && state.campfire.built && !state.torch.lit) {
    const dx = SITE.x - p.x;
    const dy = SITE.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    input.mx = dx / len;
    input.my = dy / len;
    return input;
  }
  // 3. Hungry: eat what we carry.
  if (p.hunger < 45 && inv.berries > 0) { input.eatBerry = true; return input; }
  if (p.hunger < 35 && inv.meat > 0) { input.eatMeat = true; return input; }
  // 3b. Cooked meat is short for the longship and we carry raw meat: walk to the fire to roast it.
  if (state.campfire.built && !state.longship.built && state.longship.cooked + state.inv.cooked < 5 && state.inv.meat > 0) {
    const dFire = dist(p.x, p.y, SITE.x, SITE.y);
    if (dFire > 150) {
      const dx = SITE.x - p.x;
      const dy = SITE.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
    }
    return input;
  }
  // 4. At night with a fire lit: hold position near it and wait for dawn.
  if (state.night > 0.5 && state.campfire.built) {
    const d = dist(p.x, p.y, SITE.x, SITE.y);
    if (d > 90) {
      const dx = SITE.x - p.x;
      const dy = SITE.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
    }
    return input;
  }
  // 4b. Night with a torch but no fire: hold still — wolves circle outside the torchlight.
  if (state.night > 0.5 && !state.campfire.built && state.torch.lit) return input;
  // 5. Can build: walk to the site and build.
  const dSite = dist(p.x, p.y, SITE.x, SITE.y);
  if (!state.campfire.built && inv.wood >= 3 && inv.stone >= 2) {
    if (dSite < 100) input.build = true;
    else {
      const dx = SITE.x - p.x;
      const dy = SITE.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
    }
    return input;
  }
  if (state.campfire.built && !state.shelter.built && inv.wood >= 5 && inv.stone >= 3) {
    if (dSite < 100) input.build = true;
    else {
      const dx = SITE.x - p.x;
      const dy = SITE.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
    }
    return input;
  }
  // 5b. A big load of ship materials: walk to the longship and stock it. Only once the
  // shelter stands and from day 2 on — the ship must never starve the early game.
  if (state.day >= 2 && state.shelter.built && !state.longship.built) {
    const ship = state.longship;
    const canDonate = (inv.wood > 0 && ship.wood < SHIP_COST.wood) || (inv.stone > 0 && ship.stone < SHIP_COST.stone) || (inv.cooked > 0 && ship.cooked < SHIP_COST.cooked);
    const bigLoad = inv.wood >= 5 || inv.stone >= 3 || inv.cooked >= 2;
    if (canDonate && bigLoad) {
      const dShip = dist(p.x, p.y, SHIP.x, SHIP.y);
      if (dShip < 100) return input; // stand here: materials go into the hull
      const dx = SHIP.x - p.x;
      const dy = SHIP.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
      return input;
    }
  }
  // 6. Gather what we still need: wood and stone for the next build, then berries to eat.
  let need;
  if (!state.campfire.built) need = inv.wood < 3 ? 'tree' : inv.stone < 2 ? 'rock' : 'tree';
  else if (!state.shelter.built) need = inv.wood < 5 ? 'tree' : inv.stone < 3 ? 'rock' : 'tree';
  else if (p.hunger < 50 && inv.mushrooms < 2) need = 'mushroom';
  else if (!state.longship.built) {
    need = inv.wood + state.longship.wood < SHIP_COST.wood ? 'tree'
      : inv.stone + state.longship.stone < SHIP_COST.stone ? 'rock'
      : inv.berries < 4 ? 'bush' : 'tree';
  } else need = inv.berries < 4 ? 'bush' : inv.wood < 8 ? 'tree' : inv.stone < 5 ? 'rock' : 'bush';
  let target = null;
  let targetD = Infinity;
  for (const r of state.resources) {
    if (r.depleted || r.kind !== need) continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < targetD) { targetD = d; target = r; }
  }
  if (!target) {
    for (const r of state.resources) {
      if (r.depleted) continue;
      const d = dist(p.x, p.y, r.x, r.y);
      if (d < targetD) { targetD = d; target = r; }
    }
  }
  if (target) {
    if (targetD < 52) {
      input.gather = true;
    } else {
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
    }
  }
  return input;
}

function simulate(world, seconds) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    if (world.step(SAMPLE, autopilot(world.state), 'play') & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, day, night or dawn; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'day') {
    simulate(world, DAY_SECONDS);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    simulate(world, NIGHT_SECONDS);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'dawn') {
    simulate(world, DAWN_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'win') {
    // Verification-only scene: the longship one delivery from finished. The survivor
    // walks up with the last materials and sails home — checks the victory screen.
    const s = world.state;
    s.campfire.built = true;
    s.shelter.built = true;
    s.items.spear = true;
    s.items.spearLevel = 2;
    s.items.shield = true;
    s.longship.wood = 19;
    s.longship.stone = 8;
    s.longship.cooked = 4;
    s.inv.wood = 2;
    s.inv.cooked = 1;
    s.player.x = SHIP.x;
    s.player.y = SHIP.y - 60;
    s.score = 1450;
    simulate(world, 2);
    return { screen: s.won ? SCREEN_WIN : SCREEN_PLAY, best: 0 };
  }
  if (name === 'boss') {
    // Verification-only scene (not one of the four dossier shots): the fifth night,
    // staged so the Draugr King is mid-approach with a full HP bar and skeletons
    // are closing in. The camp is already built and the spear is fully sharpened.
    const s = world.state;
    s.campfire.built = true;
    s.shelter.built = true;
    s.items.spear = true;
    s.items.spearLevel = 3;
    s.items.shield = true;
    s.inv.wood = 10;
    s.inv.stone = 6;
    s.inv.cooked = 3;
    s.day = 5;
    s.dayT = 0.59;
    s.night = 0;
    s.bossDay = 0;
    s.player.x = SITE.x + 60;
    s.player.y = SITE.y + 40;
    simulate(world, 4);
    // Make sure skeletons are in frame for the shot (spawn chance is only 45%).
    if (!s.wolves.some((w) => w.skeleton)) {
      for (const [dx, dy] of [[-160, 90], [-120, 130]]) {
        s.wolves.push({ x: s.player.x + dx, y: s.player.y + dy, hp: SKELETON.hp, maxHp: SKELETON.hp, biteCd: 0, fleeing: false, phase: 0, skeleton: true, alpha: false, speed: SKELETON.speed, bite: SKELETON.bite, biteRange: SKELETON.biteRange, radius: SKELETON.radius });
      }
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { mx: 0, my: 0, gather: false, build: false, attack: false, eatBerry: false, eatMeat: false }, 'title');
  return { screen: SCREEN_TITLE, best: 0 };
}

export { FIELD };
