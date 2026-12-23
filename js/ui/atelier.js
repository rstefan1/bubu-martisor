/**
 * @file The workshop: the child makes a card with a mărțișor of their own,
 * out of the charms won, and saves it as a picture or prints it. Nothing
 * leaves the device.
 */

import { drawFlying } from '../art/bubu.js';
import { charmPicture, paintCharm } from '../art/charms.js';
import { RED, fade, vertical } from '../art/colour.js';
import { crocus, grass, primrose, snowdrop } from '../art/flowers.js';
import { paintBow, paintCord } from '../art/yarn.js';
import { rngFor, between } from '../core/random.js';
import { read, write } from '../game/save.js';
import { el, remove, textButton } from './dom.js';

const W = 1200;
const H = 850;
/** The papers: the sky from the top down, the ground. */
const PAPERS = [
  { sky: ['#fffdf8', '#fff3e4', '#ffe3d6'], ground: ['#a8dc70', '#5cb24d'] },
  { sky: ['#8fc8f5', '#cfe9fb', '#fff6e6'], ground: ['#a8dc70', '#4aa84a'] },
  { sky: ['#ffc9d9', '#ffe2e4', '#fff6ea'], ground: ['#b7e07a', '#5cb24d'] },
  { sky: ['#c3b4ee', '#e6dcf8', '#fff1e6'], ground: ['#a8dc70', '#4c9f5a'] },
];

/**
 * Opens the workshop.
 * @param {import('./ui.js').Ui} ui
 * @param {string[]} charms  the charms the child may use
 * @returns {Promise<void>}
 */
export function openAtelier(ui, charms) {
  const saved = read('card', {});
  const card = {
    charm: charms.indexOf(saved.charm) >= 0 ? saved.charm : charms[0],
    paper: PAPERS[saved.paper] ? saved.paper : 1,
    to: typeof saved.to === 'string' ? saved.to : 'Pentru mama',
    text: typeof saved.text === 'string' ? saved.text : 'O primăvară frumoasă!',
  };
  return new Promise(resolve => {
    const canvas = el('canvas');
    canvas.width = W;
    canvas.height = H;
    const sheet = el('div', 'tool__sheet', [canvas]);
    const show = () => {
      paintCard(canvas.getContext('2d'), card);
      if (canvas.parentNode !== sheet) {
        sheet.textContent = '';
        sheet.appendChild(canvas);
      }
      write('card', card);
    };

    /** A row of things of which one is chosen. */
    const picks = (key, items, className, dress) => {
      const buttons = items.map(value => {
        const b = el('button', 'tool__pick' + className);
        b.type = 'button';
        dress(b, value);
        b.addEventListener('click', () => {
          card[key] = value;
          ui.audio.effect('click');
          mark();
          show();
        });
        return b;
      });
      const mark = () => buttons.forEach((b, i) => b.classList.toggle('on', items[i] === card[key]));
      mark();
      return el('div', 'tool__row', buttons);
    };
    const input = (key, label, max) => {
      const field = el('input');
      field.type = 'text';
      field.maxLength = max;
      field.value = card[key];
      field.setAttribute('aria-label', label);
      field.placeholder = label;
      field.addEventListener('input', () => {
        card[key] = field.value;
        show();
      });
      return field;
    };

    const print = el('img', 'print');
    const close = () => {
      ui.audio.effect('click');
      remove(print);
      ui.close(veil);
      resolve();
    };
    const save = () => {
      ui.audio.effect('gold');
      const link = el('a');
      if ('download' in link) {
        link.href = canvas.toDataURL('image/png');
        link.download = 'martisor.png';
        document.body.appendChild(link);
        link.click();
        remove(link);
        return;
      }
      // older iPads and iPhones cannot save a file: the child's parent keeps the picture from the page
      const picture = el('img');
      picture.src = canvas.toDataURL('image/png');
      sheet.textContent = '';
      sheet.appendChild(picture);
      sheet.appendChild(el('p', '', 'Ține degetul pe imagine și alege „Salvează”.'));
    };
    const toPrint = () => {
      ui.audio.effect('click');
      print.onload = () => window.print();
      print.src = canvas.toDataURL('image/png');
      if (!print.parentNode) document.body.appendChild(print);
    };

    const veil = ui.card('card--tool', [sheet, el('div', 'tool__side', [
      el('h2', '', 'Atelierul de mărțișoare'),
      picks('charm', charms, '', (b, id) => {
        b.setAttribute('aria-label', id);
        b.appendChild(charmPicture(id, window.innerHeight < 520 ? 32 : 44));
      }),
      picks('paper', PAPERS.map((p, i) => i), ' tool__pick--paper', (b, i) => {
        b.setAttribute('aria-label', `Hârtia ${i + 1}`);
        b.style.background = `linear-gradient(${PAPERS[i].sky[0]}, ${PAPERS[i].sky[1]})`;
      }),
      input('to', 'Pentru cine?', 34),
      input('text', 'Mesajul tău', 60),
      el('div', 'tool__row', [textButton('Salvează', save), textButton('Tipărește', toPrint, 'btn--light'), textButton('Gata', close, 'btn--light')]),
    ])]);
    show();
  });
}

