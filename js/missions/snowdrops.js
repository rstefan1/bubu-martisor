/**
 * @file Mission: the glade of snowdrops.
 *
 * The same glade is painted twice, in spring and under snow; the winter
 * picture lies on top and the child rubs it away with a finger, while Bubu
 * flies along and blows the snow with her wings. Snowdrops and sleeping
 * animals come up where enough snow has gone. Exploring cannot go wrong, so
 * there are no mistakes here.
 */

import { TAU, approach, clamp, easeOutBack, lerp } from '../core/math.js';
import { rngFor, between } from '../core/random.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { drawFlying } from '../art/bubu.js';
import { vertical } from '../art/colour.js';
import { crocus, grass, primrose, snowdrop } from '../art/flowers.js';
import { FRIENDS } from '../art/friends.js';
import { Landscape } from '../art/landscape.js';
import { Scene } from '../scenes/scene.js';

const SNOWDROPS = 8;
const FRIEND_NAMES = ['hedgehog', 'snail', 'frog'];
/** Seconds without finding anything before a hidden place glitters. */
const HINT_AFTER = 7;
/** Sample points around a hidden thing, and how many must be clear for it to come up. */
const SAMPLES = 9;
const NEEDED = 5;

export class Snowdrops extends Scene {
  constructor(game, step) {
    super(game, step);
    this.found = 0;
    this.sinceFind = 0;
    this.melt = 0;
    this.stroke = null;
    this.rubbed = 0;
    this.bubu = { x: 200, y: 200, dir: 1, tilt: 0 };
    this.joy = 0;
    this.hidden = this.hide();
    this.layout();
    this.bubu.x = game.stage.width * 0.5;
    this.bubu.y = this.meadowTop - 60;
  }

