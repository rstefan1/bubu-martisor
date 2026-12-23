/**
 * @file The map of the storks' way home, from Lake Victoria to Dobrogea.
 *
 * The outlines are simplified by hand and given in degrees [longitude,
 * latitude]. Land is one large sheet, coloured by climate; the seas are laid
 * over it, then the islands.
 */

import { TAU } from '../core/math.js';
import { fade } from './colour.js';

export const BOUNDS = { west: 8, east: 62, south: -14, north: 56 };
/** Units of the map for one degree of latitude; a degree of longitude is narrower (as at 30° north). */
const LAT = 40;
const LON = LAT * 0.86;

/** @param {number} lon @param {number} lat @returns {[number, number]} units of the map */
export const project = (lon, lat) => [(lon - BOUNDS.west) * LON, (BOUNDS.north - lat) * LAT];

const SEAS = [
  // the Mediterranean, with the Adriatic and the Aegean
  [6, 37.4, 10, 37.3, 11, 37, 10.6, 35.5, 10.1, 34, 11.2, 33.2, 13.2, 32.9, 15.3, 32.3, 16.5, 31.2, 18, 30.5, 19.2, 30.3, 20, 31, 20.1, 32.2, 21.7, 32.9, 23.1, 32.6, 24.5, 32, 25.2, 31.6, 27.2, 31.3, 29, 30.9, 30, 31.3, 31, 31.6, 32.3, 31.2, 33.5, 31.1, 34.3, 31.4, 34.9, 32.8, 35.5, 33.9, 35.8, 35.5, 36.1, 36.6, 35.4, 36.6, 34.5, 36.7, 33.6, 36.1, 32.5, 36.1, 31.5, 36.6, 30.6, 36.85, 30.3, 36.3, 29.2, 36.3, 28.2, 36.7, 27.4, 37.1, 27.1, 37.9, 26.4, 38.5, 26.9, 39.1, 26.1, 39.6, 26.3, 40.1, 26.1, 40.6, 25, 40.9, 24, 40.8, 23.7, 40.2, 22.9, 40.5, 22.7, 39.9, 23, 39.2, 23.5, 38.6, 24, 37.8, 23.2, 37.4, 23.1, 36.5, 22.4, 36.6, 21.7, 36.9, 21.2, 37.8, 21.1, 38.4, 20.6, 39.2, 19.9, 40, 19.4, 40.6, 19.5, 41.7, 18.5, 42.4, 17, 43.1, 15.5, 44, 14.5, 45.2, 13.6, 45.6, 12.4, 45.3, 12.4, 44.2, 13.6, 43.5, 14.2, 42.5, 16, 41.9, 16, 41.4, 18.4, 40.2, 17, 40.4, 16.6, 39.7, 17.1, 39, 16.1, 37.95, 15.7, 38.4, 15.9, 39.4, 14.9, 40.5, 13.8, 41.2, 12.3, 41.7, 11.2, 42.4, 10.3, 43.4, 10, 44, 6, 44],
  // Marmara and the straits
  [26.2, 40.05, 27.2, 40.65, 28, 40.95, 28.95, 41, 29.05, 41.3, 29.25, 41.2, 29.15, 40.95, 29.5, 40.75, 28.9, 40.4, 27.7, 40.3, 26.8, 40.3, 26.35, 39.95],
  // the Black Sea
  [28.1, 41.6, 29.1, 41.25, 31.4, 41.3, 33.3, 42, 35, 42.1, 36.3, 41.4, 38.4, 40.95, 40, 41, 41.5, 41.5, 41.5, 42.6, 39.8, 43.5, 38, 44.4, 37, 45, 36.6, 45.3, 35.4, 45, 34, 44.4, 33.5, 44.6, 32.5, 45.4, 33.6, 46.1, 32, 46.4, 31, 46.6, 30.2, 45.9, 29.7, 45.2, 28.7, 44.2, 28.1, 43.3, 27.9, 42.7, 27.6, 42.4, 28, 41.9],
  // the Sea of Azov
  [35.2, 46.3, 37.5, 47, 39, 47.1, 38, 46.4, 37.6, 45.6, 36.6, 45.2, 35.3, 45.4],
  // the Red Sea and the Indian Ocean
  [32.5, 29.9, 33.3, 28.7, 34.2, 27.75, 34.5, 28.5, 34.95, 29.5, 34.8, 28.2, 35.5, 27.6, 37.2, 25, 38.5, 23.2, 39.1, 21.5, 41, 19, 42.7, 16.5, 43.3, 12.7, 45, 12.8, 48, 14, 52, 15.7, 55, 17.2, 57.8, 19, 59.8, 22.5, 64, 23, 64, -16, 40.5, -16, 40.4, -11, 39.3, -7, 38.8, -5.8, 39.7, -4, 41.6, -1.7, 44, 1.1, 46, 2.5, 48, 4.5, 49.8, 8, 51.2, 11.8, 48.5, 11.2, 45, 10.5, 43.2, 11.5, 42.6, 13.3, 41, 15, 39.4, 15.6, 38.5, 18, 37.2, 19.6, 37.3, 21, 36.9, 22, 35.5, 24, 34, 26.6, 33.2, 28, 32.4, 29.4],
  // the Persian Gulf
  [48, 30, 50, 30, 51.5, 27.9, 54.5, 26.6, 56.4, 27.1, 57.3, 25.7, 61.6, 25.1, 64, 25, 64, 22, 59.8, 22.5, 58.6, 23.6, 56.4, 25, 56.3, 26.3, 55, 25.3, 51.6, 24.2, 51.5, 25.8, 50.8, 24.8, 50.1, 26.7, 48.4, 28.5],
  // the Caspian Sea
  [47.3, 44.5, 49.5, 45.8, 51.5, 46.8, 53, 46.5, 53, 45, 51, 44.5, 50.6, 43.5, 52.6, 42, 53.9, 40.8, 53.9, 37.3, 50.3, 37.2, 49, 38.2, 49.4, 40.3, 48.5, 42, 47.5, 43.2],
  // Lake Victoria
  [31.8, -0.8, 32.6, 0.2, 33.9, 0.2, 34.3, -0.7, 33.8, -2, 32.8, -2.5, 31.9, -2],
];

