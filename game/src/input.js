// Keyboard and pointer input. Held keys give a steering direction and a held gather; one-shot
// presses (build, eat, attack, start, pause) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BUILD = 4;
export const ACTION_ATTACK = 8;
export const ACTION_EAT_BERRY = 16;
export const ACTION_EAT_MEAT = 32;
export const ACTION_MUTE = 64;
export const ACTION_TORCH = 128;
export const ACTION_CRAFT = 256;
export const ACTION_HEAL = 512;
export const ACTION_LANTERN = 1024;

const CRAFT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']);

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const GATHER = new Set(['KeyE']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let gather = false;
  let actions = 0;
  let craft = -1; // recipe index picked with 1-5 while the crafting panel is open

  window.addEventListener('keydown', (event) => {
    if (CRAFT_KEYS.has(event.code)) {
      if (!event.repeat) craft = Number(event.code.slice(5)) - 1;
      event.preventDefault();
      return;
    }
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (GATHER.has(event.code)) gather = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_ATTACK;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_BUILD;
    } else if (event.code === 'KeyQ') {
      if (!event.repeat) actions |= ACTION_EAT_BERRY;
    } else if (event.code === 'KeyF') {
      if (!event.repeat) actions |= ACTION_EAT_MEAT;
    } else if (event.code === 'KeyT') {
      if (!event.repeat) actions |= ACTION_TORCH;
    } else if (event.code === 'KeyC') {
      if (!event.repeat) actions |= ACTION_CRAFT;
    } else if (event.code === 'KeyH') {
      if (!event.repeat) actions |= ACTION_HEAL;
    } else if (event.code === 'KeyL') {
      if (!event.repeat) actions |= ACTION_LANTERN;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (GATHER.has(event.code)) gather = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = right = up = down = gather = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM | ACTION_ATTACK;
  });

  return {
    /** Normalised steering: -1..1 on each axis. */
    direction() {
      const mx = (right ? 1 : 0) - (left ? 1 : 0);
      const my = (down ? 1 : 0) - (up ? 1 : 0);
      const len = Math.hypot(mx, my);
      if (len > 1) return { mx: mx / len, my: my / len };
      return { mx, my };
    },
    gathering() {
      return gather;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Recipe index picked with 1-6 since the last call, or -1. */
    takeCraft() {
      const taken = craft;
      craft = -1;
      return taken;
    },
  };
}
