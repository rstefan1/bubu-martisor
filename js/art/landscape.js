/**
 * @file The landscape Bubu flies over: hills in layers, painted twice, in
 * winter and in spring.
 *
 * The wave of spring is a place on the screen: left of it the spring picture
 * of each layer is copied, right of it the winter one, with a few thin
 * see-through slices between them so the change is soft. Nothing is painted
 * during the flight, only copied, so the whole view costs a handful of
 * picture copies a frame.
 *
 * On a slow device (stage.light) everything up to the far hills is kept in a
 * picture of its own and drawn again only every third frame: those parts
 * move by about a pixel a frame, so the child does not see it.
 *
 * In a mission the view stands: there the whole landscape, with the things
 * that never move in front of it, is kept as one picture (drawStill).
 *
 * Each layer repeats along x. Its tiles all start and end at the same
 * height, so they fit together in any order.
 */

import { TAU, clamp, lerp } from '../core/math.js';
import { rngFor, between } from '../core/random.js';
import { makeSprite, releaseSprite } from '../core/offscreen.js';
import { fade, mix, vertical } from './colour.js';
import { blade, crocus, grass, primrose, rosette, snowdrop } from './flowers.js';
import { bush, church, fence, fir, house, tree } from './nature.js';

/** Sharpest density a landscape tile is painted at (the hills are soft, more would only cost memory). */
const MAX_RATIO = 1.5;
/** Rows of colour in the picture of the sky. */
const SKY_ROWS = 512;
/** Width of the soft edge of spring, in stage units, and the slices it is made of. */
const EDGE = 260;
const SLICES = 20;
const LIGHT_SLICES = 7;
/** Frames between two drawings of the background on a slow device. */
const BACK_EVERY = 3;

/**
 * @typedef {object} Layer
 * @property {number} speed    how fast it passes, compared with the ground
 * @property {number} width    of a tile
 * @property {number} tiles    how many different tiles
 * @property {number} up       how far above its base line a tile reaches
 * @property {number} down     how far below: only as far as the layer in front never uncovers
 * @property {number} base     height of its base line over the ground line
 * @property {(c: CanvasRenderingContext2D, tile: number, spring: boolean, bloom: number, snowdrops: boolean) => void} paint
 */

/** The haze that lies between the hills. */
const HAZE = { winter: '#e9e4f6', spring: '#e4f4e0' };
const hazeOf = spring => (spring ? HAZE.spring : HAZE.winter);

/**
 * A smooth crest that starts and ends at the same height on every tile.
 * @param {string} key
 * @param {number} width
 * @param {number} size
 * @param {ReadonlyArray<number>} waves
 */
function crest(key, width, size, waves) {
  const shared = rngFor(key.split('|')[0]);
  const own = rngFor(key);
  const parts = waves.map(n => ({ n, a: (0.45 + shared() * 0.55) / Math.sqrt(n), p: shared() * TAU, b: (own() - 0.5) * 0.9, q: own() * TAU }));
  return x => {
    const u = (x / width) * TAU;
    // each tile's own shape fades out towards its ends
    const window = Math.sin(x / width * Math.PI) ** 2;
    let y = 0;
    for (const w of parts) y += w.a * Math.sin(u * w.n + w.p) + w.b * window * Math.sin(u * w.n + w.q);
    return -y * size;
  };
}

/** Fills everything under a crest. */
function under(c, line, width, bottom, style) {
  c.fillStyle = style;
  c.beginPath();
  c.moveTo(-4, bottom);
  for (let x = -4; x <= width + 4; x += 8) c.lineTo(x, line(x));
  c.lineTo(width + 4, bottom);
  c.fill();
}

/** Soft specks, so large areas look like felt and not like plastic. */
function felt(c, line, width, bottom, key, n, light, dark) {
  const rng = rngFor(key + '|felt');
  for (let i = 0; i < n; i++) {
    const x = rng() * width;
    const y0 = line(x) + 6;
    const y = y0 + rng() * rng() * (bottom - y0);
    c.fillStyle = i & 1 ? light : dark;
    c.beginPath();
    c.ellipse(x, y, between(rng, 5, 17), between(rng, 1.6, 4), 0, 0, TAU);
    c.fill();
  }
}

