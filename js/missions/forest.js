/**
 * @file Mission: who sleeps here? Four animals sleep in the forest: in a
 * heap of leaves, in two hollows of an old oak, in a den. A riddle and the
 * place tell the child who it is; the right name wakes the animal.
 */

import { TAU, approach, clamp, easeOutBack, lerp } from '../core/math.js';
import { rngFor, between } from '../core/random.js';
import { drawSprite, makeSprite, releaseSprite } from '../core/offscreen.js';
import { Companion } from '../art/bubu.js';
import { fade, vertical } from '../art/colour.js';
import { grass, primrose, snowdrop } from '../art/flowers.js';
import { FRIENDS, friendPicture } from '../art/friends.js';
import { Landscape } from '../art/landscape.js';
import { Scene, starsFor } from '../scenes/scene.js';

/** Where each one sleeps, its riddle and who else could be meant. */
const SLEEPERS = [
  { who: 'hedgehog', place: 'leaves', text: 'Are ace și se face ghem. A dormit toată iarna într-o grămadă de frunze.', offer: ['squirrel', 'hedgehog', 'bear'] },
  { who: 'bat', place: 'high', text: 'A dormit cu capul în jos, într-o scorbură. Noaptea zboară, dar nu e pasăre.', offer: ['bat', 'frog', 'squirrel'] },
  { who: 'squirrel', place: 'low', text: 'A strâns toamna alune și ghinde. Are coada stufoasă și sare din creangă în creangă.', offer: ['hedgehog', 'bear', 'squirrel'] },
  { who: 'bear', place: 'den', text: 'E mare și blănos. Iarna doarme în bârlog, iar vara îi plac zmeura și mierea.', offer: ['bear', 'bat', 'hedgehog'] },
];

export class Forest extends Scene {
  constructor(game, step) {
    super(game, step);
    this.landscape = new Landscape(game.stage, { bloom: 0.9 });
    this.bubu = new Companion();
    this.round = 0;
    this.mistakes = 0;
    this.waiting = false;
    this.front = -0.15;
    /** Seconds since each animal woke up (0: still asleep). */
    this.awake = SLEEPERS.map(() => 0);
    /** @private What never moves: the den, the oak, the leaves on the ground. */
    this.standing = c => {
      drawSprite(c, this.rockPicture, this.rock.x, this.rock.y, this.k);
      drawSprite(c, this.oakPicture, this.oak.x, this.oak.y, this.k);
      drawSprite(c, this.scattered, this.heap.x, this.heap.y, this.k);
    };
    this.layout();
  }

  layout() {
    const { stage, ui } = this.game;
    const { top, bottom } = ui.freeOverChoices();
    this.top = top + (window.innerHeight < 520 ? 0 : 96 / stage.scale);
    this.feet = bottom - (stage.upright ? 70 : 30);
    this.landscape.layout(this.feet - (stage.upright ? 150 : 60));
    const tall = this.feet - this.top;
    this.k = stage.upright ? clamp(tall / 1080, 0.8, 1.3) : clamp(tall / 640, 0.66, 1.1);
    const w = stage.width;
    const { k, feet } = this;
    this.oak = stage.upright ? { x: w * 0.4, y: feet - 100 } : { x: w * 0.5, y: feet - 20 };
    this.rock = stage.upright ? { x: w * 0.76, y: feet - 160 } : { x: w * 0.79, y: feet };
    this.heap = stage.upright ? { x: w * 0.27, y: feet + 40 } : { x: w * 0.29, y: feet + 6 };
    this.spots = {
      leaves: { x: this.heap.x, y: this.heap.y - 10 * k, k: 1.05 * k },
      high: { x: this.oak.x + 2 * k, y: this.oak.y - 322 * k, k: 0.74 * k },
      low: { x: this.oak.x - 4 * k, y: this.oak.y - 118 * k, k: 0.72 * k },
      den: { x: this.rock.x, y: this.rock.y - 8 * k, k: 1.08 * k },
    };
  }

  jobs() {
    const { stage } = this.game;
    const ratio = Math.min(1.5, stage.pixelRatio * this.k);
    const sharp = Math.min(2, stage.pixelRatio * this.k * 1.1);
    return [...this.landscape.jobs(), () => {
      this.release();
      this.oakPicture = makeSprite(-370, -665, 740, 715, ratio, paintOak);
      this.rockPicture = makeSprite(-235, -270, 470, 320, ratio, paintDen);
    }, () => {
      this.heapPicture = makeSprite(-150, -110, 300, 140, sharp, c => paintLeaves(c, 1));
      this.scattered = makeSprite(-190, -60, 380, 90, sharp, c => paintLeaves(c, 0));
      this.animals = {};
      for (const { who } of SLEEPERS) {
        this.animals[who] = [false, true].map(open => makeSprite(-135, -215, 270, 235, sharp, c => FRIENDS[who](c, open)));
      }
    }];
  }

