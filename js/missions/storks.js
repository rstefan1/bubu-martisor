/**
 * @file Mission: the way of the storks. Bubu flies with the storks from
 * Lake Victoria home to Dobrogea. At every halt the child reads on the
 * compass which way the next one lies.
 */

import { TAU, approach, clamp, easeInOut, lerp } from '../core/math.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { drawFlying } from '../art/bubu.js';
import { RED, vertical } from '../art/colour.js';
import { BOUNDS, paintMap, project } from '../art/map.js';
import { storkSprites } from '../art/stork.js';
import { Cord } from '../art/yarn.js';
import { between, rngFor } from '../core/random.js';
import { Scene, starsFor } from '../scenes/scene.js';

/** The halts: name, place, and the way that leads to them. */
const HALTS = [
  { name: 'Lacul Victoria', at: [33, -1] },
  { name: 'Valea Nilului', at: [31.2, 29.6], way: 'nord' },
  { name: 'Valea Iordanului', at: [35.5, 32.4], way: 'nord-est' },
  { name: 'Golful Iskenderun', at: [36, 37], way: 'nord' },
  { name: 'Istanbul', at: [29, 41.1], way: 'nord-vest' },
  { name: 'Dobrogea', at: [28.6, 44.7], way: 'nord' },
];
const OFFER = [null, ['nord', 'sud', 'est'], ['vest', 'nord-est', 'sud'], ['nord', 'nord-est', 'vest'], ['est', 'sud-vest', 'nord-vest'], ['sud', 'nord', 'est']];
const TRIP = 3;

export class Storks extends Scene {
  constructor(game, step) {
    super(game, step);
    this.halt = 0;
    this.mistakes = 0;
    /** 0…1 while flying to the next halt. */
    this.trip = 0;
    this.points = HALTS.map(h => project(h.at[0], h.at[1]));
    /** What the view shows: its middle on the map, and the scale. */
    this.view = null;
    this.layout();
  }

  layout() {
    const { stage, ui } = this.game;
    const { top, bottom } = ui.freeOverChoices();
    this.top = top + (window.innerHeight < 520 ? 0 : 96 / stage.scale);
    this.bottom = bottom;
    this.cx = stage.width * (stage.upright ? 0.5 : 0.46);
    this.cy = (this.top + bottom) / 2 - (stage.upright ? 0 : 8);
    this.view = null;
    this.rose = stage.upright
      ? { x: stage.width - 150, y: bottom - 160, k: 1.2 }
      : { x: stage.width - 190 * stage.ui ** 0.35, y: (this.top + bottom) / 2 + 30, k: 1.25 * stage.ui ** 0.35 };
  }

  jobs() {
    const { stage } = this.game;
    return [() => {
      this.release();
      const [w, h] = project(BOUNDS.east, BOUNDS.south);
      this.map = makeSprite(0, 0, w, h, Math.min(0.95, stage.pixelRatio * 0.9), paintMap);
      this.table = makeSprite(stage.viewLeft, stage.viewTop, stage.viewRight - stage.viewLeft, stage.viewHeight, Math.min(1, stage.pixelRatio), c => paintTable(c, stage));
    }, () => {
      const ratio = Math.min(2, stage.pixelRatio);
      this.cord = new Cord(15, ratio);
      this.storkPictures = storkSprites(ratio);
      this.rosePicture = makeSprite(-115, -115, 230, 230, Math.min(2, ratio * this.rose.k), paintRose);
    }];
  }

  start() {
    this.ask();
  }

  /** @private */
  ask() {
    const { ui } = this.game;
    const next = this.halt + 1;
    ui.setCounter(`${next} din ${HALTS.length - 1}`);
    ui.showNote(`Următorul popas: ${HALTS[next].name}. În ce direcție zboară berzele?`);
    ui.showChoices(OFFER[next], (i, button) => this.answer(OFFER[next][i] === HALTS[next].way, button));
  }

  /** @private */
  answer(right, button) {
    if (this.trip || this.done) return;
    const { audio, ui } = this.game;
    if (!right) {
      this.mistakes++;
      audio.effect('oops');
      ui.markWrong(button);
      return;
    }
    button.classList.add('right');
    ui.holdChoices(true);
    this.trip = 0.001;
    audio.effect('pop', this.halt + 2);
    audio.effect('whoosh');
  }

  /** @private Where the flock is on the map. */
  place() {
    const a = this.points[this.halt];
    const b = this.points[Math.min(this.halt + 1, this.points.length - 1)];
    const u = easeInOut(clamp(this.trip, 0, 1));
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  }

