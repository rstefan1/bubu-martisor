/**
 * @file Mission: braid the cord. Four rows of beads follow a rule; the child
 * finds the beads that are missing. When a row is right, the two loose
 * strands twist into one cord. At the end the wind steals it.
 */

import { TAU, clamp, easeOutBack, lerp, smoothstep } from '../core/math.js';
import { rngFor } from '../core/random.js';
import { drawSprite, makeSprite, releaseSprite } from '../core/offscreen.js';
import { Companion } from '../art/bubu.js';
import { RED, WHITE, ball, fade, vertical } from '../art/colour.js';
import { fir, house } from '../art/nature.js';
import { Cord } from '../art/yarn.js';
import { paintBead, paintYarnBall } from '../scenes/flight.js';
import { Scene, starsFor } from '../scenes/scene.js';

/**
 * The rows, one letter a bead: r red, w white, h heart, c clover. The last
 * three are missing. From a simple alternation to a pattern that grows.
 */
const ROWS = [
  { beads: 'rwrwrwrw', offer: 'rwh' },
  { beads: 'rrwrrwrrw', offer: 'wrc' },
  { beads: 'rwhrwhrwh', offer: 'hrw' },
  { beads: 'rcrccrcccr', offer: 'crw' },
];
const GAPS = 3;
/** Seconds the strands take to twist. */
const TWIST = 1.5;

const BEADS = {
  r: c => paintBead(c, 40, '#ff868c', '#c1122d'),
  w: c => paintBead(c, 40, '#ffffff', '#ecc9d2'),
  h(c) {
    c.beginPath();
    c.moveTo(0, 42);
    c.bezierCurveTo(-62, 4, -50, -42, -22, -42);
    c.bezierCurveTo(-8, -42, 0, -31, 0, -25);
    c.bezierCurveTo(0, -31, 8, -42, 22, -42);
    c.bezierCurveTo(50, -42, 62, 4, 0, 42);
    c.fillStyle = ball(c, 0, -4, 54, '#fff0a0', '#f0a01c');
    c.fill();
    c.strokeStyle = 'rgba(150,80,10,.4)';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.beginPath();
    c.ellipse(-23, -23, 6, 10, 0.6, 0, TAU);
    c.fill();
  },
  c(c) {
    c.strokeStyle = '#2b7a40';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 4);
    c.quadraticCurveTo(4, 26, 14, 40);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate(i * TAU / 4 + TAU / 8);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-34, -14, -24, -44, -9, -40);
      c.quadraticCurveTo(-2, -39, 0, -32);
      c.quadraticCurveTo(2, -39, 9, -40);
      c.bezierCurveTo(24, -44, 34, -14, 0, 0);
      c.fillStyle = vertical(c, -42, 0, ['#8ae07a', '#2f9a4c']);
      c.fill();
      c.strokeStyle = 'rgba(20,90,45,.45)';
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
    }
  },
};

export class Braid extends Scene {
  constructor(game, step) {
    super(game, step);
    this.bubu = new Companion();
    this.row = 0;
    this.filled = 0;
    this.mistakes = 0;
    this.twist = 0;
    this.twisting = false;
    /** Seconds since each missing bead was put in place. */
    this.placed = [0, 0, 0];
    this.stolen = 0;
    this.layout();
  }

  layout() {
    const { stage, ui } = this.game;
    const { top, bottom } = ui.freeOverChoices();
    const height = stage.viewBottom - stage.viewTop;
    this.tableY = stage.upright ? stage.viewTop + height * 0.6 : bottom - 158;
    // the cord lies in front, between Bubu and the choices
    this.cordY = stage.upright ? lerp(this.tableY, bottom, 0.56) : bottom - 72;
    this.bubuSize = stage.upright ? 400 : Math.min(300, (this.tableY - top) * 0.78);
    this.bubuX = stage.upright ? stage.width / 2 : stage.width * 0.2;
    if (this.cord) this.offer();
  }

