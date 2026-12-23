/**
 * @file Mission: Baba Dochia and her nine coats.
 *
 * Each coat carries a calculation on its patch. The right answer takes the
 * coat off: it flies to the line to dry, the snow draws back and the sun
 * comes nearer. A wrong answer only makes her shiver.
 */

import { TAU, approach, clamp, easeInOut, lerp } from '../core/math.js';
import { rngFor } from '../core/random.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { Companion } from '../art/bubu.js';
import { RED, ball, fade, mix, vertical } from '../art/colour.js';
import { rosette } from '../art/flowers.js';
import { FRIENDS } from '../art/friends.js';
import { Landscape } from '../art/landscape.js';
import { paintCord } from '../art/yarn.js';
import { Scene, starsFor } from '../scenes/scene.js';
import { band } from './braid.js';

const COATS = 9;
/** Seconds a coat takes to the line. */
const FLIGHT = 1;
/** Her height in her own units, scarf included. */
const TALL = 575;

/** Colours of the coats, from the innermost to the outermost: [cloth, embroidery, small flowers]. */
const CLOTH = [
  ['#f7d9a8', '#d9213b', '#3f9d49'], ['#e87f8f', '#fff3e6', '#ffd84a'], ['#6aa9d8', '#ffffff', '#ffd84a'],
  ['#f0b23e', '#b3202f', '#ffffff'], ['#6fae5f', '#fff3c9', '#e4374c'], ['#8f6bb8', '#ffd3e6', '#ffd84a'],
  ['#c9553d', '#ffe9c4', '#7cc855'], ['#3f7f86', '#ffe2b0', '#ff9db5'], ['#9a5a3a', '#ffe9cf', '#e4374c'],
];

const pick = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

/** The nine calculations, from easy to harder; each gives [text, answer]. */
const SUMS = [
  () => { const a = pick(14, 38); const b = pick(5, 9); return [`${a} + ${b}`, a + b]; },
  () => { const a = pick(41, 72); const b = pick(6, 9); return [`${a} − ${b}`, a - b]; },
  () => { const a = pick(3, 6); const b = pick(4, 9); return [`${a} × ${b}`, a * b]; },
  () => { const a = pick(3, 7); const b = pick(3, 9); return [`${a * b} : ${a}`, b]; },
  () => { const a = pick(6, 9); const b = pick(6, 9); return [`${a} × ${b}`, a * b]; },
  () => { const a = pick(27, 58); const b = pick(16, 39); return [`${a} + ${b}`, a + b]; },
  () => { const a = pick(4, 9); const b = pick(3, 9); return [`${a} × ? = ${a * b}`, b]; },
  () => { const a = pick(4, 8); const b = pick(5, 9); const d = pick(3, 9); return [`${a} × ${b} − ${d}`, a * b - d]; },
  () => { const d = pick(3, 6); const q = pick(4, 9); const a = pick(2, d * q - 3); return [`(${a} + ${d * q - a}) : ${d}`, q]; },
];

/** Two wrong answers that a careless calculation could give, and the right one. */
function answersFor(right) {
  const near = right > 20 ? [right - 10, right + 10, right - 1, right + 1, right + 2] : [right - 1, right + 1, right + 2, right - 2];
  const wrong = near.filter(n => n > 0).sort(() => Math.random() - 0.5).slice(0, 2);
  return [right, ...wrong].sort((a, b) => a - b);
}

/** The shape of coat i in her own units (her feet at 0, up is negative). */
const cut = i => ({ shoulder: 60 + i * 6.5, hem: 104 + i * 11, low: -34 - i * 23, high: -424 });

export class Dochia extends Scene {
  constructor(game, step) {
    super(game, step);
    this.landscape = new Landscape(game.stage, { bloom: 0.8 });
    this.bubu = new Companion();
    this.off = 0;
    this.mistakes = 0;
    this.shiver = 0;
    this.glad = 0;
    this.front = -0.15;
    /** How bulky she is now, in coats (follows the number of coats left). */
    this.bulk = COATS - 1;
    /** The coat flying to the line: [index, seconds]. */
    this.flying = null;
    this.sum = null;
    /** @private What never moves: the line for the coats. */
    this.standing = c => drawSprite(c, this.line, 0, 0);
    this.layout();
  }

