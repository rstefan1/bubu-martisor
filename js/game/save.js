/**
 * @file What is remembered on this device (progress, charms, the sound
 * switch). Nothing ever leaves the browser. When the browser refuses to
 * keep data (a private window), the game works the same and just forgets.
 */

const PREFIX = 'martisor/v1/';

/** Set by the test addresses (?from=…): then nothing is written. */
let frozen = false;

export const freeze = () => {
  frozen = true;
};

/**
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function read(key, fallback) {
  try {
    const text = localStorage.getItem(PREFIX + key);
    return text === null ? fallback : JSON.parse(text);
  } catch (e) {
    return fallback;
  }
}

/** @param {string} key @param {unknown} value */
export function write(key, value) {
  if (frozen) return;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    // no room or not allowed: the game goes on without saving
  }
}
