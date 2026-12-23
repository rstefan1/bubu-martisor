/**
 * @file Mission: the fair of mărțișoare. Bubu keeps a stall. Every child
 * describes the charm they want, then pays with a banknote; the player
 * finds the charm and works out the change.
 */

import { TAU, approach, clamp, lerp } from '../core/math.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { Companion } from '../art/bubu.js';
import { charmPicture, paintCharm } from '../art/charms.js';
import { CHILDREN, paintChild } from '../art/children.js';
import { RED, WHITE, vertical } from '../art/colour.js';
import { primrose, snowdrop } from '../art/flowers.js';
import { Landscape } from '../art/landscape.js';
import { paintBow, paintCord } from '../art/yarn.js';
import { Scene, starsFor } from '../scenes/scene.js';
import { band } from './braid.js';

/** The customers: what they ask for, what is offered, what it costs and what they pay with. */
const ORDERS = [
  { text: '„Bună! Aș vrea un mărțișor care nu e roșu și nu are aripi.”', offer: ['heart', 'stork', 'sun'], want: 'sun', price: 7, pay: 10, change: [3, 4, 17] },
  { text: '„Mie îmi place ceva legat de primăvară, dar care nu zboară.”', offer: ['horseshoe', 'snowdrop', 'stork'], want: 'snowdrop', price: 12, pay: 20, change: [12, 8, 9] },
  { text: '„Eu vreau unul care aduce noroc și nu plutește pe apă.”', offer: ['boat', 'heart', 'horseshoe'], want: 'horseshoe', price: 23, pay: 50, change: [27, 33, 37] },
  { text: '„Aș vrea două la fel: ceva cu petale, dar nu un ghiocel.”', offer: ['snowdrop', 'blossom', 'hedgehog'], want: 'blossom', price: 8, two: true, pay: 20, change: [12, 4, 6] },
];
/** A sum of money in words: 7 lei, but 27 de lei. */
const lei = n => (n < 20 ? `${n} lei` : `${n} de lei`);
const HANGING = ['heart', 'stork', 'horseshoe', 'sun', 'boat', 'blossom', 'snowdrop', 'hedgehog'];

export class Fair extends Scene {
  constructor(game, step) {
    super(game, step);
    this.landscape = new Landscape(game.stage, { bloom: 1 });
    this.bubu = new Companion();
    this.order = 0;
    this.paying = false;
    this.waiting = false;
    this.mistakes = 0;
    /** 1: the child has come up to the stall, 0: is still away. */
    this.near = 0;
    this.leaving = false;
    this.glad = false;
    /** @private What never moves behind the child and Bubu. */
    this.standing = c => drawSprite(c, this.back, 0, 0);
    this.layout();
  }

  layout() {
    const { stage, ui } = this.game;
    const { top, bottom } = ui.freeOverChoices();
    this.top = top + (window.innerHeight < 520 ? 6 : 104 / stage.scale);
    this.counterY = bottom - (stage.upright ? 190 : 86);
    this.half = stage.upright ? stage.width * 0.5 - 14 : Math.min(620, stage.width * 0.41);
    this.awning = this.top + 18;
    this.awningH = stage.upright ? 130 : 92;
    this.landscape.layout(this.counterY + (stage.upright ? 10 : 40));
    const room = this.counterY - this.awning - this.awningH;
    this.childK = clamp(room / (stage.upright ? 480 : 392), 0.7, 1.7);
    this.childX = stage.width * (stage.upright ? 0.63 : 0.6);
    this.bubuX = stage.width * (stage.upright ? 0.22 : 0.33);
    this.bubuSize = clamp(room * 0.66, 190, stage.upright ? 330 : 280);
    this.hangK = stage.upright ? 0.82 : clamp(room / 420, 0.62, 0.95);
  }

  jobs() {
    const { stage } = this.game;
    const ratio = Math.min(1.6, stage.pixelRatio);
    return [...this.landscape.jobs(), () => {
      this.release();
      const cx = stage.width / 2;
      const w = this.half + 60;
      this.back = makeSprite(cx - w, this.awning - 30, w * 2, this.counterY - this.awning + 60, ratio, c => this.paintBack(c));
      this.front = makeSprite(stage.viewLeft, this.counterY - 14, stage.viewRight - stage.viewLeft, stage.viewBottom - this.counterY + 14, ratio, c => this.paintCounter(c));
      this.roof = makeSprite(cx - w, this.awning - 30, w * 2, this.awningH + 70, ratio, c => this.paintAwning(c));
    }, () => {
      this.charms = HANGING.map(id => makeSprite(-66, -20, 132, 232, Math.min(2, stage.pixelRatio * this.hangK), c => {
        paintBow(c, 0, 0, 40);
        c.translate(0, 96);
        paintCharm(c, id);
      }));
      this.children = [];
      for (let i = 0; i < CHILDREN; i++) this.children.push([false, true].map(glad => makeSprite(-105, -350, 210, 352, Math.min(2, stage.pixelRatio * this.childK), c => paintChild(c, i, glad))));
    }];
  }