  jobs() {
    const { stage } = this.game;
    const ratio = Math.min(1.6, stage.pixelRatio);
    return [() => {
      releaseSprite(this.room);
      const w = stage.viewRight - stage.viewLeft;
      this.room = makeSprite(stage.viewLeft, stage.viewTop, w, stage.viewHeight, ratio, c => paintRoom(c, stage, this.tableY));
    }, () => {
      this.release();
      this.cord = new Cord(24, stage.pixelRatio);
      this.beads = {};
      for (const k of Object.keys(BEADS)) this.beads[k] = makeSprite(-50, -50, 100, 100, stage.pixelRatio, BEADS[k]);
      this.curtain = makeSprite(-16, -16, 32, 32, 2, c => paintGap(c));
    }];
  }

  /** @private */
  release() {
    if (this.cord) releaseSprite(this.cord.sprite);
    if (this.beads) Object.keys(this.beads).forEach(k => releaseSprite(this.beads[k]));
    releaseSprite(this.curtain);
  }

  get beadsNow() {
    return ROWS[this.row].beads;
  }

  start() {
    this.offer();
  }

  /** @private Shows the beads to choose from. */
  offer() {
    if (this.done || this.twisting || this.stolen) return;
    const { ui } = this.game;
    ui.showChoices(ROWS[this.row].offer.split('').map(k => beadPicture(k)), (i, button) => this.choose(i, button));
    ui.setCounter(`${this.row + 1} din ${ROWS.length}`);
  }

  /** @private */
  choose(i, button) {
    if (this.twisting || this.done) return;
    const { audio, particles } = this.game;
    const beads = this.beadsNow;
    const at = beads.length - GAPS + this.filled;
    if (ROWS[this.row].offer[i] !== beads[at]) {
      this.mistakes++;
      audio.effect('oops');
      this.bubu.wonder();
      this.game.ui.markWrong(button);
      return;
    }
    this.placed[this.filled] = 0.001;
    this.filled++;
    audio.effect('pop', this.filled + this.row);
    const p = this.place(at);
    particles.burst('glow', p.x, p.y, 8, 220, 0.6);
    if (this.filled === GAPS) this.finishRow();
  }

  /** @private */
  finishRow() {
    this.twisting = true;
    this.game.ui.holdChoices(true);
    this.bubu.cheer(2);
    this.later(0.35, () => this.game.audio.effect('twist'));
    this.later(TWIST + 1.1, () => {
      if (this.row === ROWS.length - 1) {
        this.steal();
        return;
      }
      this.row++;
      this.filled = 0;
      this.placed = [0, 0, 0];
      this.twist = 0;
      this.twisting = false;
      this.offer();
    });
  }

  /** @private The wind comes in through the window and takes the cord. */
  steal() {
    const { ui, audio } = this.game;
    ui.hideChoices();
    this.done = true;
    this.stolen = 0.001;
    audio.effect('wind');
    this.later(0.5, () => this.bubu.wonder(4));
    this.later(3, () => this.finish({ stars: starsFor(this.mistakes, 1, 4) }));
  }

  /** @private Where a bead of the row lies. */
  place(i) {
    const { stage } = this.game;
    const n = this.beadsNow.length;
    const gap = Math.min(112, (stage.width - 90) / n);
    const x = stage.width / 2 + (i - (n - 1) / 2) * gap;
    return { x, y: this.sag(x), gap };
  }

  /** @private The cord hangs a little between its ends. */
  sag(x) {
    const { stage } = this.game;
    const u = x / stage.width * 2 - 1;
    return this.cordY + 16 * (1 - u * u);
  }

