/**
 * @file The flight along the red and white cord.
 *
 * The child leads Bubu up and down with a finger, the mouse or the arrows;
 * she flies forwards by herself. She winds the cord onto a ball of yarn and
 * catches the beads threaded along it. The more she catches in a row, the
 * further ahead of her the wave of spring runs. Nothing can be lost: a
 * child who lets go is gently carried back to the cord.
 */

import { TAU, approach, clamp, lerp, smoothstep } from '../core/math.js';
import { rngFor, between } from '../core/random.js';
import { drawSprite, drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { drawFlying } from '../art/bubu.js';
import { ball, RED, WHITE, fade, vertical } from '../art/colour.js';
import { Landscape } from '../art/landscape.js';
import { storkSprites } from '../art/stork.js';
import { Cord } from '../art/yarn.js';
import { Scene } from './scene.js';

/** Stage units a second. */
const SPEED = 330;
/** Length of a flight, in stage units (about 42 seconds). */
const LENGTH = 13800;
/** The last stretch, without beads, while the spring fills the whole screen. */
const RUNOUT = 900;
/** Seconds without steering before Bubu drifts back to the cord. */
const IDLE = 1.3;
const BEAD_GAP = 175;
/** The same after the arrows: she stays longer where they left her. */
const KEY_IDLE = 4;
/** The arrows move her as in "Sania lui Bubu": at this steady speed while held, and she stops at once. */
const KEY_SPEED = 420;
/** What the keys do: -1 up, 1 down. */
const KEYS = { ArrowUp: -1, ArrowDown: 1, w: -1, s: 1 };

/** The figures of the beads beside the cord, over 0…1. */
const FIGURES = {
  bow: u => Math.sin(u * Math.PI),
  peak: u => 1 - Math.abs(u * 2 - 1),
  wave: u => Math.sin(u * TAU) * 0.85,
};
/** Where the storks fly, in shares of the screen. */
const STORKS = [{ x: 0.1, y: 0.2, k: 0.62 }, { x: 0.47, y: 0.1, k: 0.72 }, { x: 0.66, y: 0.24, k: 0.56 }];

export class Flight extends Scene {
  constructor(game, step) {
    super(game, step);
    this.landscape = new Landscape(game.stage, { bloom: step.bloom });
    this.distance = 0;
    this.speed = 0;
    this.y = 0;
    this.vy = 0;
    this.target = null;
    this.idle = IDLE;
    /** The arrows held now. */
    this.held = { up: false, down: false };
    /** Seconds before she drifts back to the cord. */
    this.patience = IDLE;
    this.row = 0;
    this.caught = 0;
    this.front = 0.3;
    this.joy = 0;
    this.snowy = 0;
    this.flash = 0;
    this.turn = 0;
    /** Things in the air, in order along the way: beads, golden beads, snow clouds. */
    this.things = this.plan();
    this.first = 0;
    this.butterflies = [0, 1, 2].map(i => ({ x: 0.08 + i * 0.13, y: 0.6 + (i % 2) * 0.13, p: i * 2.1 }));
    this.onKey = e => {
      const way = KEYS[e.key];
      if (!way) return;
      e.preventDefault();
      this.held[way < 0 ? 'up' : 'down'] = e.type === 'keydown';
    };
    // a key let go while the window was not in front would stay held
    this.onBlur = () => {
      this.held.up = this.held.down = false;
    };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    window.addEventListener('blur', this.onBlur);
    this.layout();
    this.y = this.curve(this.bubuX);
  }

  /** @private Where the beads and the clouds are; `dy` is in shares of the free height. */
  plan() {
    const rng = rngFor(this.step.id);
    const things = [];
    let i = 0;
    for (let x = 1500; x < LENGTH - RUNOUT; x += BEAD_GAP, i++) {
      const part = Math.floor(i / 7);
      const u = (i % 7) / 6;
      // groups of seven: on the cord, a figure above it, on the cord, a figure below it
      const bow = part % 2 ? FIGURES[this.step.figure || 'bow'](u) * (part % 4 === 1 ? -0.24 : 0.24) : 0;
      const gold = part % 2 === 1 && i % 7 === 3;
      things.push({ kind: gold ? 'gold' : i & 1 ? 'white' : 'red', x, dy: bow, got: 0 });
      if (this.step.clouds && part % 2 === 0 && i % 7 === 5 && part > 0) {
        things.push({ kind: 'cloud', x: x + 60, dy: rng() < 0.5 ? -0.3 : 0.3, got: 0, size: between(rng, 0.9, 1.15) });
      }
    }
    return things;
  }

  layout() {
    const { stage } = this.game;
    this.landscape.layout();
    this.bubuX = stage.width * (stage.upright ? 0.3 : 0.27);
    this.size = stage.upright ? 270 : 262;
    const free = this.game.ui.free();
    this.top = Math.max(free.top, stage.viewTop + 90) + 70;
    this.bottom = this.landscape.groundY - 20;
    this.places();
  }

  /** @private */
  places() {
    const room = this.bottom - this.top;
    this.room = room;
    this.mid = this.top + room * 0.5;
    this.swing = Math.min(room * 0.27, 250);
  }

  /** The height of the cord at a place along the way. */
  curve(x) {
    return this.mid + this.swing * (0.62 * Math.sin(x / 470 + 1) + 0.38 * Math.sin(x / 233 + 0.4));
  }

  jobs() {
    const { stage } = this.game;
    const ratio = Math.min(2, stage.pixelRatio);
    return [...this.landscape.jobs(), () => {
      this.release();
      this.cord = new Cord(19, ratio);
      this.beads = {
        red: beadSprite(ratio, 25, '#ff868c', '#c1122d'),
        white: beadSprite(ratio, 25, '#ffffff', '#ecc9d2'),
        gold: makeSprite(-50, -50, 100, 100, ratio, paintGold),
      };
      this.ball = makeSprite(-52, -52, 104, 104, ratio, paintYarnBall);
      this.cloud = makeSprite(-120, -84, 240, 170, ratio, paintSnowCloud);
      this.butterfly = makeSprite(-22, -20, 22, 40, ratio, paintWing);
      if (this.step.storks) this.storks = storkSprites(ratio);
    }];
  }

  /** @private */
  release() {
    if (this.cord) releaseSprite(this.cord.sprite);
    if (this.beads) Object.keys(this.beads).forEach(k => releaseSprite(this.beads[k]));
    [this.ball, this.cloud, this.butterfly].forEach(releaseSprite);
    if (this.storks) this.storks.forEach(releaseSprite);
  }

  start() {
    this.game.ui.setCounter('0');
    this.game.audio.effect('whoosh');
  }

  down(p) {
    this.move(p);
  }

  move(p) {
    this.target = p.y;
    this.idle = 0;
    this.patience = IDLE;
  }

  update(dt) {
    const { game } = this;
    const { stage, audio, particles } = game;
    const left = LENGTH - this.distance;
    this.speed = approach(this.speed, left < 0 ? 120 : SPEED * (this.snowy > 0 ? 0.72 : 1), 2.2, dt);
    this.distance += this.speed * dt;
    this.joy -= dt;
    this.snowy -= dt;
    this.turn += this.speed * dt / 60;

    // steering
    const cordY = this.curve(this.distance + this.bubuX);
    const before = this.y;
    const way = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0);
    if (way) {
      this.y = this.target = clamp(this.y + way * KEY_SPEED * dt, this.top, this.bottom - 40);
      this.idle = 0;
      this.patience = KEY_IDLE;
    } else if (!game.input.down) {
      this.idle += dt;
    }
    const held = this.idle < this.patience && this.target !== null;
    const aim = clamp(held ? this.target : cordY, this.top, this.bottom - 40);
    this.y = approach(this.y, aim, held ? 7.5 : 2.4, dt);
    this.vy = approach(this.vy, (this.y - before) / Math.max(dt, 0.001), 9, dt);

    this.meet(dt);

    // the wave of spring: further ahead the more beads in a row, everywhere at the end
    const goal = left < RUNOUT ? 1.3 : 0.5 + Math.min(this.row, 14) * 0.016;
    this.front = approach(this.front, goal, left < RUNOUT ? 0.9 : 1.1, dt);
    const frontX = this.front * stage.width;
    if (this.front < 1.05 && Math.random() < dt * 26) {
      const y = lerp(this.bottom + 60, this.top, Math.random() * Math.random());
      particles.add(Math.random() < 0.6 ? 'glow' : 'star', frontX + (Math.random() - 0.5) * 120, y, 30, -40 - Math.random() * 60, 0.35 + Math.random() * 0.5, 0.9, 0);
    }
    // snow still falls ahead of it, petals fly behind it
    if (Math.random() < dt * 9 && this.front < 1) {
      particles.add('snow', lerp(frontX, stage.viewRight + 300, Math.random()), stage.viewTop - 10, 0, 120 + Math.random() * 70, 0.25 + Math.random() * 0.35, 6, 0, 34);
    }
    if (Math.random() < dt * (2 + this.step.bloom * 6)) {
      particles.add('petal', stage.viewLeft + Math.random() * frontX, this.bottom - Math.random() * this.room * 0.5, 60, 26 + Math.random() * 30, 0.32 + Math.random() * 0.25, 3.5, 0, 50);
    }
    if (Math.random() < dt * 0.35) audio.effect('chirp');
    particles.update(dt, -this.speed * 0.55);

    game.ui.setWay(clamp(this.distance / LENGTH, 0, 1));
    if (this.distance > LENGTH + 260 && !this.done) {
      this.done = true;
      this.finish({ beads: this.caught });
    }
  }

  /** @private What Bubu touches now. */
  meet(dt) {
    const { game } = this;
    const { audio, particles } = game;
    const here = this.distance;
    while (this.first < this.things.length && this.things[this.first].x - here < -260) this.first++;
    for (let i = this.first; i < this.things.length; i++) {
      const t = this.things[i];
      const x = t.x - here;
      if (x > this.bubuX + 200) break;
      if (t.got) {
        t.got += dt;
        continue;
      }
      const y = this.heightOf(t);
      const dx = x - this.bubuX - 20;
      const dy = y - this.y;
      if (t.kind === 'cloud') {
        if (dx * dx + dy * dy * 1.6 < 118 * 118) {
          t.got = 0.001;
          this.snowy = 1.6;
          this.row = 0;
          audio.effect('brr');
          particles.burst('snow', x, y, 22, 260, 0.8, 320);
        }
        continue;
      }
      const reach = t.kind === 'gold' ? 104 : 92;
      if (dx * dx + dy * dy < reach * reach) {
        t.got = 0.001;
        this.row++;
        this.joy = Math.max(this.joy, t.kind === 'gold' ? 1.5 : 0.35);
        this.caught += t.kind === 'gold' ? 5 : 1;
        audio.effect(t.kind === 'gold' ? 'gold' : 'bead', (this.row - 1) % 10);
        particles.burst(t.kind === 'gold' ? 'star' : 'glow', x, y, t.kind === 'gold' ? 14 : 4, t.kind === 'gold' ? 320 : 170, t.kind === 'gold' ? 0.8 : 0.5);
        game.ui.setCounter(String(this.caught));
      } else if (dx < -80) {
        t.got = 9;
        t.missed = true;
        this.row = Math.max(0, this.row - 3);
      }
    }
  }

  /** @private */
  heightOf(t) {
    return clamp(this.curve(t.x) + t.dy * this.room, this.top + 10, this.bottom - 70);
  }

  draw(c) {
    const { stage, particles } = this.game;
    const { distance: camera } = this;
    const warmth = lerp(this.step.bloom * 0.6, Math.min(1, this.step.bloom * 0.6 + 0.6), clamp(camera / LENGTH, 0, 1));
    this.landscape.draw(c, camera, this.front * stage.width, warmth);
    this.drawButterflies(c);
    if (this.storks) this.drawStorks(c);

    // the cord: loose ahead of Bubu, drawn in to the ball of yarn she holds
    const bob = Math.sin(this.time * 5) * 5;
    const by = this.y + bob;
    const ballY = by + this.size * 0.34;
    const start = camera + this.bubuX;
    const end = Math.min(camera + stage.viewRight + 60, LENGTH + this.bubuX - 100);
    if (end > start) this.cord.draw(c, start, end, x => lerp(ballY, this.curve(x), smoothstep(0, 330, x - start)), -camera);

    for (let i = this.first; i < this.things.length; i++) {
      const t = this.things[i];
      const x = t.x - camera;
      if (x > stage.viewRight + 130) break;
      if (t.got && !t.missed && t.kind !== 'cloud') {
        // caught: it flies to the ball of yarn
        const u = t.got / 0.22;
        if (u >= 1) continue;
        drawSprite(c, this.beads[t.kind], lerp(x, this.bubuX, u), lerp(this.heightOf(t), ballY, u), 1 - u * 0.6);
      } else if (t.kind === 'cloud') {
        if (!t.got) drawSprite(c, this.cloud, x, this.heightOf(t) + Math.sin(this.time * 1.7 + t.x) * 9, t.size);
      } else {
        const pulse = t.kind === 'gold' ? 1 + Math.sin(this.time * 5) * 0.06 : 1;
        drawSprite(c, this.beads[t.kind], x, this.heightOf(t) + Math.sin(this.time * 2.4 + t.x * 0.01) * 5, pulse);
      }
    }

    // her shadow on the ground, then the yarn and Bubu
    const high = clamp((this.bottom - by) / this.room, 0, 1);
    c.fillStyle = `rgba(30,60,50,${0.2 - high * 0.13})`;
    c.beginPath();
    c.ellipse(this.bubuX, this.landscape.groundY + 52, 84 - high * 34, 13 - high * 5, 0, 0, TAU);
    c.fill();
    const wound = 0.5 + 0.34 * clamp(camera / LENGTH, 0, 1);
    drawFlying(c, this.bubuX, by, this.size, this.time, clamp(this.vy / 1500, -0.3, 0.3), this.joy > 0 || this.front > 1);
    drawTurned(c, this.ball, this.bubuX - 4, ballY + 6, this.turn * 0.6, wound);
    if (this.snowy > 0) {
      // a little snow left on her head
      c.globalAlpha = clamp(this.snowy * 1.6, 0, 1);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(this.bubuX + this.size * 0.16, by - this.size * 0.21, this.size * 0.13, this.size * 0.045, -0.1, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    }
    particles.draw(c);
  }

  /** @private The storks that come home fly along, high above. */
  drawStorks(c) {
    const { stage } = this.game;
    STORKS.forEach((s, i) => {
      const picture = this.storks[Math.floor(this.time * 4.5 + i * 1.4) % 4];
      const x = stage.width * (s.x + Math.sin(this.time * 0.3 + i * 2) * 0.05);
      drawSprite(c, picture, x, this.top + this.room * s.y * 0.6 + Math.sin(this.time * 1.3 + i * 2) * 12, s.k);
    });
  }

  /** @private Butterflies in the part of the view where spring has come. */
  drawButterflies(c) {
    const { stage } = this.game;
    for (const b of this.butterflies) {
      const x = stage.width * (b.x + Math.sin(this.time * 0.5 + b.p) * 0.05);
      if (x > this.front * stage.width - 160) continue;
      const y = lerp(this.top, this.landscape.groundY, b.y + 0.24) + Math.sin(this.time * 1.9 + b.p) * 34;
      const flap = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 9 + b.p));
      for (const s of [1, -1]) {
        c.save();
        c.translate(x, y);
        c.rotate(0.35);
        c.scale(s * flap, 1);
        c.drawImage(this.butterfly.canvas, -22, -20, 22, 40);
        c.restore();
      }
    }
  }

  dispose() {
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    window.removeEventListener('blur', this.onBlur);
    this.landscape.dispose();
    this.release();
  }
}

