/** @file A white stork in flight. */

import { TAU } from '../core/math.js';
import { makeSprite } from '../core/offscreen.js';
import { vertical } from './colour.js';

/** The four pictures of one beat of the wings. @param {number} ratio */
export const storkSprites = ratio => [-0.75, -0.2, 0.35, -0.2].map(lift => makeSprite(-100, -90, 200, 180, ratio, c => paintStork(c, lift)));

/** A stork flying to the right; `lift` is where its wings are (-1 up … 1 down). */
function paintStork(c, lift) {
  c.lineCap = c.lineJoin = 'round';
  const wing = (dx, shade) => {
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(dx + 14, -2);
    c.quadraticCurveTo(dx + 6, lift * 62, dx - 30, lift * 88);
    c.quadraticCurveTo(dx - 26, lift * 34, dx - 22, 2);
    c.fill();
    c.fillStyle = '#2b2233';
    c.beginPath();
    c.moveTo(dx - 2, lift * 52);
    c.quadraticCurveTo(dx - 12, lift * 76, dx - 32, lift * 90);
    c.quadraticCurveTo(dx - 38, lift * 50, dx - 24, lift * 22);
    c.fill();
  };
  wing(12, '#e4dcea');
  // legs, tail, body, neck
  c.strokeStyle = '#e4374c';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-26, 6);
  c.lineTo(-86, 15);
  c.moveTo(-26, 2);
  c.lineTo(-84, 7);
  c.stroke();
  c.fillStyle = vertical(c, -16, 18, ['#ffffff', '#ffffff', '#ddd3e4']);
  c.beginPath();
  c.ellipse(0, 0, 40, 16, -0.05, 0, TAU);
  c.fill();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(28, -4);
  c.quadraticCurveTo(46, -10, 58, -8);
  c.stroke();
  c.beginPath();
  c.arc(60, -9, 10.5, 0, TAU);
  c.fillStyle = '#ffffff';
  c.fill();
  c.fillStyle = '#e4374c';
  c.beginPath();
  c.moveTo(67, -14);
  c.lineTo(99, -4);
  c.lineTo(67, -4);
  c.fill();
  c.fillStyle = '#2b1a22';
  c.beginPath();
  c.arc(62, -11, 2.6, 0, TAU);
  c.fill();
  wing(4, '#ffffff');
}
