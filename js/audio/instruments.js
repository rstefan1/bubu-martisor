/**
 * @file The instruments of the game, made in code: a music box, a shepherd's pipe, a soft bass,
 * and breaths of noise (snow, wind). The music box is the one of
 * "Bubu în tren": a steel tine with a few high partials that fade first.
 */

/** Semitones of the note names. */
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frequency of a note name like "C5" or "F#4". @param {string} name */
export function freqOf(name) {
  const sharp = name[1] === '#' ? 1 : 0;
  const midi = (Number(name[name.length - 1]) + 1) * 12 + STEPS[name[0]] + sharp;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** The partials of a tine: [ratio to the note, amount, share of the ring]. */
const TINE = [[1, 1, 1], [2, 0.16, 0.42], [3, 0.05, 0.24], [5.43, 0.08, 0.11]];

/**
 * One note of the music box.
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out
 * @param {number} f
 * @param {number} t
 * @param {number} length  seconds
 * @param {number} level
 */
export function musicBox(ctx, out, f, t, length, level) {
  const ring = Math.max(0.7, Math.min(2.4, length * 2.4));
  for (const [ratio, amount, share] of TINE) {
    if (f * ratio > ctx.sampleRate * 0.45) continue;
    const osc = ctx.createOscillator();
    osc.frequency.value = f * ratio;
    const g = ctx.createGain();
    const a = amount * level;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(a, t + 0.003);
    if (ratio === 1) g.gain.exponentialRampToValueAtTime(a * 0.55, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, ring * share));
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + ring * share + 0.1);
  }
}

/**
 * A note of a shepherd's pipe: a soft, round tone that starts with a little
 * breath and begins to tremble when it is held.
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out
 * @param {number} f
 * @param {number} t
 * @param {number} length  seconds
 * @param {number} level
 */
export function pipe(ctx, out, f, t, length, level) {
  const end = t + Math.max(0.16, length * 0.94);
  const tremble = ctx.createOscillator();
  const depth = ctx.createGain();
  tremble.frequency.value = 5.2;
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(length > 0.45 ? f * 0.006 : 0, t + 0.4);
  tremble.connect(depth);
  tremble.start(t);
  tremble.stop(end + 0.1);
  for (const [ratio, amount] of [[1, 1], [2, 0.22], [3, 0.07]]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = f * ratio;
    depth.connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level * amount, t + 0.045);
    g.gain.setValueAtTime(level * amount, Math.max(t + 0.05, end - 0.07));
    g.gain.linearRampToValueAtTime(0.0001, end + 0.05);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(end + 0.08);
  }
  breath(ctx, out, t, 0.09, f * 2, f * 2.4, level * 0.5, 2);
}

/** A soft plucked bass note. */
export function softBass(ctx, out, f, t, length, level) {
  for (const [ratio, amount, share] of [[1, 1, 1], [2, 0.35, 0.5]]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = f * ratio;
    const g = ctx.createGain();
    const ring = Math.min(2.2, Math.max(0.6, length)) * share;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level * amount, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + ring + 0.05);
  }
}

/**
 * A tone that glides, for pops, chirps and "oh!".
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out
 * @param {number} t
 * @param {ReadonlyArray<[number, number]>} path  [seconds, frequency]
 * @param {number} level
 * @param {OscillatorType} [type]
 */
export function glide(ctx, out, t, path, level, type = 'sine') {
  const osc = ctx.createOscillator();
  osc.type = type;
  const g = ctx.createGain();
  const end = t + path[path.length - 1][0];
  osc.frequency.setValueAtTime(path[0][1], t);
  for (const [at, f] of path) osc.frequency.linearRampToValueAtTime(f, t + at + 0.001);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + Math.min(0.015, (end - t) * 0.3));
  g.gain.linearRampToValueAtTime(0.0001, end);
  osc.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(end + 0.03);
}

/** @type {WeakMap<BaseAudioContext, AudioBuffer>} */
const noises = new WeakMap();

/**
 * A breath of filtered noise, for snow, wind and cloth.
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out
 * @param {number} t
 * @param {number} length
 * @param {number} from   frequency at the start
 * @param {number} to     and at the end
 * @param {number} level
 * @param {number} [q=1]
 */
export function breath(ctx, out, t, length, from, to, level, q = 1) {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = q;
  band.frequency.setValueAtTime(from, t);
  band.frequency.linearRampToValueAtTime(to, t + length);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + length * 0.3);
  g.gain.linearRampToValueAtTime(0.0001, t + length);
  src.connect(band);
  band.connect(g);
  g.connect(out);
  src.start(t, Math.random());
  src.stop(t + length + 0.02);
}
