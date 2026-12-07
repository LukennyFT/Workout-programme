// @ts-check
import { WEEKS } from './data.js';
import { MAX_LEVEL } from './resolve.js';

/** @typedef {import('./types').ProgramState} ProgramState */
/** @typedef {import('./types').Levels} Levels */
/** @typedef {import('./types').WeekKey} WeekKey */
/** @typedef {import('./types').StorageLike} StorageLike */
/** @typedef {import('./types').ResolvedExercise} ResolvedExercise */

export const STORAGE_KEY = 'ring-program-v1';
/** Bump when exercises are added, removed or reordered, and add a migration below. */
export const STATE_VERSION = 6;
export const DEFAULT_LEVELS = /** @type {Levels} */ ({ df: 1, pu: 2, push: 3, roller: 1 });
const MAX_NOTE = 2000;

/** @returns {ProgramState} */
export function defaultState() {
  return { v: STATE_VERSION, week: 'standard', levels: { ...DEFAULT_LEVELS }, ticks: {}, notes: {} };
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/** @param {unknown} v @param {number} max @param {number} fallback */
function level(v, max, fallback) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= max ? n : fallback;
}

const weekAlt = Object.keys(WEEKS).join('|');
const TICK_KEY = new RegExp(`^(${weekAlt})\\|\\d+\\|\\d+\\|\\d+$`);
const NOTE_KEY = new RegExp(`^(${weekAlt})\\|\\d+\\|\\d+$`);

/**
 * Turn anything read from storage into a valid state. Never throws.
 * Unknown week falls back to standard, bad levels to the defaults, junk ticks and notes are dropped.
 * @param {unknown} raw
 * @returns {ProgramState}
 */
export function validateState(raw) {
  const out = defaultState();
  if (!isObject(raw)) return out;
  if (typeof raw.week === 'string' && Object.prototype.hasOwnProperty.call(WEEKS, raw.week)) {
    out.week = /** @type {WeekKey} */ (raw.week);
  }
  const lv = isObject(raw.levels) ? raw.levels : {};
  out.levels = {
    df: level(lv.df, MAX_LEVEL.df, DEFAULT_LEVELS.df),
    pu: level(lv.pu, MAX_LEVEL.pu, DEFAULT_LEVELS.pu),
    push: level(lv.push, MAX_LEVEL.push, DEFAULT_LEVELS.push),
    // State saved before the roller ladder existed has no roller level: fall back to the default.
    roller: level(lv.roller, MAX_LEVEL.roller, DEFAULT_LEVELS.roller),
  };
  if (isObject(raw.ticks)) {
    for (const [k, v] of Object.entries(raw.ticks)) {
      if (v === true && TICK_KEY.test(k)) out.ticks[k] = true;
    }
  }
  if (isObject(raw.notes)) {
    for (const [k, v] of Object.entries(raw.notes)) {
      if (typeof v === 'string' && v.trim() && NOTE_KEY.test(k)) out.notes[k] = v.slice(0, MAX_NOTE);
    }
  }
  return out;
}

/**
 * Migrations, applied in order. Ticks and notes are stored by position, so whenever exercises are added,
 * removed or reordered in a session, each map re-points old exercise indexes to new ones. An exercise
 * missing from a map no longer exists (or became a different exercise), so its ticks and notes are dropped.
 * Keyed `${week}|${sessionIdx}`; sessions that did not move are left out.
 * @type {{ to: number, moves: Record<string, Record<number, number>> }[]}
 */
