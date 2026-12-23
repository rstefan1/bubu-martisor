/**
 * @file The charms: the little figures hanging from a mărțișor. One is won
 * in every mission and kept in the album.
 *
 * Each painter draws around (0, 0), about 100 units tall, with the ring it
 * hangs from at the top.
 */

import { TAU } from '../core/math.js';
import { ball, fade, vertical } from './colour.js';
import { snowdrop, rosette } from './flowers.js';
import { paintBow } from './yarn.js';

/** A thick, light rim around whatever was painted before, like enamel on metal. */
function gold(c, width = 4) {
  c.strokeStyle = '#e2a32e';
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.stroke();
  c.strokeStyle = 'rgba(255,240,180,.75)';
  c.lineWidth = width * 0.35;
  c.stroke();
}

function ring(c) {
  c.strokeStyle = '#c98a1e';
  c.lineWidth = 4.5;
  c.beginPath();
  c.arc(0, -53, 7, 0, TAU);
  c.stroke();
  c.strokeStyle = '#ffe08a';
  c.lineWidth = 1.8;
  c.stroke();
}

function shineSpot(c, x, y, w, h, turn) {
  c.fillStyle = 'rgba(255,255,255,.6)';
  c.beginPath();
  c.ellipse(x, y, w, h, turn, 0, TAU);
  c.fill();
}

function disc(c, light, dark) {
  c.fillStyle = ball(c, 0, 0, 47, light, dark);
  c.beginPath();
  c.arc(0, 0, 45, 0, TAU);
  c.fill();
  gold(c, 5);
}

