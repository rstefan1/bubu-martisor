/**
 * @file Mission: the thawing stream. Floes of ice carry pieces of a channel;
 * a tap turns a floe. When the channel leads from the spring to the far
 * bank, Bubu sails along it in her little boat. Two streams, the second one
 * longer. Turning a floe is never a mistake.
 */

import { TAU, approach, clamp, lerp } from '../core/math.js';
import { rngFor, between } from '../core/random.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { drawSitting } from '../art/bubu.js';
import { RED, WHITE, vertical } from '../art/colour.js';
import { blade, grass, primrose, snowdrop } from '../art/flowers.js';
import { Landscape } from '../art/landscape.js';
import { Scene } from '../scenes/scene.js';

/** The two streams: [columns, rows] on a wide screen; turned over on a tall one. */
const LEVELS = [[4, 2], [5, 3]];
/** The four sides of a floe: right, down, left, up. */
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Seconds after which a floe that stands wrong begins to glitter. */
const HINT_AFTER = 14;

export class Stream extends Scene {
  constructor(game, step) {
    super(game, step);
    this.level = 0;
    this.sail = 0;
    this.sinceTap = 0;
    this.front = 1.3;
    this.landscape = new Landscape(game.stage, { bloom: 0.9 });
    this.upright = game.stage.upright;
    /** @private What never moves: the river and the shadows of the floes. */
    this.standing = c => {
      drawSprite(c, this.river, 0, 0);
      for (const t of this.tiles) {
        const p = this.centre(t.x, t.y);
        drawSprite(c, this.shade, p.x, p.y, this.size / 100);
      }
    };
    this.plan();
    this.layout();
  }

