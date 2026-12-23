/** @file Small helpers for the page around the canvas. */

/**
 * Makes an element.
 * @param {string} tag
 * @param {string} [className]
 * @param {string | Array<Node | string | null>} [content]
 */
export function el(tag, className = '', content = '') {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (typeof content === 'string') e.textContent = content;
  else for (const child of content) if (child !== null) e.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  return e;
}

/** The icons, drawn as lines (emoji look different, or are missing, on old devices). */
const ICONS = {
  home: 'M4 11 12 4l8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5',
  sound: 'M4 9.5v5h3.5L12 19V5L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  muted: 'M4 9.5v5h3.5L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  help: 'M8.500 9a3.600 3.600 0 1 1 5.300 3.200c-1.200.7-1.800 1.300-1.800 2.800M12 19v.01',
  back: 'M14 5l-7 7 7 7',
};

const SVG = 'http://www.w3.org/2000/svg';

/** @param {string} path @param {string} [box] */
export function svg(path, box = '0 0 24 24') {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', box);
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', path);
  s.appendChild(p);
  return s;
}

/**
 * A round button with an icon.
 * @param {keyof typeof ICONS} icon
 * @param {string} label  read by screen readers
 * @param {() => void} onClick
 */
export function iconButton(icon, label, onClick) {
  const b = el('button', 'round', [svg(ICONS[icon])]);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.title = label;
  b.addEventListener('click', onClick);
  return b;
}

/** Changes the icon of a button. @param {Element} button @param {keyof typeof ICONS} icon */
export function setIcon(button, icon) {
  button.replaceChild(svg(ICONS[icon]), button.firstChild);
}

/** @param {string} text @param {() => void} onClick @param {string} [kind] */
export function textButton(text, onClick, kind = '') {
  const b = el('button', 'btn ' + kind, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** Takes an element out of the page. @param {Element | null | undefined} e */
export function remove(e) {
  if (e && e.parentNode) e.parentNode.removeChild(e);
}

const STAR = 'M12 2.200l3 6.300 6.800.9-5 4.700 1.300 6.800L12 17.500l-6.100 3.400 1.300-6.800-5-4.700 6.800-.9z';

/** A row of three stars. @param {number} n  how many are won */
export function starRow(n) {
  const row = el('div', 'stars', [0, 1, 2].map(i => {
    const s = svg(STAR);
    if (i >= n) s.setAttribute('class', 'off');
    return s;
  }));
  row.setAttribute('aria-label', n === 1 ? 'O stea' : n + ' stele');
  return row;
}