  layout() {
    const { stage, ui } = this.game;
    const { top, bottom } = ui.freeOverChoices();
    // the ground reaches up behind the answers
    const feet = stage.upright ? bottom - 90 : bottom - 26;
    this.feetY = feet;
    this.landscape.layout(feet - (stage.upright ? 70 : 34));
    const lineRoom = stage.upright ? 330 : 0;
    this.k = Math.min((feet - top - lineRoom - 6) / TALL, stage.upright ? 1.5 : 1.25);
    this.x = stage.width / 2;
    this.lineY = stage.upright ? top + 70 : top + (feet - top) * 0.2;
    this.coatK = stage.upright ? 0.3 : clamp(stage.width / 4300, 0.24, 0.38);
  }

  /** @private Where coat number n (0 = the first taken off) hangs. */
  peg(n) {
    const { stage } = this.game;
    let x;
    if (stage.upright) {
      x = 66 + n * (stage.width - 132) / (COATS - 1);
    } else {
      // five on the left of her, four on the right
      const side = this.x - 285 * this.k;
      const room = side - 50;
      x = n < 5 ? 50 + (n + 0.5) * room / 5 : stage.width - 50 - (COATS - n - 0.5) * room / 4;
    }
    return { x, y: this.lineAt(x) };
  }

  /** @private The line the coats hang on. */
  lineAt(x) {
    const u = x / this.game.stage.width * 2 - 1;
    return this.lineY + 34 * (1 - u * u);
  }

  jobs() {
    const { stage } = this.game;
    const ratio = Math.min(1.5, stage.pixelRatio * this.k);
    const jobs = this.landscape.jobs();
    jobs.push(() => {
      this.release();
      this.coats = [];
      this.dress = makeSprite(-140, -440, 280, 450, ratio, paintDress);
      this.head = [false, true].map(glad => makeSprite(-90, -100, 180, 190, ratio, c => paintHead(c, glad)));
      this.hand = makeSprite(-20, -20, 40, 40, ratio, paintHand);
      this.sheep = makeSprite(-90, -115, 180, 122, Math.min(2, stage.pixelRatio * 1.3), c => FRIENDS.sheep(c, true));
      const { width } = stage;
      this.line = makeSprite(-20, this.lineY - 20, width + 40, 80, Math.min(1.5, stage.pixelRatio), c => {
        paintCord(c, t => [t * (width + 40) - 20, this.lineAt(t * width)], 9, width + 40);
      });
    });
    for (let i = 0; i < COATS; i++) {
      jobs.push(() => {
        const { shoulder, hem } = cut(i);
        const half = Math.max(hem, shoulder + 52) + 22;
        this.coats[i] = makeSprite(-half, -450, half * 2, 450, ratio, c => paintCoat(c, i));
      });
    }
    return jobs;
  }

  start() {
    this.ask();
  }

  /** @private The next coat and its calculation. */
  ask() {
    const { ui } = this.game;
    ui.setCounter(`${this.off + 1} martie`);
    const [text, answer] = SUMS[this.off]();
    this.sum = text;
    this.sumAge = 0;
    const answers = answersFor(answer);
    ui.showChoices(answers.map(String), (i, button) => this.answer(answers[i] === answer, button));
  }

  /** @private */
  answer(right, button) {
    if (this.done || this.flying) return;
    const { audio, particles, ui } = this.game;
    if (!right) {
      this.mistakes++;
      this.shiver = 0.9;
      audio.effect('brr');
      ui.markWrong(button);
      return;
    }
    button.classList.add('right');
    ui.holdChoices(true);
    this.flying = [COATS - 1 - this.off, 0];
    this.sum = null;
    this.glad = 1.4;
    this.bubu.cheer(1.4);
    audio.effect('whoosh');
    audio.effect('pop', this.off + 1);
    particles.burst('star', this.x, this.feetY - 300 * this.k, 12, 420, 0.8);
  }

  /** @private The coat is on the line. */
  hung() {
    this.flying = null;
    this.off++;
    this.game.audio.effect('bead', this.off);
    if (this.off < COATS) {
      this.ask();
      return;
    }
    this.done = true;
    this.glad = 9;
    this.bubu.cheer(5);
    this.game.ui.hideChoices();
    this.game.ui.setCounter('9 martie');
    this.later(0.4, () => this.game.audio.effect('twist'));
    this.later(3.4, () => this.finish({ stars: starsFor(this.mistakes, 1, 3) }));
  }