  update(dt) {
    const { stage, particles } = this.game;
    this.bubu.update(dt);
    if (this.twisting && this.twist < 1) this.twist = Math.min(1, this.twist + dt / TWIST);
    for (let i = 0; i < GAPS; i++) if (this.placed[i]) this.placed[i] += dt;
    if (this.stolen) {
      this.stolen += dt;
      if (Math.random() < dt * 40) {
        const w = this.window();
        particles.add('snow', w.x + (Math.random() - 0.5) * 120, w.y + (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 700, 80 + Math.random() * 260, 0.3 + Math.random() * 0.6, 1.8, 60, 90);
      }
    }
    particles.update(dt);
  }

  /** @private The middle of the window. */
  window() {
    return windowOf(this.game.stage, this.tableY);
  }

  draw(c) {
    const { stage, particles } = this.game;
    drawSprite(c, this.room, 0, 0);
    this.drawSnowOutside(c);
    this.bubu.draw(c, this.bubuX, this.tableY + (stage.upright ? 40 : 34), this.bubuSize);
    this.drawRow(c);
    particles.draw(c);
  }

  /** @private A few flakes behind the glass. */
  drawSnowOutside(c) {
    const w = this.window();
    c.fillStyle = '#ffffff';
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const u = (i * 0.618) % 1;
      const v = (this.time * (0.07 + (i % 4) * 0.02) + i * 0.37) % 1;
      const x = w.x + (u - 0.5) * w.w * 0.84 + Math.sin(this.time + i) * 7;
      const y = w.y + (v - 0.5) * w.h * 0.84;
      // not in front of the bars of the window
      if (Math.abs(x - w.x) < 12 || Math.abs(y - w.y) < 12) continue;
      c.moveTo(x + 4, y);
      c.arc(x, y, 2.4 + (i % 3), 0, TAU);
    }
    c.fill();
  }

  /** @private The strands, the cord and the beads. */
  drawRow(c) {
    const { stage } = this.game;
    const left = stage.viewLeft - 30;
    const right = stage.viewRight + 30;
    if (this.stolen) {
      this.drawStolen(c);
      return;
    }
    const seam = lerp(left - 140, right + 140, smoothstep(0, 1, this.twist));
    if (seam < right) {
      // two loose strands, waving around each other
      for (const [tone, phase] of [[WHITE, 0], [RED, Math.PI]]) {
        const line = () => {
          c.beginPath();
          for (let x = Math.max(left, seam - 20); x <= right; x += 16) {
            const open = smoothstep(seam - 20, seam + 260, x);
            const y = this.sag(x) + Math.sin(x / 74 + phase + Math.sin(this.time * 0.9) * 0.16) * lerp(5, 17, open);
            c.lineTo(x, y);
          }
          c.stroke();
        };
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = tone.dark;
        c.lineWidth = 14;
        line();
        c.strokeStyle = tone.base;
        c.lineWidth = 9.5;
        line();
        c.strokeStyle = tone.light;
        c.lineWidth = 3;
        line();
      }
    }
    if (seam > left) this.cord.draw(c, left, Math.min(right, seam), x => this.sag(x), 0);
    const beads = this.beadsNow;
    const known = beads.length - GAPS;
    for (let i = 0; i < beads.length; i++) {
      const p = this.place(i);
      const k = p.gap / 94;
      const jump = this.twisting ? Math.sin(clamp((this.twist * (beads.length + 4) - i) / 3, 0, 1) * Math.PI) * 34 : 0;
      if (i < known + this.filled) {
        const age = i < known ? 9 : this.placed[i - known];
        const pop = age < 0.3 ? Math.max(0.1, easeOutBack(age / 0.3)) : 1;
        drawSprite(c, this.beads[beads[i]], p.x, p.y - jump, k * pop);
      } else {
        const now = i === known + this.filled;
        drawSprite(c, this.curtain, p.x, p.y, k * 2.5 * (now ? 1.1 + Math.sin(this.time * 4) * 0.06 : 0.95));
      }
    }
  }