/**
 * Paints the whole card.
 * @param {CanvasRenderingContext2D} c
 * @param {{charm: string, paper: number, to: string, text: string}} card
 */
function paintCard(c, card) {
  const { sky, ground } = PAPERS[card.paper];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = vertical(c, 0, H, sky);
  c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.62, H * 0.34, 40, W * 0.62, H * 0.34, 520);
  sun.addColorStop(0, 'rgba(255,255,255,.85)');
  sun.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sun;
  c.fillRect(0, 0, W, H);

  // the meadow, with its flowers
  const rng = rngFor('card');
  const hill = x => 688 - Math.sin(x / W * Math.PI) * 26 + Math.sin(x / 170) * 9;
  c.fillStyle = vertical(c, 660, H, ground);
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, hill(x));
  c.lineTo(W, H);
  c.fill();
  for (let x = 20; x < W; x += 24) grass(c, x, hill(x) + 8, between(rng, 22, 44), rng, '#c4ee80', '#3f9a48');
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 13; i++) {
      const x = 58 + (i + rng() * 0.6) * 86;
      const y = hill(x) + 34 + row * 58 + rng() * 14;
      const kind = (i + row * 2) % 4;
      if (kind === 0) snowdrop(c, x, y, between(rng, 74, 96), i & 1 ? 1 : -1, 0.85);
      else if (kind === 1) crocus(c, x, y, between(rng, 52, 64), i % 3 ? '#9a63d8' : '#f0a63a');
      else if (kind === 2) primrose(c, x, y, 40, rng, i % 2 ? '#ffd84a' : '#ff9db8');
      else snowdrop(c, x, y, between(rng, 60, 78), 1, 0.6);
    }
  }

  // the frame of twisted cord
  const m = 24;
  paintCord(c, t => [m + t * (W - 2 * m), m], 17, W);
  paintCord(c, t => [m + t * (W - 2 * m), H - m], 17, W);
  paintCord(c, t => [m, m + t * (H - 2 * m)], 17, H);
  paintCord(c, t => [W - m, m + t * (H - 2 * m)], 17, H);

  // the mărțișor
  c.save();
  c.translate(292, 178);
  c.scale(3.1, 3.1);
  paintBow(c, 0, 0, 44);
  c.translate(0, 98);
  paintCharm(c, card.charm);
  c.restore();
  drawFlying(c, 925, 596, 350, 0.05, -0.08, true, -1);

  // the words
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const x = 838;
  line(c, card.to, x, 178, 88, RED.base);
  wrap(c, card.text, 58, 560).forEach((text, i) => line(c, text, x, 272 + i * 64, 58, '#4a2238'));
}

/** One line of text with a white edge, made smaller until it fits. */
function line(c, text, x, y, size, colour) {
  let s = size;
  do c.font = `800 ${s}px 'Baloo 2', sans-serif`;
  while (c.measureText(text).width > 590 && (s -= 3) > 24);
  c.strokeStyle = fade('#ffffff', 0.92);
  c.lineWidth = s * 0.2;
  c.strokeText(text, x, y);
  c.fillStyle = colour;
  c.fillText(text, x, y);
}

/** Breaks a text into lines no wider than `width`. */
function wrap(c, text, size, width) {
  c.font = `800 ${size}px 'Baloo 2', sans-serif`;
  const lines = [''];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    const more = last ? last + ' ' + word : word;
    if (last && c.measureText(more).width > width) lines.push(word);
    else lines[lines.length - 1] = more;
  }
  return lines;
}