/** @type {Layer} */
const PEAKS = {
  speed: 0.06, width: 1900, tiles: 1, up: 330, down: 200, base: 250,
  paint(c, tile, spring) {
    const rng = rngFor('peaks');
    const w = this.width;
    for (const depth of [0, 1]) {
      const lift = depth ? 0 : -46;
      const points = [];
      const n = depth ? 9 : 7;
      for (let i = 0; i < n; i++) points.push([(i + 0.25 + rng() * 0.5) * (w / n), -between(rng, 90, depth ? 175 : 245)]);
      const line = x => {
        let y = 0;
        for (const [px, py] of points) {
          for (const o of [-w, 0, w]) {
            const d = Math.abs(x - px - o) / (w / n) / 0.92;
            y = Math.min(y, py * Math.max(0, 1 - d) - Math.sin(x * 0.05 + px) * 3 * Math.max(0, 1 - d));
          }
        }
        return y + lift;
      };
      const rock = depth ? (spring ? ['#8fb6dc', '#dcefee'] : ['#a9b3de', '#ece3f3']) : (spring ? ['#b0cfea', '#e4f3f0'] : ['#c3c8ea', '#f3e6f1']);
      under(c, line, w, this.down, vertical(c, -240, 110, rock));
      // snow on the sunny side of the summits
      for (const [px, py] of points) {
        const s = -py;
        c.fillStyle = fade('#ffffff', depth ? 0.8 : 0.6);
        c.beginPath();
        c.moveTo(px, line(px) - 2);
        const reach = spring ? 0.2 : 0.42;
        c.lineTo(px - s * reach * 0.95, line(px - s * reach * 0.95) + 1);
        c.lineTo(px - s * reach * 0.5, line(px) + s * reach * 0.72);
        c.lineTo(px - s * reach * 0.2, line(px) + s * reach * 0.6);
        c.lineTo(px + s * reach * 0.1, line(px) + s * reach * 1.05);
        c.lineTo(px + s * reach * 0.42, line(px + s * reach * 0.42) + 1);
        c.fill();
      }
    }
  },
};

/** @type {Layer} */
const FAR_HILLS = {
  speed: 0.2, width: 1700, tiles: 1, up: 250, down: 185, base: 150,
  paint(c, tile, spring) {
    const w = this.width;
    const haze = hazeOf(spring);
    const line = crest('far', w, 46, [1, 2, 3]);
    under(c, line, w, this.down, vertical(c, -90, 190, spring ? ['#8ecb93', '#b9e0a6', '#e2f3d6'] : ['#ccd6f3', '#dfe0f6', '#f3e8f4']));
    const rng = rngFor('far|trees');
    for (let i = 0; i < 74; i++) {
      const x = 14 + rng() * (w - 28);
      const depth = rng();
      const y = line(x) + 3 + depth * 34;
      fir(c, x, y, between(rng, 34, 58), spring, haze, 0.52 - depth * 0.2);
    }
    // a village in the valley, with its wooden church
    const at = 760;
    church(c, at, line(at) + 74, 66, spring, haze, 0.3);
    for (const [dx, dy, s, trim] of [[-170, 78, 58, '#3f7fc4'], [-92, 104, 66, '#4f9a5d'], [86, 88, 60, '#c65a4f'], [166, 112, 70, '#3f7fc4'], [262, 84, 54, '#d59a35']]) {
      house(c, at + dx, line(at + dx) + dy, s, spring, haze, 0.28, trim);
    }
    if (spring) return;
    // smoke from the chimneys
    c.lineCap = 'round';
    for (const dx of [-82, 178]) {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = fade('#ffffff', 0.42 - i * 0.05);
        c.beginPath();
        c.arc(at + dx + Math.sin(i * 0.9) * 7 + i * 4, line(at + dx) + 40 - i * 13, 6 + i * 2.1, 0, TAU);
        c.fill();
      }
    }
  },
};