const ISLANDS = [
  [32.3, 35, 33.5, 35.3, 34.5, 35.6, 33.9, 35, 33, 34.6],
  [23.6, 35.4, 25, 35.4, 26.3, 35.2, 24.8, 34.95],
  [12.5, 38, 15.6, 38.2, 15.1, 36.7],
];

const ROMANIA = [20.3, 46.1, 21.5, 47.2, 22.9, 48, 24.9, 47.8, 26.6, 48.25, 27.3, 47.6, 28.1, 46.8, 28.2, 45.5, 29.7, 45.4, 29.6, 44.8, 28.6, 43.75, 27, 44.1, 25.4, 43.65, 22.9, 43.85, 22.6, 44.6, 21.4, 44.8];

const RIVERS = [
  [33.2, 0.3, 31.5, 3, 31.6, 9.5, 32.5, 15.6, 33.8, 18.3, 31, 18.6, 30.6, 21, 32.9, 24, 32.7, 26, 31, 27.6, 31.2, 30, 30.9, 31.5],
  [32.5, 15.6, 34.5, 11.6, 37.3, 12],
  [8, 48, 16.5, 48.1, 19, 47.7, 19, 45.8, 20.5, 44.8, 22.6, 44.6, 25.5, 43.7, 27.3, 44.1, 28, 45.3, 29.6, 45.2],
];

/** A closed outline, its corners rounded. */
function outline(c, flat) {
  const n = flat.length / 2;
  const at = i => project(flat[(i % n) * 2], flat[(i % n) * 2 + 1]);
  let [px, py] = at(0);
  c.beginPath();
  for (let i = 1; i <= n + 1; i++) {
    const [x, y] = at(i);
    const mx = (px + x) / 2;
    const my = (py + y) / 2;
    if (i === 1) c.moveTo(mx, my);
    else c.quadraticCurveTo(px, py, mx, my);
    px = x;
    py = y;
  }
  c.closePath();
}

/** The land's colour from the north to the south: woods, dry hills, desert, savanna, rain forest. */
const CLIMATE = [[56, '#8fcf7a'], [46, '#9bd67c'], [41, '#b7d67e'], [36, '#d9cf86'], [31, '#f1d793'], [22, '#f6d58a'], [15, '#ecd081'], [10, '#c3cd72'], [4, '#8fc366'], [-14, '#7cba62']];

/**
 * Paints the whole map, in its own units.
 * @param {CanvasRenderingContext2D} c
 */
