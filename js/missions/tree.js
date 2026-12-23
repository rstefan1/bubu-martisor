/**
 * @file Mission: the tree in blossom. At the end of March the mărțișor is
 * tied to a branch. The child ties four bows by passing over the numbered
 * points in order (tapping them works too); with every bow a part of the
 * tree bursts into blossom.
 */

import { TAU, approach, clamp, easeOutBack } from '../core/math.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { between, rngFor } from '../core/random.js';
import { Companion } from '../art/bubu.js';
import { paintCharm } from '../art/charms.js';
import { RED, WHITE } from '../art/colour.js';
import { grass, primrose, snowdrop } from '../art/flowers.js';
import { Landscape } from '../art/landscape.js';
import { tree } from '../art/nature.js';
import { paintBow } from '../art/yarn.js';
import { Scene, starsFor } from '../scenes/scene.js';

/** The numbers on the points of each bow: they follow a rule, a little harder each time. */
const ROWS = [
  { from: 1, by: 1, hint: 'Numără din 1 în 1.' },
  { from: 5, by: 5, hint: 'Numără din 5 în 5.' },
  { from: 7, by: 7, hint: 'Numără din 7 în 7.' },
  { from: 48, by: -6, hint: 'Numără înapoi din 6 în 6.' },
];
const CHARMS = ['heart', 'sun', 'blossom', 'snowdrop'];
/** The points of a bow in the order in which the cord passes them (half its width is 1). */
const POINTS = [[0, 0.95], [0, 0], [-0.55, -0.55], [-1, 0], [-0.5, 0.42], [0.5, 0.42], [1, 0], [0.55, -0.55]];
/** Where on the tree each bow is tied, in shares of its height. */
const PLACES = [[-0.29, -0.6], [0.27, -0.64], [-0.13, -0.42], [0.17, -0.4]];

export class Tree extends Scene {
  constructor(game, step) {
    super(game, step);
    this.landscape = new Landscape(game.stage, { bloom: 1 });
    this.bubu = new Companion();
    this.row = 0;
    this.next = 0;
    this.mistakes = 0;
    this.last = -1;
    this.resting = 0;
    this.bloomed = 0;
    /** Seconds since each bow was tied. */
    this.tied = [];
    /** @private What never moves: the tree with its shadow and the grass at its foot. */
    this.standing = c => {
      c.fillStyle = 'rgba(20,70,45,.22)';
      c.beginPath();
      c.ellipse(this.treeX, this.feet + 8, this.tall * 0.24, 17, 0, 0, TAU);
      c.fill();
      const bloom = Math.round(this.bloomed * 60) / 60;
      if (bloom < 1) drawSprite(c, this.bare, this.treeX, this.feet);
      if (bloom > 0) {
        c.globalAlpha = bloom;
        drawSprite(c, this.full, this.treeX, this.feet);
        c.globalAlpha = 1;
      }
      drawSprite(c, this.foot, this.treeX, this.feet + this.tall * 0.022, this.tall / 760);
    };
    this.layout();
  }

  layout() {
    const { stage, ui } = this.game;
    const { top } = ui.free();
    const low = stage.viewBottom;
    this.top = top + (window.innerHeight < 520 ? 0 : 84 / stage.scale);
    this.feet = low - (stage.upright ? stage.viewHeight * 0.2 : 92);
    this.landscape.layout(this.feet - 34);
    this.tall = Math.min((this.feet - this.top) * (stage.upright ? 0.98 : 1.06), stage.upright ? 1150 : 900);
    this.treeX = stage.width * (stage.upright ? 0.5 : 0.3);
    this.bowX = stage.width * (stage.upright ? 0.5 : 0.7);
    this.bowY = stage.upright ? this.top + (this.feet - this.top) * 0.4 : this.top + (low - this.top) * 0.45;
    this.bowR = stage.upright ? 320 : Math.min(290, (low - this.top) * 0.37);
    this.dot = 34 * stage.ui ** 0.55;
  }

  jobs() {
    const { stage } = this.game;
    const h = this.tall;
    const ratio = Math.min(1.4, stage.pixelRatio);
    const paint = spring => makeSprite(-h * 0.7, -h * 1.1, h * 1.4, h * 1.16, ratio, c => tree(c, 0, 0, h, 'bubu', spring, { blossom: '#ffc4d8' }));
    return [...this.landscape.jobs(), () => {
      this.release();
      this.bare = paint(false);
    }, () => {
      this.full = paint(true);
    }, () => {
      this.foot = makeSprite(-130, -60, 260, 90, ratio, paintFoot);
      this.bows = CHARMS.map(id => makeSprite(-66, -20, 132, 232, Math.min(2, stage.pixelRatio), c => {
        paintBow(c, 0, 0, 40);
        c.translate(0, 96);
        paintCharm(c, id);
      }));
    }];
  }