/** A round, shiny bead with its hole. */
export function beadSprite(ratio, r, light, dark) {
  return makeSprite(-r * 1.5, -r * 1.5, r * 3, r * 3, ratio, c => {
    c.fillStyle = 'rgba(70,20,60,.2)';
    c.beginPath();
    c.ellipse(r * 0.08, r * 0.16, r * 1.04, r * 1.02, 0, 0, TAU);
    c.fill();
    paintBead(c, r, light, dark);
  });
}

/** @param {CanvasRenderingContext2D} c @param {number} r @param {string} light @param {string} dark */
export function paintBead(c, r, light, dark) {
  c.fillStyle = ball(c, 0, 0, r, light, dark);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.strokeStyle = fade('#7a1030', 0.35);
  c.lineWidth = r * 0.07;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.beginPath();
  c.ellipse(-r * 0.36, -r * 0.44, r * 0.24, r * 0.15, -0.6, 0, TAU);
  c.fill();
}

function paintGold(c) {
  const g = c.createRadialGradient(0, 0, 14, 0, 0, 50);
  g.addColorStop(0, 'rgba(255,240,150,.95)');
  g.addColorStop(1, 'rgba(255,225,110,0)');
  c.fillStyle = g;
  c.fillRect(-50, -50, 100, 100);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    const r = i & 1 ? 19 : 36;
    c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = 9;
  c.strokeStyle = '#e39a1c';
  c.stroke();
  c.fillStyle = vertical(c, -36, 36, ['#fff2a0', '#ffc933', '#f2a01f']);
  c.lineWidth = 4;
  c.strokeStyle = '#ffe27a';
  c.stroke();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.8)';
  c.beginPath();
  c.ellipse(-8, -11, 7, 4, -0.7, 0, TAU);
  c.fill();
}

