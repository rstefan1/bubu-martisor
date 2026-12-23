/**
 * @file The flowers of early spring, painted once into sprites or tiles.
 * Every flower grows upwards from (x, y); `h` is its height.
 */

import { TAU } from '../core/math.js';
import { ball, fade, mix } from './colour.js';

/**
 * A long blade of a leaf.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} dx  where the tip is
 * @param {number} dy
 * @param {number} w   width in the middle
 * @param {string} light
 * @param {string} dark
 */
export function blade(c, x, y, dx, dy, w, light, dark) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy);
  g.addColorStop(0, dark);
  g.addColorStop(1, light);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - w * 0.35, y);
  c.quadraticCurveTo(x + dx * 0.15 - w, y + dy * 0.6, x + dx, y + dy);
  c.quadraticCurveTo(x + dx * 0.3 + w, y + dy * 0.45, x + w * 0.35, y);
  c.fill();
}

/**
 * A tuft of grass.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} h
 * @param {() => number} rng
 * @param {string} light
 * @param {string} dark
 */
export function grass(c, x, y, h, rng, light, dark) {
  const n = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1;
    const tall = h * (0.6 + 0.4 * rng());
    blade(c, x + u * h * 0.2, y, u * h * 0.42 + (rng() - 0.5) * h * 0.2, -tall, h * 0.09, light, dark);
  }
}

/**
 * One hanging petal of a snowdrop, from (0, 0) down.
 * @param {CanvasRenderingContext2D} c
 * @param {number} length
 * @param {number} width
 * @param {number} turn
 * @param {string} shade
 */
function petal(c, length, width, turn, shade) {
  c.save();
  c.rotate(turn);
  const g = c.createLinearGradient(-width, 0, width, length);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#ffffff');
  g.addColorStop(1, shade);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-width * 1.05, length * 0.35, -width * 0.95, length * 0.92, 0, length);
  c.bezierCurveTo(width * 0.95, length * 0.92, width * 1.05, length * 0.35, 0, 0);
  c.fill();
  c.strokeStyle = fade('#8fa6d8', 0.5);
  c.lineWidth = Math.max(0.6, length * 0.022);
  c.stroke();
  c.strokeStyle = fade('#9db3df', 0.35);
  for (const u of [-0.35, 0, 0.35]) {
    c.beginPath();
    c.moveTo(u * width * 0.3, length * 0.25);
    c.quadraticCurveTo(u * width * 1.2, length * 0.6, u * width * 0.8, length * 0.85);
    c.stroke();
  }
  c.restore();
}

/**
 * A snowdrop.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} h
 * @param {number} [lean=1]  which way the flower hangs: 1 right, -1 left
 * @param {number} [open=1]  0 a bud … 1 fully open
 */
export function snowdrop(c, x, y, h, lean = 1, open = 1) {
  const light = '#8ccf7a';
  const dark = '#2f7d55';
  c.save();
  c.translate(x, y);
  c.scale(lean, 1);
  blade(c, -h * 0.03, 0, -h * 0.26, -h * 0.66, h * 0.055, light, dark);
  blade(c, h * 0.05, 0, h * 0.2, -h * 0.55, h * 0.055, '#a5dc8c', dark);
  c.lineCap = 'round';
  c.strokeStyle = '#3f9360';
  c.lineWidth = h * 0.034;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-h * 0.04, -h * 0.45, -h * 0.03, -h * 0.92, h * 0.1, -h * 0.97);
  c.bezierCurveTo(h * 0.18, -h, h * 0.22, -h * 0.94, h * 0.23, -h * 0.87);
  c.stroke();
  c.strokeStyle = '#8ccf7a';
  c.lineWidth = h * 0.012;
  c.stroke();
  // the little leaf above the flower
  blade(c, h * 0.06, -h * 0.955, h * 0.2, -h * 0.05, h * 0.03, '#a5dc8c', '#4aa268');
  c.translate(h * 0.23, -h * 0.86);
  const l = h * 0.34;
  const w = h * 0.1;
  const o = 0.12 + open * 0.5;
  // inner petals with their green mark
  petal(c, l * 0.68, w * 0.8, 0, '#eef4ff');
  c.fillStyle = '#4fb06a';
  c.beginPath();
  c.moveTo(-w * 0.45, l * 0.62);
  c.quadraticCurveTo(0, l * 0.36, w * 0.45, l * 0.62);
  c.quadraticCurveTo(0, l * 0.5, -w * 0.45, l * 0.62);
  c.fill();
  petal(c, l, w, o, '#d8e3fb');
  petal(c, l, w, -o, '#dfe8fc');
  if (open < 0.75) petal(c, l * 0.98, w * 0.95, 0, '#e4ecfd');
  c.fillStyle = ball(c, 0, h * 0.005, h * 0.055, '#9ade86', '#2f8a55');
  c.beginPath();
  c.ellipse(0, h * 0.005, h * 0.042, h * 0.056, 0, 0, TAU);
  c.fill();
  c.restore();
}

