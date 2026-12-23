/**
 * @file The drawing stage: a full-window canvas with a resolution-independent
 * coordinate system.
 *
 * Every scene is drawn in "stage units". The stage is always
 * {@link STAGE_HEIGHT} units high; its width follows the shape of the window
 * (between {@link MIN_WIDTH} and {@link MAX_WIDTH}), so the game fills the
 * window without black bars on any laptop, tablet or phone.
 *
 * On windows that are taller than wide (phones held upright) the stage is
 * MIN_WIDTH wide and the window shows more than 900 units vertically:
 * `viewTop` (negative) and `viewBottom` (> 900) tell the scene how far the
 * visible area extends, so the sky can continue upwards and the ground
 * downwards.
 */

import { clamp } from './math.js';
import { Emitter } from './emitter.js';

export const STAGE_HEIGHT = 900;
export const MIN_WIDTH = 900;
export const MAX_WIDTH = 2400;

/** Device pixel ratio cap: sharper than this is invisible but costs a lot. */
const MAX_DPR = 2;
/** The least the density is lowered to when frames take too long (see {@link Stage#reportWork}). */
const MIN_DPR = 0.75;
/**
 * Milliseconds a frame may take to compute and draw (the median of a sample)
 * before the canvas gets fewer pixels. A browser that draws the canvas on the
 * graphics card (Chrome) spends a millisecond or two; one that draws it on
 * the processor (Firefox on many phones) spends time for every pixel, and at
 * full density takes longer than a frame lasts.
 */
const WORK_BUDGET = 10;
/** Milliseconds between two frames from which on the child sees the game stutter. */
const SLOW_FRAME = 23;
/** Frames in one sample of the work. */
const SAMPLE_FRAMES = 40;
/** Frames not sampled after the canvas changes (the landscape is painted again meanwhile). */
const SETTLE_FRAMES = 40;

/**
 * Milliseconds not sampled after the child comes back from another tab: the
 * browser wakes up the page and its pictures, so any device is slow then.
 */
const RETURN_REST = 4000;

/**
 * Screen pixels per stage unit below which what the child must see or touch
 * on the canvas is drawn bigger (see {@link Stage#ui}): laptops and tablets
 * stay above it, phones (about 0.43) fall below it.
 */
const UI_SCALE = 0.72;
/** The most that {@link Stage#ui} enlarges. */
const MAX_UI = 1.8;