/** @type {Record<string, (c: CanvasRenderingContext2D) => void>} */
const PAINT = {
  heart(c) {
    c.beginPath();
    c.moveTo(0, 44);
    c.bezierCurveTo(-62, 4, -52, -46, -22, -46);
    c.bezierCurveTo(-8, -46, 0, -34, 0, -28);
    c.bezierCurveTo(0, -34, 8, -46, 22, -46);
    c.bezierCurveTo(52, -46, 62, 4, 0, 44);
    c.fillStyle = ball(c, -4, -8, 58, '#ff7d84', '#c4142f');
    c.fill();
    gold(c);
    shineSpot(c, -26, -27, 6, 11, 0.6);
    rosette(c, 0, -4, 17, 5, '#ffffff', '#ffc52e', 0.3, 1);
  },
  snowdrop(c) {
    disc(c, '#a6d8ff', '#3b7fd0');
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(0, 33, 33, 9, 0, 0, TAU);
    c.fill();
    snowdrop(c, -5, 33, 70, 1, 0.8);
    snowdrop(c, 6, 34, 46, -1, 0.5);
    shineSpot(c, -25, -24, 5, 11, 0.7);
  },
  sun(c) {
    c.fillStyle = '#ff9f1c';
    c.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24;
      const r = i & 1 ? 33 : 49;
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
    c.closePath();
    c.fill();
    gold(c, 3);
    c.fillStyle = ball(c, 0, 0, 32, '#fff3a6', '#ffb92b');
    c.beginPath();
    c.arc(0, 0, 31, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,110,90,.5)';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 18, 8, 6, 4.5, 0, 0, TAU);
      c.fill();
    }
    c.strokeStyle = '#7a3b12';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 11 - 5, -3);
      c.quadraticCurveTo(s * 11, -10, s * 11 + 5, -3);
    }
    c.moveTo(-10, 9);
    c.quadraticCurveTo(0, 19, 10, 9);
    c.stroke();
  },
  hedgehog(c) {
    disc(c, '#d9f2a6', '#5ba94c');
    c.fillStyle = '#6b4632';
    c.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = Math.PI * 1.02 + i / 22 * Math.PI * 1.08;
      const r = i & 1 ? 24 : 33;
      c.lineTo(-4 + Math.cos(a) * r, 13 + Math.sin(a) * r);
    }
    c.lineTo(28, 24);
    c.lineTo(-32, 24);
    c.fill();
    c.fillStyle = '#e8bd8f';
    c.beginPath();
    c.moveTo(12, -4);
    c.quadraticCurveTo(32, 4, 37, 16);
    c.quadraticCurveTo(26, 28, 6, 25);
    c.quadraticCurveTo(2, 6, 12, -4);
    c.fill();
    c.fillStyle = '#2b1a22';
    for (const [x, y, r] of [[21, 9, 2.8], [37, 15, 3.6]]) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  },
  boat(c) {
    disc(c, '#bfeaff', '#3d9fdb');
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-1, -31);
    c.lineTo(-1, 9);
    c.lineTo(-27, 9);
    c.fill();
    c.fillStyle = '#e4374c';
    c.beginPath();
    c.moveTo(4, -24);
    c.lineTo(4, 9);
    c.lineTo(25, 9);
    c.fill();
    c.fillStyle = vertical(c, 12, 28, ['#c98048', '#8a4e2c']);
    c.beginPath();
    c.moveTo(-31, 12);
    c.lineTo(31, 12);
    c.quadraticCurveTo(24, 29, 12, 29);
    c.lineTo(-14, 29);
    c.quadraticCurveTo(-25, 28, -31, 12);
    c.fill();
  },
  stork(c) {
    disc(c, '#ffe9bd', '#f3a45c');
    c.fillStyle = '#2b2233';
    c.beginPath();
    c.ellipse(-15, 4, 22, 9, 0.4, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(-3, 1, 21, 12, 0.25, 0, TAU);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(9, -2);
    c.quadraticCurveTo(18, -13, 11, -23);
    c.stroke();
    c.beginPath();
    c.arc(12, -26, 6.5, 0, TAU);
    c.fill();
    c.strokeStyle = '#e4374c';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(17, -25);
    c.lineTo(37, -17);
    c.moveTo(-3, 13);
    c.lineTo(-5, 36);
    c.moveTo(4, 13);
    c.lineTo(5, 36);
    c.stroke();
    c.fillStyle = '#2b1a22';
    c.beginPath();
    c.arc(13, -27, 1.7, 0, TAU);
    c.fill();
  },
  horseshoe(c) {
    c.beginPath();
    c.arc(0, -4, 42, Math.PI * 0.72, Math.PI * 2.28);
    c.lineTo(17, 22);
    c.arc(0, -4, 22, Math.PI * 2.2, Math.PI * 0.8, true);
    c.closePath();
    c.fillStyle = vertical(c, -46, 36, ['#ffe58f', '#efb03a', '#c67f1d']);
    c.fill();
    gold(c, 3.5);
    c.fillStyle = '#8f5312';
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.86 + i * 0.213);
      c.beginPath();
      c.arc(Math.cos(a) * 32, -4 + Math.sin(a) * 32, 3, 0, TAU);
      c.fill();
    }
  },
  blossom(c) {
    c.fillStyle = '#4fa84f';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 33, 27, 20, 9, s * 0.6, 0, TAU);
      c.fill();
    }
    rosette(c, 0, 0, 46, 5, '#ffb7cf', '#ffcf3f', -Math.PI / 2, 1);
    c.fillStyle = '#e4374c';
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10;
      c.beginPath();
      c.arc(Math.cos(a) * 19, Math.sin(a) * 19, 2.4, 0, TAU);
      c.fill();
    }
  },
};

/**
 * Paints a charm.
 * @param {CanvasRenderingContext2D} c
 * @param {string} id
 */
export function paintCharm(c, id) {
  PAINT[id](c);
  ring(c);
}

/**
 * A charm as a small canvas element for the page (cards, the album).
 * @param {string} id
 * @param {number} size     CSS pixels
 * @param {{won?: boolean, bow?: boolean}} [o]  not won: only a pale shape is shown
 */
export function charmPicture(id, size, o = {}) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const tall = o.bow ? 196 : 132;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr * tall / 132);
  canvas.style.width = size + 'px';
  canvas.style.height = Math.round(size * tall / 132) + 'px';
  const c = canvas.getContext('2d');
  const k = canvas.width / 132;
  c.setTransform(k, 0, 0, k, canvas.width / 2, (o.bow ? 136 : 72) * k);
  c.save();
  paintCharm(c, id);
  c.restore();
  if (o.won === false) {
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = fade('#a98fa6', 0.45);
    c.fillRect(-200, -200, 400, 400);
    c.globalCompositeOperation = 'source-over';
  }
  if (o.bow) paintBow(c, 0, -84, 40);
  return canvas;
}