  start() {
    this.ask();
  }

  /** @private */
  ask() {
    const { ui } = this.game;
    const s = SLEEPERS[this.round];
    ui.setCounter(`${this.round + 1} din ${SLEEPERS.length}`);
    ui.showNote(s.text);
    ui.showChoices(s.offer.map(who => friendPicture(who)), (i, button) => this.answer(s.offer[i] === s.who, button));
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
    this.awake[this.round] = 0.001;
    const p = this.spots[SLEEPERS[this.round].place];
    audio.effect('pop', this.round + 2);
    this.later(0.25, () => audio.effect('twist'));
    particles.burst('star', p.x, p.y - 60 * p.k, 12, 360, 0.8);
    this.bubu.cheer(1.8);
    this.later(1.7, () => {
      this.waiting = false;
      this.round++;
      if (this.round < SLEEPERS.length) {
        this.ask();
        return;
      }
      this.done = true;
      ui.hideChoices();
      ui.hideNote();
      this.bubu.cheer(4);
      audio.effect('win');
      this.later(2.6, () => this.finish({ stars: starsFor(this.mistakes, 1, 3) }));
    });
  }

  update(dt) {
    const { stage, particles, audio } = this.game;
    this.bubu.update(dt);
    let up = 0;
    for (let i = 0; i < this.awake.length; i++) {
      if (!this.awake[i]) continue;
      this.awake[i] += dt;
      up++;
    }
    this.front = approach(this.front, lerp(-0.15, 1.25, up / SLEEPERS.length), 1.3, dt);
    if (Math.random() < dt * (this.done ? 24 : 2)) particles.add('petal', Math.random() * stage.width * clamp(this.front, 0, 1), stage.viewTop - 10, 30, 95 + Math.random() * 50, 0.35 + Math.random() * 0.3, 7, 0, 50);
    if (Math.random() < dt * 0.3) audio.effect('chirp');
    particles.update(dt);
  }

  draw(c) {
    const { stage, particles } = this.game;
    const { k } = this;
    this.landscape.drawStill(c, 900, this.front * stage.width, clamp(this.front, 0.15, 1), this.standing);
    this.animal(c, 3);
    this.animal(c, 1);
    this.animal(c, 2);
    this.animal(c, 0);
    if (!this.awake[0]) drawSprite(c, this.heapPicture, this.heap.x, this.heap.y, k * (1 + Math.sin(this.time * 1.7) * 0.012));
    this.drawSleep(c);
    const size = stage.upright ? 205 : 215 * k;
    this.bubu.draw(c, stage.width * (stage.upright ? 0.84 : 0.12), this.feet + (stage.upright ? 60 : 20), size);
    particles.draw(c);
  }

  /** @private An animal in its place: only seen once it is awake, or while it stirs. */
  animal(c, i) {
    const { who, place } = SLEEPERS[i];
    const age = this.awake[i];
    if (!age) return;
    const p = this.spots[place];
    const blink = (this.time + i) % 3.9 < 0.14;
    const grow = Math.max(0.05, easeOutBack(clamp(age / 0.5, 0, 1)));
    const hop = age > 0.5 && age < 1.5 ? Math.abs(Math.sin((age - 0.5) * Math.PI / 0.5)) * 18 : 0;
    drawSprite(c, this.animals[who][age > 0.35 && !blink ? 1 : 0], p.x, p.y - (place === 'leaves' ? hop : 0), p.k * grow);
  }

