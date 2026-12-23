/**
 * @file Bubu, the plush ladybug.
 *
 * She is drawn from pictures of her 3D model (tools/render-bubu): six frames
 * of flapping wings, the same six laughing, and four faces looking at the
 * child. Copying a picture is all she costs.
 */

const FLY = { size: 440, frames: 6 };
const STILL = { size: 380 };
/** The faces, in the order of the picture. */
const FACES = { front: 0, blink: 1, happy: 2, wow: 3 };
/** Beats of the wings in a second. */
const FLAPS = 2.6;

/** @type {Record<string, HTMLImageElement>} */
const images = {};

/**
 * Loads her pictures.
 * @returns {Promise<void>}
 */
export function loadBubu() {
  const one = name => new Promise(resolve => {
    const image = new Image();
    images[name] = image;
    image.onload = image.onerror = () => resolve();
    image.src = `assets/bubu/${name}.png`;
  });
  return Promise.all(['fly', 'joy', 'still'].map(one)).then(() => undefined);
}

/**
 * Bubu flying to the right, centred on her body.
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y
 * @param {number} size   width of the whole frame, wings included
 * @param {number} time   seconds, moves the wings
 * @param {number} [tilt=0]
 * @param {boolean} [joy=false]
 * @param {number} [flip=1]  -1 flies to the left
 */
export function drawFlying(c, x, y, size, time, tilt = 0, joy = false, flip = 1) {
  const image = joy ? images.joy : images.fly;
  if (!image || !image.naturalWidth) return;
  const frame = Math.floor(time * FLAPS * FLY.frames) % FLY.frames;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  if (flip < 0) c.scale(-1, 1);
  // her body sits right of the middle of the frame and a little below it
  c.drawImage(image, frame * FLY.size, 0, FLY.size, FLY.size, -size * 0.6, -size * 0.45, size, size);
  c.restore();
}

/**
 * Bubu sitting and looking at the child, standing on (x, y).
 * @param {CanvasRenderingContext2D} c
 * @param {number} x
 * @param {number} y      where her feet are
 * @param {number} size
 * @param {'front' | 'blink' | 'happy' | 'wow'} face
 * @param {number} [squash=0]  > 0 flatter, < 0 taller
 * @param {number} [tilt=0]
 */
export function drawSitting(c, x, y, size, face, squash = 0, tilt = 0) {
  const image = images.still;
  if (!image || !image.naturalWidth) return;
  const w = size * (1 + squash);
  const h = size * (1 - squash);
  c.save();
  c.translate(x, y);
  if (tilt) c.rotate(tilt);
  c.drawImage(image, FACES[face] * STILL.size, 0, STILL.size, STILL.size, -w * 0.5, -h * 0.95, w, h);
  c.restore();
}

/** Bubu at the side of a mission: she breathes, blinks, and reacts to what the child does. */
export class Companion {
  constructor() {
    this.time = Math.random() * 3;
    this.mood = 'front';
    this.moodLeft = 0;
    this.hop = 0;
  }

  /** Something good happened. @param {number} [seconds] */
  cheer(seconds = 1.6) {
    this.mood = 'happy';
    this.moodLeft = seconds;
    this.hop = 1;
  }

  /** A surprise. @param {number} [seconds] */
  wonder(seconds = 1.2) {
    this.mood = 'wow';
    this.moodLeft = seconds;
  }

  /** @param {number} dt */
  update(dt) {
    this.time += dt;
    this.moodLeft -= dt;
    this.hop = Math.max(0, this.hop - dt * 1.9);
  }

  /**
   * @param {CanvasRenderingContext2D} c
   * @param {number} x
   * @param {number} y
   * @param {number} size
   */
  draw(c, x, y, size) {
    const blink = this.time % 3.7 < 0.13;
    const face = this.moodLeft > 0 ? this.mood : blink ? 'blink' : 'front';
    const hop = Math.abs(Math.sin(this.hop * Math.PI * 2)) * this.hop;
    c.fillStyle = 'rgba(40,20,60,.2)';
    c.beginPath();
    c.ellipse(x, y - size * 0.02, size * (0.42 - hop * 0.12), size * 0.06, 0, 0, 7);
    c.fill();
    drawSitting(c, x, y - hop * size * 0.24, size, face, Math.sin(this.time * 2.1) * 0.012 - hop * 0.05, Math.sin(this.time * 1.1) * 0.015);
  }
}