  /** @private The posts of the stall and the cord with the charms' knots. */
  paintBack(c) {
    const cx = this.game.stage.width / 2;
    for (const s of [-1, 1]) {
      const x = cx + s * (this.half - 24);
      const g = c.createLinearGradient(x - 16, 0, x + 16, 0);
      ['#8a5233', '#d39a66', '#a5683f'].forEach((k, i) => g.addColorStop(i / 2, k));
      c.fillStyle = g;
      c.fillRect(x - 15, this.awning, 30, this.counterY - this.awning + 30);
    }
    const y = this.cordY;
    paintCord(c, t => [cx - this.half + 24 + t * (this.half * 2 - 48), y + 22 * (1 - (t * 2 - 1) ** 2)], 10, this.half * 2);
  }

  /** @private */
  get cordY() {
    return this.awning + this.awningH + 4;
  }

  /** @private The striped roof with its scalloped edge. */
  paintAwning(c) {
    const cx = this.game.stage.width / 2;
    const n = this.game.stage.upright ? 10 : 14;
    const w = this.half * 2 + 60;
    const step = w / n;
    const y0 = this.awning - 16;
    const y1 = this.awning + this.awningH - 26;
    c.fillStyle = 'rgba(60,20,50,.22)';
    c.fillRect(cx - w / 2 + 20, y1 + 4, w - 40, 34);
    for (let i = 0; i < n; i++) {
      const tone = i & 1 ? WHITE : RED;
      const x = cx - w / 2 + i * step;
      const tx = cx + (x - cx) * 0.86;
      c.fillStyle = vertical(c, y0, y1 + 26, [tone.light, tone.base, tone.dark]);
      c.beginPath();
      c.moveTo(tx, y0);
      c.lineTo(tx + step * 0.86 + 0.6, y0);
      c.lineTo(x + step + 0.6, y1);
      c.arc(x + step / 2, y1, step / 2 + 0.3, 0, Math.PI);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#a5683f';
    c.fillRect(cx - w * 0.43 - 6, y0 - 10, w * 0.86 + 12, 14);
    c.fillStyle = '#d39a66';
    c.fillRect(cx - w * 0.43 - 6, y0 - 10, w * 0.86 + 12, 5);
  }

  /** @private The counter with its cloth; the answers lie in front of it. */
  paintCounter(c) {
    const { stage } = this.game;
    const l = stage.viewLeft;
    const r = stage.viewRight;
    const cx = stage.width / 2;
    const y = this.counterY;
    // the meadow in front of the stall
    c.fillStyle = vertical(c, y, stage.viewBottom, ['#66bf49', '#4aa84a', '#2f8a4a']);
    c.fillRect(l, y + 46, r - l, stage.viewBottom - y);
    const x0 = Math.max(l, cx - this.half - 30);
    const x1 = Math.min(r, cx + this.half + 30);
    c.fillStyle = vertical(c, y, stage.viewBottom, ['#fffaf2', '#f3e2d6', '#dcc2b8']);
    c.fillRect(x0 + 14, y + 10, x1 - x0 - 28, stage.viewBottom - y);
    c.save();
    c.beginPath();
    c.rect(x0 + 14, y + 10, x1 - x0 - 28, stage.viewBottom - y);
    c.clip();
    band(c, x0 - 10, x1 + 10, y + 30, stage.upright ? 7 : 5);
    c.strokeStyle = 'rgba(150,90,90,.16)';
    c.lineWidth = 7;
    for (let x = x0 + 60; x < x1; x += 120) {
      c.beginPath();
      c.moveTo(x, y + 90);
      c.quadraticCurveTo(x + 10, y + 200, x - 8, stage.viewBottom);
      c.stroke();
    }
    c.restore();
    c.fillStyle = vertical(c, y - 12, y + 18, ['#e3ad78', '#b9743f', '#8a5233']);
    c.fillRect(x0, y - 12, x1 - x0, 29);
    if (x0 - l > 60) {
      let i = 0;
      const rng = () => (i = (i + 0.37) % 1);
      for (const [x, h] of [[l + 40, 70], [l + 84, 58], [x1 + 46, 66], [x1 + 92, 74]]) snowdrop(c, x, stage.viewBottom - 26, h, 1, 0.8);
      primrose(c, l + 62, stage.viewBottom - 84, 44, rng);
      primrose(c, x1 + 70, stage.viewBottom - 90, 44, rng, '#ff9db8');
    }
  }

  start() {
    this.come();
  }

  /** @private The next child comes up and says what they want. */
  come() {
    const { ui } = this.game;
    this.glad = this.leaving = this.paying = false;
    this.near = 0;
    ui.setCounter(`${this.order + 1} din ${ORDERS.length}`);
    const o = ORDERS[this.order];
    ui.showNote(o.text);
    const size = window.innerHeight < 520 ? 48 : window.innerWidth < 640 ? 66 : 86;
    ui.showChoices(o.offer.map(id => charmPicture(id, size)), (i, button) => this.answer(o.offer[i] === o.want, button));
  }

  /** @private */
  pay() {
    const { ui } = this.game;
    const o = ORDERS[this.order];
    this.paying = true;
    this.waiting = false;
    ui.showNote(o.two
      ? `Două mărțișoare, a câte ${lei(o.price)} fiecare. Plătesc cu ${lei(o.pay)}. Cât rest primesc?`
      : `Mărțișorul costă ${lei(o.price)}. Plătesc cu ${lei(o.pay)}. Cât rest primesc?`);
    const right = o.pay - o.price * (o.two ? 2 : 1);
    ui.showChoices(o.change.map(lei), (i, button) => this.answer(o.change[i] === right, button));
  }

  /** @private */
  answer(right, button) {
    if (this.waiting || this.done) return;
    const { audio, ui, particles } = this.game;
    if (!right) {
      this.mistakes++;
      audio.effect('oops');
      this.bubu.wonder();
      ui.markWrong(button);
      return;
    }
    button.classList.add('right');
    ui.holdChoices(true);
    this.waiting = true;
    this.bubu.cheer(1.4);
    particles.burst('star', this.childX, this.counterY - 130 * this.childK, 10, 340, 0.75);
    if (!this.paying) {
      audio.effect('pop', this.order + 2);
      this.later(0.9, () => this.pay());
      return;
    }
    audio.effect('gold');
    this.glad = true;
    this.later(1.3, () => {
      this.leaving = true;
    });
    this.later(2, () => {
      this.waiting = false;
      this.order++;
      if (this.order < ORDERS.length) {
        this.come();
        return;
      }
      this.done = true;
      ui.hideChoices();
      ui.hideNote();
      audio.effect('win');
      this.bubu.cheer(4);
      this.later(2.4, () => this.finish({ stars: starsFor(this.mistakes, 1, 3) }));
    });
  }

  update(dt) {
    const { stage, particles, audio } = this.game;
    this.bubu.update(dt);
    this.near = approach(this.near, this.leaving || this.done ? 0 : 1, 5, dt);
    if (Math.random() < dt * (this.done ? 26 : 3)) particles.add('petal', stage.viewLeft + Math.random() * stage.width, stage.viewTop - 10, 26, 90 + Math.random() * 60, 0.35 + Math.random() * 0.3, 8, 0, 50);
    if (Math.random() < dt * 0.3) audio.effect('chirp');
    particles.update(dt);
  }

  draw(c) {
    const { stage, particles } = this.game;
    this.landscape.drawStill(c, 2300, stage.width * 3, 0.9, this.standing);
    // the child walks up from behind the hill, bobbing
    const who = Math.min(this.order, ORDERS.length - 1) % CHILDREN;
    if (this.near > 0.02 && !(this.done && this.near < 0.05)) {
      const away = 1 - this.near;
      const x = this.childX + (this.leaving || this.done ? 1 : -0.2) * away * 340;
      const y = this.counterY + 26 + away * 330 * this.childK - Math.abs(Math.sin(this.near * 14)) * 9 * away;
      drawTurned(c, this.children[who][this.glad ? 1 : 0], x, y, Math.sin(this.time * 1.7) * 0.012, this.childK);
    }
    this.bubu.draw(c, this.bubuX, this.counterY + 4, this.bubuSize);
    drawSprite(c, this.front, 0, 0);
    const cx = stage.width / 2;
    const n = stage.upright ? 6 : HANGING.length;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const x = cx - this.half + 24 + u * (this.half * 2 - 48);
      drawTurned(c, this.charms[i], x, this.cordY + 22 * (1 - (u * 2 - 1) ** 2) + 2, Math.sin(this.time * 1.3 + i) * 0.07, this.hangK * 0.72);
    }
    drawSprite(c, this.roof, 0, 0);
    if (this.paying && !this.glad) this.drawMoney(c);
    particles.draw(c);
  }

