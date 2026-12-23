/**
 * @file The sound of the game.
 *
 * Every sound and every melody is made in code for this game: no recordings
 * and no borrowed music. There is nothing to download or to keep in
 * memory. Browsers allow sound only after the child has touched the page;
 * until then every call here simply does nothing.
 *
 *   effects ───────────────┬→ out (the mute switch) → limiter → speakers
 *   song → its bus → duck ─┘
 *
 * Only one thing leads at a time. The notes of the effects always belong to
 * the chord the music is on, and the music steps back while they ring. In a
 * flight the song leaves its tune out: there the beads play it.
 */

import { read, write } from '../game/save.js';
import { breath, freqOf, glide, musicBox, pipe, softBass } from './instruments.js';

const VOLUME = 0.8;
/** Seconds of music written ahead of time, and how often it is topped up. */
const AHEAD = 0.9;
const EVERY = 300;

/** The notes of the beads caught in a row climb up the chord and down again. */
const CLIMB = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1];
/** How far the music steps back for an effect with notes: [share left, seconds]. */
const DUCK = { bead: [0.3, 0.7], pop: [0.3, 0.8], gold: [0.25, 0.9], twist: [0.2, 1.2], win: [0.08, 2.1] };

const third = minor => 2 ** ((minor ? 3 : 4) / 12);
const FIFTH = 2 ** (7 / 12);

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = read('muted', false);
    this.song = null;
    this.songLevel = 0;
    /** Does the song play its tune, or only the accompaniment? */
    this.lead = true;
    /** @private the last bars written: when each begins and its chord */
    this.bars = [];
    this.lastNotes = -9;
    /** When each effect last played, so a crowd of them never piles up. */
    this.lastPlayed = {};
    const unlock = () => this.unlock();
    for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(type, unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else if (!this.muted) this.ctx.resume();
    });
    setInterval(() => this.writeMusic(), EVERY);
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running' && !this.muted;
  }

  /** @private */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      this.ctx = ctx;
      this.out = ctx.createGain();
      this.out.gain.value = this.muted ? 0 : VOLUME;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      this.out.connect(limiter);
      limiter.connect(ctx.destination);
      this.duck = ctx.createGain();
      this.duck.connect(this.out);
      this.newBus();
    }
    if (this.ctx.state !== 'running' && !this.muted && !document.hidden) this.ctx.resume();
  }

  /** @private Each song has a bus of its own, so the one before can fade while the next begins. */
  newBus() {
    const { ctx } = this;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.songLevel;
    this.musicBus.connect(this.duck);
  }

  /** @param {boolean} muted */
  setMuted(muted) {
    this.muted = muted;
    write('muted', muted);
    this.unlock();
    if (!this.ctx) return;
    this.out.gain.setTargetAtTime(muted ? 0 : VOLUME, this.ctx.currentTime, 0.05);
    if (muted) setTimeout(() => this.muted && this.ctx.suspend(), 300);
    else this.ctx.resume();
  }

  /**
   * Changes the music (null: silence). The same song just goes on.
   * @param {typeof import('./songs.js').CORD_WALTZ | null} song
   * @param {number} [level]
   * @param {boolean} [lead]  false: only the accompaniment, the beads play the tune
   */
  play(song, level = 0.5, lead = true) {
    this.songLevel = song ? level : 0;
    this.lead = lead;
    if (song === this.song) {
      if (this.ctx) this.musicBus.gain.setTargetAtTime(this.songLevel, this.ctx.currentTime, 0.5);
      return;
    }
    if (this.ctx) this.newBus();
    this.song = song;
    this.at = null;
    this.bars.length = 0;
  }

  /** @private Writes the next second of the song. */
  writeMusic() {
    if (!this.ready || !this.song) return;
    const { ctx, song } = this;
    const beat = 60 / song.tempo;
    if (!this.at || this.at.tune < ctx.currentTime - 1) this.at = { tune: ctx.currentTime + 0.3, bass: ctx.currentTime + 0.3, i: 0, bar: 0, turn: 0 };
    const { at } = this;
    while (at.tune < ctx.currentTime + AHEAD) {
      const [name, beats] = song.tune[at.i];
      // a hair early or late, a little louder or softer, like a hand turning the crank
      const t = at.tune + Math.random() * 0.014;
      const feel = 0.86 + Math.random() * 0.2;
      // the shepherd's pipe and the music box take turns with the melody
      if (name && this.lead && at.turn & 1) pipe(ctx, this.musicBus, freqOf(name), t, beats * beat, 0.13 * feel);
      else if (name && this.lead) musicBox(ctx, this.musicBus, freqOf(name), t, beats * beat, 0.2 * feel);
      at.tune += beats * beat;
      if (++at.i === song.tune.length) {
        at.i = 0;
        at.turn++;
      }
    }
    while (at.bass < ctx.currentTime + AHEAD) {
      const [root, minor] = song.bass[at.bar];
      const f = freqOf(root);
      softBass(ctx, this.musicBus, f, at.bass, song.beats * beat, 0.16);
      this.bars.push({ t: at.bass, f, minor: !!minor });
      if (this.bars.length > 4) this.bars.shift();
      // the chord, broken, one soft note a beat; lower where the beads need the room above
      const octave = this.lead ? 2 : 1;
      for (let i = 1; i < song.beats; i++) {
        const ratio = octave * (i % 2 ? FIFTH : third(minor));
        musicBox(ctx, this.musicBus, f * ratio, at.bass + i * beat + Math.random() * 0.012, beat, 0.045);
      }
      at.bass += song.beats * beat;
      at.bar = (at.bar + 1) % song.bass.length;
    }
  }

  /**
   * @private The chord at a moment, as its notes from the lowest up: root,
   * third, fifth, and the same an octave higher.
   * @param {number} t
   * @returns {(i: number) => number}  the frequency of note i (0…8)
   */
  chordAt(t) {
    let bar = { f: 261.63, minor: false };   // no music yet: C major
    for (const b of this.bars) if (b.t <= t + 0.01) bar = b;
    let root = bar.f;
    while (root < 390) root *= 2;
    while (root >= 780) root /= 2;
    const chord = [1, third(bar.minor), FIFTH];
    return i => root * chord[i % 3] * 2 ** Math.floor(i / 3);
  }

  /** @private The next moment on the grid of the music, at most an eighth of a second away. */
  onTheBeat(now) {
    const bar = this.bars[0];
    if (!bar || !this.song) return now;
    const grid = 15 / this.song.tempo;
    return bar.t + Math.ceil((now - bar.t) / grid) * grid;
  }

  /** @private The music steps back for a moment. */
  stepBack(now, share, seconds) {
    const { gain } = this.duck;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(share, now, 0.03);
    gain.setTargetAtTime(1, now + seconds, 0.35);
  }

  /**
   * Plays an effect.
   * @param {keyof typeof EFFECTS} name
   * @param {number} [value]  the step on the scale, for the effects that have one
   */
  effect(name, value = 0) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - (this.lastPlayed[name] || -1) < 0.045) return;
    // the birds keep quiet while something is being played
    if (name === 'chirp' && now - this.lastNotes < 2.5) return;
    this.lastPlayed[name] = now;
    let t = now + 0.005;
    if (DUCK[name]) {
      this.lastNotes = now;
      if (!this.lead) t = this.onTheBeat(t);
      // without its tune the music may go on under the beads
      if (this.lead || name === 'win') this.stepBack(now, DUCK[name][0], DUCK[name][1]);
    }
    EFFECTS[name](this.ctx, this.out, t, value, this.chordAt(t));
  }
}