  /** @private The cord flies out through the window, waving. */
  drawStolen(c) {
    const { stage } = this.game;
    const w = this.window();
    const u = clamp(this.stolen / 2.5, 0, 1);
    const pull = u * u * (3 - 2 * u);
    const n = 46;
    const length = stage.width + 100;
    const at = s => {
      // each point follows the one ahead of it towards the window
      const v = clamp(pull * 1.9 - s * 0.9, 0, 1);
      const e = v * v * (3 - 2 * v);
      const x0 = stage.width / 2 + (0.5 - s) * length;
      const y0 = this.sag(clamp(x0, 0, stage.width));
      const wave = Math.sin(s * 11 - this.time * 9) * 46 * Math.sin(Math.min(1, v * 1.6) * Math.PI) * (1 - e);
      return [lerp(x0, w.x, e), lerp(y0, w.y - 10, e) - Math.sin(e * Math.PI) * 90 + wave, v];
    };
    c.lineCap = c.lineJoin = 'round';
    for (const [width, colour] of [[19, RED.dark], [14, RED.base]]) {
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const [x, y, v] = at(i / n);
        if (v < 1) c.lineTo(x, y);
      }
      c.stroke();
    }
    // the white strand, as slanted stitches
    c.strokeStyle = WHITE.base;
    c.lineWidth = 7.5;
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const [x, y, v] = at(i / (n * 2));
      if (v >= 0.99) continue;
      c.moveTo(x - 5, y + 5);
      c.lineTo(x + 5, y - 5);
    }
    c.stroke();
  }

  dispose() {
    this.release();
    releaseSprite(this.room);
  }
}

/** A bead as a small picture for a button. */
function beadPicture(kind) {
  const canvas = document.createElement('canvas');
  const size = window.innerHeight < 520 ? 50 : window.innerWidth < 640 ? 62 : 82;
  canvas.width = canvas.height = size * 2;
  canvas.style.width = canvas.style.height = size + 'px';
  const c = canvas.getContext('2d');
  const k = size * 2 / 96;
  c.setTransform(k, 0, 0, k, size, size);
  BEADS[kind](c);
  return canvas;
}

/** The place of a missing bead. */
function paintGap(c) {
  c.fillStyle = 'rgba(255,250,242,.92)';
  c.beginPath();
  c.arc(0, 0, 12.5, 0, TAU);
  c.fill();
  c.strokeStyle = RED.base;
  c.lineWidth = 1.6;
  c.setLineDash([3.4, 2.6]);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = RED.base;
  c.font = "800 16px 'Baloo 2', sans-serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('?', 0, 1.2);
}

/** Where the window of the room is. */
function windowOf(stage, tableY) {
  const top = stage.viewTop;
  if (stage.upright) {
    const h = (tableY - top) * 0.44;
    return { x: stage.width * 0.5, y: top + (tableY - top) * 0.38, w: Math.min(600, h * 1.15), h };
  }
  const h = (tableY - top) * 0.62;
  return { x: stage.width * 0.53, y: top + (tableY - top) * 0.52, w: h * 1.25, h };
}