/** @type {Layer} */
const NEAR_HILLS = {
  speed: 0.48, width: 1300, tiles: 2, up: 330, down: 125, base: 62,
  paint(c, tile, spring, bloom) {
    const w = this.width;
    const key = 'near|' + tile;
    const haze = hazeOf(spring);
    const line = crest(key, w, 40, [1, 2, 3]);
    const rng = rngFor(key + '|things');
    for (let i = 0; i < 13; i++) {
      const x = 60 + rng() * (w - 120);
      const y = line(x) + 10;
      const h = between(rng, 96, 168);
      const kind = rng();
      if (kind < 0.52) fir(c, x, y, h, spring, haze, 0.18);
      else tree(c, x, y, h, key + '|tree' + i, spring, { blossom: kind < 0.76 ? '#ffd9e6' : '#fff2f0' });
    }
    const green = mix('#93cc66', '#7cc855', bloom);
    under(c, line, w, this.down, vertical(c, -70, 200, spring ? [mix(green, '#fff8b0', 0.25), green, '#cfeaa6'] : ['#ffffff', '#dde6fb', '#eee6f6']));
    felt(c, line, w, 150, key, 120, spring ? 'rgba(255,255,190,.2)' : 'rgba(255,255,255,.55)', spring ? 'rgba(56,140,70,.16)' : 'rgba(140,160,215,.13)');
    if (tile === 0) {
      house(c, 380, line(380) + 84, 172, spring, haze, 0.06, '#3f7fc4');
      fence(c, 500, 760, x => line(x) + 92, 40, spring);
      tree(c, 640, line(640) + 80, 190, 'garden', spring, { blossom: '#ffc7d9' });
    } else {
      house(c, 820, line(820) + 74, 150, spring, haze, 0.08, '#c65a4f');
      fence(c, 560, 716, x => line(x) + 82, 36, spring);
      tree(c, 300, line(300) + 60, 200, 'orchard', spring, { blossom: '#fff0f2' });
      tree(c, 1010, line(1010) + 66, 176, 'orchard2', spring, { blossom: '#ffcfde' });
    }
    if (!spring) return;
    const dots = rngFor(key + '|dots');
    const colours = ['#ffffff', '#ffe25c', '#c79bf2', '#ff9db5'];
    for (let i = 0; i < 90 + bloom * 160; i++) {
      const x = dots() * w;
      c.fillStyle = colours[i & 3];
      c.beginPath();
      c.arc(x, line(x) + 18 + dots() * 110, between(dots, 1.6, 3.4), 0, TAU);
      c.fill();
    }
  },
};

/** @type {Layer} */
const GROUND = {
  speed: 1, width: 1200, tiles: 3, up: 400, down: 330, base: 0,
  paint(c, tile, spring, bloom, snowdrops) {
    const w = this.width;
    const key = 'ground|' + tile;
    const line = crest(key, w, 17, [1, 2, 4]);
    const rng = rngFor(key + '|things');
    // behind the crest
    if (tile === 0) {
      tree(c, 300, line(300) + 14, 350, 'cherry', spring, { blossom: '#ffc4d8' });
      bush(c, 430, line(430) + 10, 46, 'forsythia', spring, '#ffd93b');
      fence(c, 760, 1090, line, 74, spring);
    } else if (tile === 1) {
      tree(c, 860, line(860) + 12, 330, 'birch', spring, { birch: true });
      tree(c, 965, line(965) + 12, 280, 'birch2', spring, { birch: true });
      bush(c, 300, line(300) + 12, 58, 'hawthorn', spring, '#ffffff');
    } else {
      tree(c, 640, line(640) + 14, 320, 'plum', spring, { blossom: '#fff4f3' });
      bush(c, 780, line(780) + 12, 44, 'willow', spring, '#ffe98a');
      bush(c, 200, line(200) + 12, 40, 'willow2', spring, '#ff9db5');
    }
    if (spring) {
      const back = rngFor(key + '|back');
      for (let x = 8; x < w - 8; x += 21) grass(c, x + back() * 10, line(x) + 8, between(back, 22, 42), back, '#a8dd5e', '#4a9f45');
    }
    const green = mix('#7cc456', '#66bf49', bloom);
    under(c, line, w, this.down, vertical(c, -30, this.down, spring ? [mix(green, '#f4ff9a', 0.32), green, '#3f9d49', '#2f8a4a'] : ['#ffffff', '#eaf0ff', '#cbd8f6', '#b9c9f0']));
    felt(c, line, w, 260, key, 210, spring ? 'rgba(220,255,140,.2)' : 'rgba(255,255,255,.7)', spring ? 'rgba(20,105,60,.15)' : 'rgba(125,150,215,.13)');
    if (!spring) {
      // drifts, and dry stalks through the snow
      for (let i = 0; i < 6; i++) {
        const x = between(rng, 130, w - 130);
        const y = line(x) + between(rng, 30, 150);
        const r = between(rng, 60, 120);
        c.fillStyle = vertical(c, y - r * 0.24, y + r * 0.2, ['rgba(255,255,255,.95)', 'rgba(255,255,255,0)']);
        c.beginPath();
        c.ellipse(x, y, r, r * 0.22, 0, 0, TAU);
        c.fill();
      }
      const dry = rngFor(key + '|dry');
      for (let i = 0; i < 12; i++) {
        const x = between(dry, 30, w - 30);
        grass(c, x, line(x) + 4 + dry() * 60, between(dry, 16, 30), dry, '#cdb49a', '#94808f');
      }
      const glints = rngFor(key + '|glints');
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i++) {
        const x = glints() * w;
        c.fillRect(x, line(x) + 8 + glints() * 170, 2.4, 2.4);
      }
      return;
    }
    meadow(c, line, w, key, bloom, snowdrops);
  },
};