  /** @private The banknote on the counter. */
  drawMoney(c) {
    const o = ORDERS[this.order];
    const k = this.game.stage.ui ** 0.45;
    const colours = { 10: ['#f7a9a0', '#d9584f'], 20: ['#c9c39a', '#8a8248'], 50: ['#f6d67a', '#d09a28'] }[o.pay];
    c.save();
    c.translate(lerp(this.bubuX, this.childX, 0.5), this.counterY - 32 * k);
    c.rotate(-0.06);
    c.scale(k, k);
    c.fillStyle = 'rgba(60,20,50,.28)';
    c.fillRect(-59, -29, 124, 64);
    c.fillStyle = colours[0];
    c.fillRect(-62, -33, 124, 64);
    c.strokeStyle = colours[1];
    c.lineWidth = 3.4;
    c.strokeRect(-56, -27, 112, 52);
    c.beginPath();
    c.arc(43, -1, 8, 0, TAU);
    c.stroke();
    c.fillStyle = '#4a2238';
    c.font = "800 28px 'Baloo 2', sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(o.pay + ' lei', -14, 2);
    c.restore();
  }

  /** @private */
  release() {
    [this.back, this.front, this.roof].forEach(releaseSprite);
    if (this.charms) this.charms.forEach(releaseSprite);
    if (this.children) this.children.forEach(pair => pair.forEach(releaseSprite));
  }

  dispose() {
    this.landscape.dispose();
    this.release();
  }
}