/** Bubu's room on the last evening of winter. */
function paintRoom(c, stage, tableY) {
  const l = stage.viewLeft;
  const r = stage.viewRight;
  const top = stage.viewTop;
  const rng = rngFor('room');
  // wooden walls, warm from the lamp
  c.fillStyle = vertical(c, top, tableY, ['#8a5048', '#b87150', '#cf8a5c']);
  c.fillRect(l, top, r - l, tableY - top);
  const plank = 86;
  for (let y = tableY - plank; y > top - plank; y -= plank) {
    c.fillStyle = fade('#5d2a30', 0.32);
    c.fillRect(l, y, r - l, 5);
    c.fillStyle = 'rgba(255,214,160,.16)';
    c.fillRect(l, y + 5, r - l, 4);
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = fade('#6b3230', 0.12);
      c.lineWidth = 2;
      const x = l + rng() * (r - l);
      const yy = y + 16 + rng() * (plank - 26);
      c.beginPath();
      c.moveTo(x, yy);
      c.quadraticCurveTo(x + 90, yy + (rng() - 0.5) * 16, x + 120 + rng() * 170, yy);
      c.stroke();
    }
  }
  paintWindow(c, windowOf(stage, tableY));
  const w = windowOf(stage, tableY);
  if (stage.upright) {
    // the free wall is between the window and the table
    paintCalendar(c, stage.width * 0.855, lerp(w.y + w.h / 2 + 40, tableY - 150, 0.5), 0.86);
  } else {
    paintCalendar(c, w.x + w.w * 0.5 + 185, w.y - 22, clamp(w.h / 330, 0.75, 1.1));
    paintShelf(c, stage.width * 0.2, top + (tableY - top) * 0.3, 270);
  }

  // the table
  const cloth = tableY + 26;
  c.fillStyle = vertical(c, tableY, stage.viewBottom, ['#a4643f', '#7d4430', '#5f2f2b']);
  c.fillRect(l, tableY, r - l, stage.viewBottom - tableY);
  c.fillStyle = 'rgba(255,220,170,.35)';
  c.fillRect(l, tableY, r - l, 7);
  // a woven runner with red stitching, like the towels of Bucovina
  c.fillStyle = vertical(c, cloth, stage.viewBottom, ['#fff8ec', '#f1ddcb', '#dfc3b4']);
  c.fillRect(l, cloth, r - l, stage.viewBottom - cloth);
  if (stage.upright) band(c, l, r, cloth + 26, 8);

  // the lamp's light, a basket of yarn
  const lx = stage.upright ? stage.width * 0.13 : stage.width * 0.9;
  const s = stage.upright ? 0.8 : 1;
  const glow = c.createRadialGradient(lx, tableY - 120 * s, 20, lx, tableY - 120 * s, 760);
  glow.addColorStop(0, 'rgba(255,225,140,.6)');
  glow.addColorStop(0.35, 'rgba(255,190,110,.2)');
  glow.addColorStop(1, 'rgba(255,170,100,0)');
  c.fillStyle = glow;
  c.fillRect(l, top, r - l, stage.viewBottom - top);
  // darker corners, and nothing in front of what stands on the table
  const shade = c.createRadialGradient(stage.width / 2, tableY - 100, 300, stage.width / 2, tableY - 100, Math.max(stage.width, stage.viewHeight) * 0.75);
  shade.addColorStop(0, 'rgba(60,15,50,0)');
  shade.addColorStop(1, 'rgba(60,15,50,.42)');
  c.fillStyle = shade;
  c.fillRect(l, top, r - l, tableY - top);
  paintBasket(c, stage.upright ? stage.width * 0.84 : stage.width * 0.78, tableY + 34, s * 0.95);
  paintLamp(c, lx, tableY + 28, s);
}

/** A row of cross-stitched diamonds. */
export function band(c, l, r, y, u, red = RED.base, dark = '#3a2030') {
  const step = u * 8;
  for (let x = l; x < r; x += step) {
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const d = Math.abs(i) + Math.abs(j);
        if (d === 3 || d === 1) stitch(c, x + step / 2 + i * u, y + 3 * u + j * u, u, d === 1 ? dark : red);
      }
    }
    stitch(c, x, y + 3 * u, u, dark);
    stitch(c, x, y + 2 * u, u, red);
    stitch(c, x, y + 4 * u, u, red);
  }
}

function stitch(c, x, y, u, colour) {
  c.strokeStyle = colour;
  c.lineWidth = u * 0.34;
  c.lineCap = 'round';
  const d = u * 0.34;
  c.beginPath();
  c.moveTo(x - d, y - d);
  c.lineTo(x + d, y + d);
  c.moveTo(x + d, y - d);
  c.lineTo(x - d, y + d);
  c.stroke();
}

