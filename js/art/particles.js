/**
 * @file Particles: snowflakes, petals, glitter.
 *
 * All particles live in one fixed pool that is made at the start and used
 * again and again, so nothing is allocated while playing and an old device
 * never has to stop to collect garbage. Each kind is a small picture.
 */

import { TAU } from '../core/math.js';
import { makeSprite } from '../core/offscreen.js';
import { ball } from './colour.js';

const POOL = 170;

/** Paints the picture of each kind, about 40 units wide. */
const KINDS = {
  glow(c, colour = '255,240,170') {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 20);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, `rgba(${colour},.95)`);
    g.addColorStop(0.5, `rgba(${colour},.28)`);
    g.addColorStop(1, `rgba(${colour},0)`);
    c.fillStyle = g;
    c.fillRect(-20, -20, 40, 40);
  },
  star(c) {
    KINDS.glow(c, '255,214,90');
    c.fillStyle = '#fffbe0';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i & 1 ? 2.6 : 17;
      c.lineTo(Math.cos(i * TAU / 8) * r, Math.sin(i * TAU / 8) * r);
    }
    c.fill();
  },
  snow(c) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 14);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.6, 'rgba(255,255,255,.95)');
    g.addColorStop(1, 'rgba(230,238,255,0)');
    c.fillStyle = g;
    c.fillRect(-20, -20, 40, 40);
  },
  petal(c) {
    c.fillStyle = ball(c, 0, 0, 16, '#fff2f6', '#ff9dbd');
    c.beginPath();
    c.moveTo(-15, 0);
    c.bezierCurveTo(-8, -13, 9, -12, 15, -2);
    c.bezierCurveTo(12, 1, 14, 4, 13, 6);
    c.bezierCurveTo(4, 12, -9, 10, -15, 0);
    c.fill();
  },
  red(c) {
    c.fillStyle = ball(c, 0, 0, 11, '#ff7a80', '#c3152f');
    c.beginPath();
    c.arc(0, 0, 11, 0, TAU);
    c.fill();
  },
};

export class Particles {
  /** @param {number} ratio  device pixels per stage unit */
  constructor(ratio) {
    this.sprites = {};
    for (const kind of Object.keys(KINDS)) this.sprites[kind] = makeSprite(-20, -20, 40, 40, Math.min(1.5, ratio), c => KINDS[kind](c));
    this.pool = [];
    for (let i = 0; i < POOL; i++) this.pool.push({ life: 0, span: 1, x: 0, y: 0, vx: 0, vy: 0, g: 0, size: 1, turn: 0, spin: 0, kind: 'glow', sway: 0 });
    this.next = 0;
    /** Lowered on slow devices: the share of particles that are really made. */
    this.share = 1;
  }

  /**
   * Makes one particle (the oldest one makes room for it).
   * @param {string} kind
   * @param {number} x
   * @param {number} y
   * @param {number} vx
   * @param {number} vy
   * @param {number} size   1: about 40 units
   * @param {number} span   seconds
   * @param {number} [g=0]  gravity
   * @param {number} [sway=0]
   */
  add(kind, x, y, vx, vy, size, span, g = 0, sway = 0) {
    if (this.share < 1 && Math.random() > this.share) return;
    const p = this.pool[this.next];
    this.next = (this.next + 1) % POOL;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.span = p.life = span;
    p.g = g;
    p.sway = sway;
    p.turn = Math.random() * 6;
    p.spin = (Math.random() - 0.5) * 5;
  }

  /**
   * A burst in all directions.
   * @param {string} kind
   * @param {number} x
   * @param {number} y
   * @param {number} n
   * @param {number} speed
   * @param {number} [size=0.6]
   * @param {number} [g=0]
   */
  burst(kind, x, y, n, speed, size = 0.6, g = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.add(kind, x, y, Math.cos(a) * v, Math.sin(a) * v, size * (0.5 + Math.random() * 0.7), 0.5 + Math.random() * 0.6, g);
    }
  }

  /** @param {number} dt @param {number} [drift=0]  moves everything sideways (the view passing by) */
  update(dt, drift = 0) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.g * dt;
      p.x += (p.vx + drift + (p.sway ? Math.sin(p.life * 3 + p.spin) * p.sway : 0)) * dt;
      p.y += p.vy * dt;
      p.turn += p.spin * dt;
    }
  }

  /** @param {CanvasRenderingContext2D} c */
  draw(c) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      const u = p.life / p.span;
      const k = p.size * (p.sway ? 1 : 0.35 + 0.65 * u);
      c.globalAlpha = u < 0.35 ? u / 0.35 : 1;
      const { canvas } = this.sprites[p.kind];
      if (p.kind === 'petal') {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.turn);
        c.scale(k, k * Math.max(0.25, Math.abs(Math.cos(p.turn * 0.8))));
        c.drawImage(canvas, -20, -20, 40, 40);
        c.restore();
      } else {
        c.drawImage(canvas, p.x - 20 * k, p.y - 20 * k, 40 * k, 40 * k);
      }
    }
    c.globalAlpha = 1;
  }

  /** Ends every particle. */
  clear() {
    for (const p of this.pool) p.life = 0;
  }
}
