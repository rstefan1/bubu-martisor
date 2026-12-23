/**
 * @file The sound of the game.
 *
 * Every sound and every melody is made in code for this game: no recordings
 * and no borrowed music. There is nothing to download or to keep in
 * memory. Browsers allow sound only after the child has touched the page;
 * until then every call here simply does nothing.
 *
 *   effects ─────────┬→ out (the mute switch) → limiter → speakers
 *   music → its bus ─┘
 */

import { read, write } from '../game/save.js';
import { breath, freqOf, glide, musicBox, pipe, softBass } from './instruments.js';

const VOLUME = 0.8;
/** Seconds of music written ahead of time, and how often it is topped up. */
const AHEAD = 0.9;
const EVERY = 300;

/** The notes of the beads caught in a row: each is a step higher on a gentle scale. */
const LADDER = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = read('muted', false);
    this.song = null;
    this.songLevel = 0;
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
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.songLevel;
      this.musicBus.connect(this.out);
    }
    if (this.ctx.state !== 'running' && !this.muted && !document.hidden) this.ctx.resume();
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
   */
  play(song, level = 0.5) {
    this.songLevel = song ? level : 0;
    if (this.ctx) this.musicBus.gain.setTargetAtTime(this.songLevel, this.ctx.currentTime, 0.5);
    if (song === this.song) return;
    this.song = song;
    this.at = null;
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
      if (name && at.turn & 1) pipe(ctx, this.musicBus, freqOf(name), t, beats * beat, 0.13 * feel);
      else if (name) musicBox(ctx, this.musicBus, freqOf(name), t, beats * beat, 0.2 * feel);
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
      // the chord, broken, one soft note a beat
      for (let i = 1; i < song.beats; i++) {
        const ratio = i % 2 ? 3 : minor ? 2.4 : 2.5;
        musicBox(ctx, this.musicBus, f * ratio, at.bass + i * beat + Math.random() * 0.012, beat, 0.045);
      }
      at.bass += song.beats * beat;
      at.bar = (at.bar + 1) % song.bass.length;
    }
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
    this.lastPlayed[name] = now;
    EFFECTS[name](this.ctx, this.out, now + 0.005, value);
  }
}

const note = (ctx, out, name, t, level = 0.26, length = 0.45) => musicBox(ctx, out, freqOf(name), t, length, level);

const EFFECTS = {
  bead: (ctx, out, t, step) => note(ctx, out, LADDER[Math.min(step, LADDER.length - 1)], t, 0.2, 0.3),
  gold: (ctx, out, t) => ['E6', 'G6', 'C7'].forEach((n, i) => note(ctx, out, n, t + i * 0.07, 0.2)),
  click: (ctx, out, t) => glide(ctx, out, t, [[0, 620], [0.05, 880]], 0.16),
  pop: (ctx, out, t, step) => {
    glide(ctx, out, t, [[0, 380], [0.09, 900]], 0.22);
    note(ctx, out, LADDER[step % LADDER.length], t + 0.04, 0.24);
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
  twist: (ctx, out, t) => ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => note(ctx, out, n, t + i * 0.09, 0.2)),
  star: (ctx, out, t, step) => note(ctx, out, ['G5', 'B5', 'D6'][step], t, 0.3, 0.8),
  win: (ctx, out, t) => {
    ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'].forEach((n, i) => note(ctx, out, n, t + i * 0.12, 0.25, 0.7));
    softBass(ctx, out, freqOf('C3'), t, 1.4, 0.2);
  },
};