function paintWindow(c, w) {
  const x = w.x - w.w / 2;
  const y = w.y - w.h / 2;
  c.save();
  c.beginPath();
  c.rect(x, y, w.w, w.h);
  c.clip();
  c.fillStyle = vertical(c, y, y + w.h, ['#1e2f70', '#4a5cae', '#a08fce', '#e9b6c8']);
  c.fillRect(x, y, w.w, w.h);
  const rng = rngFor('stars');
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 34; i++) c.fillRect(x + rng() * w.w, y + rng() * w.h * 0.5, 2.6, 2.6);
  const mx = x + w.w * 0.75;
  const my = y + w.h * 0.24;
  const g = c.createRadialGradient(mx, my, 8, mx, my, w.h * 0.3);
  g.addColorStop(0, 'rgba(255,246,205,.8)');
  g.addColorStop(1, 'rgba(255,246,205,0)');
  c.fillStyle = g;
  c.fillRect(x, y, w.w, w.h);
  c.fillStyle = ball(c, mx, my, w.h * 0.085, '#fffef0', '#ffe6a0');
  c.beginPath();
  c.arc(mx, my, w.h * 0.085, 0, TAU);
  c.fill();
  // hills under snow, with a lit house
  for (const [lift, a, b, wave] of [[0.36, '#9aa6dd', '#c5bfe6', 0.5], [0.24, '#dfe5fb', '#b9c3ee', 2.1]]) {
    if (wave > 1) for (const [u, h] of [[0.12, 0.3], [0.24, 0.22], [0.9, 0.27]]) fir(c, x + w.w * u, y + w.h * 0.86, w.h * h, false, '#7d88c4', 0.25);
    c.fillStyle = vertical(c, y + w.h * (1 - lift), y + w.h, [a, b]);
    c.beginPath();
    c.moveTo(x, y + w.h);
    for (let i = 0; i <= 20; i++) c.lineTo(x + w.w * i / 20, y + w.h * (1 - lift + 0.045 * Math.sin(i * 0.42 + wave)));
    c.lineTo(x + w.w, y + w.h);
    c.fill();
  }
  house(c, x + w.w * 0.56, y + w.h * 0.93, w.h * 0.27, false, '#6c78bb', 0.16);
  c.restore();
  // the frame, with snow on the sill
  const frame = (colour, t, d) => {
    c.strokeStyle = colour;
    c.lineWidth = t;
    c.strokeRect(x + d, y + d, w.w - 2 * d, w.h - 2 * d);
    c.beginPath();
    c.moveTo(w.x + d * 0.2, y);
    c.lineTo(w.x + d * 0.2, y + w.h);
    c.moveTo(x, w.y + d * 0.2);
    c.lineTo(x + w.w, w.y + d * 0.2);
    c.lineWidth = t * 0.55;
    c.stroke();
  };
  frame('#7a3f2c', 30, 0);
  frame('#f3e4d2', 20, -1);
  frame('rgba(255,255,255,.7)', 5, -5);
  c.fillStyle = '#ffffff';
  for (const [sx, sy] of [[x, w.y - 8], [w.x, w.y - 8], [x, y + w.h - 10], [w.x, y + w.h - 10]]) {
    c.beginPath();
    c.moveTo(sx + 11, sy);
    c.quadraticCurveTo(sx + w.w * 0.12, sy - 20, sx + w.w * 0.27, sy - 7);
    c.quadraticCurveTo(sx + w.w * 0.4, sy - 15, sx + w.w * 0.5 - 11, sy);
    c.fill();
  }
  c.fillStyle = vertical(c, y + w.h + 10, y + w.h + 42, ['#fff3e2', '#c9a184']);
  c.fillRect(x - 34, y + w.h + 12, w.w + 68, 24);
  // curtains tied at the sides
  for (const s of [-1, 1]) {
    c.save();
    c.translate(w.x + s * (w.w / 2 + 34), y - 36);
    c.scale(-s, 1);
    const h = w.h + 40;
    const spread = w.w * 0.3;
    c.beginPath();
    c.moveTo(-22, 0);
    c.lineTo(spread, 0);
    c.quadraticCurveTo(spread * 0.8, h * 0.4, 10, h * 0.6);
    c.quadraticCurveTo(26, h * 0.8, 34, h);
    c.lineTo(-24, h);
    c.closePath();
    c.fillStyle = (() => {
      const cg = c.createLinearGradient(-22, 0, spread, 0);
      ['#fffaf2', '#efd9d0', '#fffaf2', '#ecd3cc', '#fff6ee'].forEach((k, i) => cg.addColorStop(i / 4, k));
      return cg;
    })();
    c.fill();
    c.strokeStyle = 'rgba(160,90,90,.25)';
    c.lineWidth = 3;
    for (const u of [0.25, 0.5, 0.75]) {
      c.beginPath();
      c.moveTo(-22 + (spread + 22) * u, 6);
      c.quadraticCurveTo(spread * u, h * 0.35, -6 + 12 * u, h * 0.6);
      c.stroke();
    }
    c.strokeStyle = RED.base;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(-24, h - 14);
    c.lineTo(33, h - 14);
    c.stroke();
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(-23, h * 0.6);
    c.lineTo(14, h * 0.6);
    c.stroke();
    c.restore();
  }
  c.strokeStyle = '#6b3527';
  c.lineWidth = 15;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 78, y - 40);
  c.lineTo(x + w.w + 78, y - 40);
  c.stroke();
  c.fillStyle = '#e8b64a';
  for (const u of [x - 80, x + w.w + 80]) {
    c.beginPath();
    c.arc(u, y - 40, 14, 0, TAU);
    c.fill();
  }
}

