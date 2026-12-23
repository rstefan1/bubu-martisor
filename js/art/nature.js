/**
 * @file Trees, bushes, houses and fences of the landscape.
 *
 * Every painter takes `spring` (0 winter, 1 spring) and draws the same thing
 * in the same place in both seasons: when the wave of spring passes, a tree
 * under snow turns into the same tree in blossom.
 */

import { TAU } from '../core/math.js';
import { rngFor } from '../core/random.js';
import { fade, mix, vertical } from './colour.js';

/**
 * A fruit tree or a birch.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y  the ground
 * @param {number} h
 * @param {string} key       seeds the shape
 * @param {boolean} spring
 * @param {{blossom?: string, bark?: string, birch?: boolean}} [look]
 */
export function tree(c, x, y, h, key, spring, look = {}) {
  const rng = rngFor(key);
  const petals = rngFor(key + '|petals');
  const blossom = look.blossom || '#ffd3e0';
  const bark = look.birch ? '#e9e4e6' : look.bark || (spring ? '#7b5243' : '#6d5563');
  const shade = look.birch ? '#a59aa6' : mix(bark, '#2b1430', 0.4);
  /** @type {Array<[number, number, number]>} where the crown grows */
  const tips = [];
  c.lineCap = 'round';
  const branch = (bx, by, angle, length, width, depth) => {
    const ex = bx + Math.cos(angle) * length;
    const ey = by + Math.sin(angle) * length;
    const mx = (bx + ex) / 2 + (rng() - 0.5) * length * 0.25;
    const my = (by + ey) / 2;
    c.strokeStyle = shade;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(bx, by);
    c.quadraticCurveTo(mx, my, ex, ey);
    c.stroke();
    c.strokeStyle = bark;
    c.lineWidth = width * 0.62;
    c.beginPath();
    c.moveTo(bx - width * 0.12, by);
    c.quadraticCurveTo(mx - width * 0.12, my, ex - width * 0.08, ey);
    c.stroke();
    if (!spring && width > h * 0.006) {
      // snow lying on the branch
      c.strokeStyle = '#ffffff';
      c.lineWidth = width * 0.55;
      c.beginPath();
      c.moveTo(bx + (ex - bx) * 0.2, by + (ey - by) * 0.2 - width * 0.5);
      c.quadraticCurveTo(mx, my - width * 0.55, bx + (ex - bx) * 0.92, by + (ey - by) * 0.92 - width * 0.5);
      if (Math.abs(Math.cos(angle)) > 0.4) c.stroke();
    }
    if (depth <= 1) tips.push([ex, ey, length]);
    if (depth === 0) return;
    const n = depth > 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = (i / (n - 1) - 0.5) * (depth > 2 ? 1.75 : 1.25);
      branch(ex, ey, angle + spread + (rng() - 0.5) * 0.35, length * (0.62 + rng() * 0.16), width * 0.6, depth - 1);
    }
  };
  branch(x, y + h * 0.02, -Math.PI / 2 + (rng() - 0.5) * 0.12, h * 0.33, h * 0.06, 4);
  if (look.birch) {
    c.fillStyle = '#4d4150';
    for (let i = 0; i < 7; i++) c.fillRect(x - h * 0.02 + rng() * h * 0.02, y - h * (0.03 + i * 0.043), h * 0.02, h * 0.006);
  }
  if (spring) {
    const green = look.birch;
    const deep = green ? '#6db544' : mix(blossom, '#b34a78', 0.42);
    const mid = green ? '#93d158' : mix(blossom, '#ff9fbf', 0.35);
    const pale = green ? '#cdf08c' : mix(blossom, '#ffffff', 0.62);
    // three passes: shade below, body, light on top; each a cloud of small petals
    const pass = (colour, count, spread, dx, dy, size) => {
      c.fillStyle = colour;
      c.beginPath();
      for (const [tx, ty, l] of tips) {
        for (let i = 0; i < count; i++) {
          const a = petals() * TAU;
          const d = Math.sqrt(petals()) * l * spread;
          const px = tx + Math.cos(a) * d + dx * h;
          const py = ty + Math.sin(a) * d * 0.8 + dy * h;
          const r = h * size * (0.7 + petals() * 0.7);
          c.moveTo(px + r, py);
          c.arc(px, py, r, 0, TAU);
        }
      }
      c.fill();
    };
    pass(deep, 9, 0.8, 0.006, 0.014, 0.015);
    pass(mid, 12, 0.82, 0, 0, 0.0145);
    pass(blossom, green ? 0 : 10, 0.74, -0.004, -0.008, 0.012);
    pass(pale, 8, 0.62, -0.012, -0.018, 0.0095);
  } else {
    c.fillStyle = '#ffffff';
    c.beginPath();
    for (const [tx, ty] of tips) {
      c.moveTo(tx + h * 0.014, ty);
      c.ellipse(tx, ty - h * 0.004, h * 0.014, h * 0.009, 0, 0, TAU);
    }
    c.fill();
  }
}

