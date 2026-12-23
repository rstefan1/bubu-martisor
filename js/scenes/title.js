/**
 * @file The title and the end of the chapter: Bubu in the air between
 * winter and spring, with the charms hanging from the cord.
 */

import { approach, clamp } from '../core/math.js';
import { drawTurned, makeSprite, releaseSprite } from '../core/offscreen.js';
import { drawFlying } from '../art/bubu.js';
import { paintCharm } from '../art/charms.js';
import { Landscape } from '../art/landscape.js';
import { Cord, paintBow } from '../art/yarn.js';
import { Scene } from './scene.js';

const SHOWN = ['horseshoe', 'snowdrop', 'heart', 'sun', 'blossom', 'stork'];

export class TitleScene extends Scene {
  /**
   * @param {import('./scene.js').Game} game
   * @param {{spring: boolean}} o  spring everywhere (the end of the chapter)
   */
  constructor(game, o) {
    super(game);
    this.spring = o.spring;
    this.landscape = new Landscape(game.stage, { bloom: o.spring ? 1 : 0.7 });
    this.front = 0.5;
    this.camera = 330;
    this.joy = 0;
    this.layout();
  }

  layout() {
    const { stage } = this.game;
    this.landscape.layout();
    const h = stage.viewHeight;
    this.y = stage.viewTop + h * (stage.upright ? 0.55 : 0.57);
    this.size = stage.upright ? 520 : 410;
    this.charmK = stage.upright ? 1.25 : 1;
    this.slots = stage.upright ? [0.1, 0.9] : [0.07, 0.2, 0.33, 0.68, 0.81, 0.94];
  }

  jobs() {
    const ratio = Math.min(2, this.game.stage.pixelRatio);
    return [...this.landscape.jobs(), () => {
      this.release();
      this.cord = new Cord(20, ratio);
      this.charms = SHOWN.map(id => makeSprite(-66, -20, 132, 232, Math.min(2, ratio * this.charmK), c => {
        paintBow(c, 0, 0, 40);
        c.translate(0, 96);
        paintCharm(c, id);
      }));
    }];
  }

  /** @private */
  release() {
    if (this.cord) releaseSprite(this.cord.sprite);
    if (this.charms) this.charms.forEach(releaseSprite);
  }

  down(p) {
    const dx = p.x - this.game.stage.width / 2;
    const dy = p.y - this.y;
    if (dx * dx + dy * dy > 190 * 190) return;
    this.joy = 1.6;
    this.game.audio.effect('gold');
    this.game.particles.burst('star', p.x, p.y, 12, 380, 0.8);
  }

  update(dt) {
    const { stage, particles, audio } = this.game;
    this.camera += dt * 22;
    this.joy -= dt;
    this.front = approach(this.front, this.spring ? 1.3 : 0.5 + Math.sin(this.time * 0.35) * 0.05, 0.8, dt);
    const x = this.front * stage.width;
    if (Math.random() < dt * 7 && this.front < 1) particles.add('snow', x + Math.random() * (stage.viewRight - x), stage.viewTop - 10, -20, 90 + Math.random() * 60, 0.25 + Math.random() * 0.4, 9, 0, 30);
    if (Math.random() < dt * (this.spring ? 7 : 3)) particles.add('petal', stage.viewLeft + Math.random() * Math.min(x, stage.width), stage.viewTop - 10, 20, 80 + Math.random() * 50, 0.35 + Math.random() * 0.3, 9, 0, 46);
    if (this.front < 1 && Math.random() < dt * 9) particles.add('glow', x + (Math.random() - 0.5) * 110, stage.viewBottom - Math.random() * 420, 0, -50, 0.3 + Math.random() * 0.45, 1.3);
    if (Math.random() < dt * 0.3) audio.effect('chirp');
    particles.update(dt);
  }

  /** @private */
  curve(x) {
    const { stage } = this.game;
    return this.y - 16 + Math.sin((x / stage.width - 0.5) * 5.2) * 44 + Math.sin(this.time * 0.8 + x / 300) * 5;
  }

  draw(c) {
    const { stage, particles } = this.game;
    this.landscape.draw(c, this.camera, this.front * stage.width, clamp(this.front * 0.9, 0, 0.9));
    this.cord.draw(c, stage.viewLeft - 30, stage.viewRight + 30, x => this.curve(x), 0);
    this.slots.forEach((u, i) => {
      const x = u * stage.width;
      drawTurned(c, this.charms[stage.upright ? i * 2 + 1 : i], x, this.curve(x) + 6, Math.sin(this.time * 1.4 + i * 1.3) * 0.09, this.charmK);
    });
    const spin = this.joy > 0.8 ? (1.6 - this.joy) / 0.8 * Math.PI * 2 : 0;
    drawFlying(c, stage.width * 0.5, this.y + Math.sin(this.time * 2) * 14, this.size, this.time, spin + Math.sin(this.time * 1.3) * 0.04, this.joy > 0 || this.spring);
    particles.draw(c);
  }

  dispose() {
    this.landscape.dispose();
    this.release();
  }
}