/** The page of the calendar: the last day of winter. */
function paintCalendar(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.rotate(0.03);
  c.fillStyle = 'rgba(50,10,30,.3)';
  c.fillRect(-66, -76, 144, 176);
  c.fillStyle = '#fffaf0';
  c.fillRect(-72, -84, 144, 176);
  c.fillStyle = RED.base;
  c.fillRect(-72, -84, 144, 48);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  c.font = "700 27px 'Baloo 2', sans-serif";
  c.fillText('februarie', 0, -57);
  c.fillStyle = '#4a2238';
  c.font = "800 104px 'Baloo 2', sans-serif";
  c.fillText('28', 0, 33);
  c.fillStyle = '#c98a1e';
  c.beginPath();
  c.arc(0, -90, 8, 0, TAU);
  c.fill();
  c.restore();
}

/** A shelf with painted pots. */
function paintShelf(c, x, y, w) {
  c.fillStyle = 'rgba(60,15,30,.28)';
  c.fillRect(x - w / 2 + 8, y + 14, w, 16);
  c.fillStyle = vertical(c, y, y + 17, ['#d79a63', '#8b5133']);
  c.fillRect(x - w / 2, y, w, 17);
  const pots = [[-0.33, 0.9, '#3f7fc4'], [0.02, 1.15, '#d9213b'], [0.34, 0.8, '#3f9d49']];
  for (const [u, k, colour] of pots) {
    c.save();
    c.translate(x + u * w, y);
    c.scale(k * w / 270, k * w / 270);
    c.fillStyle = (() => {
      const g = c.createLinearGradient(-30, 0, 30, 0);
      ['#fff6ea', '#ffffff', '#d9bfae'].forEach((q, i) => g.addColorStop(i / 2, q));
      return g;
    })();
    c.beginPath();
    c.moveTo(-15, 0);
    c.bezierCurveTo(-42, -18, -34, -52, -14, -62);
    c.lineTo(-18, -78);
    c.lineTo(18, -78);
    c.lineTo(14, -62);
    c.bezierCurveTo(34, -52, 42, -18, 15, 0);
    c.fill();
    c.strokeStyle = colour;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-31, -42);
    c.quadraticCurveTo(0, -32, 31, -42);
    c.moveTo(-17, -74);
    c.lineTo(17, -74);
    c.stroke();
    c.fillStyle = colour;
    for (const px of [-16, 0, 16]) {
      c.beginPath();
      c.arc(px, -20, 5, 0, TAU);
      c.fill();
    }
    c.restore();
  }
}