  /** @private The place that is asked about: a soft light and rising z letters. */
  drawSleep(c) {
    if (this.done || this.waiting) return;
    const p = this.spots[SLEEPERS[this.round].place];
    const { ui } = this.game.stage;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);
    c.strokeStyle = `rgba(217,33,59,${0.5 + pulse * 0.5})`;
    c.lineWidth = 7 * ui ** 0.4;
    c.setLineDash([16, 13]);
    c.lineDashOffset = -this.time * 22;
    c.beginPath();
    c.ellipse(p.x, p.y - 48 * p.k, 104 * p.k + pulse * 5, 82 * p.k + pulse * 5, 0, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.textAlign = 'center';
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#4a5aa8';
    c.lineWidth = 7;
    c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const u = (this.time * 0.35 + i / 3) % 1;
      c.globalAlpha = Math.sin(u * Math.PI);
      c.font = `800 ${Math.round((26 + u * 26) * ui ** 0.5)}px 'Baloo 2', sans-serif`;
      const x = p.x + 66 * p.k + Math.sin(u * 7) * 12;
      const y = p.y - (90 + u * 90) * p.k;
      c.strokeText('z', x, y);
      c.fillText('z', x, y);
    }
    c.globalAlpha = 1;
  }

  /** @private */
  release() {
    [this.oakPicture, this.rockPicture, this.heapPicture, this.scattered].forEach(releaseSprite);
    if (this.animals) Object.keys(this.animals).forEach(k => this.animals[k].forEach(releaseSprite));
  }

  dispose() {
    this.landscape.dispose();
    this.release();
  }
}

/** The old oak with its two hollows. */
function paintOak(c) {
  const rng = rngFor('oak');
  // branches behind the crown
  c.lineCap = 'round';
  c.strokeStyle = '#6a4136';
  for (const [dx, dy, w] of [[-190, -470, 46], [195, -490, 44], [-90, -560, 40], [95, -575, 38]]) {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(dx * 0.2, -350);
    c.quadraticCurveTo(dx * 0.4, dy * 0.85, dx, dy);
    c.stroke();
  }
  // young leaves, painted last
  const crowns = [[-205, -490, 105], [-110, -540, 105], [0, -560, 100], [112, -545, 105], [208, -490, 105], [-275, -430, 62], [278, -432, 60], [-60, -480, 70], [70, -480, 70]];
  const leaves = () => {
    for (const [colour, d, k] of [['#3f8f43', 10, 1], ['#6fbb4d', 0, 0.95], ['#a2da62', -14, 0.7]]) {
      c.fillStyle = colour;
      c.beginPath();
      for (const [x, y, r] of crowns) {
        for (let i = 0; i < 40; i++) {
          const a = rng() * TAU;
          const q = Math.sqrt(rng()) * r * k;
          const s = between(rng, 11, 21);
          const px = x + Math.cos(a) * q + d;
          const py = y + Math.sin(a) * q * 0.75 + d;
          c.moveTo(px + s, py);
          c.arc(px, py, s, 0, TAU);
        }
      }
      c.fill();
    }
  };
  // trunk
  const g = c.createLinearGradient(-130, 0, 130, 0);
  ['#5b352f', '#8e5d47', '#a87253', '#7b4c3c', '#4d2b2a'].forEach((k, i) => g.addColorStop(i / 4, k));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-190, 26);
  c.bezierCurveTo(-120, 4, -112, -70, -104, -200);
  c.bezierCurveTo(-100, -330, -118, -400, -150, -470);
  c.lineTo(-80, -440);
  c.lineTo(-40, -540);
  c.lineTo(0, -470);
  c.lineTo(48, -545);
  c.lineTo(86, -445);
  c.lineTo(152, -480);
  c.bezierCurveTo(118, -400, 98, -330, 104, -200);
  c.bezierCurveTo(112, -70, 124, 4, 196, 26);
  c.quadraticCurveTo(110, 8, 60, 34);
  c.quadraticCurveTo(0, 6, -64, 34);
  c.quadraticCurveTo(-110, 8, -190, 26);
  c.fill();
  c.strokeStyle = 'rgba(50,20,30,.3)';
  c.lineWidth = 5;
  for (let i = 0; i < 20; i++) {
    const x = between(rng, -88, 88);
    const y = between(rng, -420, -20);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + between(rng, -14, 14), y + 26, x + between(rng, -6, 6), y + between(rng, 44, 82));
    c.stroke();
  }
  hollow(c, 0, -346, 70, 72);
  hollow(c, -4, -150, 76, 72);
  leaves();
  // moss and flowers at the roots
  c.fillStyle = '#6fbb4d';
  c.beginPath();
  for (let i = 0; i < 30; i++) {
    const x = -168 + i * 11.5;
    c.ellipse(x, 24 - Math.sin(i / 29 * Math.PI) * 6, 13, 7, 0, 0, TAU);
  }
  c.fill();
  for (const [x, h] of [[-150, 50], [-128, 42], [140, 52], [160, 42]]) snowdrop(c, x, 30, h, x < 0 ? -1 : 1, 0.8);
  primrose(c, 96, 36, 34, rng);
}