const EFFECTS = {
  bead: (ctx, out, t, step, chord) => musicBox(ctx, out, chord(CLIMB[step % CLIMB.length]), t, 0.35, 0.2),
  gold: (ctx, out, t, step, chord) => [3, 4, 6].forEach((n, i) => musicBox(ctx, out, chord(n), t + i * 0.08, 0.4, 0.16)),
  click: (ctx, out, t) => glide(ctx, out, t, [[0, 620], [0.05, 880]], 0.16),
  pop: (ctx, out, t, step, chord) => {
    glide(ctx, out, t, [[0, 380], [0.09, 900]], 0.14);
    musicBox(ctx, out, chord(CLIMB[step % CLIMB.length]), t + 0.05, 0.45, 0.24);
  },
  oops: (ctx, out, t) => glide(ctx, out, t, [[0, 520], [0.12, 470], [0.32, 350]], 0.2, 'triangle'),
  snow: (ctx, out, t) => breath(ctx, out, t, 0.16, 2600 + Math.random() * 900, 1900, 0.16, 0.8),
  whoosh: (ctx, out, t) => breath(ctx, out, t, 0.6, 500, 2200, 0.34, 1.2),
  wind: (ctx, out, t) => {
    breath(ctx, out, t, 3, 420, 980, 0.5, 3);
    breath(ctx, out, t + 0.7, 2.4, 900, 1500, 0.24, 5);
  },
  brr: (ctx, out, t) => {
    for (let i = 0; i < 6; i++) glide(ctx, out, t + i * 0.055, [[0, 330], [0.045, 270]], 0.16, 'triangle');
  },
  chirp: (ctx, out, t) => {
    const f = 2700 + Math.random() * 900;
    for (let i = 0; i < 2 + Math.random() * 3; i++) glide(ctx, out, t + i * 0.13, [[0, f], [0.03, f * 1.25], [0.08, f * 0.92]], 0.045);
  },
  twist: (ctx, out, t, step, chord) => [0, 1, 2, 3, 4].forEach((n, i) => musicBox(ctx, out, chord(n), t + i * 0.09, 0.45, 0.18)),
  win: (ctx, out, t, step, chord) => {
    [0, 1, 2, 3, 2, 3, 4].forEach((n, i) => musicBox(ctx, out, chord(n), t + i * 0.12, 0.7, 0.24));
    softBass(ctx, out, chord(0) / 4, t, 1.4, 0.2);
  },
};
