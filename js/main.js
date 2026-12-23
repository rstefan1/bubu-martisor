/**
 * @file The start of the game: builds what all the scenes share, runs the
 * loop and leads the child through the steps of the story.
 *
 * Addresses for testing (nothing is saved then):
 *   ?test          a list of all the steps to choose from
 *   ?from=<step>   starts at a step (its id in story.js), at a chapter (1, 2, 3) or in the workshop (atelier)
 *   ?perf          shows frames a second and the time spent on one
 */

import { PointerInput } from './core/input.js';
import { GameLoop } from './core/loop.js';
import { Stage } from './core/stage.js';
import { loadBubu } from './art/bubu.js';
import { Particles } from './art/particles.js';
import { AudioEngine } from './audio/audio.js';
import { CORD_WALTZ, FOREST_SONG, OVER_THE_HILLS } from './audio/songs.js';
import { freeze, read, write } from './game/save.js';
import { CHAPTERS, CHARMS, LINES, STEPS, chapterOf, stepsOf } from './game/story.js';
import { Braid } from './missions/braid.js';
import { Dochia } from './missions/dochia.js';
import { Fair } from './missions/fair.js';
import { Forest } from './missions/forest.js';
import { Snowdrops } from './missions/snowdrops.js';
import { Storks } from './missions/storks.js';
import { Stream } from './missions/stream.js';
import { Tree } from './missions/tree.js';
import { Flight } from './scenes/flight.js';
import { TitleScene } from './scenes/title.js';
import { openAtelier } from './ui/atelier.js';
import { el } from './ui/dom.js';
import { Ui } from './ui/ui.js';

const MISSIONS = { braid: Braid, snowdrops: Snowdrops, dochia: Dochia, forest: Forest, stream: Stream, storks: Storks, fair: Fair, tree: Tree };

const query = new URLSearchParams(location.search);
/** A test address: everything is open and nothing is saved. */
const testing = query.has('test') || query.has('from');
const curtain = document.getElementById('curtain');
const thread = curtain.querySelector('i');

const stage = new Stage(/** @type {HTMLCanvasElement} */ (document.getElementById('stage')));
// a device found slow stays so for a month, then it gets another chance
let device = read('speed', null);
if (device && Date.now() - device.day >= 30 * 864e5) device = null;
if (device) {
  stage.light = device.light;
  stage.wanted = device.density;
  stage.settleDensity();
}
const input = new PointerInput(stage);
const audio = new AudioEngine();
const ui = new Ui(document.getElementById('ui'), stage, audio);
const particles = new Particles(Math.min(1.5, stage.pixelRatio));
const game = { stage, input, audio, ui, particles };

/** @type {import('./scenes/scene.js').Scene | null} */
let scene = null;
/** The scene is being painted or changed: nothing moves and nothing is drawn. */
let loading = true;
/** Rises with every new scene, so a chain of steps that was left stops. */
let turn = 0;
/** What the child has: the step reached, stars and beads by step, charms. */
let progress = Object.assign({ step: 0, stars: {}, beads: {}, charms: {} }, read('progress', {}));

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

/**
 * Runs the paintings of a scene, a few each frame, so the page never freezes.
 * @param {Array<() => void>} jobs
 */
async function paint(jobs) {
  for (let i = 0; i < jobs.length;) {
    const start = performance.now();
    while (i < jobs.length && performance.now() - start < 24) jobs[i++]();
    thread.style.transform = `translateX(${i / jobs.length * 100 - 100}%)`;
    await nextFrame();
  }
}

/**
 * Closes the curtain, builds a scene behind it, opens it again.
 * @param {() => import('./scenes/scene.js').Scene} build
 */
async function change(build) {
  thread.style.transform = 'translateX(-100%)';
  curtain.classList.remove('open');
  await wait(scene ? 450 : 0);
  loading = true;
  if (scene) scene.dispose();
  particles.clear();
  ui.clear();
  stage.settleDensity();
  // the month counts from the day the device was found slow, not from the last game
  if (stage.light && !(device && device.light && device.density === stage.maxDpr)) {
    device = { light: stage.light, density: stage.maxDpr, day: Date.now() };
    write('speed', device);
  }
  scene = build();
  await paint(scene.jobs());
  loading = still = false;
  await nextFrame();
  curtain.classList.add('open');
}

