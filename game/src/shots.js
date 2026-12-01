// The screenshot scenes behind ?shot=start|day|night|dawn. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot — so
// the frame is what a short game really looks like, and the same seed always gives the same
// frame. Every scene shows the HUD: health and hunger bars, the day clock, the inventory, and
// a contextual prompt.
import { FIELD, SITE, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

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

  // 1. A wolf in weapon range: swing at it (a spear reaches farther).
  let wolf = null;
  let wolfD = Infinity;
  for (const w of state.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < wolfD) { wolfD = d; wolf = w; }
  }
  if (wolf && wolfD < (state.items.spear ? 120 : 75)) {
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
  // 6. Gather what we still need: wood and stone for the next build, then berries to eat.
  let need;
  if (!state.campfire.built) need = inv.wood < 3 ? 'tree' : inv.stone < 2 ? 'rock' : 'tree';
  else if (!state.shelter.built) need = inv.wood < 5 ? 'tree' : inv.stone < 3 ? 'rock' : 'tree';
  else need = inv.berries < 4 ? 'bush' : inv.wood < 8 ? 'tree' : inv.stone < 5 ? 'rock' : 'bush';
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
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { mx: 0, my: 0, gather: false, build: false, attack: false, eatBerry: false, eatMeat: false }, 'title');
  return { screen: SCREEN_TITLE, best: 0 };
}

export { FIELD };
