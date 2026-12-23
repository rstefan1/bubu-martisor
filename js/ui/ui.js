/**
 * @file Everything the child reads or presses that is not drawn on the
 * canvas: the bar at the top, the cards, the choices, the title, the album.
 */

import { charmPicture } from '../art/charms.js';
import { CHARMS } from '../game/story.js';
import { el, iconButton, remove, setIcon, starRow, textButton } from './dom.js';

export class Ui {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/stage.js').Stage} stage
   * @param {import('../audio/audio.js').AudioEngine} audio
   */
  constructor(root, stage, audio) {
    this.root = root;
    this.stage = stage;
    this.audio = audio;
    this.hud = null;
    this.choices = null;
    this.titleView = null;
    this.note = null;
    /** The cards open now: the game stands still while there is one. */
    this.cards = [];
    /** Places of the page in stage units, measured only when something changed. */
    this.places = null;
    stage.on('resize', () => {
      this.places = null;
    });
    window.addEventListener('keydown', e => {
      if (!this.choices || this.cards.length) return;
      const b = this.choices.children[Number(e.key) - 1];
      if (b) b.click();
    });
  }

  get busy() {
    return this.cards.length > 0;
  }

  /** @private */
  add(element) {
    this.root.appendChild(element);
    this.places = null;
    return element;
  }

  /** The free part of the screen between the bar and the choices, in stage units. */
  free() {
    if (!this.places) {
      const { stage } = this;
      const hud = this.hud ? this.hud.getBoundingClientRect().bottom : 0;
      const low = this.choices ? this.choices.getBoundingClientRect().top : window.innerHeight;
      this.places = { top: stage.toStage(0, hud).y, bottom: stage.toStage(0, low).y };
    }
    return this.places;
  }

  /** The free part of the screen with a row of choices at the bottom, also before it is there. */
  freeOverChoices() {
    if (this.choices) return this.free();
    const probe = el('div', 'choices', [el('button', 'choice', '0')]);
    probe.style.visibility = 'hidden';
    this.root.appendChild(probe);
    const bottom = this.stage.toStage(0, probe.getBoundingClientRect().top).y;
    remove(probe);
    return { top: this.free().top, bottom };
  }

  soundButton() {
    const b = iconButton(this.audio.muted ? 'muted' : 'sound', 'Sunet', () => {
      this.audio.setMuted(!this.audio.muted);
      setIcon(b, this.audio.muted ? 'muted' : 'sound');
    });
    return b;
  }

  // ---------- the bar at the top ----------

  /**
   * @param {{onHome: () => void, onHelp: () => void, way: boolean, counter: 'bead' | null}} o
   */
  showHud(o) {
    this.hideHud();
    const line = el('i');
    const bubu = el('div', 'hud__track', [el('div', 'hud__bubu')]);
    const way = o.way ? el('div', 'hud__way', [el('div', 'hud__line', [line]), bubu]) : el('div', 'hud__space');
    this.counter = el('span');
    this.pill = el('div', 'pill', [o.counter === 'bead' ? el('i') : null, this.counter]);
    this.pill.hidden = true;
    this.hud = this.add(el('div', 'hud', [iconButton('home', 'Înapoi la început', o.onHome), way, this.pill, iconButton('help', 'Ce am de făcut?', o.onHelp), this.soundButton()]));
    this.wayLine = line;
    this.wayBubu = bubu;
    this.wayShown = -1;
  }

  /** @param {number} share  0…1 of the way flown */
  setWay(share) {
    const v = Math.round(share * 200) / 200;
    if (v === this.wayShown) return;
    this.wayShown = v;
    this.wayLine.style.transform = `translateX(${v * 100 - 100}%)`;
    this.wayBubu.style.transform = `translateX(${v * 100}%)`;
  }

  /** @param {string} text */
  setCounter(text) {
    if (this.counter.textContent === text) return;
    this.counter.textContent = text;
    this.pill.hidden = !text;
  }

  hideHud() {
    remove(this.hud);
    this.hud = null;
    this.places = null;
  }

  // ---------- choices ----------