  start() {
    this.show();
  }

  /** @private */
  show() {
    const { ui } = this.game;
    ui.setCounter(`${this.row + 1} din ${ROWS.length}`);
    ui.showNote(`Leagă funda, din punct în punct. ${ROWS[this.row].hint}`);
  }

  /** @private */
  point(i) {
    return { x: this.bowX + POINTS[i][0] * this.bowR, y: this.bowY + POINTS[i][1] * this.bowR * 0.86 };
  }

  down(p) {
    this.touch(p, true);
  }

  move(p) {
    if (this.game.input.down) this.touch(p, false);
  }

  /** @private */
  touch(p, pressed) {
    if (this.done || this.resting) return;
    const { audio, particles, ui } = this.game;
    const reach = (this.dot * 1.5) ** 2;
    for (let i = 0; i < POINTS.length; i++) {
      const q = this.point(i);
      if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 > reach) continue;
      if (i === this.next) {
        this.next++;
        this.last = i;
        audio.effect('bead', i);
        particles.burst('glow', q.x, q.y, 6, 200, 0.55);
        if (this.next === POINTS.length) this.tie();
      } else if (pressed && i > this.next) {
        // only a tap on a later number is a mistake; passing over one is not
        this.mistakes++;
        audio.effect('oops');
        this.bubu.wonder();
        ui.showNote(ROWS[this.row].hint);
      }
      return;
    }
  }

  /** @private The bow is ready: it flies to its branch, and the branch blossoms. */
  tie() {
    const { audio, particles, ui } = this.game;
    this.resting = 0.001;
    this.bubu.cheer(2);
    audio.effect('twist');
    this.later(1, () => {
      this.tied.push(0.001);
      const [u, v] = PLACES[this.row];
      const x = this.treeX + u * this.tall;
      const y = this.feet + v * this.tall;
      audio.effect('pop', 4 + this.row);
      particles.burst('petal', x, y, 20, 380, 0.7, 160);
      particles.burst('star', x, y, 9, 300, 0.7);
      if (this.row === ROWS.length - 1) {
        this.done = true;
        ui.hideNote();
        audio.effect('win');
        this.bubu.cheer(6);
        this.later(4, () => this.finish({ stars: starsFor(this.mistakes, 1, 4) }));
        return;
      }
      this.later(0.9, () => {
        this.row++;
        this.next = 0;
        this.resting = 0;
        this.show();
      });
    });
  }

  update(dt) {
    const { stage, particles, audio } = this.game;
    this.bubu.update(dt);
    if (this.resting) this.resting += dt;
    for (let i = 0; i < this.tied.length; i++) this.tied[i] += dt;
    this.bloomed = approach(this.bloomed, this.tied.length / ROWS.length, 1.6, dt);
    if (Math.random() < dt * (this.done ? 40 : 1 + this.tied.length * 2)) particles.add('petal', stage.viewLeft + Math.random() * stage.width, stage.viewTop - 10, 30, 95 + Math.random() * 60, 0.35 + Math.random() * 0.35, 8, 0, 55);
    if (Math.random() < dt * 0.35) audio.effect('chirp');
    particles.update(dt);
  }

  draw(c) {
    const { stage, particles } = this.game;
    // the tree is part of the kept picture; it blossoms in small steps
    this.landscape.drawStill(c, 3300, stage.width * 3, 1, this.standing, Math.round(this.bloomed * 60));
    this.tied.forEach((age, i) => {
      const [u, v] = PLACES[i];
      const k = Math.max(0.05, easeOutBack(clamp(age / 0.5, 0, 1))) * (stage.upright ? 1.15 : 0.95);
      drawTurned(c, this.bows[i], this.treeX + u * this.tall, this.feet + v * this.tall, Math.sin(this.time * 1.5 + i) * 0.08, k);
    });
    const size = stage.upright ? 270 : 220;
    this.bubu.draw(c, stage.width * (stage.upright ? 0.2 : 0.09), this.feet + (stage.upright ? 130 : 46), size);
    if (!this.done) this.drawBow(c);
    particles.draw(c);
  }

  /** @private The bow being tied: a pale sketch, the cord so far, the numbers. */
  drawBow(c) {
    const fly = clamp((this.resting - 0.45) / 0.55, 0, 1);
    if (this.resting && fly >= 1) return;
    c.save();
    if (fly) {
      // the finished bow shrinks towards its branch
      const [u, v] = PLACES[this.row];
      const e = fly * fly;
      c.translate((this.treeX + u * this.tall - this.bowX) * e, (this.feet + v * this.tall - this.bowY) * e);
      c.translate(this.bowX, this.bowY);
      c.scale(1 - 0.87 * e, 1 - 0.87 * e);
      c.translate(-this.bowX, -this.bowY);
    } else if (!this.resting) {
      // a soft sheet of paper behind the numbers
      c.beginPath();
      c.ellipse(this.bowX, this.bowY + this.bowR * 0.17, this.bowR * 1.3, this.bowR * 1.08, 0, 0, TAU);
      c.fillStyle = 'rgba(255,250,242,.88)';
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 9;
      c.stroke();
    }
    c.lineCap = c.lineJoin = 'round';
    const line = n => {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const p = this.point(i);
        if (!i) c.moveTo(p.x, p.y);
        else {
          const q = this.point(i - 1);
          const mx = (p.x + q.x) / 2;
          const my = (p.y + q.y) / 2;
          // every stretch bulges away from the knot
          c.quadraticCurveTo(mx + (mx - this.bowX) * 0.28, my + (my - this.bowY) * (i === 1 ? 0 : 0.28), p.x, p.y);
        }
      }
    };
    if (!this.resting) {
      c.strokeStyle = 'rgba(217,33,59,.25)';
      c.lineWidth = 8;
      c.setLineDash([4, 18]);
      line(POINTS.length);
      c.stroke();
      c.setLineDash([]);
    }
    if (this.next > 1 || this.resting) {
      const n = this.resting ? POINTS.length : this.next;
      for (const [w, colour, dash] of [[24, RED.dark, null], [18, RED.base, null], [15, WHITE.base, [15, 17]]]) {
        c.strokeStyle = colour;
        c.lineWidth = w;
        c.setLineDash(dash || []);
        line(n);
        if (this.resting) {
          // the last loop comes back to the knot
          const p = this.point(1);
          c.quadraticCurveTo(this.bowX + this.bowR * 0.1, this.bowY - this.bowR * 0.5, p.x, p.y);
        }
        c.stroke();
      }
      c.setLineDash([]);
    }
    if (!this.resting) this.drawNumbers(c);
    c.restore();
  }

  /** @private */
  drawNumbers(c) {
    const { from, by } = ROWS[this.row];
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < POINTS.length; i++) {
      const p = this.point(i);
      const passed = i < this.next;
      // the first point calls the child; after that the rule leads
      const r = this.dot * (i === 0 && !this.next ? 1.08 + Math.sin(this.time * 5) * 0.09 : passed ? 0.8 : 1);
      c.fillStyle = passed ? RED.base : '#ffffff';
      c.beginPath();
      c.arc(p.x, p.y, r, 0, TAU);
      c.fill();
      c.strokeStyle = passed ? '#ffffff' : RED.base;
      c.lineWidth = 5;
      c.stroke();
      c.fillStyle = passed ? '#ffffff' : '#4a2238';
      c.font = `800 ${Math.round(r * 1.06)}px 'Baloo 2', sans-serif`;
      c.fillText(String(from + by * i), p.x, p.y + r * 0.08);
    }
  }

  /** @private */
  release() {
    [this.bare, this.full, this.foot].forEach(releaseSprite);
    if (this.bows) this.bows.forEach(releaseSprite);
  }

  dispose() {
    this.landscape.dispose();
    this.release();
  }
}

/** Grass and flowers around the foot of the trunk. */
function paintFoot(c) {
  const rng = rngFor('foot');
  for (let i = 0; i < 13; i++) grass(c, -96 + i * 16, 14 - Math.abs(i - 6), between(rng, 26, 46), rng, '#b2e868', '#358f47');
  primrose(c, -52, 16, 32, rng);
  primrose(c, 66, 14, 30, rng, '#ff9db8');
  snowdrop(c, -84, 12, 54, -1, 0.8);
  snowdrop(c, 36, 18, 50, 1, 0.8);
}
