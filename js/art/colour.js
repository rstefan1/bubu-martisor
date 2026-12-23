/** @file Colour helpers for the painters. */

/** @param {string} hex "#rrggbb" @returns {[number, number, number]} */
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/**
 * A colour between two others.
 * @param {string} a "#rrggbb"
 * @param {string} b "#rrggbb"
 * @param {number} t 0 gives a, 1 gives b
 * @returns {string} "#rrggbb"
 */
export function mix(a, b, t) {
  const p = rgb(a);
  const q = rgb(b);
  let out = '#';
  for (let i = 0; i < 3; i++) out += Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, '0');
  return out;
}

/** @param {string} hex @param {number} alpha */
export function fade(hex, alpha) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * A top-to-bottom gradient.
 * @param {CanvasRenderingContext2D} c
 * @param {number} y0
 * @param {number} y1
 * @param {ReadonlyArray<string>} colours  evenly spaced
 */
export function vertical(c, y0, y1, colours) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
  return g;
}

/**
 * A round gradient, lit from the upper left like everything in the game.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {string} light
 * @param {string} dark
 */
export function ball(c, x, y, r, light, dark) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  return g;
}

/** The two colours of the mărțișor, with their light and shade. */
export const RED = { light: '#ff5a63', base: '#d9213b', dark: '#9d1029' };
export const WHITE = { light: '#ffffff', base: '#fbf1ee', dark: '#c79fae' };
