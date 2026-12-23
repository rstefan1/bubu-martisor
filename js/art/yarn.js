/**
 * @file The red and white cord of the mărțișor.
 *
 * Two woollen strands twisted together. For the long cord Bubu follows, a
 * short straight piece is painted once and copied along the curve (about 50
 * small copies a frame, cheap on any device). Cords that never move are
 * painted once inside the picture they belong to.
 */

import { TAU } from '../core/math.js';
import { makeSprite } from '../core/offscreen.js';
import { RED, WHITE, fade } from './colour.js';

/** Length of the piece copied along a curve, in thicknesses of the cord: two whole twists. */
const PIECE = 4;

/**
 * One strand crossing the cord: a slanted, rounded bundle of wool.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x  middle of the strand
 * @param {number} t  thickness of the cord
 * @param {{light: string, base: string, dark: string}} tone
 */
function strand(c, x, t, tone) {
  const h = t / 2;
  const w = t * 0.62;
  const g = c.createLinearGradient(0, -h, 0, h);
  g.addColorStop(0, tone.dark);
  g.addColorStop(0.22, tone.base);
  g.addColorStop(0.42, tone.light);
  g.addColorStop(0.7, tone.base);
  g.addColorStop(1, tone.dark);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - w, h * 0.92);
  c.bezierCurveTo(x - w * 0.5, h * 0.2, x - w * 0.35, -h * 0.75, x + w * 0.35, -h);
  c.bezierCurveTo(x + w * 0.8, -h * 1.05, x + w * 1.1, -h * 0.98, x + w, -h * 0.92);
  c.bezierCurveTo(x + w * 0.5, -h * 0.2, x + w * 0.35, h * 0.75, x - w * 0.35, h);
  c.bezierCurveTo(x - w * 0.8, h * 1.05, x - w * 1.1, h * 0.98, x - w, h * 0.92);
  c.fill();
  // the fibres
  c.strokeStyle = fade(tone.dark, 0.4);
  c.lineWidth = t * 0.035;
  for (let i = -1; i <= 1; i++) {
    const o = i * w * 0.26;
    c.beginPath();
    c.moveTo(x - w * 0.62 + o, h * 0.7);
    c.bezierCurveTo(x - w * 0.3 + o, h * 0.2, x + w * 0.1 + o, -h * 0.4, x + w * 0.62 + o, -h * 0.7);
    c.stroke();
  }
}

/**
 * Paints a straight cord from x = 0 to x = length around y = 0.
 * @param {CanvasRenderingContext2D} c
 * @param {number} length
 * @param {number} t  thickness
 */
export function paintStraightCord(c, length, t) {
  c.save();
  c.beginPath();
  c.rect(0, -t, length, t * 2);
  c.clip();
  // a soft dark rim, so the white strand is seen against snow and clouds
  c.fillStyle = 'rgba(110,30,60,.16)';
  c.fillRect(0, -t * 0.6, length, t * 1.28);
  c.fillStyle = 'rgba(110,30,60,.35)';
  c.fillRect(0, -t * 0.53, length, t * 1.1);
  for (let i = -1; i * t <= length + t; i++) strand(c, i * t + t * 0.5, t, i & 1 ? RED : WHITE);
  c.restore();
}

/** The long cord that Bubu follows, copied piece by piece along a curve. */
export class Cord {
  /**
   * @param {number} thickness  stage units
   * @param {number} ratio      device pixels per stage unit
   */
  constructor(thickness, ratio) {
    this.thickness = thickness;
    this.piece = PIECE * thickness;
    const t = thickness;
    this.sprite = makeSprite(0, -t * 0.7, this.piece, t * 1.5, ratio, c => paintStraightCord(c, this.piece, t));
  }