export function paintMap(c) {
  const [w, h] = project(BOUNDS.east, BOUNDS.south);
  const land = c.createLinearGradient(0, 0, 0, h);
  for (const [lat, colour] of CLIMATE) land.addColorStop((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south), colour);
  c.fillStyle = land;
  c.fillRect(0, 0, w, h);
  // Romania
  outline(c, ROMANIA);
  c.fillStyle = '#ffd84a';
  c.fill();
  c.strokeStyle = '#d9213b';
  c.lineWidth = 6;
  c.stroke();
  c.lineCap = c.lineJoin = 'round';
  for (const river of RIVERS) {
    c.strokeStyle = '#4fb3e8';
    c.lineWidth = 7;
    c.beginPath();
    let last = project(river[0], river[1]);
    c.moveTo(last[0], last[1]);
    for (let i = 2; i < river.length; i += 2) {
      const p = project(river[i], river[i + 1]);
      c.quadraticCurveTo(last[0], last[1], (last[0] + p[0]) / 2, (last[1] + p[1]) / 2);
      last = p;
    }
    c.lineTo(last[0], last[1]);
    c.stroke();
  }
  for (const sea of SEAS) {
    outline(c, sea);
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineWidth = 15;
    c.stroke();
  }
  for (const sea of SEAS) {
    outline(c, sea);
    c.fillStyle = '#58b9ec';
    c.fill();
    c.strokeStyle = '#8bd4f6';
    c.lineWidth = 6;
    c.stroke();
  }
  for (const island of ISLANDS) {
    outline(c, island);
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineWidth = 9;
    c.stroke();
    c.fillStyle = '#c9d67e';
    c.fill();
  }
  // little waves
  c.strokeStyle = 'rgba(255,255,255,.55)';
  c.lineWidth = 4;
  for (const [lon, lat] of [[18, 35.5], [21, 34], [27, 33.6], [30.5, 34.3], [34, 43.2], [31, 43.3], [37.8, 43], [38.2, 21.5], [50, 2], [54, 8], [56, 14], [46, -5], [52, -8], [57, 0], [51, 40]]) {
    const [x, y] = project(lon, lat);
    c.beginPath();
    c.moveTo(x - 26, y);
    c.quadraticCurveTo(x - 13, y - 13, x, y);
    c.quadraticCurveTo(x + 13, y - 13, x + 26, y);
    c.stroke();
  }
  for (const [lon, lat, s] of [[29.2, 29, 1.15], [27.9, 28.3, 0.85]]) pyramid(c, ...project(lon, lat), 40 * s);
  for (const [lon, lat] of [[34.5, 25.4], [29, 24], [23, 27], [26, 20], [44, 25], [48, 21], [18, 24]]) palm(c, ...project(lon, lat));
  for (const [lon, lat] of [[27, 3], [24, 0], [37, 3.4], [28, -5], [36.5, -5], [22, 6], [40, 7.5]]) acacia(c, ...project(lon, lat));
  for (const [lon, lat] of [[24.6, 46.5], [25.4, 47], [23.3, 46.2], [33, 39.5], [38.5, 39], [21, 43], [17, 46.5], [34, 50], [40, 49], [28, 52], [18, 51]]) wood(c, ...project(lon, lat));
}

function pyramid(c, x, y, r) {
  c.fillStyle = '#e3b155';
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x - r, y);
  c.lineTo(x + r * 0.2, y);
  c.fill();
  c.fillStyle = '#c08d3a';
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r * 0.2, y);
  c.lineTo(x + r, y - r * 0.12);
  c.fill();
}

function palm(c, x, y) {
  c.strokeStyle = '#a4713c';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + 7, y - 20, x + 2, y - 38);
  c.stroke();
  c.strokeStyle = '#4fa84f';
  c.lineWidth = 6;
  for (const [dx, dy] of [[-22, 6], [-17, -10], [0, -15], [18, -9], [23, 7]]) {
    c.beginPath();
    c.moveTo(x + 2, y - 38);
    c.quadraticCurveTo(x + dx * 0.6, y - 44 + dy * 0.6, x + dx, y - 34 + dy);
    c.stroke();
  }
}

function acacia(c, x, y) {
  c.strokeStyle = '#7b5232';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 22);
  c.moveTo(x, y - 14);
  c.lineTo(x + 14, y - 30);
  c.stroke();
  c.fillStyle = '#4f9a48';
  c.beginPath();
  c.ellipse(x, y - 34, 30, 11, 0, 0, TAU);
  c.fill();
  c.fillStyle = fade('#a2da62', 0.8);
  c.beginPath();
  c.ellipse(x - 5, y - 37, 20, 5, 0, 0, TAU);
  c.fill();
}

function wood(c, x, y) {
  c.fillStyle = '#3f8f57';
  for (const [dx, h] of [[-12, 28], [10, 34]]) {
    c.beginPath();
    c.moveTo(x + dx, y - h);
    c.lineTo(x + dx - 13, y);
    c.lineTo(x + dx + 13, y);
    c.fill();
  }
}