  /**
   * Shows the answers a child can choose from.
   * @param {Array<string | HTMLCanvasElement>} items
   * @param {(index: number, button: HTMLElement) => void} onChoose
   */
  showChoices(items, onChoose) {
    const had = !!this.choices;
    // one long answer makes the whole row smaller, so all look the same
    const long = items.some(item => typeof item === 'string' && item.length > 5);
    remove(this.choices);
    this.choices = el('div', 'choices', items.map((item, i) => {
      const b = el('button', 'choice' + (long ? ' choice--long' : ''), typeof item === 'string' ? item : [item]);
      b.type = 'button';
      b.addEventListener('click', () => onChoose(i, b));
      return b;
    }));
    const places = this.places;
    this.root.insertBefore(this.choices, this.root.firstChild);
    // a new question in the same row: the row stands where it stood
    this.places = had ? places : null;
  }

  /** A wrong answer shakes and pales for a moment; it is never a punishment. @param {HTMLElement} button */
  markWrong(button) {
    button.classList.remove('wrong');
    void button.offsetWidth;   // restarts the shaking
    button.classList.add('wrong');
    setTimeout(() => button.classList.remove('wrong'), 900);
  }

  /** While something moves the answers cannot be pressed. @param {boolean} wait */
  holdChoices(wait) {
    if (this.choices) this.choices.classList.toggle('wait', wait);
  }

  hideChoices() {
    remove(this.choices);
    this.choices = null;
    this.places = null;
  }

  // ---------- the note with a riddle or a request ----------

  /** @param {string} text */
  showNote(text) {
    if (!this.note) this.note = this.add(el('div', 'note', [el('p')]));
    const p = this.note.querySelector('p');
    p.textContent = text;
    // comes in again with every new text
    p.style.animation = 'none';
    void p.offsetWidth;
    p.style.animation = '';
  }

  hideNote() {
    remove(this.note);
    this.note = null;
  }

  // ---------- cards ----------

  /**
   * @private
   * @param {string} className
   * @param {Node[]} content
   */
  card(className, content) {
    const veil = this.add(el('div', 'veil', [el('div', 'card ' + className, [el('div', 'card__in', content)])]));
    this.cards.push(veil);
    return veil;
  }

  /** @private */
  close(veil) {
    remove(veil);
    this.cards = this.cards.filter(c => c !== veil);
  }

  /**
   * Bubu says something; the promise ends when the child goes on.
   * @param {{title: string, text: string[], button: string, face?: string}} o
   * @returns {Promise<void>}
   */
  say(o) {
    return new Promise(resolve => {
      const button = textButton(o.button, () => {
        this.audio.effect('click');
        this.close(veil);
        resolve();
      });
      const veil = this.card('card--side', [
        el('span', 'card__bubu' + (o.face ? ' card__bubu--' + o.face : '')),
        el('h2', '', o.title), ...o.text.map(t => el('p', '', t)), button]);
      button.focus();
    });
  }

  /**
   * The end of a mission: stars, the charm, one thing to know.
   * @param {import('../game/story.js').Step} step
   * @param {number} stars
   * @returns {Promise<void>}
   */
  result(step, stars) {
    return new Promise(resolve => {
      const button = textButton('Mai departe', () => {
        this.audio.effect('click');
        this.close(veil);
        resolve();
      });
      const small = window.innerHeight < 520;
      const veil = this.card('', [
        starRow(stars),
        el('div', 'won', [
          charmPicture(step.charm, small ? 88 : 112, { bow: true }),
          el('div', '', [
            el('p', '', [el('strong', '', step.charmName), ' e în album!']),
            el('p', '', [el('strong', '', 'Știai că? '), step.fact]),
          ]),
        ]),
        button]);
      this.audio.effect('win');
      button.focus();
    });
  }