/**
 * A fir tree.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} h
 * @param {boolean} spring
 * @param {string} haze   the colour of the air in front of it
 * @param {number} far    0 near … 1 lost in the haze
 */
export function fir(c, x, y, h, spring, haze, far) {
  const body = mix(spring ? '#2f7d57' : '#3f6488', haze, far);
  const dark = mix(spring ? '#1c5a47' : '#2c4870', haze, far);
  const top = mix(spring ? '#58a866' : '#f6f9ff', haze, far * 0.5);
  c.fillStyle = mix('#6b4a3d', haze, far);
  c.fillRect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.13);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const base = y - h * (0.08 + i * 0.2);
    const w = h * (0.29 - i * 0.055);
    const tall = h * (0.36 - i * 0.02);
    const layer = (colour, k, up) => {
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(x, base - tall);
      c.quadraticCurveTo(x + w * 0.32 * k, base - tall * 0.38, x + w * k, base - up);
      c.quadraticCurveTo(x + w * 0.5 * k, base + h * 0.03 - up * 1.4, x, base + h * 0.012 - up);
      c.quadraticCurveTo(x - w * 0.5 * k, base + h * 0.03 - up * 1.4, x - w * k, base - up);
      c.quadraticCurveTo(x - w * 0.32 * k, base - tall * 0.38, x, base - tall);
      c.fill();
    };
    layer(dark, 1, 0);
    layer(body, 0.94, h * 0.014);
    // light (or snow) on the left side
    c.fillStyle = top;
    c.beginPath();
    c.moveTo(x, base - tall);
    c.quadraticCurveTo(x - w * 0.32, base - tall * 0.38, x - w * 0.9, base - h * 0.015);
    c.quadraticCurveTo(x - w * 0.42, base - tall * (spring ? 0.2 : 0.12), x + w * 0.04, base - tall * (spring ? 0.55 : 0.36));
    c.fill();
  }
}

/**
 * A round bush.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {string} key
 * @param {boolean} spring
 * @param {string} [bloom]  colour of its flowers
 */
export function bush(c, x, y, r, key, spring, bloom = '#ffe46b') {
  const rng = rngFor(key);
  const lumps = [];
  for (let i = 0; i < 7; i++) lumps.push([x + (rng() - 0.5) * r * 1.7, y - r * (0.25 + rng() * 0.45), r * (0.36 + rng() * 0.2)]);
  const mound = (dx, dy, k) => {
    c.beginPath();
    for (const [lx, ly, lr] of lumps) {
      c.moveTo(lx + dx + lr * k, ly + dy);
      c.arc(lx + dx, ly + dy, lr * k, 0, TAU);
    }
    c.fill();
  };
  c.fillStyle = spring ? '#3b8f48' : '#a9b6de';
  mound(0, 0, 1);
  c.fillStyle = vertical(c, y - r * 1.1, y + r * 0.2, spring ? ['#b4e574', '#6cbb55', '#459c4c'] : ['#ffffff', '#f3f6ff', '#cbd6f3']);
  mound(-r * 0.03, -r * 0.05, 0.96);
  c.fillStyle = spring ? 'rgba(220,255,150,.35)' : 'rgba(255,255,255,.9)';
  mound(-r * 0.09, -r * 0.13, 0.55);
  if (!spring) return;
  for (let i = 0; i < 46; i++) {
    const [lx, ly, lr] = lumps[i % 7];
    const a = rng() * TAU;
    const d = Math.sqrt(rng()) * lr * 0.9;
    const s = r * (0.045 + rng() * 0.035);
    c.fillStyle = i % 3 ? bloom : mix(bloom, '#ffffff', 0.6);
    c.beginPath();
    c.arc(lx + Math.cos(a) * d, ly + Math.sin(a) * d - r * 0.05, s, 0, TAU);
    c.fill();
  }
}