function hollow(c, x, y, rx, ry) {
  c.fillStyle = '#c28a62';
  c.beginPath();
  c.ellipse(x, y, rx + 13, ry + 13, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#6a4136';
  c.beginPath();
  c.ellipse(x + 2, y + 2, rx + 5, ry + 5, 0, 0, TAU);
  c.fill();
  c.fillStyle = vertical(c, y - ry, y + ry, ['#1f1020', '#3a2028', '#5b352f']);
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

/** The den of the bear, in a mossy rock. */
function paintDen(c) {
  const rng = rngFor('den');
  const rock = (d, style) => {
    c.fillStyle = style;
    c.beginPath();
    c.moveTo(-225 + d, 24);
    c.bezierCurveTo(-230 + d, -80, -180, -170 + d, -110, -205 + d);
    c.bezierCurveTo(-60, -262 + d, 60, -262 + d, 110, -212 + d);
    c.bezierCurveTo(190, -170 + d, 232 - d, -80, 226 - d, 24);
    c.fill();
  };
  rock(0, '#6f6a86');
  rock(9, vertical(c, -250, 24, ['#b9b6cc', '#918daa', '#75708e']));
  c.fillStyle = 'rgba(255,255,255,.22)';
  for (const [x, y, w, h, t] of [[-130, -140, 44, 17, -0.7], [40, -222, 60, 13, 0.1], [168, -110, 14, 44, -0.3]]) {
    c.beginPath();
    c.ellipse(x, y, w, h, t, 0, TAU);
    c.fill();
  }
  c.strokeStyle = 'rgba(60,50,90,.35)';
  c.lineWidth = 4;
  for (const [x, y] of [[-170, -60], [-90, -190], [160, -40], [110, -170]]) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 18, y + 20);
    c.lineTo(x + 10, y + 42);
    c.stroke();
  }
  // moss
  for (const [colour, d] of [['#4f9a48', 0], ['#86c95a', -5]]) {
    c.fillStyle = colour;
    c.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = Math.PI + 0.35 + i / 23 * (Math.PI - 0.7);
      const x = Math.cos(a) * 172;
      const y = -62 + Math.sin(a) * 176 + d;
      c.moveTo(x + 24, y);
      c.arc(x, y, between(rng, 13, 24), 0, TAU);
    }
    c.fill();
  }
  c.fillStyle = '#5d5876';
  c.beginPath();
  c.moveTo(-134, 24);
  c.bezierCurveTo(-140, -130, -74, -182, 0, -182);
  c.bezierCurveTo(74, -182, 140, -130, 134, 24);
  c.fill();
  c.fillStyle = vertical(c, -170, 24, ['#1c1226', '#33203a', '#4b3148']);
  c.beginPath();
  c.moveTo(-120, 26);
  c.bezierCurveTo(-126, -118, -66, -168, 0, -168);
  c.bezierCurveTo(66, -168, 126, -118, 120, 26);
  c.fill();
  for (let i = 0; i < 16; i++) grass(c, -210 + i * 28, 36, between(rng, 24, 44), rng, '#a8e063', '#358f47');
}

/** A heap of last autumn's leaves; full = 0 gives only the ones around it. */
function paintLeaves(c, full) {
  const rng = rngFor('leaves' + full);
  const colours = ['#c9702d', '#e09a3c', '#a84f28', '#d98232', '#8f4a2b', '#e8b64a'];
  const n = full ? 150 : 40;
  const list = [];
  for (let i = 0; i < n; i++) {
    const u = rng() * 2 - 1;
    const x = u * (full ? 122 : 172);
    const top = full ? 84 * (1 - u * u) : 14;
    list.push([x, 8 - rng() * top, rng() * 6, between(rng, 12, 19), colours[Math.floor(rng() * 6)]]);
  }
  c.fillStyle = 'rgba(60,40,30,.22)';
  c.beginPath();
  c.ellipse(0, 10, full ? 136 : 180, 15, 0, 0, TAU);
  c.fill();
  if (full) {
    c.fillStyle = '#9a4f29';
    c.beginPath();
    c.ellipse(0, 8, 118, 80, 0, Math.PI, TAU);
    c.fill();
  }
  for (const [x, y, a, r, colour] of list) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(-r, 0);
    c.quadraticCurveTo(-r * 0.2, -r * 0.8, r, 0);
    c.quadraticCurveTo(-r * 0.2, r * 0.8, -r, 0);
    c.fill();
    c.strokeStyle = fade('#5b2a18', 0.4);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-r, 0);
    c.lineTo(r * 0.8, 0);
    c.stroke();
    c.restore();
  }
}
