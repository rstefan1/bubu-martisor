/**
 * @file Offscreen canvases: drawings painted once and then only copied.
 *
 * Everything detailed in the game (hills, trees, flowers, Dochia's coats) is
 * painted into such a canvas while a scene loads. Copying a picture costs an
 * old phone almost nothing; painting it again every frame would.
 */

/**
 * @typedef {object} Sprite  a painted picture and where its origin is
 * @property {HTMLCanvasElement} canvas
 * @property {number} x  left edge, relative to the origin, in source units
 * @property {number} y  top edge, relative to the origin
 * @property {number} w  width in source units
 * @property {number} h  height in source units
 */

/**
 * Paints a sprite.
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} ratio  device pixels per source unit
 * @param {(c: CanvasRenderingContext2D) => void} paint  draws around the origin
 * @returns {Sprite}
 */
export function makeSprite(x, y, w, h, ratio, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * ratio));
  canvas.height = Math.max(1, Math.ceil(h * ratio));
  const c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, -x * canvas.width / w, -y * canvas.height / h);
  paint(c);
  return { canvas, x, y, w, h };
}

/**
 * Copies a sprite with its origin at (x, y).
 * @param {CanvasRenderingContext2D} c
 * @param {Sprite} s
 * @param {number} x
 * @param {number} y
 * @param {number} [k=1]  size
 */
export function drawSprite(c, s, x, y, k = 1) {
  c.drawImage(s.canvas, x + s.x * k, y + s.y * k, s.w * k, s.h * k);
}

/**
 * Copies a sprite turned around its origin.
 * @param {CanvasRenderingContext2D} c
 * @param {Sprite} s
 * @param {number} x
 * @param {number} y
 * @param {number} angle
 * @param {number} [kx=1]
 * @param {number} [ky=kx]
 */
export function drawTurned(c, s, x, y, angle, kx = 1, ky = kx) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(kx, ky);
  c.drawImage(s.canvas, s.x, s.y, s.w, s.h);
  c.restore();
}

/**
 * Gives a sprite's memory back at once (a canvas of size 0 holds no pixels);
 * left to the browser, it would come back much later.
 * @param {Sprite | null | undefined} s
 */
export function releaseSprite(s) {
  if (!s) return;
  s.canvas.width = 0;
  s.canvas.height = 0;
}