/** Has every charm of the chapters before this one been won? @param {number} n */
const reached = n => STEPS.every((s, i) => !s.charm || chapterOf(i) >= n || progress.charms[s.charm]);

/** The child chooses a chapter to play; the ones not reached yet are locked. */
async function chapters() {
  const i = await ui.list('Capitolele', CHAPTERS.map((c, n) => ({ text: `${n + 1}. ${c.name}`, open: reached(n), group: '' })));
  if (i >= 0) begin(CHAPTERS[i].from);
}

/** The workshop, where the child makes a mărțișor of their own. */
const atelier = () => openAtelier(ui, testing ? CHARMS.map(c => c[0]) : CHARMS.map(c => c[0]).filter(id => progress.charms[id]));

/** For testing: every step, one press away. */
async function testList() {
  const items = STEPS.map((s, i) => ({ text: `${s.id}: ${s.title}`, open: true, group: `Capitolul ${chapterOf(i) + 1}` }));
  const i = await ui.list('Alege de unde începi', items.concat({ text: 'Atelierul', open: true, group: 'Surpriza' }));
  if (i === STEPS.length) atelier();
  else if (i >= 0) begin(i);
}

async function title() {
  const mine = ++turn;
  await change(() => {
    ui.showTitle({
      canContinue: progress.step > 0 && progress.step < STEPS.length,
      onStart: () => begin(0),
      onContinue: () => begin(progress.step),
      onAlbum: () => ui.album(progress.charms),
      onChapters: query.has('test') ? testList : reached(1) ? chapters : null,
      onAtelier: testing || Object.keys(progress.charms).length ? atelier : null,
    });
    return new TitleScene(game, { spring: false });
  });
  if (mine === turn) audio.play(CORD_WALTZ, 0.5);
}

/** Leads the child through the story from a step on. @param {number} from */
async function begin(from) {
  const mine = ++turn;
  audio.effect('click');
  for (let i = from; i < STEPS.length; i++) {
    const step = STEPS[i];
    progress.step = i;
    write('progress', progress);
    if (step.kind === 'ending') {
      if (!await ending(i, mine)) return;
      continue;
    }
    const briefing = () => ui.say({ title: step.title, text: step.text, button: 'Am înțeles!' });
    await change(() => {
      const flight = step.kind === 'flight';
      ui.showHud({ onHome: title, onHelp: briefing, way: flight, counter: flight ? 'bead' : null });
      return flight ? new Flight(game, step) : new MISSIONS[step.id](game, step);
    });
    if (mine !== turn) return;
    audio.play(step.kind === 'flight' ? OVER_THE_HILLS : chapterOf(i) ? FOREST_SONG : CORD_WALTZ, step.kind === 'flight' ? 0.6 : 0.2, step.kind !== 'flight');
    if (step.id === 'braid') await ui.say({ title: LINES.hello[0], text: [LINES.hello[1]], button: 'Da!', face: 'happy' });
    if (step.id === 'flight-1') await ui.say({ title: LINES.stolen[0], text: [LINES.stolen[1]], button: 'Hai!', face: 'wow' });
    await briefing();
    if (mine !== turn) return;
    scene.start();
    const result = await scene.finished;
    if (mine !== turn) return;
    if (step.kind === 'mission') {
      progress.stars[step.id] = Math.max(progress.stars[step.id] || 0, result.stars);
      progress.charms[step.charm] = true;
      progress.step = i + 1;
      write('progress', progress);
      ui.hideHud();
      await ui.result(step, result.stars);
      if (mine !== turn) return;
    } else {
      progress.beads[step.id] = Math.max(progress.beads[step.id] || 0, result.beads);
    }
  }
}

