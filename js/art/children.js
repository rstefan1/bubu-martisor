/** @file The children of the village, as seen over the counter of a stall. */

import { TAU } from '../core/math.js';
import { ball, fade, mix, vertical } from './colour.js';
import { paintBow } from './yarn.js';

/** Four children: coat, hair, hat, skin. */
const LOOKS = [
  { coat: '#4f9ad8', hair: '#7b4326', hat: null, braids: true },
  { coat: '#e08a3c', hair: '#3a2430', hat: '#3f7f86', braids: false },
  { coat: '#8f6bb8', hair: '#e3a84c', hat: '#ff9db8', braids: true },
  { coat: '#5fae5a', hair: '#a8562c', hat: null, braids: false },
];
export const CHILDREN = LOOKS.length;

/**
 * A child from the waist up, standing on (0, 0), about 300 units tall.
 * @param {CanvasRenderingContext2D} c
 * @param {number} which
 * @param {boolean} glad
 */
export function paintChild(c, which, glad) {
  const { coat, hair, hat, braids } = LOOKS[which];
  const dark = mix(coat, '#2a1030', 0.35);
  // coat
  c.fillStyle = vertical(c, -150, 0, [mix(coat, '#ffffff', 0.2), coat, dark]);
  c.beginPath();
  c.moveTo(-88, 0);
  c.bezierCurveTo(-94, -90, -76, -138, -34, -146);
  c.lineTo(34, -146);
  c.bezierCurveTo(76, -138, 94, -90, 88, 0);
  c.fill();
  c.strokeStyle = fade(dark, 0.6);
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, -140);
  c.lineTo(0, 0);
  c.moveTo(-56, -92);
  c.quadraticCurveTo(-64, -40, -60, 0);
  c.moveTo(56, -92);
  c.quadraticCurveTo(64, -40, 60, 0);
  c.stroke();
  c.fillStyle = '#ffe08a';
  for (const y of [-104, -66, -28]) {
    c.beginPath();
    c.arc(-12, y, 6, 0, TAU);
    c.fill();
  }
  if (braids) {
    c.strokeStyle = hair;
    c.lineWidth = 25;
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 62, -198);
      c.quadraticCurveTo(s * 84, -160, s * 72, -116);
      c.stroke();
    }
  }
  // hair behind, face, fringe
  c.fillStyle = mix(hair, '#1d0c14', 0.25);
  c.beginPath();
  c.ellipse(0, -220, 78, 76, 0, 0, TAU);
  c.fill();
  c.fillStyle = ball(c, 0, -206, 72, '#ffe6d2', '#f0b896');
  c.beginPath();
  c.ellipse(0, -204, 64, 62, 0, 0, TAU);
  c.fill();
  c.fillStyle = hair;
  c.beginPath();
  c.moveTo(-70, -208);
  c.quadraticCurveTo(-72, -296, 4, -296);
  c.quadraticCurveTo(74, -294, 70, -208);
  c.quadraticCurveTo(56, -250, 18, -256);
  c.quadraticCurveTo(-30, -238, -70, -208);
  c.fill();
  if (hat) {
    c.fillStyle = vertical(c, -326, -236, [mix(hat, '#ffffff', 0.25), hat]);
    c.beginPath();
    c.moveTo(-76, -238);
    c.quadraticCurveTo(-72, -318, 0, -318);
    c.quadraticCurveTo(72, -318, 76, -238);
    c.quadraticCurveTo(0, -262, -76, -238);
    c.fill();
    c.strokeStyle = '#fff6ea';
    c.lineWidth = 19;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-74, -240);
    c.quadraticCurveTo(0, -264, 74, -240);
    c.stroke();
    c.fillStyle = '#fff6ea';
    c.beginPath();
    c.arc(0, -324, 18, 0, TAU);
    c.fill();
  }
  for (const s of [-1, 1]) {
    c.fillStyle = 'rgba(255,100,110,.42)';
    c.beginPath();
    c.ellipse(s * 38, -186, 13, 9, 0, 0, TAU);
    c.fill();
    if (glad) {
      c.strokeStyle = '#3a2030';
      c.lineWidth = 5.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(s * 24 - 10, -204);
      c.quadraticCurveTo(s * 24, -218, s * 24 + 10, -204);
      c.stroke();
    } else {
      c.fillStyle = '#3a2030';
      c.beginPath();
      c.ellipse(s * 24, -207, 8, 10, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(s * 24 - 2.5, -211, 3.2, 0, TAU);
      c.fill();
    }
  }
  c.fillStyle = '#e59c7c';
  c.beginPath();
  c.ellipse(0, -192, 6, 4.5, 0, 0, TAU);
  c.fill();
  c.lineCap = 'round';
  if (glad) {
    c.fillStyle = '#a8323f';
    c.beginPath();
    c.moveTo(-17, -180);
    c.quadraticCurveTo(0, -176, 17, -180);
    c.quadraticCurveTo(11, -158, 0, -158);
    c.quadraticCurveTo(-11, -158, -17, -180);
    c.fill();
    paintBow(c, 38, -104, 23);
  } else {
    c.strokeStyle = '#a8323f';
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(-12, -176);
    c.quadraticCurveTo(0, -167, 12, -176);
    c.stroke();
  }
}