const MIGRATIONS = [
  {
    // v2: push-up plus, skull crushers, ab roller and overhead extension added; fallouts and triceps extensions swapped out.
    to: 2,
    moves: {
      'standard|2': { 0: 0, 1: 1, 2: 3, 3: 4, 4: 5, 6: 7, 8: 9 },
      'standard|3': { 0: 0, 1: 1, 2: 2, 3: 4, 4: 5, 5: 6 },
      'lean|2': { 0: 0, 1: 1, 2: 3, 3: 4, 4: 6, 6: 8 },
      'deload|1': { 0: 0, 1: 1, 2: 2, 3: 3, 4: 5, 5: 7 },
    },
  },
  {
    // v3: leg days moved to weights. Only the Bulgarian split squat is the same exercise as before
    // (now with dumbbells); the push work and L-sits kept their place in the list.
    to: 3,
    moves: {
      'standard|1': { 0: 0, 1: 1, 2: 4 },
      'lean|1': { 0: 0, 3: 5, 4: 6 },
      'oncall|1': { 0: 0, 1: 1, 2: 2, 5: 6 },
      'deload|1': { 0: 0, 3: 5, 4: 6, 5: 7, 6: 8 },
    },
  },
  {
    // v4: standard push-and-core day reordered and trimmed; ring flys and the support-hold sets removed.
    to: 4,
    moves: {
      'standard|2': { 0: 0, 4: 1, 1: 2, 7: 3, 8: 4, 2: 5, 9: 6, 6: 7 },
    },
  },
  {
    // v5: pike push-ups moved to the pull-volume day (replacing the overhead extension), side plank replaced
    // hollow rocks there, calf raises paired with leg curls, lean push/pull/core day reordered.
    to: 5,
    moves: {
      'standard|1': { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 7, 7: 8, 8: 6 },
      'standard|2': { 0: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6 },
      'standard|3': { 0: 0, 1: 1, 2: 2, 4: 4, 6: 6 },
      'lean|2': { 0: 0, 4: 1, 1: 2, 3: 3, 6: 4, 7: 5, 2: 6, 8: 7, 5: 8 },
    },
  },
  {
    // v6: hypertrophy pass on the standard week. Ring push-ups and lateral raises added to day 1, leg raises
    // swapped for lateral raises on the push day, L-sits swapped for a leg top-up on the pull-volume day.
    to: 6,
    moves: {
      'standard|0': { 0: 0, 1: 1, 2: 3, 3: 4, 4: 6 },
      'standard|2': { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 6: 5 },
      'standard|3': { 0: 0, 1: 1, 2: 2, 3: 3, 4: 7, 5: 8 },
    },
  },
];

/**
 * @param {string} key position key `${week}|${sessionIdx}|${exerciseIdx}[|${setIdx}]`
 * @param {Record<string, Record<number, number>>} moves
 * @returns {string | null} re-pointed key, or null if that exercise no longer exists
 */
function remapKey(key, moves) {
  const parts = key.split('|');
  const map = moves[`${parts[0]}|${parts[1]}`];
  if (!map) return key;
  const next = map[Number(parts[2])];
  if (next === undefined) return null;
  parts[2] = String(next);
  return parts.join('|');
}

/**
 * Bring stored data up to a program version (the current one by default). Never throws; leaves non-objects alone.
 * @param {unknown} raw
 * @param {number} [target]
 * @returns {unknown}
 */
export function migrateState(raw, target = STATE_VERSION) {
  if (!isObject(raw)) return raw;
  let version = typeof raw.v === 'number' ? raw.v : 1;
  if (version >= target) return raw;
  /** @param {unknown} src @param {Record<string, Record<number, number>>} moves */
  const move = (src, moves) => {
    /** @type {Record<string, unknown>} */
    const out = {};
    if (!isObject(src)) return out;
    for (const [k, v] of Object.entries(src)) {
      const nk = remapKey(k, moves);
      if (nk) out[nk] = v;
    }
    return out;
  };
  let ticks = raw.ticks;
  let notes = raw.notes;
  for (const step of MIGRATIONS) {
    if (step.to <= version || step.to > target) continue;
    ticks = move(ticks, step.moves);
    notes = move(notes, step.moves);
    version = step.to;
  }
  return { ...raw, v: version, ticks, notes };
}

/** Ticks are keyed by position so a level change never orphans them. */
export const tickKey = (/** @type {WeekKey} */ week, /** @type {number} */ si, /** @type {number} */ ei, /** @type {number} */ k) =>
  `${week}|${si}|${ei}|${k}`;
export const noteKey = (/** @type {WeekKey} */ week, /** @type {number} */ si, /** @type {number} */ ei) => `${week}|${si}|${ei}`;

/**
 * Ticked / total sets for one session. Only slots that currently exist are counted.
 * @param {ProgramState} state
 * @param {number} si
 * @param {ResolvedExercise[]} exercises
 */
export function sessionProgress(state, si, exercises) {
  let done = 0;
  let total = 0;
  exercises.forEach((ex, ei) => {
    for (let k = 0; k < ex.sets; k++) {
      total++;
      if (state.ticks[tickKey(state.week, si, ei, k)]) done++;
    }
  });
  return { done, total, complete: total > 0 && done === total };
}

/** @param {StorageLike | undefined | null} storage @returns {Promise<ProgramState>} */
export async function loadState(storage) {
  try {
    const res = storage ? await storage.get(STORAGE_KEY) : null;
    if (!res || typeof res.value !== 'string') return defaultState();
    return validateState(migrateState(JSON.parse(res.value)));
  } catch {
    return defaultState();
  }
}

/** @param {StorageLike | undefined | null} storage @param {ProgramState} state */
export async function saveState(storage, state) {
  try {
    if (storage) await storage.set(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: keep working in memory */
  }
}