  /** @private Makes a stream that can always be solved: first the way, then the turning. */
  plan() {
    const [a, b] = LEVELS[this.level];
    // the water runs along the longer side of the screen
    this.cols = this.upright ? b : a;
    this.rows = this.upright ? a : b;
    const along = a;
    const across = b;
    const path = [];
    let lane = Math.floor(Math.random() * across);
    this.laneIn = lane;
    for (let i = 0; i < along; i++) {
      path.push([i, lane]);
      if (i === along - 1) break;
      // wander to another lane in every column but the last
      let to = Math.floor(Math.random() * across);
      if (to === lane && i % 2 === 0) to = (lane + 1) % across;
      while (lane !== to) {
        lane += Math.sign(to - lane);
        path.push([i, lane]);
      }
    }
    this.laneOut = lane;
    const cell = ([i, l]) => (this.upright ? [l, i] : [i, l]);
    this.path = path.map(cell);
    this.tiles = [];
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) this.tiles.push({ x, y, bend: Math.random() < 0.5, turns: Math.floor(Math.random() * 4), shown: 0, right: -1, wet: 0 });
    }
    const flow = this.upright ? 1 : 0;
    this.path.forEach((p, i) => {
      const from = i ? sideTo(p, this.path[i - 1]) : (flow + 2) % 4;
      const to = i < this.path.length - 1 ? sideTo(p, this.path[i + 1]) : flow;
      const t = this.at(p[0], p[1]);
      t.bend = (from + 2) % 4 !== to;
      // a bend at rest joins right and down; a straight one left and right
      t.right = t.bend ? ((from + 1) % 4 === to ? from : to) : from % 2;
      t.turns = t.right + 1 + Math.floor(Math.random() * (t.bend ? 3 : 1));
      if (!t.bend) t.turns = t.right + 1 + 2 * Math.floor(Math.random() * 2);
    });
    // now and then one floe is already right, as a beginning
    this.at(this.path[0][0], this.path[0][1]).turns = this.at(this.path[0][0], this.path[0][1]).right;
    for (const t of this.tiles) t.shown = t.turns;
    this.wetness();
  }

  /** @private */
  at(x, y) {
    return x < 0 || y < 0 || x >= this.cols || y >= this.rows ? null : this.tiles[y * this.cols + x];
  }

  /** @private Is a side of a floe open to the channel? */
  open(t, side) {
    return t.bend ? side === t.turns % 4 || side === (t.turns + 1) % 4 : side % 2 === t.turns % 2;
  }

  /** @private Follows the water from the spring; returns whether it gets across. */
  wetness() {
    for (const t of this.tiles) t.wet = 0;
    const flow = this.upright ? 1 : 0;
    let [x, y] = this.path[0];
    let from = (flow + 2) % 4;
    let n = 1;
    for (;;) {
      const t = this.at(x, y);
      if (!t || t.wet || !this.open(t, from)) return false;
      t.wet = n++;
      const to = [0, 1, 2, 3].find(s => s !== from && this.open(t, s));
      const end = this.path[this.path.length - 1];
      if (x === end[0] && y === end[1] && to === flow) return true;
      x += SIDES[to][0];
      y += SIDES[to][1];
      from = (to + 2) % 4;
    }
  }

  layout() {
    const { stage, ui } = this.game;
    if (stage.upright !== this.upright) {
      // the screen was turned: the same stream, lying the other way
      this.upright = stage.upright;
      this.sail = 0;
      this.plan();
    }
    const { top } = ui.free();
    this.groundY = stage.upright ? top + 190 : top + 110;
    this.landscape.layout(this.groundY);
    const water = this.groundY + 46;
    const low = stage.viewBottom - 36;
    const side = stage.upright ? 60 : 210;
    const above = stage.upright ? 130 : 26;
    this.size = Math.min((stage.width - 2 * side) / this.cols, (low - water - above * 2 + (stage.upright ? 0 : 20)) / this.rows, 215);
    this.x0 = stage.width / 2 - this.size * this.cols / 2;
    this.y0 = (water + low) / 2 - this.size * this.rows / 2;
    this.water = water;
  }

  jobs() {
    const { stage } = this.game;
    const ratio = Math.min(1.5, stage.pixelRatio);
    return [...this.landscape.jobs(), () => {
      releaseSprite(this.river);
      this.river = makeSprite(stage.viewLeft - 6, this.water - 60, stage.viewRight - stage.viewLeft + 12, stage.viewBottom - this.water + 60, ratio, c => this.paintRiver(c));
    }, () => {
      this.releaseFloes();
      const sharp = Math.min(2, stage.pixelRatio * this.size / 100);
      this.floes = [];
      for (const bend of [false, true]) for (const wet of [false, true]) this.floes.push(makeSprite(-52, -52, 104, 104, sharp, c => paintFloe(c, bend, wet)));
      this.shade = makeSprite(-54, -54, 108, 108, 0.6, c => {
        c.fillStyle = 'rgba(10,50,110,.32)';
        box(c, -47, -43, 98, 98, 22);
      });
      this.boat = makeSprite(-70, -30, 140, 84, Math.min(2, stage.pixelRatio * 1.3), paintBoat);
      this.goal = makeSprite(-60, -110, 120, 150, Math.min(2, stage.pixelRatio * 1.3), paintGoal);
    }];
  }

  /** @private Between the banks, with flowers on them. */
  paintRiver(c) {
    const { stage } = this.game;
    const l = stage.viewLeft - 10;
    const r = stage.viewRight + 10;
    const y0 = this.water;
    const y1 = stage.viewBottom + 10;
    const rng = rngFor('river');
    const bank = (d, style) => {
      c.fillStyle = style;
      c.beginPath();
      c.moveTo(l, y1);
      for (let x = l; x < r + 24; x += 24) c.lineTo(x, y0 + d + Math.sin(x / 130) * 9 + Math.sin(x / 47) * 3);
      c.lineTo(r + 24, y1);
      c.fill();
    };
    bank(-14, '#8a6244');
    bank(-4, '#5f9fd8');
    bank(3, vertical(c, y0, y1, ['#9fe0f7', '#57b8ea', '#2f8fd6', '#2470bd']));
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = `rgba(255,255,255,${between(rng, 0.14, 0.42)})`;
      c.lineWidth = between(rng, 2.5, 5);
      const x = between(rng, l, r);
      const y = y0 + 22 + rng() * (y1 - y0);
      const w = between(rng, 16, 70);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + w / 2, y - 7, x + w, y);
      c.stroke();
    }
    for (let x = l; x < r; x += 26) grass(c, x + rng() * 14, y0 - 8 + Math.sin(x / 130) * 9, between(rng, 26, 48), rng, '#b2e868', '#358f47');
    for (let i = 0; i < 9; i++) {
      const x = l + (i + 0.3 + rng() * 0.5) * (r - l) / 9;
      if (i % 3) snowdrop(c, x, y0 - 4, between(rng, 48, 62), i & 1 ? 1 : -1, 0.8);
      else primrose(c, x, y0 - 2, 34, rng, i % 2 ? '#ffd84a' : '#ff9db8');
    }
    // reeds at the lower corners
    for (const [x, s] of [[l + 40, 1], [r - 40, -1]]) {
      for (let i = 0; i < 7; i++) {
        const h = between(rng, 90, 170);
        const px = x + s * i * 17;
        blade(c, px, y1, s * between(rng, -14, 26), -h, 9, '#a8e063', '#2f7d45');
        if (i % 2) continue;
        c.strokeStyle = '#5f8f3f';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(px + 7, y1);
        c.lineTo(px + 9, y1 - h - 10);
        c.stroke();
        c.strokeStyle = '#7b4a2c';
        c.lineWidth = 13;
        c.beginPath();
        c.moveTo(px + 9, y1 - h - 6);
        c.lineTo(px + 9, y1 - h - 34);
        c.stroke();
      }
    }
  }

  start() {
    this.game.ui.setCounter(`${this.level + 1} din ${LEVELS.length}`);
  }

  down(p) {
    if (this.sail || this.done) return;
    const t = this.at(Math.floor((p.x - this.x0) / this.size), Math.floor((p.y - this.y0) / this.size));
    if (!t) return;
    const { audio, particles } = this.game;
    t.turns++;
    this.sinceTap = 0;
    const before = this.tiles.filter(q => q.wet).length;
    const across = this.wetness();
    const wet = this.tiles.filter(q => q.wet).length;
    audio.effect('snow');
    audio.effect(wet > before ? 'bead' : 'click', wet);
    const c = this.centre(t.x, t.y);
    particles.burst('snow', c.x, c.y, 5, 200, 0.4);
    if (!across) return;
    this.sail = 0.001;
    audio.effect('twist');
    this.later(0.3, () => audio.effect('whoosh'));
  }

  /** @private */
  centre(x, y) {
    return { x: this.x0 + (x + 0.5) * this.size, y: this.y0 + (y + 0.5) * this.size };
  }

  /** @private The place of the boat, `u` floes along the way (0 is before the first). */
  onWay(u) {
    const flow = SIDES[this.upright ? 1 : 0];
    const n = this.path.length;
    const point = i => {
      if (i < 0) {
        const c = this.centre(this.path[0][0], this.path[0][1]);
        return { x: c.x - flow[0] * this.size * 0.98, y: c.y - flow[1] * this.size * 0.92 };
      }
      if (i >= n) {
        const c = this.centre(this.path[n - 1][0], this.path[n - 1][1]);
        return { x: c.x + flow[0] * this.size * (0.9 + (i - n) * 2.4), y: c.y + flow[1] * this.size * (0.9 + (i - n) * 2.4) };
      }
      return this.centre(this.path[i][0], this.path[i][1]);
    };
    const i = Math.floor(u);
    const f = u - i;
    const a = point(i - 1);
    const b = point(i);
    // round the corners: pass halfway between the middles
    const p = point(i + 1);
    const ax = (a.x + b.x) / 2;
    const ay = (a.y + b.y) / 2;
    const bx = (b.x + p.x) / 2;
    const by = (b.y + p.y) / 2;
    if (u < 0.001) return a;
    const s = 1 - f;
    return { x: s * s * ax + 2 * s * f * b.x + f * f * bx, y: s * s * ay + 2 * s * f * b.y + f * f * by };
  }

  update(dt) {
    const { particles, audio, ui, stage } = this.game;
    for (const t of this.tiles) t.shown = approach(t.shown, t.turns, 14, dt);
    this.sinceTap += dt;
    if (this.sail) {
      this.sail += dt * 2.5;
      const p = this.onWay(Math.min(this.sail, this.path.length + 1.9));
      if (Math.random() < dt * 26) particles.add('glow', p.x + (Math.random() - 0.5) * 60, p.y + 26, (Math.random() - 0.5) * 60, 20, 0.3 + Math.random() * 0.3, 0.7);
      if (this.sail > this.path.length + 1.8 && !this.done) {
        if (this.level < LEVELS.length - 1) {
          this.level++;
          this.sail = 0;
          this.plan();
          this.layout();
          audio.effect('pop', 3);
          ui.setCounter(`${this.level + 1} din ${LEVELS.length}`);
        } else {
          this.done = true;
          audio.effect('win');
          this.later(1.6, () => this.finish({ stars: 3 }));
        }
      }
    } else if (this.sinceTap > HINT_AFTER && Math.random() < dt * 7) {
      const t = this.tiles.find(q => q.right >= 0 && (q.bend ? q.turns % 4 !== q.right : q.turns % 2 !== q.right % 2));
      if (t) {
        const c = this.centre(t.x, t.y);
        particles.add('star', c.x + (Math.random() - 0.5) * this.size, c.y + (Math.random() - 0.5) * this.size, 0, -20, 0.6, 0.9);
      }
    }
    if (Math.random() < dt * (this.done ? 22 : 2)) particles.add('petal', stage.viewLeft + Math.random() * stage.width, stage.viewTop - 10, 26, 90 + Math.random() * 60, 0.35 + Math.random() * 0.3, 8, 0, 50);
    if (Math.random() < dt * 0.3) audio.effect('chirp');
    particles.update(dt);
  }

  draw(c) {
    const { stage, particles } = this.game;
    const k = this.size / 100;
    this.landscape.drawStill(c, 1500, stage.width * 3, 0.8, this.standing, this.level);
    this.drawGlitter(c);
    for (const t of this.tiles) {
      const p = this.centre(t.x, t.y);
      const bob = Math.sin(this.time * 1.5 + t.x * 1.3 + t.y * 2.1) * 2;
      drawTurned(c, this.floes[(t.bend ? 2 : 0) + (t.wet ? 1 : 0)], p.x, p.y + bob, t.shown * Math.PI / 2, k * 0.97);
    }
    if (!this.sail || this.sail < this.path.length + 0.4) {
      const end = this.path[this.path.length - 1];
      const g = this.centre(end[0], end[1]);
      g[this.upright ? 'y' : 'x'] += this.size * (this.upright ? 1.12 : 0.92);
      drawTurned(c, this.goal, g.x, g.y + Math.sin(this.time * 2) * 3, Math.sin(this.time * 1.6) * 0.04, clamp(this.size / 135, 0.95, 1.4));
    }
    const p = this.onWay(this.sail ? Math.min(this.sail, this.path.length + 1.9) : 0);
    const s = clamp(this.size / 135, 0.95, 1.5);
    const bob = Math.sin(this.time * 2.6) * 4;
    drawSitting(c, p.x, p.y + 6 * s + bob, 132 * s, this.sail ? 'happy' : this.time % 3.7 < 0.13 ? 'blink' : 'front', 0, Math.sin(this.time * 1.9) * 0.05);
    drawTurned(c, this.boat, p.x, p.y + bob, Math.sin(this.time * 1.9) * 0.05, s);
    particles.draw(c);
  }

  /** @private Light running over the water. */
  drawGlitter(c) {
    const { stage } = this.game;
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const y = lerp(this.water + 30, stage.viewBottom - 20, (i * 0.382) % 1);
      const x = stage.viewLeft + (i * 0.618 * stage.width + this.time * 46) % (stage.width + 120) - 60;
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 24, y - 7, x + 48, y);
    }
    c.stroke();
  }

  /** @private */
  releaseFloes() {
    if (this.floes) this.floes.forEach(releaseSprite);
    [this.shade, this.boat, this.goal].forEach(releaseSprite);
  }

  dispose() {
    this.landscape.dispose();
    releaseSprite(this.river);
    this.releaseFloes();
  }
}