/** The ball onto which Bubu winds the cord. */
export function paintYarnBall(c) {
  const r = 46;
  c.fillStyle = ball(c, 0, 0, r, '#fff6f2', '#cf8d99');
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.save();
  c.clip();
  c.lineCap = 'round';
  for (let layer = 0; layer < 3; layer++) {
    c.save();
    c.rotate([0.5, 2.2, 3.9][layer]);
    for (let i = -4; i <= 4; i++) {
      const tone = (i + layer) & 1 ? WHITE : RED;
      for (const [w, colour] of [[8.5, tone.dark], [6.4, tone.base], [2, tone.light]]) {
        c.strokeStyle = colour;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(-r * 1.1, i * 9 - (layer ? 40 : 0));
        c.quadraticCurveTo(0, i * 9 + 22 - (layer ? 36 : 0), r * 1.1, i * 9 - (layer ? 40 : 0));
        c.stroke();
      }
    }
    c.restore();
  }
  c.fillStyle = (() => {
    const g = c.createRadialGradient(-12, -14, 10, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,.25)');
    g.addColorStop(0.6, 'rgba(120,20,50,0)');
    g.addColorStop(1, 'rgba(90,10,45,.45)');
    return g;
  })();
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

/** A grumpy little cloud full of snow. */
function paintSnowCloud(c) {
  const puffs = [[-62, 8, 36], [-28, -18, 44], [20, -24, 48], [62, 4, 38], [0, 18, 46]];
  const heap = (d, colour) => {
    c.fillStyle = colour;
    c.beginPath();
    for (const [x, y, r] of puffs) {
      c.moveTo(x + r + d, y);
      c.arc(x, y, r + d, 0, TAU);
    }
    c.fill();
  };
  heap(6, 'rgba(255,255,255,.75)');
  heap(0, vertical(c, -70, 62, ['#dfe6fb', '#aab8e4', '#7c8cc6']));
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath();
  c.ellipse(-28, -38, 24, 11, -0.4, 0, TAU);
  c.ellipse(24, -48, 24, 11, 0.2, 0, TAU);
  c.fill();
  c.strokeStyle = '#38406e';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-32, -8);
  c.lineTo(-14, -1);
  c.moveTo(32, -8);
  c.lineTo(14, -1);
  c.moveTo(-13, 28);
  c.quadraticCurveTo(0, 17, 13, 28);
  c.stroke();
  c.fillStyle = '#38406e';
  c.beginPath();
  c.arc(-20, 8, 5, 0, TAU);
  c.arc(20, 8, 5, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,140,160,.6)';
  c.beginPath();
  c.ellipse(-37, 18, 9, 6, 0, 0, TAU);
  c.ellipse(37, 18, 9, 6, 0, 0, TAU);
  c.fill();
}

/** One wing (the left) of a butterfly; the other is the same, mirrored. */
function paintWing(c) {
  c.fillStyle = ball(c, -10, -8, 14, '#fff3a8', '#ffab2e');
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-6, -20, -22, -20, -20, -7);
  c.bezierCurveTo(-19, 1, -8, 3, 0, 0);
  c.fill();
  c.fillStyle = '#ff8f4a';
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-14, 2, -18, 12, -10, 15);
  c.bezierCurveTo(-4, 16, -1, 7, 0, 0);
  c.fill();
  c.fillStyle = '#6b3a2c';
  c.fillRect(-1.6, -9, 1.6, 20);
}