  update(dt) {
    const { stage, particles, audio } = this.game;
    this.bubu.update(dt);
    this.shiver -= dt;
    this.glad -= dt;
    this.sumAge += dt;
    if (this.flying) {
      this.flying[1] += dt / FLIGHT;
      if (this.flying[1] >= 1) this.hung();
    }
    const left = COATS - this.off - (this.flying ? 1 : 0);
    this.bulk = approach(this.bulk, left - 1, 5, dt);
    this.front = approach(this.front, lerp(-0.15, 1.25, 1 - left / COATS), 1.3, dt);
    const frontX = this.front * stage.width;
    if (Math.random() < dt * 16 * (left / COATS)) {
      particles.add('snow', lerp(Math.max(0, frontX), stage.viewRight + 200, Math.random()), stage.viewTop - 10, -46, 130 + Math.random() * 80, 0.25 + Math.random() * 0.4, 7, 0, 36);
    }
    if (left < COATS && Math.random() < dt * (this.done ? 26 : 2)) {
      particles.add('petal', Math.random() * Math.min(frontX, stage.width), this.done ? stage.viewTop - 10 : this.feetY - 400 * Math.random(), 40, 90 + Math.random() * 50, 0.35 + Math.random() * 0.3, 5, 0, 50);
    }
    if (Math.random() < dt * 0.1 * this.off) audio.effect('chirp');
    particles.update(dt);
  }

  draw(c) {
    const { stage, particles } = this.game;
    this.landscape.drawStill(c, 260, this.front * stage.width, clamp(this.front, 0, 1), this.standing);
    for (let n = 0; n < this.off; n++) {
      const p = this.peg(n);
      this.hang(c, COATS - 1 - n, p.x, p.y, this.coatK, Math.sin(this.time * 1.6 + n) * 0.05);
    }
    // the flock and Bubu at her sides
    const sk = stage.upright ? 1.35 : 1.25;
    const ground = this.feetY + 6;
    const sheepX = stage.upright ? 0.86 : 0.78;
    this.drawSheep(c, stage.width * sheepX, ground + (stage.upright ? 50 : 4), sk, 0);
    if (!stage.upright) this.drawSheep(c, stage.width * 0.9, ground + 24, sk * 0.86, 1.7);
    this.drawDochia(c);
    const size = stage.upright ? 230 : 215;
    this.bubu.draw(c, stage.width * (stage.upright ? 0.15 : 0.2), ground + (stage.upright ? 62 : 22), size);
    if (this.sum) this.drawSum(c);
    particles.draw(c);
  }

  /** @private */
  drawSheep(c, x, y, k, phase) {
    c.fillStyle = 'rgba(30,40,70,.18)';
    c.beginPath();
    c.ellipse(x, y, 62 * k, 9 * k, 0, 0, TAU);
    c.fill();
    const chew = Math.sin(this.time * 2.2 + phase);
    const hop = this.done ? Math.abs(Math.sin(this.time * 5 + phase)) * 24 : 0;
    drawTurned(c, this.sheep, x, y - hop, chew * 0.02, k, k * (1 + chew * 0.012));
  }