export class Stage extends Emitter {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    super();
    this.canvas = canvas;
    // opaque: every frame paints all of it, and the browser need not blend it with the page
    this.ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { alpha: false }));
    this.height = STAGE_HEIGHT;
    this.width = 1600;
    /** Screen pixels per stage unit. */
    this.scale = 1;
    /** Device pixels per CSS pixel (capped). */
    this.dpr = 1;
    /** The density cap now: lowered when the device draws too slowly (see reportWork). */
    this.maxDpr = MAX_DPR;
    /** The device is slow: scenes choose the cheaper way of drawing where it hardly shows. */
    this.light = false;
    /** @private the work of the frames sampled so far, in milliseconds */
    this.samples = [];
    /** @private frames still to let pass before sampling */
    this.settle = SETTLE_FRAMES;
    /** @private nothing is sampled before this time (see {@link RETURN_REST}) */
    this.restUntil = 0;
    /** The density the next scene should have (see reportWork). */
    this.wanted = MAX_DPR;
    this.offsetX = 0;
    this.offsetY = 0;
    this.viewTop = 0;
    this.viewBottom = STAGE_HEIGHT;

    /** The window's size and density last measured ("w|h|dpr"): a resize that changes none of them does nothing. */
    this.measured = '';
    // one window change often fires several events (resize, the visual
    // viewport, a rotation): they are answered once, before the next frame
    let queued = false;
    const onResize = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        this.resize();
      });
    };
    window.addEventListener('resize', onResize);
    // Some mobile browsers report the new size slightly after rotating.
    window.addEventListener('orientationchange', () => setTimeout(onResize, 300));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', () => {
      this.samples.length = 0;
      this.restUntil = performance.now() + RETURN_REST;
    });
    this.resize();
  }

  /**
   * Recomputes the mapping between stage units and the window (nothing
   * happens if the window's size and density are the same as before:
   * resizing the canvas clears it and costs time).
   */
  resize() {
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    const measured = `${cw}|${ch}|${dpr}`;
    if (measured === this.measured) return;
    this.measured = measured;
    this.dpr = dpr;
    this.samples.length = 0;
    this.settle = SETTLE_FRAMES;
    this.canvas.width = Math.max(1, Math.round(cw * this.dpr));
    this.canvas.height = Math.max(1, Math.round(ch * this.dpr));

    this.width = clamp((STAGE_HEIGHT * cw) / Math.max(1, ch), MIN_WIDTH, MAX_WIDTH);
    this.scale = Math.min(cw / this.width, ch / STAGE_HEIGHT);
    // on whole device pixels, so pictures can be copied pixel for pixel
    const whole = v => Math.round(v * this.dpr) / this.dpr;
    this.offsetX = whole((cw - this.width * this.scale) / 2);
    // On tall screens keep the stage slightly below the middle: the extra
    // room above shows more sky, which looks better than extra ground.
    const free = ch - STAGE_HEIGHT * this.scale;
    this.offsetY = whole(free > 0 ? free * 0.6 : free / 2);
    this.viewTop = -this.offsetY / this.scale;
    this.viewBottom = (ch - this.offsetY) / this.scale;
    this.emit('resize', this);
  }

  /**
   * Notes how long a frame took (called by the loop once a frame). Some
   * browsers draw while the script runs, others afterwards, so both are
   * looked at: the time spent in the script and the time between frames.
   * When the median of a sample is too long the drawing is made lighter at
   * once. If that is not enough, the next scene gets fewer pixels: not this
   * one, as all its pictures would have to be painted again while playing.
   * @param {number} ms        spent computing and drawing
   * @param {number} interval  since the frame before
   */
  reportWork(ms, interval) {
    if (performance.now() < this.restUntil) return;
    if (this.settle > 0) {
      this.settle--;
      return;
    }
    this.samples.push(interval > SLOW_FRAME ? interval : ms);
    if (this.samples.length < SAMPLE_FRAMES) return;
    const sorted = this.samples.sort((a, b) => a - b);
    const median = sorted[sorted.length >> 1];
    this.samples.length = 0;
    if (median <= WORK_BUDGET) return;
    if (!this.light) {
      this.light = true;
      this.settle = SETTLE_FRAMES;
    } else {
      this.wanted = Math.max(MIN_DPR, Math.floor(this.dpr * 0.75 * 8) / 8);
    }
  }

  /** Between two scenes: takes over the density found to suit the device. */
  settleDensity() {
    this.samples.length = 0;
    this.settle = SETTLE_FRAMES;
    if (this.wanted >= this.dpr) return;
    this.maxDpr = this.wanted;
    this.measured = '';
    this.resize();
  }

  /** Device pixels per stage unit (what offscreen canvases should use). */
  get pixelRatio() {
    return this.scale * this.dpr;
  }

  /**
   * How much bigger the missions draw the things the child must see or
   * touch (buttons, signs, targets, their texts): 1 on laptops and tablets,
   * up to {@link MAX_UI} on phones, where the whole stage is shrunk to fit
   * a small screen and they would otherwise be too small for a finger.
   */
  get ui() {
    return clamp(UI_SCALE / this.scale, 1, MAX_UI);
  }

  /** Height of the visible area in stage units (900, more on screens taller than wide). */
  get viewHeight() {
    return this.viewBottom - this.viewTop;
  }

  /** Is the screen taller than wide (a phone or a tablet held upright)? */
  get upright() {
    return this.viewHeight > this.width;
  }

  /** Left edge of the visible area in stage units (negative on very wide windows). */
  get viewLeft() {
    return -this.offsetX / this.scale;
  }

  get viewRight() {
    return this.width + this.offsetX / this.scale;
  }

  /**
   * Converts a pointer position (CSS pixels) to stage units.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{x: number, y: number}}
   */
  toStage(clientX, clientY) {
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale,
    };
  }

  /**
   * Fills the bands left and right of the stage (on windows wider than
   * {@link MAX_WIDTH} allows), the only part of the canvas the world does not
   * paint: the rest needs no clearing before a frame.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} color
   */
  fillBars(ctx, color) {
    if (this.offsetX <= 0) return;
    const w = Math.ceil(this.offsetX * this.dpr) + 1;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, this.canvas.height);
    ctx.fillRect(this.canvas.width - w, 0, w, this.canvas.height);
    ctx.restore();
  }

  /**
   * Sets the transform of a context so that it draws in stage units.
   * @param {CanvasRenderingContext2D} ctx
   */
  applyTransform(ctx) {
    const k = this.pixelRatio;
    ctx.setTransform(k, 0, 0, k, this.offsetX * this.dpr, this.offsetY * this.dpr);
  }
}