/** The side of floe a that touches floe b. */
const sideTo = (a, b) => SIDES.findIndex(s => a[0] + s[0] === b[0] && a[1] + s[1] === b[1]);

function box(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
  c.fill();
}

/** A floe, 100 units wide, with its piece of the channel. */
function paintFloe(c, bend, wet) {
  c.fillStyle = '#a9d3ef';
  box(c, -49, -49, 98, 98, 21);
  const g = c.createLinearGradient(-40, -48, 40, 48);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#eaf5ff');
  g.addColorStop(1, '#cfe5f8');
  c.fillStyle = g;
  box(c, -46, -46, 92, 92, 19);
  c.strokeStyle = 'rgba(130,180,225,.55)';
  c.lineWidth = 2;
  c.beginPath();
  for (const [x, y] of [[-34, -30], [26, -36], [-36, 30], [30, 28]]) {
    c.moveTo(x - 6, y + 4);
    c.lineTo(x, y);
    c.lineTo(x + 8, y + 3);
  }
  c.stroke();
  const channel = (w, colour) => {
    c.strokeStyle = colour;
    c.lineWidth = w;
    c.beginPath();
    if (bend) {
      c.moveTo(50, 0);
      c.quadraticCurveTo(0, 0, 0, 50);
    } else {
      c.moveTo(-50, 0);
      c.lineTo(50, 0);
    }
    c.stroke();
  };
  c.lineCap = 'butt';
  channel(47, '#ffffff');
  channel(42, wet ? '#1572c4' : '#7fb2dc');
  channel(35, wet ? '#2f9fe8' : '#9dc9ea');
  // ripples: water, not a road
  c.strokeStyle = wet ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.6)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  for (const [x, y] of bend ? [[36, -5], [20, 6], [3, 13], [-3, 32], [9, 41]] : [[-36, -6], [-19, 7], [0, -6], [18, 7], [36, -5]]) {
    c.moveTo(x - 7, y + 1);
    c.quadraticCurveTo(x - 3.5, y - 5, x, y);
    c.quadraticCurveTo(x + 3.5, y + 5, x + 7, y - 1);
  }
  c.stroke();
}