  /** The album with all the charms. @param {Record<string, boolean>} won @returns {Promise<void>} */
  album(won) {
    return new Promise(resolve => {
      const small = window.innerHeight < 520;
      const size = small ? 62 : window.innerWidth < 640 ? 68 : 118;
      const items = CHARMS.map(([id, name]) => {
        const has = !!won[id];
        return el('div', 'album__item' + (has ? '' : ' album__item--off'), [charmPicture(id, size, { won: has, bow: has && !small }), has ? name : '?']);
      });
      const count = CHARMS.filter(([id]) => won[id]).length;
      const button = textButton('Închide', () => {
        this.audio.effect('click');
        this.close(veil);
        resolve();
      });
      const veil = this.card('album', [
        el('h2', '', 'Albumul de mărțișoare'),
        el('p', '', count ? `Ai adunat ${count} din ${CHARMS.length}.` : 'Fiecare misiune aduce un mărțișor.'),
        el('div', 'album__grid', items), button]);
    });
  }

  /**
   * The end of a chapter.
   * @param {{title: string, stars: number, of: number, charms: string[], text: string, next: string}} o
   * @returns {Promise<boolean>}  true: on to what comes next, false: back to the title
   */
  ending(o) {
    return new Promise(resolve => {
      const end = answer => () => {
        this.audio.effect('click');
        this.close(veil);
        resolve(answer);
      };
      const small = window.innerHeight < 520;
      const row = el('div', 'album__grid', o.charms.map(id => {
        const item = el('div', 'album__item', [charmPicture(id, small ? 70 : window.innerWidth < 640 ? 74 : 96, { bow: true })]);
        item.style.width = 'auto';
        item.style.margin = '0 1.5%';
        return item;
      }));
      const veil = this.card('', [
        el('h2', '', o.title), row,
        el('p', '', [el('strong', '', `${o.stars} din ${o.of} stele. `), o.text]),
        el('div', 'steps', [textButton(o.next, end(true)), textButton('La început', end(false), 'btn--light')])]);
    });
  }

  /**
   * A list to choose from, in groups.
   * @param {string} title
   * @param {Array<{text: string, open: boolean, group: string}>} items
   * @returns {Promise<number>}  the place in the list, -1 when it was closed
   */
  list(title, items) {
    return new Promise(resolve => {
      const end = answer => () => {
        this.audio.effect('click');
        this.close(veil);
        resolve(answer);
      };
      const content = [el('h2', '', title)];
      let group = null;
      let row = null;
      items.forEach((item, i) => {
        if (item.group !== group || !row) {
          group = item.group;
          if (group) content.push(el('h3', '', group));
          content.push(row = el('div', 'steps'));
        }
        const b = textButton(item.text, end(i));
        b.disabled = !item.open;
        row.appendChild(b);
      });
      content.push(textButton('Închide', end(-1), 'btn--light'));
      const veil = this.card('card--list', content);
    });
  }

  // ---------- the title ----------

  /**
   * @param {{canContinue: boolean, onStart: () => void, onContinue: () => void, onAlbum: () => void, onChapters: (() => void) | null, onAtelier: (() => void) | null}} o
   */
  showTitle(o) {
    const buttons = [textButton(o.canContinue ? 'Continuă' : 'Începe', o.canContinue ? o.onContinue : o.onStart)];
    if (o.onChapters) buttons.push(textButton('Capitolele', o.onChapters, 'btn--light'));
    else if (o.canContinue) buttons.push(textButton('De la început', o.onStart, 'btn--light'));
    buttons.push(textButton('Albumul', o.onAlbum, 'btn--light'));
    if (o.onAtelier) buttons.push(textButton('Atelierul', o.onAtelier, 'btn--light'));
    const h1 = el('h1', '', ['Mărțișorul', el('small', '', 'lui Bubu')]);
    const corner = el('div', 'corner', [this.soundButton()]);
    this.titleView = this.add(el('div', 'title', [
      h1, el('div', 'title__buttons', buttons),
      el('p', 'title__foot', '© 2026 Lumea lui Bubu · prof. ing. Robert Ștefan'), corner]));
  }

  hideTitle() {
    remove(this.titleView);
    this.titleView = null;
  }

  /** Clears the page before the next scene. */
  clear() {
    this.hideHud();
    this.hideChoices();
    this.hideNote();
    this.hideTitle();
    this.cards.slice().forEach(c => this.close(c));
  }
}
