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
  const input = { mx: 0, my: 0, gather: false, build: false, attack: false, eatBerry: false, eatMeat: false, torch: false, lantern: false };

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
  // 1c. Dusk approaching and a lantern is in the pack: light it — its steady
  // pool is wider than the torch and it keeps the wolves circling.
  if (state.items.lantern && !state.lantern.lit && state.lantern.fuel > 0 && state.dayT > 0.42) {
    input.lantern = true;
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
  if (state.campfire.built && !state.longship.built && state.longship.cooked + state.inv.cooked < SHIP_COST.cooked && state.inv.meat > 0) {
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
  // 3c. The longship is stocked and the Draugr King is slain: walk to the beach
  // and sail home. The seas stay cursed until the King falls, so this only
  // fires once the boss is down — a stocked ship alone never wins.
  if (!state.longship.built && state.bossesDown > 0
      && state.longship.wood >= SHIP_COST.wood && state.longship.stone >= SHIP_COST.stone && state.longship.cooked >= SHIP_COST.cooked) {
    const dShip = dist(p.x, p.y, SHIP.x, SHIP.y);
    if (dShip < 100) return input; // stand here: the curse is broken, the ship sails
    const dx = SHIP.x - p.x;
    const dy = SHIP.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    input.mx = dx / len;
    input.my = dy / len;
    return input;
  }
  // 3c. At night by the fire, a wolf circling just outside spear reach: step
  // out and meet it while healthy — its meat is what stocks the longship.
  // Only a short step from the fire, so the dark never swallows the hunter.
  if (state.night > 0.5 && state.campfire.built && wolf && wolfD < 280 && p.hp > 50
      && dist(p.x, p.y, SITE.x, SITE.y) < 220) {
    const dx = wolf.x - p.x;
    const dy = wolf.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    input.mx = dx / len;
    input.my = dy / len;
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
  // 5a. Crafting phase: before stocking the longship, hold 6 wood + 6 stone in
  // hand so the tools can be forged (maybeCraft spends them between steps).
  // Only by day — at night the fire comes first.
  // Day 1 is fine too, once the camp stands: the earlier the tools are forged,
  // the sooner the ship gets stocked.
  if (state.campfire.built && state.shelter.built && !state.longship.built
      && (!state.items.pickaxe || !state.items.hammer || !state.items.knife) && state.night < 0.5) {
    // Keep clear of the longship while stocking up to craft: the ship
    // auto-donates anything carried within 120px of it, which would eat the
    // wood and stone meant for the tools.
    const dShip = dist(p.x, p.y, SHIP.x, SHIP.y);
    if (dShip < 150) {
      const dx = p.x - SHIP.x;
      const dy = p.y - SHIP.y;
      const len = Math.hypot(dx, dy) || 1;
      input.mx = dx / len;
      input.my = dy / len;
      return input;
    }
    const want = inv.wood < 6 ? 'tree' : inv.stone < 4 ? 'rock' : null;
    if (want) {
      let target = null;
      let targetD = Infinity;
      for (const r of state.resources) {
        if (r.depleted || r.kind !== want) continue;
        if (dist(r.x, r.y, SHIP.x, SHIP.y) < 220) continue;
        const d = dist(p.x, p.y, r.x, r.y);
        if (d < targetD) { targetD = d; target = r; }
      }
      if (!target) {
        // No target clear of the ship — take the nearest of that kind anyway.
        for (const r of state.resources) {
          if (r.depleted || r.kind !== want) continue;
          const d = dist(p.x, p.y, r.x, r.y);
          if (d < targetD) { targetD = d; target = r; }
        }
      }
      if (target) {
        if (targetD < 52) input.gather = true;
        else {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          input.mx = dx / len;
          input.my = dy / len;
        }
        return input;
      }
    }
  }
  // 5b. A big load of ship materials: walk to the longship and stock it. Only once the
  // shelter stands and from day 2 on — the ship must never starve the early game.
  // The ship only gets stocked once the three tools are forged: until then the
  // donation branch would walk the crafting materials straight into the hull.
  if (state.day >= 2 && state.shelter.built && !state.longship.built
      && state.items.pickaxe && state.items.hammer && state.items.knife) {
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

function maybeCraft(world) {
  // Craft tools once the camp is built and there is a surplus the ship will not
  // miss: 6+ wood and 4+ stone in hand for the one-off tools, berries and
  // mushrooms to spare for a bandage, 4 hides for the armor, 2 stone + 1 coal
  // for the lantern (coal only drops once the pickaxe is forged).
  const s = world.state;
  if (!s.campfire.built || !s.shelter.built) return;
  const inv = s.inv;
  if (!s.items.pickaxe && inv.wood >= 6 && inv.stone >= 4) { world.craft(0); return; }
  if (!s.items.hammer && inv.wood >= 6 && inv.stone >= 4) { world.craft(1); return; }
  if (!s.items.knife && inv.wood >= 6 && inv.stone >= 4) { world.craft(2); return; }
  if (!s.items.lantern && inv.stone >= 2 && inv.coal >= 1) { world.craft(5); return; }
  if (!s.items.armor && inv.hide >= 4) { world.craft(4); return; }
  if (inv.bandages < 2 && inv.berries >= 5 && inv.mushrooms >= 2) world.craft(3);
}

function simulate(world, seconds) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    if (world.step(SAMPLE, autopilot(world.state), 'play') & EVENT_OVER) break;
    maybeCraft(world);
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
  if (name.startsWith('biome-')) {
    // Verification-only scenes (not dossier shots): one daylight frame per
    // biome, the survivor standing in it with the camp built, so each zone's
    // ground, resources and local creature can be screenshotted.
    const biome = name.slice(6);
    const s = world.state;
    s.campfire.built = true;
    s.shelter.built = true;
    s.items.spear = true;
    s.items.spearLevel = 1;
    s.dayT = 0.3;
    s.night = 0;
    const spots = {
      mountain: [1280, 460],
      forest: [1280, 800],
      desert: [650, 730],
      ruins: [1900, 640],
      snow: [1280, 990],
      sea: [600, 1120],
    };
    const spot = spots[biome] ?? spots.forest;
    s.player.x = spot[0];
    s.player.y = spot[1];
    s.biome = biome;
    // A local creature in frame for the desert, ruins and snow shots.
    if (biome === 'desert') {
      s.wolves.push({ x: spot[0] + 160, y: spot[1] + 60, hp: 1, maxHp: 1, biteCd: 0, fleeing: false, phase: 0, snake: true, alpha: false, speed: 240, bite: 6, biteRange: 26, radius: 10 });
    } else if (biome === 'ruins') {
      s.wolves.push({ x: spot[0] + 150, y: spot[1] + 80, hp: 1, maxHp: 1, biteCd: 0, fleeing: false, phase: 0, skeleton: true, alpha: false, speed: 220, bite: 6, biteRange: 30, radius: 13 });
    } else if (biome === 'snow') {
      s.wolves.push({ x: spot[0] + 170, y: spot[1] + 50, hp: 2, maxHp: 2, biteCd: 0, fleeing: false, phase: 0, snowWolf: true, alpha: false, speed: 190, bite: 9, biteRange: 32, radius: 15 });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night-rain') {
    // Verification-only scene (not a dossier shot): a rainy night on day 2,
    // the lantern lit by the campfire — rain streaks and splashes over the
    // radial night darkness, the lantern's warm pool around the survivor.
    // Staged directly (no autopilot run): the world is painted as-is.
    const s = world.state;
    s.campfire.built = true;
    s.shelter.built = true;
    s.items.spear = true;
    s.items.spearLevel = 2;
    s.items.shield = true;
    s.items.lantern = true;
    s.lantern.lit = true;
    s.lantern.fuel = 80;
    s.weather.raining = true;
    s.weather.timer = 30;
    s.day = 2;
    s.dayT = 0.75;
    s.night = 1;
    s.wasNight = true;
    s.player.x = SITE.x + 60;
    s.player.y = SITE.y + 40;
    s.score = 700;
    s.wolves.push({ x: s.player.x - 260, y: s.player.y + 120, hp: 2, maxHp: 2, biteCd: 0, fleeing: false, phase: 0, alpha: false, speed: 190, bite: 9, biteRange: 32, radius: 15 });
    s.wolves.push({ x: s.player.x + 300, y: s.player.y - 90, hp: 2, maxHp: 2, biteCd: 0, fleeing: false, phase: 1, alpha: false, speed: 190, bite: 9, biteRange: 32, radius: 15 });
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'gate') {
    // Verification-only scene (not a dossier shot): the longship fully stocked
    // on day 4, the Draugr King still alive — the quest tracker and the ship
    // label must show the curse, and the ship must NOT sail. The player stands
    // still by the ship (idle steps only): the autopilot would walk off to
    // gather, which would put the ship out of frame.
    const s = world.state;
    s.campfire.built = true;
    s.shelter.built = true;
    s.items.spear = true;
    s.items.spearLevel = 2;
    s.items.shield = true;
    s.longship.wood = SHIP_COST.wood;
    s.longship.stone = SHIP_COST.stone;
    s.longship.cooked = SHIP_COST.cooked;
    s.bossesDown = 0;
    s.day = 4;
    s.dayT = 0.3;
    s.night = 0;
    s.player.x = SHIP.x;
    s.player.y = SHIP.y - 60;
    s.score = 1200;
    for (let i = 0; i < 1 / SAMPLE; i += 1) {
      world.step(SAMPLE, { mx: 0, my: 0, gather: false, build: false, attack: false, eatBerry: false, eatMeat: false, torch: false }, 'play');
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'win') {
    // Verification-only scene: the longship one delivery from finished, the
    // Draugr King already slain (the curse is broken) — checks the victory screen.
    const s = world.state;
    s.campfire.built = true;
    s.shelter.built = true;
    s.items.spear = true;
    s.items.spearLevel = 2;
    s.items.shield = true;
    s.bossesDown = 1;
    s.bossFirstDay = 5;
    s.longship.wood = SHIP_COST.wood - 1;
    s.longship.stone = SHIP_COST.stone;
    s.longship.cooked = SHIP_COST.cooked - 1;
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
