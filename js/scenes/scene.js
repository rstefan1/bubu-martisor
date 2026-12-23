/**
 * @file What every scene (a flight, a mission, the title) has in common.
 */

/**
 * @typedef {object} Game  what the scenes share
 * @property {import('../core/stage.js').Stage} stage
 * @property {import('../core/input.js').PointerInput} input
 * @property {import('../audio/audio.js').AudioEngine} audio
 * @property {import('../ui/ui.js').Ui} ui
 * @property {import('../art/particles.js').Particles} particles
 */

export class Scene {
  /**
   * @param {Game} game
   * @param {import('../game/story.js').Step} [step]
   */
  constructor(game, step) {
    this.game = game;
    this.step = step;
    this.time = 0;
    /** @private {Array<{at: number, run: () => void}>} */
    this.timers = [];
    /** Set once the scene is over; taps are ignored from then on. */
    this.done = false;
    this.finished = new Promise(resolve => {
      /** Ends the scene. @type {(result?: {stars?: number, beads?: number}) => void} */
      this.finish = resolve;
    });
  }

  /** The expensive paintings, as small jobs (also asked for again after a change of the screen). @returns {Array<() => void>} */
  jobs() {
    return [];
  }

  /** The screen changed its shape. */
  layout() {}

  /** The scene is on the screen and the briefing has been read. */
  start() {}

  /**
   * Runs something later, in game time: it waits while a card is read, and
   * dies with the scene.
   * @param {number} seconds
   * @param {() => void} run
   */
  later(seconds, run) {
    this.timers.push({ at: this.time + seconds, run });
  }

  /** @param {number} dt */
  tick(dt) {
    this.time += dt;
    for (let i = 0; i < this.timers.length; i++) {
      if (this.timers[i].at > this.time) continue;
      const { run } = this.timers.splice(i--, 1)[0];
      run();
    }
    this.update(dt);
  }

  /** @param {number} dt */
  update(dt) {}

  /** @param {CanvasRenderingContext2D} c */
  draw(c) {}

  /** @param {{x: number, y: number}} p */
  down(p) {}

  move(p) {}

  up(p) {}

  dispose() {}
}

/** Stars for the number of mistakes: 3, 2, and never less than 1. */
export const starsFor = (mistakes, good, fair) => (mistakes <= good ? 3 : mistakes <= fair ? 2 : 1);