/**
 * A village house of Bucovina: white walls, a steep shingle roof, a porch.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x   middle
 * @param {number} y   ground
 * @param {number} s   width
 * @param {boolean} spring
 * @param {string} haze
 * @param {number} far
 * @param {string} [trim]
 */
export function house(c, x, y, s, spring, haze, far, trim = '#3f7fc4') {
  const t = colour => mix(colour, haze, far);
  const w = s;
  const wall = s * 0.4;
  c.fillStyle = vertical(c, y - wall, y, [t('#fffaf2'), t(spring ? '#f1e3cf' : '#d9dcf0')]);
  c.fillRect(x - w * 0.42, y - wall, w * 0.84, wall);
  c.fillStyle = t(trim);
  c.fillRect(x - w * 0.42, y - s * 0.07, w * 0.84, s * 0.07);
  // door and windows, lit in the winter dawn
  c.fillStyle = t('#8a5a3a');
  c.fillRect(x - s * 0.07, y - s * 0.29, s * 0.14, s * 0.29);
  for (const u of [-0.27, 0.27]) {
    c.fillStyle = t(trim);
    c.fillRect(x + u * s - s * 0.095, y - s * 0.31, s * 0.19, s * 0.18);
    c.fillStyle = spring ? t('#bfe6f7') : t('#ffd27a');
    c.fillRect(x + u * s - s * 0.07, y - s * 0.288, s * 0.14, s * 0.135);
    c.fillStyle = t('#ffffff');
    c.fillRect(x + u * s - s * 0.006, y - s * 0.288, s * 0.012, s * 0.135);
    if (spring) {
      c.fillStyle = t('#e94f64');
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(x + u * s - s * 0.066 + i * s * 0.044, y - s * 0.125, s * 0.022, 0, TAU);
        c.fill();
      }
    }
  }
  // chimney
  c.fillStyle = t('#b9705a');
  c.fillRect(x + w * 0.16, y - s * 0.86, s * 0.09, s * 0.22);
  // roof
  const roof = (colour, lift, k) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(x - w * 0.56 * k, y - wall + s * 0.03 - lift);
    c.quadraticCurveTo(x - w * 0.4 * k, y - wall - s * 0.09 - lift, x - w * 0.26 * k, y - s * 0.84 - lift);
    c.lineTo(x + w * 0.26 * k, y - s * 0.84 - lift);
    c.quadraticCurveTo(x + w * 0.4 * k, y - wall - s * 0.09 - lift, x + w * 0.56 * k, y - wall + s * 0.03 - lift);
    c.fill();
  };
  roof(vertical(c, y - s * 0.84, y - wall, [t('#a0604a'), t('#7a4238')]), 0, 1);
  c.strokeStyle = fade(t('#5d2f2c'), 0.45);
  c.lineWidth = s * 0.008;
  for (let i = 1; i < 5; i++) {
    const ry = y - s * 0.84 + i * s * 0.095;
    const half = w * (0.26 + i * 0.045);
    c.beginPath();
    c.moveTo(x - half, ry);
    c.lineTo(x + half, ry);
    c.stroke();
  }
  if (!spring) {
    roof(vertical(c, y - s * 0.9, y - wall, [t('#ffffff'), t('#dfe7fb')]), s * 0.035, 1.02);
    c.fillStyle = t('#ffffff');
    c.beginPath();
    c.ellipse(x + w * 0.205, y - s * 0.865, s * 0.065, s * 0.03, 0, 0, TAU);
    c.fill();
  }
}