/** The flowers of the ground, sorted so that the nearer ones stand in front. */
function meadow(c, line, w, key, bloom, snowdrops) {
  const rng = rngFor(key + '|flowers');
  const things = [];
  const count = Math.round(lerp(34, 58, bloom));
  for (let i = 0; i < count; i++) {
    const depth = rng();
    things.push({ x: between(rng, 34, w - 34), depth, kind: rng(), seed: i });
  }
  things.sort((a, b) => a.depth - b.depth);
  const purples = ['#9a63d8', '#7d55d6', '#f0b3ff', '#ffb52e'];
  for (const f of things) {
    const y = line(f.x) + 12 + f.depth * 165;
    const k = 0.72 + f.depth * 0.75;
    const early = snowdrops && f.kind < lerp(0.62, 0.3, bloom);
    if (early) {
      for (const [dx, dy, s] of [[-13, 2, 0.86], [12, 5, 0.94], [0, 0, 1.08]]) {
        snowdrop(c, f.x + dx * k, y + dy * k, 46 * k * s, (f.seed + (dx > 0 ? 1 : 0)) & 1 ? 1 : -1, 0.75);
      }
    } else if (f.kind < 0.74) {
      const colour = purples[f.seed & 3];
      crocus(c, f.x - 9 * k, y, 34 * k, colour);
      crocus(c, f.x + 10 * k, y + 4 * k, 39 * k, colour);
    } else if (f.kind < 0.88) {
      primrose(c, f.x, y, 34 * k, rng, f.seed & 1 ? '#ffd84a' : '#ff8fb0');
    } else {
      for (const [dx, dy] of [[-11, 0], [9, -6], [2, 7]]) {
        blade(c, f.x + dx * k, y + 12 * k, 0, (dy - 14) * k, 3 * k, '#6fbf55', '#2f8a45');
        rosette(c, f.x + dx * k, y + (dy - 2) * k, 9.5 * k, 11, '#ffffff', '#ffc52e', dx);
      }
    }
  }
  const front = rngFor(key + '|front');
  for (let i = 0; i < 26; i++) {
    const x = between(front, 24, w - 24);
    grass(c, x, line(x) + 60 + front() * 150, between(front, 20, 40), front, '#9fdc5d', '#2f8a45');
  }
}

/** From the back to the front. */
const LAYERS = [PEAKS, FAR_HILLS, NEAR_HILLS, GROUND];

/** The sky of the two seasons, from the top down to the hills. */
const SKY = {
  winter: ['#6f8fd6', '#a5b6ee', '#d9cdf0', '#ffd9d6', '#ffe9d3'],
  spring: ['#3fa3ee', '#7cc6f6', '#bfe6f8', '#eef8e6', '#fff4cc'],
};

