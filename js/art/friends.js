/**
 * @file The animals of the first chapter, painted once each. All stand on
 * (0, 0). `awake` opens their eyes.
 */

import { TAU } from '../core/math.js';
import { ball, vertical } from './colour.js';

function eye(c, x, y, r, awake) {
  if (!awake) {
    c.strokeStyle = '#2b1a22';
    c.lineWidth = r * 0.55;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y - r * 0.4, r, 0.3, Math.PI - 0.3);
    c.stroke();
    return;
  }
  c.fillStyle = '#2b1a22';
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(x - r * 0.3, y - r * 0.35, r * 0.36, 0, TAU);
  c.fill();
}

function blush(c, x, y, r) {
  c.fillStyle = 'rgba(255,110,120,.45)';
  c.beginPath();
  c.ellipse(x, y, r, r * 0.65, 0, 0, TAU);
  c.fill();
}

function smile(c, x, y, w) {
  c.strokeStyle = '#4a2030';
  c.lineWidth = 3.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - w, y);
  c.quadraticCurveTo(x, y + w * 0.9, x + w, y);
  c.stroke();
}

/** @type {Record<string, (c: CanvasRenderingContext2D, awake: boolean) => void>} */
export const FRIENDS = {
  hedgehog(c, awake) {
    c.fillStyle = '#d9a574';
    for (const x of [-34, -8, 24]) {
      c.beginPath();
      c.ellipse(x, -4, 11, 7, 0, 0, TAU);
      c.fill();
    }
    // spines, from the back to the front
    for (const [r, colour, light] of [[66, '#4c3129', '#6e4a3a'], [57, '#6e4a3a', '#96694e'], [47, '#8a5f47', '#b98a66']]) {
      c.fillStyle = vertical(c, -r - 14, 0, [light, colour]);
      c.beginPath();
      for (let i = 0; i <= 30; i++) {
        const a = Math.PI * 0.97 + i / 30 * Math.PI * 1.02;
        const d = i & 1 ? r * 0.82 : r;
        c.lineTo(-10 + Math.cos(a) * d, -14 + Math.sin(a) * d * 0.98);
      }
      c.lineTo(46, -4);
      c.lineTo(-70, -4);
      c.fill();
    }
    c.fillStyle = ball(c, 44, -24, 42, '#ffe2bd', '#d9a574');
    c.beginPath();
    c.moveTo(20, -52);
    c.quadraticCurveTo(58, -50, 82, -20);
    c.quadraticCurveTo(84, -10, 74, -8);
    c.quadraticCurveTo(40, 2, 14, -4);
    c.quadraticCurveTo(4, -32, 20, -52);
    c.fill();
    c.beginPath();
    c.arc(17, -52, 11, 0, TAU);
    c.fill();
    c.fillStyle = '#2b1a22';
    c.beginPath();
    c.arc(82, -20, 7, 0, TAU);
    c.fill();
    eye(c, 48, -30, 6, awake);
    blush(c, 42, -15, 8);
  },
  snail(c, awake) {
    c.fillStyle = vertical(c, -40, 0, ['#ffd9a6', '#e3a06a']);
    c.beginPath();
    c.moveTo(-66, 0);
    c.quadraticCurveTo(-40, -22, 14, -20);
    c.quadraticCurveTo(28, -22, 33, -50);
    c.quadraticCurveTo(40, -70, 58, -62);
    c.quadraticCurveTo(76, -50, 66, -22);
    c.quadraticCurveTo(62, 0, 40, 0);
    c.fill();
    c.strokeStyle = '#e3a06a';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(47, -62);
    c.lineTo(40, -88);
    c.moveTo(59, -61);
    c.lineTo(66, -87);
    c.stroke();
    c.fillStyle = '#c77f4d';
    for (const [x, y] of [[40, -89], [66, -88]]) {
      c.beginPath();
      c.arc(x, y, 5, 0, TAU);
      c.fill();
    }
    c.fillStyle = ball(c, -14, -46, 48, '#ff9fae', '#c53b5c');
    c.beginPath();
    c.arc(-14, -46, 44, 0, TAU);
    c.fill();
    c.strokeStyle = '#fff3ee';
    c.lineWidth = 6.5;
    c.beginPath();
    for (let i = 0; i <= 44; i++) {
      const a = i / 44 * TAU * 2.1 + 0.6;
      const r = 36 * (1 - i / 50);
      c.lineTo(-14 + Math.cos(a) * r, -46 + Math.sin(a) * r);
    }
    c.stroke();
    eye(c, 58, -44, 5, awake);
    blush(c, 51, -32, 7);
  },
  frog(c, awake) {
    const skin = vertical(c, -84, 0, ['#a9e66a', '#4ea84a']);
    c.fillStyle = '#3f9444';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 44, -16, 24, 19, s * 0.5, 0, TAU);
      c.ellipse(s * 50, -3, 22, 6, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = skin;
    c.beginPath();
    c.ellipse(0, -36, 50, 37, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 25, -70, 18, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#eafbc4';
    c.beginPath();
    c.ellipse(0, -18, 31, 18, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      if (awake) {
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(s * 25, -72, 12.5, 0, TAU);
        c.fill();
      }
      eye(c, s * 24, -71, 7.5, awake);
      blush(c, s * 33, -42, 9);
    }
    c.strokeStyle = '#27642f';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-22, -45);
    c.quadraticCurveTo(0, -29, 22, -45);
    c.stroke();
  },
  bear(c, awake) {
    const fur = vertical(c, -205, 0, ['#b9805a', '#8d5a3f', '#6d4232']);
    for (const s of [-1, 1]) {
      c.fillStyle = '#8d5a3f';
      c.beginPath();
      c.arc(s * 48, -176, 23, 0, TAU);
      c.fill();
      c.fillStyle = '#e2b08a';
      c.beginPath();
      c.arc(s * 48, -173, 12, 0, TAU);
      c.fill();
    }
    c.fillStyle = fur;
    c.beginPath();
    c.ellipse(0, -48, 84, 62, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#e2b08a';
    c.beginPath();
    c.ellipse(0, -36, 47, 41, 0, 0, TAU);
    c.fill();
    c.fillStyle = ball(c, 0, -128, 78, '#c8906a', '#855239');
    c.beginPath();
    c.ellipse(0, -128, 72, 62, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      c.fillStyle = '#7b4b37';
      c.beginPath();
      c.ellipse(s * 64, -26, 24, 30, s * 0.4, 0, TAU);
      c.ellipse(s * 50, -4, 30, 13, 0, 0, TAU);
      c.fill();
      eye(c, s * 29, -138, 8.5, awake);
      blush(c, s * 46, -112, 11);
    }
    c.fillStyle = '#f1cda8';
    c.beginPath();
    c.ellipse(0, -106, 32, 25, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#2b1a22';
    c.beginPath();
    c.ellipse(0, -118, 12, 8.5, 0, 0, TAU);
    c.fill();
    smile(c, 0, -104, 13);
  },
  bat(c, awake) {
    for (const s of [-1, 1]) {
      c.fillStyle = '#6a4f86';
      c.beginPath();
      c.moveTo(s * 18, -78);
      c.quadraticCurveTo(s * 62, -128, s * 112, -96);
      c.quadraticCurveTo(s * 100, -76, s * 104, -46);
      c.quadraticCurveTo(s * 82, -58, s * 70, -34);
      c.quadraticCurveTo(s * 50, -52, s * 20, -30);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.22)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(s * 22, -74);
      c.lineTo(s * 102, -50);
      c.moveTo(s * 22, -70);
      c.lineTo(s * 70, -38);
      c.stroke();
      c.fillStyle = '#8a6aa8';
      c.beginPath();
      c.moveTo(s * 6, -112);
      c.lineTo(s * 34, -152);
      c.lineTo(s * 42, -98);
      c.fill();
      c.fillStyle = '#f2b7c6';
      c.beginPath();
      c.moveTo(s * 18, -114);
      c.lineTo(s * 32, -138);
      c.lineTo(s * 36, -104);
      c.fill();
    }
    c.fillStyle = ball(c, 0, -46, 48, '#a98ac4', '#6a4f86');
    c.beginPath();
    c.ellipse(0, -44, 35, 42, 0, 0, TAU);
    c.fill();
    c.fillStyle = ball(c, 0, -92, 46, '#b698d0', '#765a94');
    c.beginPath();
    c.ellipse(0, -90, 43, 37, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      eye(c, s * 17, -94, 7.5, awake);
      blush(c, s * 28, -80, 8);
    }
    smile(c, 0, -80, 9);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-7, -77);
    c.lineTo(-4, -69);
    c.lineTo(-1, -76);
    c.moveTo(7, -77);
    c.lineTo(4, -69);
    c.lineTo(1, -76);
    c.fill();
  },
  squirrel(c, awake) {
    const tail = (w, colour) => {
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(30, -20);
      c.bezierCurveTo(98, -24, 92, -92, 62, -112);
      c.bezierCurveTo(44, -128, 66, -152, 84, -142);
      c.stroke();
    };
    tail(50, '#b4551f');
    tail(40, '#dc7a34');
    tail(15, '#f2a868');
    c.fillStyle = vertical(c, -90, 0, ['#e2843e', '#b9591f']);
    c.beginPath();
    c.ellipse(0, -42, 38, 44, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#fff0dc';
    c.beginPath();
    c.ellipse(-4, -36, 21, 31, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      c.fillStyle = '#c4632a';
      c.beginPath();
      c.moveTo(s * 12 - 4, -130);
      c.lineTo(s * 27 - 4, -168);
      c.lineTo(s * 38 - 4, -122);
      c.fill();
      c.beginPath();
      c.ellipse(s * 20 - 2, -5, 22, 9, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = ball(c, -4, -106, 46, '#f09a55', '#c4632a');
    c.beginPath();
    c.ellipse(-4, -104, 42, 37, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#fff0dc';
    c.beginPath();
    c.ellipse(-4, -90, 23, 17, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      eye(c, s * 19 - 4, -109, 7.5, awake);
      blush(c, s * 30 - 4, -94, 8);
    }
    c.fillStyle = '#5b2a22';
    c.beginPath();
    c.ellipse(-4, -98, 6, 4.5, 0, 0, TAU);
    c.fill();
    smile(c, -4, -92, 8);
    // an acorn in her paws
    c.fillStyle = ball(c, -4, -44, 16, '#ffd98a', '#c98a35');
    c.beginPath();
    c.ellipse(-4, -44, 12, 15, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#7b4b2b';
    c.beginPath();
    c.ellipse(-4, -55, 14, 8, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#c4632a';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 16 - 4, -45, 10, 7, s * -0.5, 0, TAU);
      c.fill();
    }
  },
  sheep(c) {
    c.fillStyle = '#4c3a45';
    for (const x of [-34, -14, 18, 36]) c.fillRect(x - 5, -30, 10, 30);
    const puffs = [[-44, -58, 23], [-26, -76, 25], [2, -82, 27], [28, -74, 25], [44, -54, 23], [24, -40, 24], [-4, -38, 26], [-30, -42, 24], [0, -60, 34]];
    for (const [d, colour] of [[3, '#c9bfd6'], [0, vertical(c, -108, -20, ['#ffffff', '#fbf4f2', '#dcd3e3'])]]) {
      c.fillStyle = colour;
      c.beginPath();
      for (const [x, y, r] of puffs) {
        c.moveTo(x + r + d, y);
        c.arc(x, y, r + d, 0, TAU);
      }
      c.fill();
    }
    c.strokeStyle = 'rgba(170,150,190,.5)';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (const [x, y] of [[-26, -66], [4, -72], [26, -58], [-8, -44], [-38, -50], [16, -36]]) {
      c.beginPath();
      c.arc(x, y, 7, 0.4, 3.6);
      c.stroke();
    }
    c.fillStyle = '#5b4652';
    c.beginPath();
    c.ellipse(-62, -82, 11, 6, 0.5, 0, TAU);
    c.ellipse(-26, -90, 11, 6, -0.5, 0, TAU);
    c.fill();
    c.fillStyle = ball(c, -46, -76, 28, '#7a6170', '#46343f');
    c.beginPath();
    c.ellipse(-46, -74, 17, 23, 0.12, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-44, -98, 10, 0, TAU);
    c.arc(-55, -94, 8, 0, TAU);
    c.arc(-34, -95, 8, 0, TAU);
    c.fill();
    for (const x of [-53, -39]) {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x, -78, 4.6, 0, TAU);
      c.fill();
      c.fillStyle = '#1d1019';
      c.beginPath();
      c.arc(x - 0.6, -77.6, 2.7, 0, TAU);
      c.fill();
    }
    blush(c, -47, -63, 7);
  },
};

/** What a picture shows of each animal: [width, height above its feet]. */
const FRAMES = { hedgehog: [165, 88], snail: [150, 100], frog: [140, 96], bear: [190, 205], bat: [232, 158], squirrel: [190, 176] };

/**
 * An animal as a small picture for a button.
 * @param {string} who
 * @returns {HTMLCanvasElement}
 */
export function friendPicture(who) {
  const h = window.innerHeight < 520 ? 52 : window.innerWidth < 640 ? 74 : 92;
  const w = Math.round(h * 1.18);
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  const c = canvas.getContext('2d');
  const [fw, fh] = FRAMES[who];
  const k = Math.min(w * 2 / (fw + 10), h * 2 / (fh + 14));
  c.setTransform(k, 0, 0, k, w, h + fh * k / 2);
  FRIENDS[who](c, true);
  return canvas;
}