  /** @private Chooses the hiding places: one each in the cells of a grid of twelve. */
  hide() {
    const cells = [];
    for (let i = 0; i < 12; i++) cells.push(i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    return cells.slice(0, SNOWDROPS + FRIEND_NAMES.length).map((cell, i) => ({
      cell,
      kind: i < SNOWDROPS ? 'snowdrop' : FRIEND_NAMES[i - SNOWDROPS],
      jx: Math.random(), jy: Math.random(),
      clear: new Array(SAMPLES).fill(false),
      age: 0, x: 0, y: 0, variant: i % 3,
    }));
  }

  layout() {
    const { stage, ui } = this.game;
    const { top } = ui.free();
    const height = stage.viewHeight;
    this.groundY = stage.viewTop + height * (stage.upright ? 0.36 : 0.4);
    this.meadowTop = this.groundY + 60;
    this.brush = 74 * stage.ui ** 0.55;
    this.scale = stage.upright ? 1.25 : 1.05;
    const cols = stage.upright ? 3 : 6;
    const rows = 12 / cols;
    const left = 70;
    const right = stage.width - 70;
    const low = stage.viewBottom - 46;
    const high = Math.max(top, this.meadowTop) + 70 * this.scale;
    for (const h of this.hidden) {
      const col = h.cell % cols;
      const row = Math.floor(h.cell / cols);
      h.x = left + (col + 0.22 + h.jx * 0.56) * (right - left) / cols;
      h.y = high + (row + 0.3 + h.jy * 0.6) * (low - high) / rows;
    }
    // the nearer ones are drawn over the further ones
    this.order = this.hidden.slice().sort((a, b) => a.y - b.y);
  }

  jobs() {
    const { stage } = this.game;
    const land = new Landscape(stage, { bloom: 0.5, snowdrops: false });
    land.layout(this.groundY);
    const ratio = Math.min(1.25, stage.pixelRatio);
    const w = stage.viewRight - stage.viewLeft;
    const picture = front => makeSprite(stage.viewLeft, stage.viewTop, w, stage.viewHeight, ratio, c => {
      land.draw(c, 760, front, front > 0 ? 0.75 : 0.1);
      this.paintMeadow(c, front > 0);
    });
    return [...land.jobs(), () => {
      this.release();
      this.base = picture(stage.width * 3);
    }, () => {
      this.snow = picture(-stage.width * 3);
      this.snowCtx = this.snow.canvas.getContext('2d');
      // what was already found stays clear when the screen turns
      for (const h of this.hidden) if (h.age) this.erase(h.x, h.y - 20, 1.7);
      land.dispose();
    }, () => {
      const r = this.brush;
      this.stamp = makeSprite(-r, -r, r * 2, r * 2, 1, c => {
        const g = c.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.55, 'rgba(0,0,0,.8)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(-r, -r, r * 2, r * 2);
      });
      const sharp = Math.min(2, stage.pixelRatio * this.scale);
      this.clumps = [0, 1, 2].map(v => makeSprite(-85, -165, 170, 185, sharp, c => paintClump(c, v)));
      this.friends = {};
      for (const name of FRIEND_NAMES) {
        for (const awake of [false, true]) {
          this.friends[name + awake] = makeSprite(-100, -110, 200, 130, sharp, c => {
            c.fillStyle = 'rgba(20,60,40,.25)';
            c.beginPath();
            c.ellipse(0, 0, 78, 11, 0, 0, TAU);
            c.fill();
            FRIENDS[name](c, awake);
          });
        }
      }
    }];
  }

  /** @private The wide glade in front of the hills. */
  paintMeadow(c, spring) {
    const { stage } = this.game;
    const l = stage.viewLeft;
    const r = stage.viewRight;
    const y0 = this.groundY + 70;
    const y1 = stage.viewBottom;
    const colours = spring ? ['rgba(108,196,82,0)', '#6bc152', '#58b04b', '#3f9d49', '#2f8a4a'] : ['rgba(238,243,255,0)', '#eef3ff', '#e6edfd', '#d6e1f8', '#c3d1f3'];
    const g = c.createLinearGradient(0, y0, 0, y1);
    [0, 0.1, 0.35, 0.7, 1].forEach((at, i) => g.addColorStop(at, colours[i]));
    c.fillStyle = g;
    c.fillRect(l, y0, r - l, y1 - y0);
    const rng = rngFor('glade');
    const area = (r - l) * (y1 - y0) / 1000;
    for (let i = 0; i < area * 0.24; i++) {
      const x = l + rng() * (r - l);
      const y = y0 + 30 + rng() * (y1 - y0 - 30);
      c.fillStyle = spring ? (i & 1 ? 'rgba(215,255,140,.2)' : 'rgba(20,105,60,.14)') : (i & 1 ? 'rgba(255,255,255,.75)' : 'rgba(125,150,215,.13)');
      c.beginPath();
      c.ellipse(x, y, between(rng, 12, 42), between(rng, 3, 8), 0, 0, TAU);
      c.fill();
    }
    if (spring) {
      const things = [];
      for (let i = 0; i < area * 0.075; i++) things.push([l + 20 + rng() * (r - l - 40), y0 + 40 + rng() * (y1 - y0 - 30), rng()]);
      things.sort((a, b) => a[1] - b[1]);
      const near = 82 * this.scale;
      for (const [x, y, kind] of things) {
        // the hiding places stay free of other flowers
        if (this.hidden.some(h => Math.abs(h.x - x) < near && y > h.y - near && y < h.y + 40)) continue;
        const k = 0.8 + 0.5 * (y - y0) / (y1 - y0);
        if (kind < 0.72) grass(c, x, y, 30 * k + rng() * 16, rng, '#a8e063', '#358f47');
        else if (kind < 0.86) crocus(c, x, y, 36 * k, kind < 0.79 ? '#9a63d8' : '#ffb52e');
        else primrose(c, x, y, 34 * k, rng, kind < 0.93 ? '#ffd84a' : '#ff9db8');
      }
      return;
    }
    // little heaps: one over each hiding place, and a few that hide nothing
    const heaps = this.hidden.map(h => [h.x, h.y]);
    for (let i = 0; i < 5; i++) heaps.push([l + (0.1 + rng() * 0.8) * (r - l), y0 + 60 + rng() * (y1 - y0 - 110)]);
    heaps.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of heaps) {
      const s = this.scale * between(rng, 0.92, 1.12);
      c.fillStyle = 'rgba(120,145,215,.26)';
      c.beginPath();
      c.ellipse(x + 9 * s, y + 6 * s, 92 * s, 15 * s, 0, 0, TAU);
      c.fill();
      c.fillStyle = vertical(c, y - 48 * s, y + 10 * s, ['#ffffff', '#f3f6ff', '#dbe4fa']);
      c.beginPath();
      c.moveTo(x - 90 * s, y + 6 * s);
      c.bezierCurveTo(x - 56 * s, y - 2 * s, x - 44 * s, y - 48 * s, x - 4 * s, y - 48 * s);
      c.bezierCurveTo(x + 40 * s, y - 48 * s, x + 54 * s, y - 4 * s, x + 90 * s, y + 6 * s);
      c.quadraticCurveTo(x, y + 20 * s, x - 90 * s, y + 6 * s);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    for (let i = 0; i < area * 0.3; i++) c.fillRect(l + rng() * (r - l), y0 + 20 + rng() * (y1 - y0), 3, 3);
  }

  start() {
    this.count();
  }

  /** @private */
  count() {
    this.game.ui.setCounter(`${this.found} din ${this.hidden.length}`);
  }

  down(p) {
    this.stroke = { x: p.x, y: p.y };
    this.rub(p.x, p.y);
  }

  move(p) {
    // a mouse blows the snow away without pressing, like a finger
    if (this.done || (p.touch && !this.game.input.down)) return;
    if (!this.stroke) this.stroke = { x: p.x, y: p.y };
    const dx = p.x - this.stroke.x;
    const dy = p.y - this.stroke.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const step = this.brush * 0.4;
    // a jump across the screen is a new stroke, not a line
    const n = d > 900 ? 1 : Math.floor(d / step);
    if (n < 1) return;
    for (let i = 1; i <= n; i++) this.rub(this.stroke.x + dx * i / n, this.stroke.y + dy * i / n);
    this.stroke.x = p.x;
    this.stroke.y = p.y;
    if (Math.abs(dx) > 4) this.bubu.dir = dx > 0 ? 1 : -1;
  }

  up(p) {
    if (p.touch) this.stroke = null;
  }

  /** @private */
  erase(x, y, k = 1) {
    const c = this.snowCtx;
    c.globalCompositeOperation = 'destination-out';
    drawSprite(c, this.stamp || makeSolid(this.brush), x, y, k);
  }

  /** @private Clears the snow around a point and looks what was under it. */
  rub(x, y) {
    if (this.done) return;
    const { particles, audio } = this.game;
    this.erase(x, y);
    this.rubbed++;
    if (this.rubbed % 3 === 0) audio.effect('snow');
    if (y > this.groundY) for (let i = 0; i < 2; i++) particles.add('snow', x + (Math.random() - 0.5) * this.brush, y, (Math.random() - 0.5) * 260, -120 - Math.random() * 170, 0.3 + Math.random() * 0.45, 0.8, 520);
    const reach = (this.brush * 0.86) ** 2;
    for (const h of this.hidden) {
      if (h.age) continue;
      let n = 0;
      for (let i = 0; i < SAMPLES; i++) {
        if (!h.clear[i]) {
          const a = i / (SAMPLES - 1) * TAU;
          const r = i === SAMPLES - 1 ? 0 : 46 * this.scale;
          const sx = h.x + Math.cos(a) * r - x;
          const sy = h.y - 18 + Math.sin(a) * r * 0.55 - y;
          h.clear[i] = sx * sx + sy * sy < reach;
        }
        if (h.clear[i]) n++;
      }
      if (n >= NEEDED) this.reveal(h);
    }
  }

  /** @private */
  reveal(h) {
    const { audio, particles } = this.game;
    h.age = 0.001;
    this.found++;
    this.sinceFind = 0;
    this.joy = 1.2;
    this.erase(h.x, h.y - 24 * this.scale, 1.35);
    audio.effect('pop', this.found + 1);
    particles.burst('star', h.x, h.y - 50, 8, 260, 0.7);
    if (h.kind !== 'snowdrop') this.later(0.9, () => audio.effect('chirp'));
    this.count();
    if (this.found === this.hidden.length) {
      this.done = true;
      this.later(0.7, () => {
        this.melt = 0.001;
        audio.effect('whoosh');
      });
      this.later(3.2, () => this.finish({ stars: 3 }));
    }
  }

  update(dt) {
    const { stage, particles, audio } = this.game;
    this.joy -= dt;
    this.sinceFind += dt;
    for (const h of this.hidden) if (h.age) h.age += dt;
    if (this.melt) {
      this.melt += dt;
      if (Math.random() < dt * 34) particles.add('petal', stage.viewLeft + Math.random() * stage.width * 1.1, stage.viewTop - 20, -30, 130 + Math.random() * 90, 0.4 + Math.random() * 0.3, 6, 0, 60);
    }
    // Bubu keeps up with the finger, a little above it
    const s = this.stroke;
    const tx = s ? s.x - this.bubu.dir * 96 : stage.width * 0.5;
    const ty = s ? s.y - 120 : this.meadowTop - 40;
    const x = this.bubu.x;
    this.bubu.x = approach(this.bubu.x, clamp(tx, 90, stage.width - 90), 6, dt);
    this.bubu.y = approach(this.bubu.y, Math.max(ty, stage.viewTop + 190), 6, dt);
    this.bubu.tilt = approach(this.bubu.tilt, clamp((this.bubu.x - x) / Math.max(dt, 0.001) / 2400, -0.25, 0.25), 8, dt);
    if (this.sinceFind > HINT_AFTER && !this.done && Math.random() < dt * 6) {
      const h = this.hidden.find(q => !q.age);
      if (h) particles.add('star', h.x + (Math.random() - 0.5) * 100, h.y - 20 - Math.random() * 50, 0, -26, 0.55, 1);
    }
    if (Math.random() < dt * 0.25) audio.effect('chirp');
    particles.update(dt);
  }

  draw(c) {
    const { particles } = this.game;
    drawSprite(c, this.base, 0, 0);
    if (this.melt < 1.6) {
      c.globalAlpha = 1 - clamp(this.melt / 1.6, 0, 1);
      drawSprite(c, this.snow, 0, 0);
      c.globalAlpha = 1;
    }
    for (const h of this.order) {
      if (!h.age) continue;
      const k = this.scale * Math.max(0.02, easeOutBack(clamp(h.age / 0.55, 0, 1)));
      if (h.kind === 'snowdrop') {
        const sway = Math.sin(this.time * 1.5 + h.x) * 0.035;
        drawTurned(c, this.clumps[h.variant], h.x, h.y, sway, k * lerp(1.25, 1, clamp(h.age / 0.55, 0, 1)), k);
      } else {
        const awake = h.age > 0.9 && (this.time + h.x) % 4.1 > 0.14;
        const hop = h.age > 0.9 && h.age < 1.7 ? Math.abs(Math.sin((h.age - 0.9) * Math.PI / 0.4)) * 26 : 0;
        drawSprite(c, this.friends[h.kind + awake], h.x, h.y - hop, k * 0.88);
      }
    }
    const by = this.bubu.y + Math.sin(this.time * 4) * 7;
    drawFlying(c, this.bubu.x, by, 236 * (this.game.stage.upright ? 1.3 : 1.05), this.time * 1.25, this.bubu.tilt * this.bubu.dir, this.joy > 0 || this.done, this.bubu.dir);
    particles.draw(c);
  }

  /** @private */
  release() {
    [this.base, this.snow, this.stamp].forEach(releaseSprite);
    if (this.clumps) this.clumps.forEach(releaseSprite);
    if (this.friends) Object.keys(this.friends).forEach(k => releaseSprite(this.friends[k]));
  }

  dispose() {
    this.release();
  }
}

/** A plain round stamp, for the moment before the soft one is painted. */
function makeSolid(r) {
  return makeSprite(-r, -r, r * 2, r * 2, 0.5, c => {
    c.beginPath();
    c.arc(0, 0, r * 0.9, 0, TAU);
    c.fill();
  });
}

/** Three snowdrops and their grass. */
function paintClump(c, variant) {
  const rng = rngFor('clump' + variant);
  c.fillStyle = 'rgba(20,80,50,.25)';
  c.beginPath();
  c.ellipse(0, 3, 62, 11, 0, 0, TAU);
  c.fill();
  grass(c, -26, 5, 44, rng, '#a8e063', '#358f47');
  snowdrop(c, -24, 2, 108 + variant * 6, -1, 0.7);
  snowdrop(c, 24, 4, 118 - variant * 5, 1, 0.9);
  snowdrop(c, -2, 7, 146, variant === 1 ? -1 : 1, 1);
  grass(c, 26, 9, 38, rng, '#a8e063', '#358f47');
}