export class Landscape {
  /**
   * @param {import('../core/stage.js').Stage} stage
   * @param {{bloom: number, snowdrops?: boolean}} look  bloom: 0 the first snowdrops … 1 a meadow full
   *        of flowers; snowdrops: false where the child has to find them
   */
  constructor(stage, look) {
    this.stage = stage;
    this.bloom = look.bloom;
    this.snowdrops = look.snowdrops !== false;
    /** @type {Array<{layer: Layer, winter: import('../core/offscreen.js').Sprite[], spring: import('../core/offscreen.js').Sprite[]}>} */
    this.layers = LAYERS.map(layer => ({ layer, winter: [], spring: [] }));
    this.painted = '';
    this.skyKey = -1;
    this.sky = document.createElement('canvas');
    this.sky.width = 2;
    this.sky.height = SKY_ROWS;
    this.sun = null;
    this.clouds = [];
    /** The background picture of slow devices, and how many frames ago it was drawn. */
    this.back = null;
    this.backAge = 0;
    /** What the kept picture of a standing view shows (see drawStill). */
    this.kept = { front: NaN, warmth: NaN, mark: NaN };
    this.layout();
  }

  /**
   * Where things stand for this shape of screen.
   * @param {number} [groundY]  the ground line, when a mission wants it higher
   */
  layout(groundY) {
    const { stage } = this;
    // on tall screens the hills are bigger and stand higher, so they fill the view
    this.k = stage.upright ? clamp(stage.viewHeight / 1250, 1, 1.5) : 1;
    this.backAge = 0;
    this.kept.front = NaN;
    this.groundY = groundY || stage.viewBottom - (stage.upright ? 0.17 * stage.viewHeight : 128);
  }

  /**
   * The paintings still to be made for this screen, as small jobs (so the
   * loading screen stays alive between them).
   * @returns {Array<() => void>}
   */
  jobs() {
    const ratio = Math.min(MAX_RATIO, this.stage.pixelRatio * this.k);
    const key = ratio.toFixed(2);
    // an address bar coming and going is not worth painting everything again
    if (this.painted && Math.abs(Number(this.painted) / ratio - 1) < 0.1) return [];
    this.painted = key;
    const jobs = [];
    for (const entry of this.layers) {
      const { layer } = entry;
      for (let tile = 0; tile < layer.tiles; tile++) {
        for (const season of ['winter', 'spring']) {
          jobs.push(() => {
            releaseSprite(entry[season][tile]);
            entry[season][tile] = makeSprite(0, -layer.up, layer.width, layer.up + layer.down, ratio,
              c => layer.paint(c, tile, season === 'spring', this.bloom, this.snowdrops));
          });
        }
      }
    }
    jobs.push(() => this.paintSky(ratio));
    return jobs;
  }