/**
 * A crocus.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} h
 * @param {string} [colour]
 */
export function crocus(c, x, y, h, colour = '#9a63d8') {
  const light = mix(colour, '#ffffff', 0.45);
  const dark = mix(colour, '#2a0a55', 0.35);
  for (const u of [-1, -0.4, 0.5, 1]) blade(c, x + u * h * 0.05, y, u * h * 0.34, -h * (0.75 - Math.abs(u) * 0.2), h * 0.035, '#8ccf6a', '#2f7d45');
  c.fillStyle = mix(light, '#ffffff', 0.4);
  c.fillRect(x - h * 0.03, y - h * 0.5, h * 0.06, h * 0.5);
  const top = y - h * 0.42;
  const cup = (dx, w, tone) => {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(x, top + h * 0.06);
    c.bezierCurveTo(x + dx - w, top - h * 0.1, x + dx * 1.7 - w, top - h * 0.42, x + dx * 1.5, top - h * 0.56);
    c.bezierCurveTo(x + dx * 1.7 + w, top - h * 0.4, x + dx + w, top - h * 0.1, x, top + h * 0.06);
    c.fill();
  };
  const g = vertical2(c, top - h * 0.56, top + h * 0.06, light, dark);
  cup(-h * 0.13, h * 0.12, dark);
  cup(h * 0.13, h * 0.12, dark);
  c.fillStyle = '#ffb21f';
  c.beginPath();
  c.ellipse(x, top - h * 0.34, h * 0.03, h * 0.14, 0, 0, TAU);
  c.fill();
  cup(-h * 0.09, h * 0.11, g);
  cup(h * 0.09, h * 0.11, g);
  cup(0, h * 0.1, vertical2(c, top - h * 0.56, top + h * 0.06, mix(light, '#ffffff', 0.3), colour));
}

function vertical2(c, y0, y1, a, b) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

/**
 * A flower with round petals seen from the front (primrose, daisy, violet).
 * @param {CanvasRenderingContext2D} c
 * @param {number} x   centre
 * @param {number} y
 * @param {number} r
 * @param {number} petals
 * @param {string} colour
 * @param {string} eye
 * @param {number} [turn=0]
 * @param {number} [flat=0.8]  how much it lies back
 */
export function rosette(c, x, y, r, petals, colour, eye, turn = 0, flat = 0.8) {
  c.save();
  c.translate(x, y);
  c.scale(1, flat);
  const long = r * (petals > 7 ? 0.5 : 0.48);
  const wide = r * (petals > 7 ? 0.2 : 0.42);
  c.fillStyle = mix(colour, '#5a2a55', 0.22);
  for (let i = 0; i < petals; i++) {
    const a = turn + (i / petals) * TAU;
    c.beginPath();
    c.ellipse(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54 + r * 0.09, long, wide, a, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < petals; i++) {
    const a = turn + (i / petals) * TAU;
    c.fillStyle = i & 1 ? colour : mix(colour, '#ffffff', 0.25);
    c.beginPath();
    c.ellipse(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, long, wide, a, 0, TAU);
    c.fill();
  }
  c.fillStyle = ball(c, 0, 0, r * 0.3, mix(eye, '#ffffff', 0.5), eye);
  c.beginPath();
  c.arc(0, 0, r * 0.28, 0, TAU);
  c.fill();
  c.restore();
}

/**
 * A primrose: a cushion of leaves with yellow flowers.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} h
 * @param {() => number} rng
 * @param {string} [colour]
 */
export function primrose(c, x, y, h, rng, colour = '#ffd84a') {
  for (const u of [-1, -0.5, 0.1, 0.6, 1]) {
    c.fillStyle = u < 0 ? '#4fa84f' : '#63bb55';
    c.beginPath();
    c.ellipse(x + u * h * 0.4, y - h * 0.16, h * 0.3, h * 0.13, u * 0.5 - (u < 0 ? -0.5 : 0.5), 0, TAU);
    c.fill();
  }
  for (const [u, v] of [[-0.42, 0.42], [0.4, 0.46], [-0.02, 0.7], [0.02, 0.36]]) {
    rosette(c, x + u * h, y - v * h, h * 0.25, 5, colour, '#f08a1d', rng() * 2);
  }
}