  /**
   * Draws the cord along y = curve(x) between two x positions. The twist is
   * tied to the world's x, so it stays still on the cord as the view moves.
   * @param {CanvasRenderingContext2D} c
   * @param {number} from
   * @param {number} to
   * @param {(x: number) => number} curve
   * @param {number} shift  added to x (minus the camera)
   */
  draw(c, from, to, curve, shift) {
    const { sprite, piece } = this;
    const step = piece * 0.96;
    let x = Math.floor(from / step) * step;
    let y = curve(x);
    while (x < to) {
      const nx = x + step;
      const ny = curve(nx);
      const dx = nx - x;
      const dy = ny - y;
      const length = Math.sqrt(dx * dx + dy * dy);
      c.save();
      c.translate(x + shift, y);
      c.transform(dx / length, dy / length, -dy / length, dx / length, 0, 0);
      // a hair longer than the step, so no gap ever shows between two pieces
      if (x < from) {
        const skip = (from - x) / dx;
        const sw = sprite.canvas.width;
        c.drawImage(sprite.canvas, sw * skip, 0, sw * (1 - skip), sprite.canvas.height,
          length * skip, sprite.y, length * (1 - skip) + 0.8, sprite.h);
      } else {
        c.drawImage(sprite.canvas, 0, sprite.y, length + 0.8, sprite.h);
      }
      c.restore();
      x = nx;
      y = ny;
    }
  }
}

/**
 * Paints a cord that never moves along a curve (inside a picture).
 * @param {CanvasRenderingContext2D} c
 * @param {(t: number) => [number, number]} at  the curve, t from 0 to 1
 * @param {number} thickness
 * @param {number} length  approximate length of the curve
 */
export function paintCord(c, at, thickness, length) {
  const n = Math.max(2, Math.round(length / thickness));
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    const [ax, ay] = at(i / n);
    const [bx, by] = at((i + 1) / n);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(by - ay, bx - ax));
    strand(c, 0, thickness, i & 1 ? RED : WHITE);
    c.restore();
  }
}

/**
 * A tassel hanging from (0, 0): a knot and a skirt of threads.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {boolean} red
 * @param {number} [lean=0]
 */
export function paintTassel(c, x, y, size, red, lean = 0) {
  const tone = red ? RED : WHITE;
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1;
    c.strokeStyle = i % 3 === 0 ? tone.dark : i % 3 === 1 ? tone.base : tone.light;
    c.lineWidth = size * 0.13;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(u * size * 0.14, size * 0.3);
    c.quadraticCurveTo(u * size * 0.38, size * 0.7, u * size * 0.42, size * (1.32 - Math.abs(u) * 0.08 + (i % 2) * 0.05));
    c.stroke();
  }
  c.fillStyle = tone.base;
  c.beginPath();
  c.ellipse(0, size * 0.17, size * 0.23, size * 0.24, 0, 0, TAU);
  c.fill();
  c.fillStyle = fade(tone.light, 0.8);
  c.beginPath();
  c.ellipse(-size * 0.06, size * 0.1, size * 0.09, size * 0.08, 0, 0, TAU);
  c.fill();
  // the thread tied around the neck
  c.strokeStyle = red ? WHITE.base : RED.base;
  c.lineWidth = size * 0.09;
  c.beginPath();
  c.moveTo(-size * 0.19, size * 0.37);
  c.quadraticCurveTo(0, size * 0.44, size * 0.19, size * 0.37);
  c.stroke();
  c.restore();
}

/**
 * The bow of a mărțișor, one loop red and one white, with two tassels.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} size  half the width of the bow
 */
export function paintBow(c, x, y, size) {
  c.save();
  c.translate(x, y);
  const t = size * 0.15;
  const tail = s => u => [s * size * (0.1 + 0.42 * Math.sin(u * 1.5)), size * 1.05 * u];
  for (const s of [-1, 1]) {
    paintCord(c, tail(s), t, size * 1.15);
    paintTassel(c, s * size * 0.52, size * 1.02, size * 0.46, s < 0, -s * 0.12);
  }
  for (const s of [-1, 1]) {
    const loop = u => {
      const a = u * TAU;
      return [s * size * (0.52 - 0.52 * Math.cos(a)), -size * 0.36 * Math.sin(a) * (0.55 + 0.45 * Math.sin(a / 2)) - size * 0.12 * Math.sin(a / 2)];
    };
    paintCord(c, loop, t, size * 2.6);
  }
  c.fillStyle = RED.dark;
  c.beginPath();
  c.ellipse(0, 0, size * 0.17, size * 0.19, 0, 0, TAU);
  c.fill();
  c.fillStyle = RED.base;
  c.beginPath();
  c.ellipse(-size * 0.02, -size * 0.02, size * 0.14, size * 0.155, 0, 0, TAU);
  c.fill();
  c.fillStyle = fade(RED.light, 0.9);
  c.beginPath();
  c.ellipse(-size * 0.05, -size * 0.07, size * 0.05, size * 0.045, 0, 0, TAU);
  c.fill();
  c.restore();
}