/** The buoy that marks where the boat has to get to: a flag with a heart. */
function paintGoal(c) {
  c.fillStyle = 'rgba(10,50,110,.25)';
  c.beginPath();
  c.ellipse(0, 26, 46, 9, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#8a5233';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 8);
  c.lineTo(0, -98);
  c.stroke();
  c.fillStyle = vertical(c, -98, -44, [RED.light, RED.base]);
  c.beginPath();
  c.moveTo(3, -98);
  c.quadraticCurveTo(28, -106, 56, -94);
  c.lineTo(46, -70);
  c.lineTo(56, -46);
  c.quadraticCurveTo(28, -56, 3, -46);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(25, -58);
  c.bezierCurveTo(4, -74, 14, -92, 25, -81);
  c.bezierCurveTo(36, -92, 46, -74, 25, -58);
  c.fill();
  for (const [ry, colour] of [[17, WHITE.dark], [15, WHITE.base]]) {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(0, 12, 38, ry, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = RED.base;
  for (const x of [-26, 0, 26]) {
    c.beginPath();
    c.ellipse(x, 14, 7, 11, 0, 0, TAU);
    c.fill();
  }
}

/** The front of the boat; Bubu sits behind it. */
function paintBoat(c) {
  c.fillStyle = 'rgba(10,50,110,.25)';
  c.beginPath();
  c.ellipse(0, 40, 60, 9, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(-66, -12);
  c.quadraticCurveTo(0, 8, 66, -12);
  c.quadraticCurveTo(56, 40, 32, 42);
  c.lineTo(-32, 42);
  c.quadraticCurveTo(-56, 40, -66, -12);
  c.fillStyle = vertical(c, -10, 42, ['#e39a5c', '#b9693a', '#8a4527']);
  c.fill();
  c.save();
  c.clip();
  c.lineWidth = 11;
  c.strokeStyle = WHITE.base;
  c.beginPath();
  c.moveTo(-66, 4);
  c.quadraticCurveTo(0, 25, 66, 4);
  c.stroke();
  c.strokeStyle = RED.base;
  c.setLineDash([12, 12]);
  c.stroke();
  c.setLineDash([]);
  c.restore();
  c.strokeStyle = '#f3bd86';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-65, -12);
  c.quadraticCurveTo(0, 8, 65, -12);
  c.stroke();
}