  update(dt) {
    const { audio, particles, ui, stage } = this.game;
    if (this.trip) {
      this.trip += dt / TRIP;
      if (this.trip >= 1) {
        this.trip = 0;
        this.halt++;
        audio.effect('gold');
        particles.burst('star', this.cx, this.cy, 14, 380, 0.8);
        if (this.halt < HALTS.length - 1) {
          this.ask();
        } else {
          this.done = true;
          ui.hideChoices();
          ui.showNote('Au ajuns acasă, în Dobrogea!');
          audio.effect('win');
          this.later(3, () => this.finish({ stars: starsFor(this.mistakes, 1, 3) }));
        }
      }
    }
    if (this.done && Math.random() < dt * 24) particles.add('petal', stage.viewLeft + Math.random() * stage.width, stage.viewTop - 10, 26, 110 + Math.random() * 60, 0.35 + Math.random() * 0.3, 7, 0, 50);
    const to = this.leg(Math.min(this.halt, HALTS.length - 2));
    if (!this.view) this.view = to;
    for (const k of ['x', 'y', 'k']) this.view[k] = approach(this.view[k], to[k], 2.2, dt);
    particles.update(dt);
  }

  /** @private The view of the way from a halt to the next: both have to be seen. */
  leg(i) {
    const { stage } = this.game;
    const [ax, ay] = this.points[i];
    const [bx, by] = this.points[i + 1];
    const high = (this.bottom - this.top) * (stage.upright ? 0.6 : 0.56);
    const wide = stage.width * (stage.upright ? 0.4 : 0.34);
    return { x: (ax + bx) / 2, y: (ay + by) / 2, k: Math.min(high / Math.abs(by - ay), wide / Math.abs(bx - ax), 1.5) };
  }

  draw(c) {
    const { stage, particles } = this.game;
    const next = Math.min(this.halt + 1, HALTS.length - 1);
    if (!this.view) this.view = this.leg(Math.min(this.halt, HALTS.length - 2));
    const { k } = this.view;
    const [px, py] = this.place();
    const b = this.points[next];
    // the edge of the map stays outside the view, unless the whole map is narrower
    const inside = (v, before, after, size) => (before + after > size ? size / 2 + (before - after) / 2 : clamp(v, before, size - after));
    const fx = inside(this.view.x, (this.cx - stage.viewLeft) / k, (stage.viewRight - this.cx) / k, this.map.w);
    const fy = inside(this.view.y, (this.cy - stage.viewTop) / k, (stage.viewBottom - this.cy) / k, this.map.h);
    const X = x => this.cx + (x - fx) * k;
    const Y = y => this.cy + (y - fy) * k;
    this.drawMap(c, fx, fy, k);

    // the cord over the way flown, dots over the way to come
    for (let i = 0; i < next; i++) {
      const p = this.points[i];
      const q = i === this.halt ? [px, py] : this.points[i + 1];
      this.stretch(c, X(p[0]), Y(p[1]), X(q[0]), Y(q[1]));
    }
    if (!this.done) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.setLineDash([1, 24]);
      c.lineDashOffset = -this.time * 26;
      c.beginPath();
      c.moveTo(X(px), Y(py));
      c.lineTo(X(b[0]), Y(b[1]));
      c.stroke();
      c.setLineDash([]);
    }
    for (let i = 0; i <= next; i++) this.drawHalt(c, X(this.points[i][0]), Y(this.points[i][1]), i, i === next && !this.done);