/**
 * The end of a chapter.
 * @param {number} i     the step
 * @param {number} mine
 * @returns {Promise<boolean>}  whether the story goes on now
 */
async function ending(i, mine) {
  const chapter = chapterOf(i);
  const last = i === STEPS.length - 1;
  await change(() => new TitleScene(game, { spring: true }));
  if (mine !== turn) return false;
  // from here on "Continuă" leads to the next chapter
  progress.step = last ? 0 : i + 1;
  write('progress', progress);
  audio.play(CORD_WALTZ, 0.5);
  await wait(1900);
  if (mine !== turn) return false;
  const won = stepsOf(chapter).filter(s => s.charm);
  const stars = won.reduce((sum, s) => sum + (progress.stars[s.id] || 0), 0);
  audio.effect('win');
  const go = await ui.ending({ title: STEPS[i].title, text: STEPS[i].says, stars, of: won.length * 3, charms: won.map(s => s.charm), next: last ? 'Fă un mărțișor' : 'Mai departe' });
  if (mine !== turn) return false;
  if (go && !last) return true;
  if (go) await atelier();
  title();
  return false;
}

// ---------- the loop ----------

const perf = query.has('perf') ? ui.root.appendChild(el('div', 'perf')) : null;
let frames = 0;
let work = 0;
/** The scene has been drawn since a card was opened. */
let still = false;
let since = performance.now();

const loop = new GameLoop(dt => {
  if (loading || !scene || ui.busy) return;
  scene.tick(dt);
}, () => {
  // while a card is read nothing moves: the picture already there is kept
  if (loading || !scene || (still && ui.busy)) return;
  still = ui.busy;
  stage.applyTransform(stage.ctx);
  scene.draw(stage.ctx);
  stage.fillBars(stage.ctx, '#fff4ec');
}, (ms, interval) => {
  if (loading) return;
  stage.reportWork(ms, interval);
  // on a slow device there are fewer particles too
  particles.share = stage.light ? 0.5 : 1;
  if (!perf) return;
  frames++;
  work += ms;
  const now = performance.now();
  if (now - since < 1000) return;
  perf.textContent = `${Math.round(frames * 1000 / (now - since))} fps · ${(work / frames).toFixed(1)} ms · ×${stage.dpr}${stage.light ? ' light' : ''}`;
  frames = work = 0;
  since = now;
});

for (const type of ['down', 'move', 'up']) {
  input.on(type, p => {
    if (!loading && scene && !ui.busy) scene[type](p);
  });
}

// a new shape of the screen: places are found again, pictures painted again if they must be
let shape = '';
stage.on('resize', async () => {
  const now = window.innerWidth + 'x' + window.innerHeight;
  if (now === shape || loading || !scene) return;
  shape = now;
  loading = true;
  scene.layout();
  await paint(scene.jobs());
  loading = still = false;
});

/** Keeps the screen on while playing, where the browser can. */
function stayAwake() {
  if (!navigator.wakeLock || document.hidden) return;
  navigator.wakeLock.request('screen').catch(() => undefined);
}
document.addEventListener('visibilitychange', stayAwake);
window.addEventListener('pointerdown', stayAwake, { once: true });

async function boot() {
  const fonts = document.fonts ? Promise.race([Promise.all(['800 40px "Baloo 2"', '500 20px "Baloo 2"'].map(f => document.fonts.load(f, 'aăș'))), wait(2500)]) : wait(0);
  await Promise.all([loadBubu(), fonts.then ? fonts.then(() => 0, () => 0) : 0]);
  loop.start();
  if (testing) freeze();
  const wanted = query.get('from');
  const chapter = CHAPTERS[Number(wanted) - 1];
  const from = chapter ? chapter.from : STEPS.findIndex(s => s.id === wanted);
  if (from >= 0) {
    begin(from);
    return;
  }
  await title();
  if (query.has('test')) testList();
  else if (wanted === 'atelier') atelier();
}

if (query.has('debug')) window.martisor = { game, scene: () => scene, progress };
boot();
