// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the island layout. ?shot=start|day|night|dawn (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BOSS, EVENT_BUILD, EVENT_DAWN, EVENT_GATHER, EVENT_HIT, EVENT_ITEM, EVENT_NIGHT, EVENT_OVER, EVENT_RAVEN, EVENT_TORCH, EVENT_TROLL, EVENT_WIN, EVENT_WOLF_DOWN } from './world.js';
import { ACTION_ATTACK, ACTION_BUILD, ACTION_CONFIRM, ACTION_CRAFT, ACTION_EAT_BERRY, ACTION_EAT_MEAT, ACTION_HEAL, ACTION_LANTERN, ACTION_MUTE, ACTION_PAUSE, ACTION_TORCH, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Tiny WebAudio blips, all synthesised — no audio files, no network. */
const sound = (() => {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }
  return {
    gather: () => tone(180, 0.07, 'square', 0.08),
    build: () => { tone(330, 0.1, 'triangle', 0.12); setTimeout(() => tone(495, 0.14, 'triangle', 0.12), 90); },
    bite: () => tone(110, 0.18, 'sawtooth', 0.14, 70),
    eat: () => tone(600, 0.09, 'sine', 0.1, 900),
    wolfDown: () => tone(220, 0.2, 'triangle', 0.12, 110),
    torch: () => tone(500, 0.12, 'sine', 0.1, 800),
    item: () => { tone(660, 0.1, 'triangle', 0.1); setTimeout(() => tone(880, 0.12, 'triangle', 0.1), 90); },
    troll: () => tone(70, 0.5, 'sawtooth', 0.15, 45),
    boss: () => tone(55, 0.7, 'sawtooth', 0.16, 32),
    raven: () => { tone(950, 0.07, 'square', 0.05, 620); setTimeout(() => tone(900, 0.06, 'square', 0.04, 600), 110); },
    night: () => tone(420, 0.8, 'sine', 0.05, 700),
    dawn: () => { tone(523, 0.16, 'sine', 0.1); setTimeout(() => tone(659, 0.2, 'sine', 0.1), 140); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
})();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood and stone, build a campfire before night.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function winGame() {
    screen = SCREEN_WIN;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`You escaped Ember Isle! Score ${world.state.score}. Best ${best}.`);
  }

  function playEvents(events) {
    if (events & EVENT_GATHER) sound.gather();
    if (events & EVENT_BUILD) sound.build();
    if (events & EVENT_HIT) sound.bite();
    if (events & EVENT_WOLF_DOWN) sound.wolfDown();
    if (events & EVENT_TORCH) sound.torch();
    if (events & EVENT_ITEM) sound.item();
    if (events & EVENT_TROLL) sound.troll();
    if (events & EVENT_BOSS) sound.boss();
    if (events & EVENT_RAVEN) sound.raven();
    if (events & EVENT_NIGHT) sound.night();
    if (events & EVENT_DAWN) sound.dawn();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { mx: 0, my: 0, gather: false, build: false, attack: false, eatBerry: false, eatMeat: false }, 'title');
      return;
    }
    const dir = input.direction();
    const stepInput = {
      mx: dir.mx,
      my: dir.my,
      gather: input.gathering(),
      build: false,
      torch: false,
      lantern: false,
      attack: false,
      eatBerry: false,
      eatMeat: false,
    };
    // One-shot actions are applied on the first step of this frame.
    const actions = input.takeActions();
    if (actions & ACTION_BUILD) stepInput.build = true;
    if (actions & ACTION_TORCH) stepInput.torch = true;
    if (actions & ACTION_LANTERN) stepInput.lantern = true;
    if (actions & ACTION_ATTACK) stepInput.attack = true;
    if (actions & ACTION_EAT_BERRY) stepInput.eatBerry = true;
    if (actions & ACTION_EAT_MEAT) stepInput.eatMeat = true;
    const events = world.step(STEP, stepInput, 'play');
    playEvents(events);
    if (events & EVENT_WIN) winGame();
    else if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(`A wolf bit you! Health ${Math.ceil(world.state.player.hp)}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    // Crafting panel: C opens it (the world pauses while you craft), C or
    // Esc closes it, 1-5 craft a recipe, H uses a bandage.
    const wasCrafting = world.state.craftingOpen;
    if (actions & ACTION_CRAFT && screen === SCREEN_PLAY) {
      world.state.craftingOpen = !world.state.craftingOpen;
      input.takeCraft(); // discard any stale digit press
      announce(world.state.craftingOpen ? 'Crafting — press 1-5 to craft, C to close.' : 'Playing.');
    }
    if (world.state.craftingOpen && screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        world.state.craftingOpen = false;
        input.takeCraft();
        announce('Playing.');
      } else {
        const idx = input.takeCraft();
        if (idx >= 0) {
          const ev = world.craft(idx);
          if (ev & EVENT_ITEM) sound.item();
        }
      }
    }
    if (actions & ACTION_HEAL && screen === SCREEN_PLAY) {
      const ev = world.heal();
      if (ev & EVENT_ITEM) sound.item();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY && !wasCrafting && !world.state.craftingOpen) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    // While the crafting panel is open the world waits — you craft in peace.
    if (world.state.craftingOpen) accumulator = 0;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting wolves bite unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Isle. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