    // the flock
    const x = X(px);
    const y = Y(py) - 24;
    const a = this.points[this.halt];
    const angle = this.trip ? clamp(Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]) + 40) * 0.35, -0.5, 0.5) : 0;
    const flip = this.trip && b[0] < a[0] - 60 ? -1 : 1;
    const s = 0.8 * stage.ui ** 0.45 * clamp(k / 0.6, 0.72, 1);
    [[-104, -64], [-128, 34], [104, -92]].forEach(([dx, dy], i) => {
      const flap = this.storkPictures[Math.floor(this.time * 6 + i * 1.4) % 4];
      c.save();
      c.translate(x + dx * s * flip, y + dy * s + Math.sin(this.time * 2 + i * 2) * 8);
      c.scale(flip, 1);
      c.rotate(angle);
      c.drawImage(flap.canvas, flap.x * s * 0.82, flap.y * s * 0.82, flap.w * s * 0.82, flap.h * s * 0.82);
      c.restore();
    });
    drawFlying(c, x, y + Math.sin(this.time * 3) * 6, 215 * s, this.time, angle, this.trip > 0 || this.done, flip);
    drawTurned(c, this.rosePicture, this.rose.x, this.rose.y, Math.sin(this.time * 1.1) * 0.02, this.rose.k);
    particles.draw(c);
  }

  /** @private Copies the visible part of the map; where it ends, the table shows. */
  drawMap(c, fx, fy, k) {
    const { map, game: { stage } } = this;
    const l = stage.viewLeft;
    const t = stage.viewTop;
    const r = map.canvas.width / map.w;
    const x0 = Math.max(l, this.cx - fx * k);
    const y0 = Math.max(t, this.cy - fy * k);
    const x1 = Math.min(stage.viewRight, this.cx + (map.w - fx) * k);
    const y1 = Math.min(stage.viewBottom, this.cy + (map.h - fy) * k);
    if (x0 > l + 1 || x1 < stage.viewRight - 1 || y0 > t + 1 || y1 < stage.viewBottom - 1) {
      drawSprite(c, this.table, 0, 0);
      c.fillStyle = 'rgba(60,20,30,.3)';
      c.fillRect(x0 - 8, y0 - 6, x1 - x0 + 30, y1 - y0 + 30);
      c.fillStyle = '#fffaf2';
      c.fillRect(x0 - 16, y0 - 16, x1 - x0 + 32, y1 - y0 + 32);
    }
    const sx = fx + (x0 - this.cx) / k;
    const sy = fy + (y0 - this.cy) / k;
    c.drawImage(map.canvas, sx * r, sy * r, (x1 - x0) / k * r, (y1 - y0) / k * r, x0, y0, x1 - x0, y1 - y0);
  }

  /** @private The cord between two points of the screen. */
  stretch(c, x0, y0, x1, y1) {
    const length = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2);
    if (length < 4) return;
    c.save();
    c.translate(x0, y0);
    c.rotate(Math.atan2(y1 - y0, x1 - x0));
    this.cord.draw(c, 0, length, x => Math.sin(x / length * Math.PI) * -8, 0);
    c.restore();
  }

  /** @private */
  drawHalt(c, x, y, i, wanted) {
    const { ui } = this.game.stage;
    const s = ui ** 0.5 * (wanted ? 1 + Math.sin(this.time * 4) * 0.08 : 1);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x, y, 19 * s, 0, TAU);
    c.fill();
    c.fillStyle = wanted ? '#ffb92b' : RED.base;
    c.beginPath();
    c.arc(x, y, 13 * s, 0, TAU);
    c.fill();
    if (i !== this.halt + 1) return;
    const size = Math.round(29 * ui ** 0.62);
    c.font = `800 ${size}px 'Baloo 2', sans-serif`;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.3;
    c.strokeStyle = '#ffffff';
    c.strokeText(HALTS[i].name, x + 28 * s, y);
    c.fillStyle = '#4a2238';
    c.fillText(HALTS[i].name, x + 28 * s, y);
  }

  /** @private */
  release() {
    [this.map, this.table, this.rosePicture].forEach(releaseSprite);
    if (this.cord) releaseSprite(this.cord.sprite);
    if (this.storkPictures) this.storkPictures.forEach(releaseSprite);
  }

  dispose() {
    this.release();
  }
}

/** The wooden table under the map. */
function paintTable(c, stage) {
  const rng = rngFor('table');
  const step = 128;
  for (let x = stage.viewLeft; x < stage.viewRight; x += step) {
    c.fillStyle = vertical(c, stage.viewTop, stage.viewBottom, rng() < 0.5 ? ['#c98f5e', '#b27748'] : ['#d09a68', '#ba8050']);
    c.fillRect(x, stage.viewTop, step + 1, stage.viewHeight);
    c.strokeStyle = 'rgba(90,45,25,.16)';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const u = x + between(rng, 12, step - 12);
      c.beginPath();
      c.moveTo(u, stage.viewTop);
      c.bezierCurveTo(u + 14, stage.viewTop + 300, u - 14, stage.viewTop + 600, u + 4, stage.viewBottom);
      c.stroke();
    }
    c.fillStyle = 'rgba(90,45,25,.45)';
    c.fillRect(x - 2, stage.viewTop, 4, stage.viewHeight);
  }
}

/** The compass: north is the long red point. */
function paintRose(c) {
  c.fillStyle = 'rgba(70,20,60,.25)';
  c.beginPath();
  c.arc(4, 7, 104, 0, TAU);
  c.fill();
  c.fillStyle = '#fffaf2';
  c.beginPath();
  c.arc(0, 0, 104, 0, TAU);
  c.fill();
  c.strokeStyle = RED.base;
  c.lineWidth = 6;
  c.setLineDash([13, 9]);
  c.beginPath();
  c.arc(0, 0, 97, 0, TAU);
  c.stroke();
  c.setLineDash([]);
  for (const [n, length, width] of [[1, 42, 10], [0, 58, 14]]) {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate(i * TAU / 4 + n * TAU / 8);
      const north = !n && !i;
      c.fillStyle = north ? RED.light : n ? '#d7c4cc' : '#8b7383';
      c.beginPath();
      c.moveTo(0, -length);
      c.lineTo(-width, 0);
      c.lineTo(0, 0);
      c.fill();
      c.fillStyle = north ? RED.base : n ? '#b9a3ad' : '#5d4356';
      c.beginPath();
      c.moveTo(0, -length);
      c.lineTo(width, 0);
      c.lineTo(0, 0);
      c.fill();
      c.restore();
    }
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  [['N', 28], ['NE', 17], ['E', 25], ['SE', 17], ['S', 25], ['SV', 17], ['V', 25], ['NV', 17]].forEach(([name, size], i) => {
    const a = i * TAU / 8;
    c.font = `800 ${size}px 'Baloo 2', sans-serif`;
    c.fillStyle = i ? '#4a2238' : RED.base;
    c.fillText(name, Math.sin(a) * 75, -Math.cos(a) * 75 + 2);
  });
}