  /** @private A coat hanging by its collar. */
  hang(c, i, x, y, k, turn) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(k, k);
    const s = this.coats[i];
    c.drawImage(s.canvas, s.x, s.y + 436, s.w, s.h);
    c.restore();
  }

  /**
   * @private Her dress with the coats she still wears, as one picture: nine
   * coats one over the other would be a lot to draw in every frame.
   */
  dressedIn(left) {
    if (this.dressed && this.dressedLeft === left) return this.dressed;
    releaseSprite(this.dressed);
    this.dressedLeft = left;
    const all = [this.dress, ...this.coats.slice(0, left)];
    const x = Math.min(...all.map(s => s.x));
    const y = Math.min(...all.map(s => s.y));
    const w = Math.max(...all.map(s => s.x + s.w)) - x;
    const h = Math.max(...all.map(s => s.y + s.h)) - y;
    // the hems of the coats below show under the ones above
    this.dressed = makeSprite(x, y, w, h, Math.min(2, this.game.stage.pixelRatio * this.k), c => all.forEach(s => drawSprite(c, s, 0, 0)));
    return this.dressed;
  }

  /** @private */
  drawDochia(c) {
    const { k } = this;
    const shake = this.shiver > 0 ? Math.sin(this.time * 70) * 5 * this.shiver : 0;
    const dance = this.done ? Math.sin(this.time * 4.4) : 0;
    const breath = Math.sin(this.time * 1.8);
    const left = COATS - this.off - (this.flying ? 1 : 0);
    c.save();
    c.translate(this.x + shake, this.feetY);
    c.fillStyle = 'rgba(30,40,70,.22)';
    c.beginPath();
    c.ellipse(0, 2, (110 + this.bulk * 13) * k, 17 * k, 0, 0, TAU);
    c.fill();
    c.scale(k, k);
    c.rotate(dance * 0.05);
    const reach = 60 + Math.max(0, this.bulk) * 6.5;
    // her staff, in the hand on the right
    const hx = reach + 48;
    const hy = -252 + (this.done ? -60 - dance * 12 : 0);
    c.strokeStyle = '#6b3a24';
    c.lineWidth = 13;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hx + 7, this.done ? -120 : 0);
    c.lineTo(hx + 7, hy - 128);
    c.quadraticCurveTo(hx + 9, hy - 172, hx + 36, hy - 160);
    c.stroke();
    c.strokeStyle = '#b87447';
    c.lineWidth = 6;
    c.stroke();
    drawSprite(c, this.dressedIn(left), 0, 0);
    drawSprite(c, this.hand, hx + 5, hy);
    if (!left) sleeve(c, reach, hx, hy, '#fffaf2', 1);
    drawSprite(c, this.hand, -(reach + 44), -236 + (this.done ? -70 + dance * 12 : 0));
    if (!left) sleeve(c, -reach, -(reach + 44), -236 + (this.done ? -70 + dance * 12 : 0), '#fffaf2', -1);
    const blink = this.time % 4.3 < 0.13;
    drawTurned(c, this.head[this.glad > 0 || blink ? 1 : 0], 0, -474 + breath * 2, Math.sin(this.time * 0.9) * 0.03 + dance * 0.06);
    c.restore();
    if (this.flying) {
      const [i, t] = this.flying;
      const u = easeInOut(clamp(t, 0, 1));
      const p = this.peg(this.off);
      const x = lerp(this.x, p.x, u);
      const y = lerp(this.feetY - 436 * k, p.y, u) - Math.sin(u * Math.PI) * 110;
      this.hang(c, i, x, y, lerp(k, this.coatK, u), Math.sin(u * Math.PI) * (p.x < this.x ? -0.5 : 0.5));
    }
  }

  /** @private The calculation, on a patch sewn to the coat. */
  drawSum(c) {
    const { k } = this;
    const { stage } = this.game;
    const pop = clamp(this.sumAge / 0.25, 0, 1);
    const s = k * Math.max(1, stage.ui * 0.86 / Math.max(k, 0.8)) * (0.7 + 0.3 * pop);
    c.save();
    c.translate(this.x, this.feetY - 236 * k);
    c.scale(s, s);
    c.globalAlpha = pop;
    c.font = "800 54px 'Baloo 2', sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = Math.max(150, c.measureText(this.sum).width + 52);
    const h = 84;
    c.fillStyle = 'rgba(70,20,40,.28)';
    box(c, -w / 2 + 4, -h / 2 + 7, w, h, 20);
    c.fillStyle = '#fffaf0';
    box(c, -w / 2, -h / 2, w, h, 20);
    c.strokeStyle = RED.base;
    c.lineWidth = 3.4;
    c.setLineDash([10, 7]);
    outline(c, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 14);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#4a2238';
    c.fillText(this.sum, 0, 5);
    c.restore();
  }

  /** @private */
  release() {
    [this.dress, this.dressed, this.hand, this.sheep, this.line].forEach(releaseSprite);
    this.dressed = null;
    if (this.head) this.head.forEach(releaseSprite);
    if (this.coats) this.coats.forEach(releaseSprite);
  }

  dispose() {
    this.landscape.dispose();
    this.release();
  }
}