/** A basket with balls of red and white wool. */
function paintBasket(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = 'rgba(60,20,40,.28)';
  c.beginPath();
  c.ellipse(4, -4, 112, 17, 0, 0, TAU);
  c.fill();
  const wool = (wx, wy, k, light, dark) => {
    c.save();
    c.translate(wx, wy);
    c.scale(k, k);
    c.fillStyle = ball(c, 0, 0, 46, light, dark);
    c.beginPath();
    c.arc(0, 0, 46, 0, TAU);
    c.fill();
    c.strokeStyle = fade(dark, 0.55);
    c.lineWidth = 2.4;
    for (const turn of [0.4, 1.7]) {
      c.save();
      c.rotate(turn);
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.ellipse(0, 0, 45, Math.abs(i) * 12 + 3, 0, i > 0 ? 0.25 : Math.PI + 0.25, i > 0 ? Math.PI - 0.25 : TAU - 0.25);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  };
  wool(-44, -96, 0.98, '#ff7a80', '#b0142e');
  wool(42, -98, 0.94, '#ffffff', '#dcb9bd');
  c.save();
  c.translate(0, -118);
  paintYarnBall(c);
  c.restore();
  c.beginPath();
  c.moveTo(-104, -84);
  c.lineTo(104, -84);
  c.quadraticCurveTo(98, -8, 72, 0);
  c.lineTo(-72, 0);
  c.quadraticCurveTo(-98, -8, -104, -84);
  c.fillStyle = '#a66a35';
  c.fill();
  c.save();
  c.clip();
  for (let j = 0; j < 5; j++) {
    for (let i = -6; i <= 6; i++) {
      const bx = i * 19 + (j & 1 ? 9.5 : 0);
      c.fillStyle = vertical(c, -84 + j * 17, -66 + j * 17, ['#f0c07c', '#b87a3f']);
      c.beginPath();
      c.ellipse(bx, -75 + j * 17, 11, 7.2, 0, 0, TAU);
      c.fill();
    }
  }
  c.restore();
  c.strokeStyle = '#8a5226';
  c.lineWidth = 15;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-104, -84);
  c.lineTo(104, -84);
  c.stroke();
  c.strokeStyle = '#e9b673';
  c.lineWidth = 7;
  c.setLineDash([13, 13]);
  c.stroke();
  c.setLineDash([]);
  c.restore();
}

/** An oil lamp. */
function paintLamp(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = 'rgba(60,20,40,.28)';
  c.beginPath();
  c.ellipse(0, -2, 58, 11, 0, 0, TAU);
  c.fill();
  c.fillStyle = vertical(c, -84, 0, ['#ffe08a', '#c98a1e', '#8f5312']);
  c.beginPath();
  c.moveTo(-46, 0);
  c.quadraticCurveTo(-40, -18, -16, -24);
  c.bezierCurveTo(-52, -34, -46, -76, -18, -82);
  c.lineTo(18, -82);
  c.bezierCurveTo(46, -76, 52, -34, 16, -24);
  c.quadraticCurveTo(40, -18, 46, 0);
  c.fill();
  const flame = c.createRadialGradient(0, -122, 4, 0, -128, 60);
  flame.addColorStop(0, 'rgba(255,255,230,1)');
  flame.addColorStop(0.3, 'rgba(255,214,96,.95)');
  flame.addColorStop(1, 'rgba(255,170,60,.25)');
  c.fillStyle = flame;
  c.beginPath();
  c.moveTo(-20, -84);
  c.bezierCurveTo(-54, -118, -32, -160, -19, -204);
  c.lineTo(19, -204);
  c.bezierCurveTo(32, -160, 54, -118, 20, -84);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)';
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#ff9d2e';
  c.beginPath();
  c.moveTo(0, -158);
  c.quadraticCurveTo(21, -112, 0, -92);
  c.quadraticCurveTo(-21, -112, 0, -158);
  c.fill();
  c.fillStyle = '#fff7c0';
  c.beginPath();
  c.moveTo(0, -136);
  c.quadraticCurveTo(11, -108, 0, -96);
  c.quadraticCurveTo(-11, -108, 0, -136);
  c.fill();
  c.restore();
}