  /** @private The sun and the clouds. */
  paintSky(ratio) {
    this.clouds.forEach(releaseSprite);
    releaseSprite(this.sun);
    this.sun = makeSprite(-210, -210, 420, 420, Math.min(1, ratio), c => {
      const g = c.createRadialGradient(0, 0, 20, 0, 0, 210);
      g.addColorStop(0, 'rgba(255,250,214,1)');
      g.addColorStop(0.24, 'rgba(255,240,176,.95)');
      g.addColorStop(0.27, 'rgba(255,232,160,.5)');
      g.addColorStop(0.6, 'rgba(255,226,160,.16)');
      g.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = g;
      c.fillRect(-210, -210, 420, 420);
    });
    this.clouds = ['a', 'b', 'c'].map(key => {
      const rng = rngFor('cloud|' + key);
      return makeSprite(-190, -92, 380, 150, Math.min(1.1, ratio), c => {
        const puffs = [];
        for (let i = 0; i < 9; i++) {
          const u = i / 8 * 2 - 1;
          puffs.push([u * 128, -8 - (1 - u * u) * between(rng, 14, 44), between(rng, 26, 38) * (1.15 - Math.abs(u) * 0.5)]);
        }
        // the shade under the cloud, its body, and the light on every puff
        const heap = (dy, k) => {
          c.beginPath();
          for (const [x, y, r] of puffs) {
            c.moveTo(x + r * k, y + dy);
            c.arc(x, y + dy, r * k, 0, TAU);
          }
          c.ellipse(0, 6 + dy, 142 * k, 20 * k, 0, 0, TAU);
          c.rect(-112, -26 + dy, 224, 34);
        };
        heap(5, 1.01);
        c.fillStyle = 'rgba(150,165,222,.35)';
        c.fill();
        heap(0, 1);
        c.fillStyle = vertical(c, -76, 30, ['#ffffff', '#ffffff', '#fdf6fa', '#d3daf4']);
        c.fill();
        for (const [x, y, r] of puffs) {
          const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
          g.addColorStop(0, 'rgba(255,255,255,.9)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(x, y, r, 0, TAU);
          c.fill();
        }
      });
    });
  }

  /** @private The sky is a strip two pixels wide, painted again only when its colours change. */
  updateSky(warmth) {
    const key = Math.round(warmth * 32);
    if (key === this.skyKey) return;
    this.skyKey = key;
    const c = this.sky.getContext('2d');
    c.fillStyle = vertical(c, 0, SKY_ROWS, SKY.winter.map((w, i) => mix(w, SKY.spring[i], key / 32)));
    c.fillRect(0, 0, 2, SKY_ROWS);
  }

  /**
   * @param {CanvasRenderingContext2D} c
   * @param {number} camera  how far the view has travelled, in stage units
   * @param {number} front   the wave of spring, as a place on the screen in stage units
   * @param {number} warmth  0 the winter sky … 1 the spring sky
   */
  draw(c, camera, front, warmth) {
    // the first step of lightening the work; the look stays the same
    if (this.stage.light) this.drawBackKept(c, camera, front, warmth);
    else this.drawBack(c, camera, front, warmth);
    this.drawFront(c, camera, front);
  }

  /** @private The near hills and the ground. */
  drawFront(c, camera, front) {
    const { stage, k, groundY } = this;
    const left = stage.viewLeft;
    const right = stage.viewRight;
    this.drawLayer(c, this.layers[2], camera, front, left, right);
    this.drawLayer(c, this.layers[3], camera, front, left, right);
    // under the ground tiles, on tall screens
    const bottom = groundY + GROUND.down * k - 2;
    if (bottom < stage.viewBottom) {
      c.fillStyle = '#2f8a4a';
      c.fillRect(left, bottom, front - left, stage.viewBottom - bottom);
      c.fillStyle = '#b9c9f0';
      c.fillRect(front, bottom, right - front, stage.viewBottom - bottom);
    }
  }

  /**
   * Draws the landscape of a view that stands: painted again only when the
   * spring has moved on or `mark` has changed, otherwise copied in one piece.
   * @param {CanvasRenderingContext2D} c
   * @param {number} camera
   * @param {number} front
   * @param {number} warmth
   * @param {(c: CanvasRenderingContext2D) => void} [over]  draws the things standing in front of it
   * @param {number} [mark=0]  another number when those things look different
   */
  drawStill(c, camera, front, warmth, over, mark = 0) {
    const { stage, kept } = this;
    // beyond the edges of the screen the front makes no difference
    const f = Math.round(clamp(front, stage.viewLeft - EDGE, stage.viewRight + EDGE));
    const w = Math.round(warmth * 32) / 32;
    this.fitBack();
    this.backAge++;
    const changed = f !== kept.front || w !== kept.warmth || mark !== kept.mark;
    // a slow device follows a change at every third frame
    if (changed && (!stage.light || kept.front !== kept.front || this.backAge % BACK_EVERY === 0)) {
      const b = this.back.getContext('2d', { alpha: false });
      stage.applyTransform(b);
      this.drawBack(b, camera, f, w);
      this.drawFront(b, camera, f);
      if (over) over(b);
      kept.front = f;
      kept.warmth = w;
      kept.mark = mark;
    }
    this.copyBack(c);
  }

  /** @private Gives the kept picture the size of the canvas. */
  fitBack() {
    const { width, height } = this.stage.canvas;
    if (!this.back) this.back = document.createElement('canvas');
    if (this.back.width === width && this.back.height === height) return;
    this.back.width = width;
    this.back.height = height;
    this.backAge = 0;
    this.kept.front = NaN;
  }

  /** @private The background from its own picture, drawn again now and then. */
  drawBackKept(c, camera, front, warmth) {
    this.fitBack();
    if (this.backAge % BACK_EVERY === 0) {
      const b = this.back.getContext('2d', { alpha: false });
      this.stage.applyTransform(b);
      this.drawBack(b, camera, front, warmth);
    }
    this.backAge++;
    this.copyBack(c);
  }

  /** @private */
  copyBack(c) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.back, 0, 0);
    c.restore();
  }

  /** @private The sky, the sun, the clouds, the mountains and the far hills. */
  drawBack(c, camera, front, warmth) {
    const { stage, k, groundY } = this;
    const left = stage.viewLeft;
    const right = stage.viewRight;
    const top = stage.viewTop;
    this.updateSky(warmth);
    const skyEnd = groundY - 60 * k;
    // only down to where the mountains always cover it
    const seen = (groundY - (PEAKS.base - 4) * k - top) / (skyEnd - top);
    c.imageSmoothingEnabled = false;   // the rows are thin enough, and this is much cheaper
    c.drawImage(this.sky, 0, 0, 2, SKY_ROWS * seen, left, top, right - left, (skyEnd - top) * seen);
    c.imageSmoothingEnabled = true;
    // the sun climbs as the spring comes
    drawAt(c, this.sun, lerp(0.8, 0.74, warmth) * stage.width, lerp(skyEnd - 300 * k, top + (stage.upright ? 330 : 190), warmth), stage.upright ? 1.35 : 1);
    const span = right - left + 420;
    for (let i = 0; i < 5; i++) {
      const x = left - 210 + mod(i * span * 0.37 + 90 - camera * (0.03 + (i % 3) * 0.012), span);
      drawAt(c, this.clouds[i % 3], x, top + (stage.upright ? 260 : 120) + ((i * 97) % 5) * (skyEnd - top) * 0.085, (0.62 + (i % 3) * 0.2) * k);
    }
    this.drawLayer(c, this.layers[0], camera, front, left, right);
    this.drawLayer(c, this.layers[1], camera, front, left, right);
  }

  /** @private */
  drawLayer(c, entry, camera, front, left, right) {
    const { layer } = entry;
    const { k } = this;
    // Everything ends on whole pixels: the edges of the slices would show as
    // thin lines otherwise, and a tile copied pixel for pixel costs less.
    const px = this.stage.pixelRatio;
    const snap = v => Math.round(v * px) / px;
    const { canvas } = entry.winter[0];
    const exact = Math.abs(canvas.width / (layer.width * k * px) - 1) < 0.004;
    const width = exact ? canvas.width / px : layer.width * k;
    const h = exact ? canvas.height / px : (layer.up + layer.down) * k;
    const y = snap(this.groundY - (layer.base + layer.up) * k);
    const travelled = snap(camera * layer.speed);
    for (let n = Math.floor((left + travelled) / width); n * width - travelled < right; n++) {
      const tile = mod(n, layer.tiles);
      const x = n * width - travelled;
      const start = front - EDGE / 2;
      piece(c, entry.winter[tile], x, y, width, h, Math.max(left, snap(start)), right);
      piece(c, entry.spring[tile], x, y, width, h, left, Math.min(right, snap(start)));
      const slices = this.stage.light ? LIGHT_SLICES : SLICES;
      const slice = EDGE / slices;
      for (let i = 0; i < slices; i++) {
        const from = snap(start + i * slice);
        const to = snap(start + (i + 1) * slice);
        if (to < left || from > right || to < x || from > x + width) continue;
        const u = (i + 0.5) / slices;
        c.globalAlpha = 1 - u * u * (3 - 2 * u);
        piece(c, entry.spring[tile], x, y, width, h, Math.max(left, from), Math.min(right, to));
      }
      c.globalAlpha = 1;
    }
  }

  dispose() {
    for (const { winter, spring } of this.layers) [...winter, ...spring].forEach(releaseSprite);
    this.clouds.forEach(releaseSprite);
    releaseSprite(this.sun);
    if (this.back) this.back.width = this.back.height = 0;
    this.painted = '';
  }
}

const mod = (a, n) => ((a % n) + n) % n;

function drawAt(c, s, x, y, k) {
  c.drawImage(s.canvas, x + s.x * k, y + s.y * k, s.w * k, s.h * k);
}

/** Copies the part of a tile that lies between two places on the screen. */
function piece(c, sprite, x, y, width, h, from, to) {
  const a = Math.max(x, from);
  const b = Math.min(x + width, to);
  if (b - a < 0.5) return;
  const px = sprite.canvas.width / width;
  c.drawImage(sprite.canvas, (a - x) * px, 0, (b - a) * px, sprite.canvas.height, a, y, b - a, h);
}
