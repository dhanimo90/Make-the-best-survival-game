// Everything on screen: the island, its day/night sky, the survivor, the wolves, the campfire
// and shelter, and the HUD (health, hunger, inventory, day clock, prompts). All of it is drawn
// on one canvas so a screenshot captures the whole game, HUD included.
import { FIELD, FONT, GATHER_RANGE, GATHER_TIME, OLD_FOREST, PALETTE, RUNESTONES, SHIP, SHIP_COST, SHIP_RADIUS, SITE, WOLF } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(c1, c2, t) {
  const a = hexRgb(c1);
  const b = hexRgb(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(state) {
    const night = state.night;
    const dusk = state.dayT > 0.45 && state.dayT < 0.62 ? 1 - Math.abs(state.dayT - 0.535) / 0.085 : 0;
    let top = PALETTE.skyDay[0];
    let bottom = PALETTE.skyDay[1];
    if (dusk > 0) {
      top = mix(top, PALETTE.skyDusk[0], dusk);
      bottom = mix(bottom, PALETTE.skyDusk[1], dusk);
    }
    // Misty blue-green mornings, Valheim-style.
    const morning = state.dayT < 0.32 ? 1 - state.dayT / 0.32 : 0;
    if (morning > 0) {
      top = mix(top, PALETTE.skyMist[0], morning * 0.7);
      bottom = mix(bottom, PALETTE.skyMist[1], morning * 0.7);
    }
    top = mix(top, PALETTE.skyNight[0], night);
    bottom = mix(bottom, PALETTE.skyNight[1], night);
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun by day, moon by night, arcing across the sky.
    const arcT = state.dayT < 0.6 ? state.dayT / 0.6 : (state.dayT - 0.6) / 0.4;
    const sx = 120 + arcT * (FIELD.width - 240);
    const sy = 150 - Math.sin(arcT * Math.PI) * 90;
    if (state.night < 0.9) {
      ctx.save();
      ctx.globalAlpha = 1 - state.night;
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(sx, sy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 213, 79, 0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (state.night > 0.1) {
      ctx.save();
      ctx.globalAlpha = state.night;
      ctx.fillStyle = '#f4f7fa';
      ctx.beginPath();
      ctx.arc(FIELD.width - sx, sy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.skyNight[0];
      ctx.beginPath();
      ctx.arc(FIELD.width - sx - 8, sy - 4, 19, 0, Math.PI * 2);
      ctx.fill();
      // Stars.
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i += 1) {
        const px = (i * 173.3) % FIELD.width;
        const py = (i * 97.7) % 260;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.7 + i));
        ctx.globalAlpha = state.night * tw;
        ctx.fillRect(px, py, 2, 2);
      }
      ctx.restore();
    }
    // God-ray shafts fanning down from the sun at dawn and dusk.
    const dawn = state.dayT > 0.96 ? (1 - state.dayT) / 0.04 : state.dayT < 0.05 ? 1 - state.dayT / 0.05 : 0;
    const rayA = Math.max(dusk, dawn) * 0.12;
    if (rayA > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i += 1) {
        const a = Math.PI / 2 - 0.55 + i * 0.36 + Math.sin(state.time * 0.2 + i) * 0.03;
        ctx.fillStyle = `rgba(255, 220, 140, ${rayA})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * 520, sy + Math.sin(a) * 520);
        ctx.lineTo(sx + Math.cos(a + 0.14) * 520, sy + Math.sin(a + 0.14) * 520);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawIsland(state) {
    // Sea rim, sand beach, grass interior, pond.
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.sand;
    roundRect(18, 58, FIELD.width - 36, FIELD.height - 76, 90);
    ctx.fill();
    ctx.fillStyle = PALETTE.grass;
    roundRect(48, 88, FIELD.width - 96, FIELD.height - 136, 70);
    ctx.fill();
    // Grass shading patches.
    ctx.fillStyle = PALETTE.grassDark;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 14; i += 1) {
      const px = 120 + ((i * 211) % (FIELD.width - 240));
      const py = 150 + ((i * 137) % (FIELD.height - 280));
      ctx.beginPath();
      ctx.ellipse(px, py, 60, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Grass tufts.
    ctx.strokeStyle = '#4e8f3e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 46; i += 1) {
      const tx = 80 + ((i * 263.7) % (FIELD.width - 160));
      const ty = 120 + ((i * 167.3) % (FIELD.height - 260));
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty); ctx.lineTo(tx - 6, ty - 9);
      ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 11);
      ctx.moveTo(tx + 4, ty); ctx.lineTo(tx + 6, ty - 9);
      ctx.stroke();
    }
    // The old forest: a dark patch of ground in the north-east corner, where mushrooms grow.
    ctx.fillStyle = '#3d6b38';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(OLD_FOREST.x, OLD_FOREST.y, OLD_FOREST.rx, OLD_FOREST.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Pond.
    ctx.fillStyle = PALETTE.pond;
    ctx.beginPath();
    ctx.ellipse(1060, 560, 110, 52, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(1035, 548, 46, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Flowers and pebbles.
    for (const d of state.decor) {
      if (d.kind === 'flower') {
        ctx.fillStyle = d.c;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2e7d32';
        ctx.fillRect(d.x - 1, d.y + 3, 2, 6);
      } else {
        ctx.fillStyle = '#b0b8bf';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Campfire site: a stone ring even before the fire is built.
    ctx.strokeStyle = '#8d8d8d';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.arc(SITE.x + Math.cos(a) * 34, SITE.y + Math.sin(a) * 26, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(r, t) {
    const sway = Math.sin(t * 1.2 + r.sway) * 3;
    const s = 1 + Math.sin(r.sway) * 0.1;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(s, s);
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(-5, -6, 10, 30);
    ctx.fillStyle = PALETTE.treeLeaf;
    ctx.beginPath();
    ctx.arc(sway, -34, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeLeaf2;
    ctx.beginPath();
    ctx.arc(-14 + sway, -18, 18, 0, Math.PI * 2);
    ctx.arc(14 + sway, -18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(-8, -42, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (r.hits < r.maxHits) {
      ctx.fillStyle = '#fff3e0';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(`${r.hits}/${r.maxHits}`, r.x, r.y - 62);
    }
  }

  function drawRock(r) {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(r.x - 22, r.y + 10);
    ctx.lineTo(r.x - 12, r.y - 16);
    ctx.lineTo(r.x + 8, r.y - 20);
    ctx.lineTo(r.x + 22, r.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(r.x - 8, r.y + 10);
    ctx.lineTo(r.x - 12, r.y - 16);
    ctx.lineTo(r.x + 8, r.y - 20);
    ctx.lineTo(r.x + 12, r.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(r.x - 12, r.y - 16);
    ctx.lineTo(r.x + 8, r.y - 20);
    ctx.lineTo(r.x + 2, r.y - 8);
    ctx.closePath();
    ctx.fill();
    if (r.hits < r.maxHits) {
      ctx.fillStyle = '#fff3e0';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(`${r.hits}/${r.maxHits}`, r.x, r.y - 28);
    }
  }

  function drawBush(r) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 8, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = r.depleted ? '#7a9a6d' : PALETTE.bush;
    ctx.beginPath();
    ctx.arc(r.x - 12, r.y, 14, 0, Math.PI * 2);
    ctx.arc(r.x + 12, r.y, 14, 0, Math.PI * 2);
    ctx.arc(r.x, r.y - 10, 15, 0, Math.PI * 2);
    ctx.fill();
    if (!r.depleted) {
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < r.hits + 1; i += 1) {
        ctx.beginPath();
        ctx.arc(r.x - 12 + i * 12, r.y - 4 + (i % 2) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawMushroom(r) {
    // A little cluster of mushrooms in the dark old forest.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 8, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (r.depleted) {
      ctx.fillStyle = '#5d6b52';
      ctx.beginPath();
      ctx.arc(r.x - 8, r.y, 5, 0, Math.PI * 2);
      ctx.arc(r.x + 8, r.y + 2, 5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const caps = [[-10, 0, 9], [2, -4, 11], [12, 2, 8]];
    for (const [dx, dy, cr] of caps) {
      ctx.fillStyle = '#efebe9';
      ctx.fillRect(r.x + dx - 2, r.y + dy, 4, 8);
      ctx.fillStyle = '#b07a45';
      ctx.beginPath();
      ctx.arc(r.x + dx, r.y + dy, cr, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      ctx.beginPath(); ctx.arc(r.x + dx - 3, r.y + dy - cr * 0.4, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r.x + dx + 3, r.y + dy - cr * 0.6, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    if (r.hits < r.maxHits) {
      ctx.fillStyle = '#fff3e0';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(`${r.hits}/${r.maxHits}`, r.x, r.y - 24);
    }
  }

  function drawRunestone(rs, t) {
    // A standing stone with carved runes; its carvings glow faintly.
    const glow = 0.25 + 0.2 * Math.sin(t * 1.5 + rs.x);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(rs.x, rs.y + 30, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d838c';
    roundRect(rs.x - 16, rs.y - 34, 32, 66, 10);
    ctx.fill();
    ctx.fillStyle = '#9aa0a6';
    roundRect(rs.x - 16, rs.y - 34, 32, 22, 10);
    ctx.fill();
    // Carved runes.
    ctx.strokeStyle = `rgba(230, 240, 255, ${0.55 + glow * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rs.x - 6, rs.y - 22); ctx.lineTo(rs.x - 6, rs.y + 8);
    ctx.moveTo(rs.x - 6, rs.y - 18); ctx.lineTo(rs.x + 2, rs.y - 10);
    ctx.moveTo(rs.x - 6, rs.y - 10); ctx.lineTo(rs.x + 2, rs.y - 2);
    ctx.moveTo(rs.x + 8, rs.y - 20); ctx.lineTo(rs.x + 8, rs.y + 10);
    ctx.moveTo(rs.x + 8, rs.y - 12); ctx.lineTo(rs.x + 14, rs.y - 18);
    ctx.stroke();
  }

  function drawRaven(state) {
    // Huginn circles high overhead, always watching.
    const t = state.time;
    const x = 640 + Math.cos(t * 0.12) * 400;
    const y = 105 + Math.sin(t * 0.084) * 42;
    const flap = Math.sin(t * 9);
    const dir = -Math.sin(t * 0.12) > 0 ? 1 : -1; // heading along the circle
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    // Far wing (lighter), body, near wing (dark) — both flap.
    ctx.fillStyle = '#2c3038';
    ctx.save();
    ctx.rotate(0.35 + flap * 0.35);
    ctx.beginPath(); ctx.ellipse(-6, -3, 12, 4.5, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#1a1d24';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.rotate(-0.35 - flap * 0.35);
    ctx.beginPath(); ctx.ellipse(-6, -3, 12, 4.5, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Head, beak, tail, eye.
    ctx.beginPath(); ctx.arc(10, -3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(20, -2); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-20, -3); ctx.lineTo(-19, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(11, -4, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTroll(w, t) {
    // Valheim's big brute: grey-blue, horned brow, a club, glowing eyes.
    const bob = Math.sin(t * 4 + w.phase) * 3;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    // Club in the right hand.
    ctx.save();
    ctx.rotate(0.5 + Math.sin(t * 2 + w.phase) * 0.1);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(28, -52, 9, 46);
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.arc(32, -54, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Legs.
    ctx.strokeStyle = '#5a6b7a';
    ctx.lineWidth = 10;
    for (const lx of [-14, 14]) {
      ctx.beginPath();
      ctx.moveTo(lx, 18);
      ctx.lineTo(lx + Math.sin(t * 4 + w.phase + lx) * 5, 34);
      ctx.stroke();
    }
    // Big grey-blue body and belly.
    ctx.fillStyle = '#7b8ea0';
    ctx.beginPath();
    ctx.ellipse(0, -6, 30, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#93a7b8';
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arms.
    ctx.strokeStyle = '#7b8ea0';
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-24, -18); ctx.lineTo(-36, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -18); ctx.lineTo(34, -8); ctx.stroke();
    // Head, horned brow, glowing eyes, tusks.
    ctx.fillStyle = '#7b8ea0';
    ctx.beginPath(); ctx.arc(0, -44, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a6b7a';
    ctx.beginPath(); ctx.moveTo(-12, -52); ctx.lineTo(-16, -62); ctx.lineTo(-8, -54); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -52); ctx.lineTo(16, -62); ctx.lineTo(8, -54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(-6, -46, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -46, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath(); ctx.moveTo(-8, -36); ctx.lineTo(-6, -30); ctx.lineTo(-4, -36); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -36); ctx.lineTo(6, -30); ctx.lineTo(4, -36); ctx.closePath(); ctx.fill();
    // HP bar.
    if (w.hp < w.maxHp) {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(-20, -72, 40 * (w.hp / w.maxHp), 5);
    }
    ctx.restore();
  }

  function drawCampfire(state) {
    if (!state.campfire.built) return;
    const night = state.night;
    const t = state.time;
    // Smoke, as before.
    for (let i = 0; i < 3; i += 1) {
      const age = (t * 0.35 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - age) * 0.28;
      ctx.fillStyle = '#b0bec5';
      ctx.beginPath();
      ctx.arc(SITE.x + Math.sin(age * 5 + i * 2) * 8, SITE.y - 30 - age * 46, 5 + age * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Slow wind: the flames lean with it.
    const wind = Math.sin(t * 0.5) * 0.14 + Math.sin(t * 1.3) * 0.05;
    const lean = wind * 26;
    // Each flame layer flickers on its own rhythm — the "3D" life of the fire.
    const fOuter = 1 + Math.sin(t * 7.1) * 0.10 + Math.sin(t * 13.7) * 0.06;
    const fMid = 1 + Math.sin(t * 9.3 + 1.7) * 0.12 + Math.sin(t * 19.1) * 0.07;
    const fCore = 1 + Math.sin(t * 11.7 + 3.1) * 0.15 + Math.sin(t * 23.9) * 0.08;
    // Pulsing pool of light on the ground around the fire — a soft radial
    // gradient only. (A solid ellipse fill here used to read as a flat
    // yellow oval with a hard edge once the night darkness landed on it.)
    const poolR = 150 + Math.sin(t * 5.3) * 10 + Math.sin(t * 11.1) * 5;
    const poolA = night > 0.05 ? 0.30 - 0.12 * night : 0.10;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(SITE.x, SITE.y, 8, SITE.x, SITE.y, poolR);
    g.addColorStop(0, `rgba(255, 190, 80, ${poolA})`);
    g.addColorStop(0.3, `rgba(255, 168, 60, ${poolA * 0.6})`);
    g.addColorStop(0.6, `rgba(255, 150, 50, ${poolA * 0.25})`);
    g.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(SITE.x - poolR, SITE.y - poolR, poolR * 2, poolR * 2);
    ctx.restore();
    // Light rays: slowly rotating translucent cones rising from the fire (night only).
    if (night > 0.1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i += 1) {
        const a0 = (i / 6) * Math.PI * 2 + t * 0.06 + Math.sin(t * 0.8 + i) * 0.08;
        const spread = 0.16 + 0.05 * Math.sin(t * 2.2 + i * 2.4);
        const rayLen = 150 + 26 * Math.sin(t * 1.7 + i * 1.9);
        const grad = ctx.createRadialGradient(SITE.x, SITE.y, 10, SITE.x, SITE.y, rayLen);
        grad.addColorStop(0, `rgba(255, 180, 70, ${0.05 * night})`);
        grad.addColorStop(1, 'rgba(255, 180, 70, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(SITE.x, SITE.y);
        ctx.arc(SITE.x, SITE.y, rayLen, a0 - spread, a0 + spread);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    // Logs.
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(SITE.x - 18, SITE.y + 2, 36, 6);
    ctx.fillRect(SITE.x - 14, SITE.y - 2, 28, 5);
    // Flame, outer → mid → core, leaning with the wind.
    ctx.fillStyle = PALETTE.fireOuter;
    ctx.beginPath();
    ctx.moveTo(SITE.x - 14, SITE.y + 6);
    ctx.quadraticCurveTo(SITE.x - 18 * fOuter + lean * 0.4, SITE.y - 26 * fOuter, SITE.x + lean, SITE.y - 34 * fOuter);
    ctx.quadraticCurveTo(SITE.x + 18 * fOuter + lean * 0.4, SITE.y - 26 * fOuter, SITE.x + 14, SITE.y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.moveTo(SITE.x - 9, SITE.y + 6);
    ctx.quadraticCurveTo(SITE.x - 10 * fMid + lean * 0.7, SITE.y - 16 * fMid, SITE.x + lean, SITE.y - 22 * fMid);
    ctx.quadraticCurveTo(SITE.x + 10 * fMid + lean * 0.7, SITE.y - 16 * fMid, SITE.x + 9, SITE.y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.arc(SITE.x + lean * 0.5, SITE.y - 2, 6 * fCore, 0, Math.PI * 2);
    ctx.fill();
    // Bright heart of the flame.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35 + 0.10 * Math.sin(t * 12);
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(SITE.x + lean * 0.5, SITE.y - 4, 9 * fCore, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShelter(state) {
    if (!state.shelter.built) return;
    const x = SITE.x + 105;
    const y = SITE.y + 30;
    ctx.fillStyle = PALETTE.shelterRoof;
    ctx.beginPath();
    ctx.moveTo(x - 46, y + 22);
    ctx.lineTo(x, y - 34);
    ctx.lineTo(x + 46, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shelter;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 22);
    ctx.lineTo(x, y - 18);
    ctx.lineTo(x + 34, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 22);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x + 12, y + 22);
    ctx.closePath();
    ctx.fill();
  }

  function drawShip(state) {
    // The longship on the beach, growing as materials go into it.
    const ship = state.longship;
    const x = SHIP.x;
    const y = SHIP.y;
    const prog = (ship.wood / SHIP_COST.wood + ship.stone / SHIP_COST.stone + ship.cooked / SHIP_COST.cooked) / 3;
    ctx.save();
    ctx.translate(x, y);
    // Shadow on the sand.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 92, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Keel logs, always there.
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(-72, 2, 144, 8);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-72, 8, 144, 4);
    // Hull planks rise from the keel, with the curved prow and stern — the ship's
    // frame is visible from the start, so the beach already reads as a shipyard.
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(-72, 2);
    ctx.lineTo(-58, -16);
    ctx.lineTo(58, -16);
    ctx.lineTo(72, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-66, -6); ctx.lineTo(66, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-62, -12); ctx.lineTo(62, -12); ctx.stroke();
    // Curved prow (dragon head) and stern.
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.moveTo(-72, 2);
    ctx.quadraticCurveTo(-92, -10, -84, -30);
    ctx.quadraticCurveTo(-72, -18, -66, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(72, 2);
    ctx.quadraticCurveTo(90, -8, 82, -24);
    ctx.quadraticCurveTo(70, -14, 64, -6);
    ctx.closePath();
    ctx.fill();
    if (prog >= 0.4) {
      // Mast.
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(-3, -78, 6, 64);
      // Shield row along the hull.
      for (let i = 0; i < 5; i += 1) {
        const sx = -48 + i * 24;
        ctx.fillStyle = ['#b71c1c', '#f9a825', '#1e88e5', '#43a047', '#e53935'][i];
        ctx.beginPath(); ctx.arc(sx, -8, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b0bec5';
        ctx.beginPath(); ctx.arc(sx, -8, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (prog >= 0.66 && !ship.built) {
      // Furled sail, rolled and waiting.
      ctx.fillStyle = '#d7ccc8';
      ctx.beginPath();
      ctx.ellipse(0, -66, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ship.built) {
      // Full red-and-white striped sail, catching the wind.
      const billow = Math.sin(state.time * 1.2) * 4;
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#b71c1c' : '#fafafa';
        ctx.fillRect(-48 + i * 16, -74, 16, 56);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(billow, -46, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(-3, -78, 6, 64);
    }
    ctx.restore();
    // Progress label when the player is close.
    const p = state.player;
    if (Math.hypot(p.x - x, p.y - y) < 220) {
      ctx.save();
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      const label = ship.built
        ? '⛵ Longship ready — sail home!'
        : `⛵ Longship ${ship.wood}/${SHIP_COST.wood} 🪵  ${ship.stone}/${SHIP_COST.stone} 🪨  ${ship.cooked}/${SHIP_COST.cooked} 🍗`;
      const w = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(12, 18, 32, 0.8)';
      roundRect(x - w / 2, y - 108, w, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.fillText(label, x, y - 90);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  function drawWolf(w, t) {
    const bob = Math.sin(t * 10 + w.phase) * 2;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    const s = w.alpha ? 1.18 : 1;
    ctx.scale(s, s);
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(24, -6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, -15);
    ctx.lineTo(22, -26);
    ctx.lineTo(27, -15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, -15);
    ctx.lineTo(33, -25);
    ctx.lineTo(36, -13);
    ctx.closePath();
    ctx.fill();
    // Tail.
    ctx.strokeStyle = PALETTE.wolfDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.quadraticCurveTo(-34, -10, -30, 4);
    ctx.stroke();
    // Legs.
    ctx.strokeStyle = PALETTE.wolfDark;
    ctx.lineWidth = 4;
    for (const lx of [-14, -4, 8, 16]) {
      ctx.beginPath();
      ctx.moveTo(lx, 8);
      ctx.lineTo(lx + Math.sin(t * 10 + w.phase + lx) * 4, 16);
      ctx.stroke();
    }
    // Eyes glow at night.
    ctx.fillStyle = w.alpha ? '#ff1744' : '#ff5252';
    ctx.beginPath();
    ctx.arc(28, -8, w.alpha ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    // HP pips.
    if (w.hp < w.maxHp) {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(14, -34, 10 * w.hp, 4);
    }
    ctx.restore();
  }

  function drawSkeleton(w, t) {
    // A rattling skeleton: white bones, glowing blue eyes, quick on its feet.
    const bob = Math.sin(t * 12 + w.phase) * 2;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    // Legs.
    ctx.strokeStyle = '#eceff1';
    ctx.lineWidth = 3;
    for (const lx of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(lx, 6);
      ctx.lineTo(lx + Math.sin(t * 12 + w.phase + lx) * 4, 14);
      ctx.stroke();
    }
    // Ribcage.
    ctx.strokeStyle = '#f5f5f5';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-9, -8 + i * 5);
      ctx.lineTo(9, -8 + i * 5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 6);
    ctx.stroke();
    // Arms.
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(-16, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(16, 0);
    ctx.stroke();
    // Skull.
    ctx.fillStyle = '#fafafa';
    ctx.beginPath();
    ctx.arc(0, -18, 8, 0, Math.PI * 2);
    ctx.fill();
    // Glowing blue eyes.
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath(); ctx.arc(-3, -19, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -19, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBoss(w, t) {
    // The Draugr King: a huge crowned corpse-lord with a rusted greatsword.
    const bob = Math.sin(t * 3 + w.phase) * 2;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    // Greatsword planted in the left hand.
    ctx.save();
    ctx.rotate(-0.4 + Math.sin(t * 2 + w.phase) * 0.06);
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(-38, -58, 7, 52);
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath();
    ctx.moveTo(-38, -58); ctx.lineTo(-34.5, -84); ctx.lineTo(-31, -58);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Legs.
    ctx.strokeStyle = '#37474f';
    ctx.lineWidth = 12;
    for (const lx of [-16, 16]) {
      ctx.beginPath();
      ctx.moveTo(lx, 20);
      ctx.lineTo(lx + Math.sin(t * 3 + w.phase + lx) * 4, 38);
      ctx.stroke();
    }
    // Massive rotten body.
    ctx.fillStyle = '#546e7a';
    ctx.beginPath();
    ctx.ellipse(0, -8, 34, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#455a64';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arms.
    ctx.strokeStyle = '#546e7a';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-28, -20); ctx.lineTo(-42, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, -20); ctx.lineTo(40, -12); ctx.stroke();
    // Crowned head, glowing violet eyes.
    ctx.fillStyle = '#546e7a';
    ctx.beginPath(); ctx.arc(0, -50, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 10 - 4, -62);
      ctx.lineTo(i * 10, -74);
      ctx.lineTo(i * 10 + 4, -62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#b39ddb';
    ctx.beginPath(); ctx.arc(-7, -52, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -52, 3.5, 0, Math.PI * 2); ctx.fill();
    // HP bar.
    if (w.hp < w.maxHp) {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(-24, -82, 48 * (w.hp / w.maxHp), 5);
    }
    ctx.restore();
  }

  function drawPlayer(state) {
    const p = state.player;
    const blink = p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (blink) ctx.globalAlpha = 0.4;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Feet when walking.
    if (p.moving) {
      const lp = Math.sin(p.walkPhase) * 4;
      ctx.fillStyle = '#4e342e';
      ctx.beginPath(); ctx.ellipse(-5 + lp * 0.4, 16, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5 - lp * 0.4, 16, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Wooden shield strapped on the back (opposite the facing side).
    if (state.items.shield) {
      const bx = -Math.cos(p.face) * 12;
      const by = -Math.sin(p.face) * 12 + 2;
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a1887f';
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b0bec5';
      ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    // Body.
    ctx.fillStyle = PALETTE.playerShirt;
    roundRect(-11, -6, 22, 22, 8);
    ctx.fill();
    // Fur cape on the shoulders.
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath(); ctx.ellipse(-8, -4, 8, 5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -4, 8, 5, 0.4, 0, Math.PI * 2); ctx.fill();
    // Head.
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(0, -16, 11, 0, Math.PI * 2);
    ctx.fill();
    // Viking helmet: steel dome with two horns.
    ctx.fillStyle = '#8d9aa5';
    ctx.beginPath();
    ctx.arc(0, -19, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7d8b96';
    ctx.fillRect(-14, -20, 28, 4);
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.moveTo(-11, -24);
    ctx.quadraticCurveTo(-22, -34, -20, -42);
    ctx.quadraticCurveTo(-14, -34, -8, -26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -24);
    ctx.quadraticCurveTo(22, -34, 20, -42);
    ctx.quadraticCurveTo(14, -34, 8, -26);
    ctx.closePath();
    ctx.fill();
    // Weapon: a spear once crafted, else the axe. Level 3 spears burn ember-orange.
    const spear = state.items.spear;
    const spearLv = state.items.spearLevel || 0;
    const spearTip = spearLv >= 3 ? '#ff8f00' : '#b0bec5';
    if (p.swing > 0) {
      ctx.save();
      ctx.rotate(p.face);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, spear ? 52 : 40, -0.9, 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e3f2fd';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, spear ? 46 : 34, -0.9, 0.9);
      ctx.stroke();
      if (spear) {
        ctx.fillStyle = '#8d6e63';
        ctx.fillRect(0, -2, 44, 4);
        if (spearLv >= 3) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = '#ff8f00';
          ctx.beginPath(); ctx.arc(49, 0, 10, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = spearTip;
        ctx.beginPath();
        ctx.moveTo(44, -5); ctx.lineTo(54, 0); ctx.lineTo(44, 5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#8d6e63';
        ctx.fillRect(26, -3, 16, 5);
      }
      ctx.restore();
    } else if (spear) {
      // Spear resting on the shoulder.
      ctx.save();
      ctx.rotate(p.face + 0.55);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(-4, -2, 44, 4);
      ctx.fillStyle = spearTip;
      ctx.beginPath();
      ctx.moveTo(40, -5); ctx.lineTo(50, 0); ctx.lineTo(40, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Axe resting on the shoulder.
      ctx.save();
      ctx.rotate(p.face + 0.6);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(10, -3, 16, 4);
      ctx.fillStyle = '#b0bec5';
      ctx.fillRect(24, -8, 5, 12);
      ctx.restore();
    }
    // Torch flame in hand when lit — layered, flickering, leaning with the wind.
    if (state.torch.lit) {
      const hx = Math.cos(p.face) * 20;
      const hy = Math.sin(p.face) * 20 - 4;
      const tf = 1 + Math.sin(state.time * 10.3) * 0.14 + Math.sin(state.time * 17.7) * 0.08;
      const tLean = Math.sin(state.time * 0.9) * 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#ff9800';
      ctx.beginPath(); ctx.arc(hx, hy, 12 * tf, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.fireOuter;
      ctx.beginPath();
      ctx.moveTo(hx - 5, hy + 4);
      ctx.quadraticCurveTo(hx - 6 * tf + tLean, hy - 8 * tf, hx + tLean, hy - 13 * tf);
      ctx.quadraticCurveTo(hx + 6 * tf + tLean, hy - 8 * tf, hx + 5, hy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(hx + tLean * 0.5, hy - 2, 4.5 * tf, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Gather progress ring.
    if (state.gatherTarget) {
      const frac = state.gatherProgress / GATHER_TIME;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 34, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = PALETTE.barBack;
    roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = color;
    if (frac > 0) {
      roundRect(x + 2, y + 2, Math.max(6, (w - 4) * frac), h - 4, (h - 4) / 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + h / 2 + 5);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 8, y + h / 2 + 5);
    ctx.textAlign = 'left';
  }

  function drawHud(state, best) {
    const p = state.player;
    // Top-left vitals.
    ctx.fillStyle = PALETTE.panel;
    roundRect(14, 12, 260, 76, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    bar(24, 22, 240, 22, p.hp / 100, PALETTE.hp, '♥ HEALTH', `${Math.ceil(p.hp)}`);
    bar(24, 52, 240, 22, p.hunger / 100, PALETTE.hunger, '🍗 HUNGER', `${Math.ceil(p.hunger)}`);
    // Quest tracker — what to do next.
    const fire = state.campfire.built;
    const shelter = state.shelter.built;
    const ship = state.longship;
    const steps = [
      { text: 'Gather 3 wood + 2 stone', done: fire || (state.inv.wood >= 3 && state.inv.stone >= 2) },
      { text: 'Build a campfire — press B', done: fire },
      { text: 'Build a shelter — press B', done: shelter },
      { text: ship.built ? 'Longship built — sail home!' : `Longship ${ship.wood}/${SHIP_COST.wood} wood • ${ship.stone}/${SHIP_COST.stone} stone • ${ship.cooked}/${SHIP_COST.cooked} cooked`, done: ship.built },
      { text: `Survive night ${state.day} — see the dawn`, done: false },
    ];
    ctx.fillStyle = PALETTE.panel;
    roundRect(14, 96, 260, 54 + (steps.length - 1) * 20, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('🎯 GOAL — SURVIVE THE NIGHT', 26, 116);
    let firstTodo = true;
    steps.forEach((s, i) => {
      const y = 138 + i * 20;
      if (s.done) {
        ctx.fillStyle = '#81c784';
        ctx.fillText('✓  ' + s.text, 26, y);
      } else if (firstTodo) {
        firstTodo = false;
        ctx.fillStyle = '#ffe082';
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillText('➤  ' + s.text, 26, y);
        ctx.font = '13px ' + FONT;
      } else {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '13px ' + FONT;
        ctx.fillText('○  ' + s.text, 26, y);
      }
    });
    // Top-centre day clock.
    const dayLabel = `DAY ${state.day}`;
    const clockW = 220;
    const cx = FIELD.width / 2 - clockW / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(cx, 12, clockW, 52, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(`${state.night > 0.5 ? '🌙' : '☀️'} ${dayLabel}`, FIELD.width / 2, 33);
    // Day progress: gold for day, indigo for night.
    ctx.fillStyle = PALETTE.barBack;
    roundRect(cx + 16, 44, clockW - 32, 8, 4);
    ctx.fill();
    ctx.fillStyle = state.night > 0.5 ? '#7e8cff' : '#ffd54f';
    roundRect(cx + 16, 44, (clockW - 32) * state.dayT, 8, 4);
    ctx.fill();
    ctx.textAlign = 'left';
    // Boss HP bar, under the day clock.
    const boss = state.wolves.find((w) => w.boss);
    if (boss) {
      const bw = 420;
      const bx = FIELD.width / 2 - bw / 2;
      ctx.fillStyle = PALETTE.panel;
      roundRect(bx, 72, bw, 38, 12);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.stroke();
      ctx.fillStyle = '#b39ddb';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('👑 DRAUGR KING', FIELD.width / 2, 87);
      ctx.fillStyle = PALETTE.barBack;
      roundRect(bx + 14, 94, bw - 28, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#7e57c2';
      roundRect(bx + 14, 94, (bw - 28) * (boss.hp / boss.maxHp), 8, 4);
      ctx.fill();
      ctx.textAlign = 'left';
    }
    // Top-right score.
    ctx.fillStyle = PALETTE.panel;
    roundRect(FIELD.width - 234, 12, 220, 68, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${state.score}`, FIELD.width - 28, 33);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width - 28, 52);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText(`NIGHTS ${state.daysSurvived}`, FIELD.width - 28, 66);
    ctx.textAlign = 'left';
    // Bottom-left inventory: resources (raw + cooked meat, mushrooms), then crafted gear (lit when owned).
    const inv = state.inv;
    const resText = `🪵 ${inv.wood}   🪨 ${inv.stone}   🫐 ${inv.berries}   🍄 ${inv.mushrooms}   🍖 ${inv.meat}   🍗 ${inv.cooked}`;
    ctx.font = 'bold 16px ' + FONT;
    const resW = ctx.measureText(resText).width;
    const spearLabel = '🗡 Spear' + (state.items.spearLevel === 2 ? ' II' : state.items.spearLevel === 3 ? ' III' : '');
    const gear = [
      { label: '🔥 Torch', on: state.torch.lit },
      { label: spearLabel, on: state.items.spear },
      { label: '🛡 Shield', on: state.items.shield },
    ];
    const gearW = gear.reduce((w, g) => w + ctx.measureText(`   ${g.label}`).width, 0);
    ctx.fillStyle = PALETTE.panel;
    roundRect(14, FIELD.height - 64, 28 + resW + gearW + 14, 50, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(resText, 28, FIELD.height - 32);
    let gx = 28 + resW;
    for (const g of gear) {
      ctx.fillStyle = g.on ? '#ffe082' : PALETTE.muted;
      ctx.fillText(`   ${g.label}`, gx, FIELD.height - 32);
      gx += ctx.measureText(`   ${g.label}`).width;
    }
    // Bottom-centre prompt.
    const prompt = currentPrompt(state);
    if (prompt) {
      ctx.font = 'bold 15px ' + FONT;
      const w = ctx.measureText(prompt).width + 28;
      ctx.fillStyle = PALETTE.panel;
      roundRect(FIELD.width / 2 - w / 2, FIELD.height - 58, w, 38, 19);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.stroke();
      ctx.fillStyle = '#ffe082';
      ctx.textAlign = 'center';
      ctx.fillText(prompt, FIELD.width / 2, FIELD.height - 33);
      ctx.textAlign = 'left';
    }
    // Toast message.
    if (state.messageT > 0 && state.message) {
      ctx.font = 'bold 16px ' + FONT;
      const w = ctx.measureText(state.message).width + 32;
      ctx.fillStyle = 'rgba(12, 18, 32, 0.85)';
      roundRect(FIELD.width / 2 - w / 2, 84, w, 36, 18);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 108);
      ctx.textAlign = 'left';
    }
    // Opening objective banner on day 1.
    if (state.bannerT > 0 && state.day === 1) {
      const banner = '🎯 GOAL: Build a campfire before nightfall — gather wood & stone!';
      ctx.font = 'bold 16px ' + FONT;
      const bw = ctx.measureText(banner).width + 32;
      ctx.fillStyle = 'rgba(12, 18, 32, 0.85)';
      roundRect(FIELD.width / 2 - bw / 2, 128, bw, 36, 18);
      ctx.fill();
      ctx.strokeStyle = '#ffd54f';
      ctx.stroke();
      ctx.fillStyle = '#ffe082';
      ctx.textAlign = 'center';
      ctx.fillText(banner, FIELD.width / 2, 152);
      ctx.textAlign = 'left';
    }
    // Big day banner (dawn) / night warning, centred, fading.
    if (state.banner.t > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.banner.t);
      ctx.font = 'bold 30px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(8, 12, 26, 0.85)';
      ctx.fillText(state.banner.text, FIELD.width / 2 + 2, 222);
      ctx.fillStyle = '#ffe082';
      ctx.fillText(state.banner.text, FIELD.width / 2, 220);
      ctx.restore();
      ctx.textAlign = 'left';
    }
    // Night danger banner.
    if (state.night > 0.5 && state.wolves.length > 0) {
      const bossN = state.wolves.filter((w) => w.boss).length;
      const trolls = state.wolves.filter((w) => w.troll).length;
      const skels = state.wolves.filter((w) => w.skeleton).length;
      const wolves = state.wolves.length - trolls - skels - bossN;
      const parts = [];
      if (wolves > 0) parts.push(`🐺 ${wolves} WOLF${wolves === 1 ? '' : 'ES'}`);
      if (skels > 0) parts.push(`💀 ${skels} SKELETON${skels === 1 ? '' : 'S'}`);
      if (trolls > 0) parts.push('👹 TROLL!');
      if (bossN > 0) parts.push('👑 DRAUGR KING!');
      ctx.fillStyle = '#ff5252';
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(`${parts.join('  •  ')} — SPACE TO ATTACK`, FIELD.width - 16, 92);
      ctx.textAlign = 'left';
    }
  }

  function currentPrompt(state) {
    const p = state.player;
    const dSite = Math.hypot(p.x - SITE.x, p.y - SITE.y);
    if (dSite < 110) {
      if (!state.campfire.built) return state.inv.wood >= 3 && state.inv.stone >= 2
        ? 'Press B — build campfire (3 wood, 2 stone)'
        : 'Campfire site — need 3 wood + 2 stone (hold E at trees & rocks)';
      if (!state.shelter.built) return state.inv.wood >= 5 && state.inv.stone >= 3
        ? 'Press B — build shelter (5 wood, 3 stone)'
        : 'Campfire lit — shelter needs 5 wood + 3 stone';
      return 'Home sweet home — rest here to heal';
    }
    // The longship on the beach.
    const dShip = Math.hypot(p.x - SHIP.x, p.y - SHIP.y);
    if (dShip < SHIP_RADIUS + 30) {
      if (state.longship.built) return 'The longship is ready — sail home, viking!';
      if (state.inv.wood > 0 || state.inv.stone > 0 || state.inv.cooked > 0) return 'Building the longship — your materials go straight into the hull';
      return `The longship needs ${SHIP_COST.wood - state.longship.wood} wood, ${SHIP_COST.stone - state.longship.stone} stone, ${SHIP_COST.cooked - state.longship.cooked} cooked meat`;
    }
    if (state.gatherTarget) {
      const kind = state.gatherTarget.kind;
      return kind === 'tree' ? 'Chopping… hold E' : kind === 'rock' ? 'Mining… hold E' : 'Picking berries… hold E';
    }
    // A runestone close by speaks its lore.
    for (const rs of RUNESTONES) {
      if (Math.hypot(p.x - rs.x, p.y - rs.y) < 90) return rs.lore;
    }
    // Nearest resource hint.
    let best = null;
    let bestD = Infinity;
    for (const r of state.resources) {
      if (r.depleted) continue;
      const d = Math.hypot(p.x - r.x, p.y - r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    if (best && bestD < 130) {
      return best.kind === 'tree' ? 'Hold E — chop this tree' : best.kind === 'rock' ? 'Hold E — mine this rock' : best.kind === 'mushroom' ? 'Hold E — pick mushrooms' : 'Hold E — pick berries';
    }
    if (state.night > 0.25 && !state.campfire.built && !state.torch.lit && state.inv.wood >= 2) return 'Press T — light a torch (2 wood)';
    if (state.torch.lit && state.night > 0.5 && !state.campfire.built) return 'Torch lit — wolves keep their distance. Build a fire when you can.';
    if (state.night > 0.5 && !state.campfire.built) return 'Night is here and you have no fire — gather fast!';
    if (p.hunger < 45 && (state.inv.berries > 0 || state.inv.meat > 0)) return 'Hungry! Press Q to eat berries, F to eat meat';
    return 'WASD / arrows to move — E gather — B build — Q eat — SPACE attack';
  }

  function drawWorld(state) {
    drawSky(state);
    drawIsland(state);
    // Entities sorted by y so nearer things draw over farther ones.
    const items = [];
    for (const r of state.resources) items.push({ y: r.y, draw: () => (r.kind === 'tree' ? drawTree(r, state.time) : r.kind === 'rock' ? drawRock(r) : r.kind === 'mushroom' ? drawMushroom(r) : drawBush(r)) });
    for (const rs of RUNESTONES) items.push({ y: rs.y, draw: () => drawRunestone(rs, state.time) });
    items.push({ y: SITE.y, draw: () => { drawShelter(state); drawCampfire(state); } });
    items.push({ y: SHIP.y, draw: () => drawShip(state) });
    for (const w of state.wolves) items.push({ y: w.y, draw: () => (w.boss ? drawBoss(w, state.time) : w.troll ? drawTroll(w, state.time) : w.skeleton ? drawSkeleton(w, state.time) : drawWolf(w, state.time)) });
    items.push({ y: state.player.y, draw: () => drawPlayer(state) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    // Huginn circles overhead.
    drawRaven(state);
    // Drifting mist banks, thickest at dawn and dusk — Valheim fog.
    const dawnF = state.dayT > 0.96 ? (1 - state.dayT) / 0.04 : state.dayT < 0.05 ? 1 - state.dayT / 0.05 : 0;
    const duskF = state.dayT > 0.45 && state.dayT < 0.62 ? 1 - Math.abs(state.dayT - 0.535) / 0.085 : 0;
    const mistA = 0.07 + 0.13 * Math.max(dawnF, duskF) + 0.02 * state.night;
    ctx.save();
    for (let i = 0; i < 5; i += 1) {
      const mx = ((i * 397 + state.time * 11) % 1500) - 110;
      const my = 150 + i * 95 + Math.sin(state.time * 0.3 + i * 2.2) * 8;
      ctx.globalAlpha = mistA * (0.7 + 0.3 * Math.sin(state.time * 0.5 + i * 1.7));
      ctx.fillStyle = '#dfe9ec';
      ctx.beginPath();
      ctx.ellipse(mx, my, 190, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(mx + 90, my + 10, 130, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Fireflies drift at night.
    if (state.night > 0.1) {
      for (let i = 0; i < 12; i += 1) {
        const fx = ((i * 197.3) % (FIELD.width - 120)) + 60 + Math.sin(state.time * 0.7 + i * 2.1) * 14;
        const fy = 120 + ((i * 131.7) % 320) + Math.cos(state.time * 0.5 + i) * 10;
        ctx.save();
        ctx.globalAlpha = state.night * (0.6 + 0.4 * Math.abs(Math.sin(state.time * 1.3 + i)));
        ctx.fillStyle = '#cfff9e';
        ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = state.night * 0.3;
        ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    // Floating "+1 Wood" texts and impact particles; embers glow.
    for (const pt of state.particles) {
      ctx.save();
      const a = Math.max(0, 1 - pt.t / pt.life);
      if (pt.kind === 'ember') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.35;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
      ctx.fillStyle = '#fff3e0';
      ctx.fillText(f.text, f.x, f.y - f.t * 30);
    }
    ctx.restore();
    ctx.textAlign = 'left';
    // Gather-range hint: pulse a gold ring on the nearest resource when close but not yet gathering.
    if (!state.gatherTarget) {
      let best = null;
      let bestD = Infinity;
      for (const r of state.resources) {
        if (r.depleted) continue;
        const d = Math.hypot(state.player.x - r.x, state.player.y - r.y);
        if (d < bestD) { bestD = d; best = r; }
      }
      if (best && bestD <= GATHER_RANGE + 26) {
        ctx.save();
        ctx.strokeStyle = '#ffd54f';
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(state.time * 4);
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(best.x, best.y, 32, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffe082';
        ctx.font = 'bold 14px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('HOLD E', best.x, best.y - 44);
        ctx.restore();
        ctx.textAlign = 'left';
      }
    }
    // Night darkness, with warm light spilling from the fire and torch.
    // The darkness is RADIAL, not uniform: weak at the light, so the grass,
    // the fire and the player stay crisp and warmly lit where they stand,
    // and strong toward the edges, so the world falls to near-black.
    // (A uniform overlay crushed everything to black and the additive pool
    // could only paint flat amber fog on top of it — that was the "tidak
    // sama" the last shot got.)
    if (state.night > 0.02) {
      const lx = state.campfire.built ? SITE.x : state.torch.lit ? state.player.x : FIELD.width / 2;
      const ly = state.campfire.built ? SITE.y : state.torch.lit ? state.player.y : FIELD.height / 2;
      const dark = ctx.createRadialGradient(lx, ly, 60, lx, ly, 640);
      dark.addColorStop(0, `rgba(3, 10, 7, ${0.30 * state.night})`);
      dark.addColorStop(0.35, `rgba(3, 10, 7, ${0.62 * state.night})`);
      dark.addColorStop(0.7, `rgba(3, 10, 7, ${0.82 * state.night})`);
      dark.addColorStop(1, `rgba(3, 10, 7, ${0.92 * state.night})`);
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // One additive pass: the fire's warm pool, the torch's smaller pool, and
      // the faint glow of enemies' eyes in the dark.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (state.campfire.built) {
        const pulse = 1 + Math.sin(state.time * 5.3) * 0.06 + Math.sin(state.time * 11.1) * 0.03;
        const poolR = 380 * pulse;
        const g = ctx.createRadialGradient(SITE.x, SITE.y, 20, SITE.x, SITE.y, poolR);
        // Warm amber, smooth Gaussian-like falloff, no plateau, no edge.
        // Kept modest: the radial darkness above does the shaping now.
        g.addColorStop(0, `rgba(255, 176, 64, ${0.26 * state.night})`);
        g.addColorStop(0.25, `rgba(255, 164, 52, ${0.22 * state.night})`);
        g.addColorStop(0.5, `rgba(255, 148, 44, ${0.14 * state.night})`);
        g.addColorStop(0.75, `rgba(255, 128, 36, ${0.06 * state.night})`);
        g.addColorStop(0.9, `rgba(255, 118, 32, ${0.02 * state.night})`);
        g.addColorStop(1, 'rgba(255, 118, 32, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(SITE.x - poolR, SITE.y - poolR, poolR * 2, poolR * 2);
      }
      if (state.torch.lit) {
        const p = state.player;
        const tp = 1 + Math.sin(state.time * 9.7) * 0.07;
        const torchR = 210 * tp;
        const g2 = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, torchR);
        g2.addColorStop(0, `rgba(255, 178, 66, ${0.26 * state.night})`);
        g2.addColorStop(0.3, `rgba(255, 160, 52, ${0.14 * state.night})`);
        g2.addColorStop(0.6, `rgba(255, 142, 44, ${0.05 * state.night})`);
        g2.addColorStop(1, 'rgba(255, 142, 44, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(p.x - torchR, p.y - torchR, torchR * 2, torchR * 2);
      }
      // Enemy eyes glow faintly through the dark so the threat still reads.
      for (const w of state.wolves) {
        const eyeRgb = w.boss ? '179, 136, 255' : w.skeleton ? '130, 177, 255' : w.alpha ? '255, 23, 68' : '255, 82, 82';
        const er = w.boss ? 16 : 10;
        const eg = ctx.createRadialGradient(w.x + 24, w.y - 8, 0, w.x + 24, w.y - 8, er);
        eg.addColorStop(0, `rgba(${eyeRgb}, ${0.85 * state.night})`);
        eg.addColorStop(1, `rgba(${eyeRgb}, 0)`);
        ctx.fillStyle = eg;
        ctx.fillRect(w.x + 24 - er, w.y - 8 - er, er * 2, er * 2);
      }
      ctx.restore();
    }
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(8, 12, 26, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText(title, FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px ' + FONT;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 300 + i * 32));
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    fit();
    if (screen === SCREEN_TITLE) {
      drawWorld(state);
      overlay('EMBER ISLE', [
        'Survive the island. Gather by day, keep the fire lit by night.',
        'Goal: build a campfire, then a longship — and sail home.',
        'Chop wood • mine stone • pick berries & mushrooms • build a campfire & shelter',
        'Wolves hunt after dark — your spear, shield, torch and fire are your friends.',
        'Huginn the raven watches from above — heed his counsel.',
        'Skeletons hunt from the second night. The Draugr King rises on the fifth…',
        '',
        'Move: WASD / arrows    Gather: hold E    Build: B    Eat: Q / F',
        'Attack: SPACE or click    Torch: T (2 wood)    Pause: P    Mute: M',
        '',
        'Press SPACE or click to start',
        best > 0 ? `Best score: ${best}` : 'Your first night awaits…',
      ], '#ffb74d');
      return;
    }
    drawWorld(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(229, 57, 53, ${Math.min(0.3, state.flash * 1.2)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P or SPACE to keep surviving.'], '#e3f2fd');
    }
    if (screen === SCREEN_OVER) {
      overlay('THE ISLAND CLAIMS YOU', [
        `You survived ${state.daysSurvived} night${state.daysSurvived === 1 ? '' : 's'} on Ember Isle.`,
        `Score ${state.score}  •  Gathered ${state.gathered}  •  Built ${state.builtCount}  •  Wolves beaten ${state.wolvesDown}  •  Trolls beaten ${state.trollsDown}`,
        '',
        'Press SPACE or click to try again',
        best > 0 ? `Best score: ${best}` : '',
      ], '#ff8a80');
    }
    if (screen === SCREEN_WIN) {
      overlay('YOU ESCAPED EMBER ISLE', [
        'You sailed home on the longship — the bards will sing of you.',
        `Score ${state.score}  •  Gathered ${state.gathered}  •  Built ${state.builtCount}  •  Wolves beaten ${state.wolvesDown}  •  Trolls beaten ${state.trollsDown}  •  Bosses beaten ${state.bossesDown}`,
        `You survived ${state.daysSurvived} night${state.daysSurvived === 1 ? '' : 's'} on Ember Isle.`,
        '',
        'Press SPACE or click to sail again',
        best > 0 ? `Best score: ${best}` : '',
      ], '#ffd54f');
    }
  }

  return { draw };
}
