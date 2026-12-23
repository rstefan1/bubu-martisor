/**
 * @file Pointer input on the canvas, in stage units.
 *
 * Mouse, pen and touch reach the scenes the same way: `down`, `move`, `up`
 * with a position. Pointer Events are used where they exist; Safari on the
 * iPads and iPhones stopped at iOS 12 does not have them, so there the older
 * touch and mouse events do the same job.
 */

import { Emitter } from './emitter.js';

export class PointerInput extends Emitter {
  /** @param {import('./stage.js').Stage} stage */
  constructor(stage) {
    super();
    this.stage = stage;
    /** Is the child pressing now? */
    this.down = false;
    /** @private the finger being followed; the others are ignored until it is lifted */
    this.active = null;
    /** The last position seen, in stage units. */
    this.last = { x: 0, y: 0, touch: false };
    if (window.PointerEvent) this.listenPointer(stage.canvas);
    else this.listenTouch(stage.canvas);
    // the page never scrolls or zooms under the game
    stage.canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }

  /** @private @param {HTMLCanvasElement} canvas */
  listenPointer(canvas) {
    canvas.addEventListener('pointerdown', e => {
      if (this.active !== null) {
        if (!e.isPrimary) return;
        // the end of the last press was lost (a button let go outside the window)
        this.end();
      }
      this.start(e.pointerId, e, e.pointerType !== 'mouse');
    });
    canvas.addEventListener('pointermove', e => {
      if (this.active === null || e.pointerId === this.active) this.move(e, e.pointerType !== 'mouse');
    });
    window.addEventListener('pointerup', e => {
      if (e.pointerId === this.active) this.end();
    });
    // the browser took the finger away (a system gesture, a call coming in)
    window.addEventListener('pointercancel', e => {
      if (e.pointerId === this.active) this.end();
    });
  }

  /** @private @param {HTMLCanvasElement} canvas */
  listenTouch(canvas) {
    const mine = e => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.active) return e.changedTouches[i];
      }
      return null;
    };
    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      if (this.active === null) this.start(e.changedTouches[0].identifier, e.changedTouches[0], true);
    }, { passive: false });
    canvas.addEventListener('touchmove', e => {
      const t = mine(e);
      if (t) this.move(t, true);
    });
    const end = e => {
      if (mine(e)) this.end();
    };
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    canvas.addEventListener('mousedown', e => this.start('mouse', e, false));
    canvas.addEventListener('mousemove', e => this.move(e, false));
    window.addEventListener('mouseup', () => {
      if (this.active === 'mouse') this.end();
    });
  }

  /** @private */
  start(id, at, touch) {
    this.active = id;
    this.down = true;
    this.place(at, touch);
    this.emit('down', this.last);
  }

  /** @private */
  move(at, touch) {
    this.place(at, touch);
    this.emit('move', this.last);
  }

  /** @private */
  end() {
    this.active = null;
    this.down = false;
    this.emit('up', this.last);
  }

  /** @private */
  place(at, touch) {
    const p = this.stage.toStage(at.clientX, at.clientY);
    this.last.x = p.x;
    this.last.y = p.y;
    this.last.touch = touch;
  }
}