/**
 * A wooden church with a tall shingled spire.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} s  width of the nave
 * @param {boolean} spring
 * @param {string} haze
 * @param {number} far
 */
export function church(c, x, y, s, spring, haze, far) {
  const t = colour => mix(colour, haze, far);
  c.fillStyle = vertical(c, y - s * 0.4, y, [t('#b98660'), t('#8d5d44')]);
  c.fillRect(x - s * 0.45, y - s * 0.36, s * 0.9, s * 0.36);
  c.fillRect(x - s * 0.36, y - s * 0.95, s * 0.2, s * 0.6);
  c.fillStyle = t(spring ? '#bfe6f7' : '#ffd27a');
  for (const u of [-0.02, 0.17, 0.34]) c.fillRect(x + u * s, y - s * 0.26, s * 0.06, s * 0.12);
  const cap = (colour, lift) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(x - s * 0.54, y - s * 0.33 - lift);
    c.quadraticCurveTo(x - s * 0.4, y - s * 0.45 - lift, x - s * 0.3, y - s * 0.68 - lift);
    c.lineTo(x + s * 0.32, y - s * 0.68 - lift);
    c.quadraticCurveTo(x + s * 0.44, y - s * 0.45 - lift, x + s * 0.55, y - s * 0.33 - lift);
    c.fill();
    c.beginPath();
    c.moveTo(x - s * 0.44, y - s * 0.9 - lift);
    c.quadraticCurveTo(x - s * 0.29, y - s * 1.05 - lift, x - s * 0.26, y - s * 1.75 - lift);
    c.quadraticCurveTo(x - s * 0.23, y - s * 1.05 - lift, x - s * 0.08, y - s * 0.9 - lift);
    c.fill();
  };
  cap(t('#6f4a4c'), 0);
  if (!spring) cap(t('#f6f8ff'), s * 0.035);
  c.strokeStyle = t('#e8b64a');
  c.lineWidth = s * 0.022;
  c.beginPath();
  c.moveTo(x - s * 0.26, y - s * 1.74);
  c.lineTo(x - s * 0.26, y - s * 1.94);
  c.moveTo(x - s * 0.32, y - s * 1.87);
  c.lineTo(x - s * 0.2, y - s * 1.87);
  c.stroke();
}

/**
 * A picket fence between two points.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x0
 * @param {number} x1
 * @param {(x: number) => number} ground
 * @param {number} h
 * @param {boolean} spring
 */
export function fence(c, x0, x1, ground, h, spring) {
  const wood = spring ? '#c58d5c' : '#a98a92';
  const dark = mix(wood, '#40203a', 0.38);
  const gap = h * 0.42;
  for (const v of [0.32, 0.72]) {
    c.strokeStyle = dark;
    c.lineWidth = h * 0.09;
    c.beginPath();
    for (let x = x0; x <= x1; x += gap) c.lineTo(x, ground(x) - h * v);
    c.stroke();
  }
  for (let x = x0; x <= x1; x += gap) {
    const y = ground(x);
    c.fillStyle = dark;
    picket(c, x + h * 0.03, y, h);
    c.fillStyle = wood;
    picket(c, x, y, h);
    if (!spring) {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(x + h * 0.01, y - h * 0.98, h * 0.12, h * 0.07, 0, 0, TAU);
      c.fill();
    }
  }
}

function picket(c, x, y, h) {
  c.beginPath();
  c.moveTo(x - h * 0.09, y + h * 0.04);
  c.lineTo(x - h * 0.09, y - h * 0.86);
  c.lineTo(x, y - h);
  c.lineTo(x + h * 0.09, y - h * 0.86);
  c.lineTo(x + h * 0.09, y + h * 0.04);
  c.fill();
}