/** The outline of a box with round corners. */
function outline(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function box(c, x, y, w, h, r) {
  outline(c, x, y, w, h, r);
  c.fill();
}

/** The sleeve of the shirt, seen once all the coats are off. */
function sleeve(c, from, hx, hy, colour, side) {
  c.lineCap = 'round';
  for (const [w, tone] of [[44, '#d9c6cf'], [36, colour]]) {
    c.strokeStyle = tone;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(from * 0.78, -392);
    c.quadraticCurveTo(from * 1.25 + side * 18, -330, hx - side * 6, hy - 16);
    c.stroke();
  }
  c.strokeStyle = RED.base;
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(hx - side * 6 - 17, hy - 20);
  c.lineTo(hx - side * 6 + 17, hy - 20);
  c.stroke();
}

function paintHand(c) {
  c.fillStyle = ball(c, 0, 0, 18, '#ffdcc2', '#e2a283');
  c.beginPath();
  c.arc(0, 0, 16, 0, TAU);
  c.fill();
}

/** Curls of sheepskin along a line. */
function fleece(c, points, r, seed) {
  const rng = rngFor('fleece' + seed);
  for (const [grow, dy, colour] of [[1.14, r * 0.16, '#cdb8b4'], [1, 0, '#fffaf3']]) {
    c.fillStyle = colour;
    c.beginPath();
    for (const [x, y] of points) {
      const q = r * grow * (0.86 + rng() * 0.28);
      c.moveTo(x + q, y + dy);
      c.arc(x, y + dy, q, 0, TAU);
    }
    c.fill();
  }
  c.strokeStyle = 'rgba(190,160,160,.6)';
  c.lineWidth = r * 0.13;
  for (const [x, y] of points) {
    c.beginPath();
    c.arc(x, y, r * 0.45, rng() * 3, rng() * 3 + 2.6);
    c.stroke();
  }
}

/** One of the nine coats, in her own units. */
function paintCoat(c, i) {
  const { shoulder: s, hem, low, high } = cut(i);
  const [cloth, thread, small] = CLOTH[i];
  const dark = mix(cloth, '#3a1030', 0.4);
  const light = mix(cloth, '#ffffff', 0.28);
  // the body, wider towards the hem
  const shape = () => {
    c.beginPath();
    c.moveTo(-s * 0.5, high);
    c.quadraticCurveTo(-s * 1.02, high + 4, -s * 1.06, high + 62);
    c.bezierCurveTo(-s * 1.05, high + 180, -hem * 0.95, low - 110, -hem, low - 8);
    c.quadraticCurveTo(0, low + 22, hem, low - 8);
    c.bezierCurveTo(hem * 0.95, low - 110, s * 1.05, high + 180, s * 1.06, high + 62);
    c.quadraticCurveTo(s * 1.02, high + 4, s * 0.5, high);
    c.closePath();
  };
  shape();
  c.fillStyle = (() => {
    const g = c.createLinearGradient(-hem, 0, hem, 0);
    [dark, cloth, light, cloth, mix(cloth, dark, 0.8)].forEach((k, n) => g.addColorStop([0, 0.22, 0.42, 0.7, 1][n], k));
    return g;
  })();
  c.fill();
  c.save();
  c.clip();
  // folds
  c.strokeStyle = fade(dark, 0.28);
  c.lineWidth = 6;
  for (const u of [-0.72, -0.44, 0.44, 0.72]) {
    c.beginPath();
    c.moveTo(u * s * 0.9, high + 170);
    c.quadraticCurveTo(u * hem * 0.8, low - 100, u * hem, low + 20);
    c.stroke();
  }
  // embroidery: a band above the hem and flowers along the opening
  c.save();
  c.translate(0, low - 66);
  band(c, -hem * 1.1, hem * 1.1, 0, 5.6, thread, small);
  c.restore();
  for (const side of [-1, 1]) {
    for (let n = 0; n < 5; n++) {
      const y = high + 62 + n * (low - 110 - high - 62) / 4;
      const x = side * (38 + n * 3 + i);
      c.strokeStyle = fade(small, 0.9);
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(x, y + 14);
      c.quadraticCurveTo(x + side * 16, y + 24, x + side * 4, y + 44);
      c.stroke();
      rosette(c, x + (n & 1 ? side * 7 : 0), y, 13.5, 6, thread, small, n, 1);
    }
  }
  c.restore();
  shape();
  c.strokeStyle = fade(dark, 0.55);
  c.lineWidth = 3;
  c.stroke();
  // sheepskin: the opening, the hem, the collar
  const front = [];
  for (let y = high + 30; y < low - 4; y += 15) front.push([0, y]);
  fleece(c, front, 12, i + 'front');
  const edge = [];
  for (let x = -hem; x <= hem; x += 8) edge.push([x, low + 2 + 13 * (1 - (x / hem) ** 2)]);
  fleece(c, edge, 6.6, i + 'hem');
  const collar = [];
  for (let a = -1; a <= 1.01; a += 0.2) collar.push([a * s * 0.72, high + 22 - Math.abs(a) * 17]);
  // sleeves
  for (const side of [-1, 1]) {
    const hx = side * (s + (side > 0 ? 46 : 42));
    const hy = side > 0 ? -268 : -252;
    c.lineCap = 'round';
    for (const [w, tone] of [[60, mix(dark, '#2a0a25', 0.25)], [53, cloth]]) {
      c.strokeStyle = tone;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(side * s * 0.74, high + 38);
      c.quadraticCurveTo(side * (s * 1.1 + 26), high + 80, hx, hy);
      c.stroke();
    }
    c.strokeStyle = fade(light, 0.7);
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(side * s * 0.8 - 12, high + 28);
    c.quadraticCurveTo(side * (s * 1.1 + 26) - 12, high + 80, hx - 14, hy - 10);
    c.stroke();
    fleece(c, [-22, -11, 0, 11, 22].map(d => [hx + d, hy + 8]), 11, i + 'cuff' + side);
  }
  fleece(c, collar, 16, i + 'collar');
}

/** Her spring clothes: a white embroidered shirt, a striped skirt, a belt. */
function paintDress(c) {
  c.fillStyle = '#8a4a2c';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * 34, -9, 32, 13, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#fff6ea';
  c.fillRect(-46, -50, 28, 36);
  c.fillRect(18, -50, 28, 36);
  // shirt
  c.fillStyle = vertical(c, -430, -28, ['#ffffff', '#fff6ef', '#e9d6dc']);
  c.beginPath();
  c.moveTo(-34, -424);
  c.quadraticCurveTo(-64, -420, -66, -370);
  c.quadraticCurveTo(-56, -300, -60, -262);
  c.quadraticCurveTo(-92, -140, -100, -34);
  c.quadraticCurveTo(0, -14, 100, -34);
  c.quadraticCurveTo(92, -140, 60, -262);
  c.quadraticCurveTo(56, -300, 66, -370);
  c.quadraticCurveTo(64, -420, 34, -424);
  c.fill();
  // skirt with woven stripes
  c.save();
  c.beginPath();
  c.moveTo(-60, -266);
  c.quadraticCurveTo(-90, -150, -96, -58);
  c.quadraticCurveTo(0, -40, 96, -58);
  c.quadraticCurveTo(90, -150, 60, -266);
  c.closePath();
  c.fillStyle = '#3a2038';
  c.fill();
  c.clip();
  for (const u of [-0.8, -0.45, 0, 0.45, 0.8]) {
    c.strokeStyle = u ? RED.base : '#e8b64a';
    c.lineWidth = u ? 9 : 12;
    c.beginPath();
    c.moveTo(u * 60, -268);
    c.lineTo(u * 98, -40);
    c.stroke();
    c.strokeStyle = '#ffd84a';
    c.lineWidth = 2.4;
    c.stroke();
  }
  band(c, -110, 110, -104, 4.6, '#ffd84a', '#ffffff');
  c.restore();
  // belt and the embroidery of the shirt
  c.fillStyle = RED.base;
  c.fillRect(-61, -276, 122, 20);
  c.fillStyle = '#ffd84a';
  for (let x = -56; x < 58; x += 12) c.fillRect(x, -268, 6, 5);
  for (const s of [-1, 1]) {
    for (let n = 0; n < 6; n++) rosette(c, s * 24, -398 + n * 21, 8.5, 5, n & 1 ? '#3a2038' : RED.base, '#ffd84a', n, 1);
  }
}

/** Her head: a flowered scarf, white hair, a kind, wrinkled face. */
function paintHead(c, glad) {
  // the scarf behind
  c.fillStyle = '#a3122c';
  c.beginPath();
  c.moveTo(-60, 10);
  c.quadraticCurveTo(-74, 62, -52, 70);
  c.lineTo(52, 70);
  c.quadraticCurveTo(74, 62, 60, 10);
  c.fill();
  c.fillStyle = ball(c, -4, -12, 78, '#ff6a72', '#b8152f');
  c.beginPath();
  c.ellipse(0, -8, 68, 72, 0, 0, TAU);
  c.fill();
  c.save();
  c.clip();
  for (const [x, y, r] of [[-46, -44, 12], [-6, -66, 12], [40, -50, 12], [-60, -8, 10], [58, -12, 10], [-54, 30, 9], [55, 28, 9]]) {
    rosette(c, x, y, r, 5, '#fff3e6', '#ffd84a', x, 1);
  }
  c.restore();
  // face
  c.fillStyle = ball(c, 0, 0, 62, '#ffe6d2', '#eab08e');
  c.beginPath();
  c.ellipse(0, 6, 47, 48, 0, 0, TAU);
  c.fill();
  // hair parted in the middle
  for (const s of [-1, 1]) {
    c.fillStyle = s < 0 ? '#ffffff' : '#ece6ef';
    c.beginPath();
    c.moveTo(0, -42);
    c.quadraticCurveTo(s * 44, -44, s * 47, 2);
    c.quadraticCurveTo(s * 34, -22, 0, -27);
    c.fill();
  }
  c.strokeStyle = 'rgba(176,160,190,.7)';
  c.lineWidth = 1.8;
  for (const s of [-1, 1]) {
    for (const d of [0, 7]) {
      c.beginPath();
      c.moveTo(s * 5, -38 + d);
      c.quadraticCurveTo(s * (34 - d), -34 + d, s * (43 - d), -10 + d);
      c.stroke();
    }
  }
  // the edge of the scarf
  c.strokeStyle = '#c4142f';
  c.lineWidth = 11;
  c.beginPath();
  c.ellipse(0, 4, 53, 53, 0, Math.PI * 0.9, Math.PI * 2.1);
  c.stroke();
  c.strokeStyle = '#ffd84a';
  c.lineWidth = 2.6;
  c.setLineDash([5, 5]);
  c.stroke();
  c.setLineDash([]);
  // cheeks, eyes, brows
  c.fillStyle = 'rgba(255,95,100,.42)';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * 28, 20, 13, 10, 0, 0, TAU);
    c.fill();
  }
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (glad) {
      c.strokeStyle = '#3a2030';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(s * 18 - 8, 4);
      c.quadraticCurveTo(s * 18, -7, s * 18 + 8, 4);
      c.stroke();
    } else {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(s * 18, 1, 8.5, 9, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#4a6f9f';
      c.beginPath();
      c.arc(s * 17, 2, 5.6, 0, TAU);
      c.fill();
      c.fillStyle = '#1d1019';
      c.beginPath();
      c.arc(s * 17, 2, 3, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(s * 17 - 2, 0, 1.8, 0, TAU);
      c.fill();
    }
    c.strokeStyle = '#f4eef5';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(s * 10, -13);
    c.quadraticCurveTo(s * 19, -20, s * 29, -11);
    c.stroke();
    c.strokeStyle = 'rgba(190,110,85,.55)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(s * 30, 1);
    c.lineTo(s * 37, -3);
    c.moveTo(s * 31, 6);
    c.lineTo(s * 38, 6);
    c.moveTo(s * 15, 26);
    c.quadraticCurveTo(s * 21, 33, s * 18, 40);
    c.stroke();
  }
  c.fillStyle = ball(c, 0, 14, 11, '#ffd0b4', '#dc8f72');
  c.beginPath();
  c.ellipse(0, 14, 9.5, 8.5, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#a8323f';
  c.lineWidth = 3.6;
  if (glad) {
    c.fillStyle = '#9c2438';
    c.beginPath();
    c.moveTo(-14, 29);
    c.quadraticCurveTo(0, 32, 14, 29);
    c.quadraticCurveTo(9, 45, 0, 45);
    c.quadraticCurveTo(-9, 45, -14, 29);
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(-13, 31);
    c.quadraticCurveTo(0, 41, 13, 31);
    c.stroke();
  }
  // the knot under her chin
  c.fillStyle = '#c4142f';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 56);
    c.quadraticCurveTo(s * 24, 54, s * 31, 82);
    c.quadraticCurveTo(s * 14, 84, 0, 60);
    c.fill();
  }
  c.fillStyle = '#e4374c';
  c.beginPath();
  c.ellipse(0, 57, 11, 9, 0, 0, TAU);
  c.fill();
}
