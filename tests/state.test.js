// @ts-check
import { describe, it, expect } from 'vitest';
import { validateState, migrateState, defaultState, loadState, saveState, sessionProgress, STORAGE_KEY, STATE_VERSION, DEFAULT_LEVELS } from '../program/state.js';
import { createStore } from '../program/store.js';
import { resolveWeek } from '../program/resolve.js';

/** In-memory stand-in for window.storage. */
function memoryStorage(/** @type {Record<string,string>} */ seed = {}) {
  const data = { ...seed };
  return {
    data,
    get: async (/** @type {string} */ k) => (k in data ? { value: data[k] } : null),
    set: async (/** @type {string} */ k, /** @type {string} */ v) => void (data[k] = v),
  };
}

describe('validateState', () => {
  it('returns defaults for non-objects', () => {
    for (const bad of [null, undefined, 5, 'x', [], true]) expect(validateState(bad)).toEqual(defaultState());
  });
  it('defaults are standard, df 1, pu 2, push 3, roller 1', () => {
    expect(defaultState()).toEqual({ v: 2, week: 'standard', levels: { df: 1, pu: 2, push: 3, roller: 1 }, ticks: {}, notes: {} });
  });
  it('unknown week falls back to standard', () => {
    expect(validateState({ week: 'weekend' }).week).toBe('standard');
    expect(validateState({ week: '__proto__' }).week).toBe('standard');
    expect(validateState({ week: 'nights' }).week).toBe('nights');
  });
  it('out-of-range or wrong-type levels fall back to the defaults, per ladder', () => {
    const s = validateState({ levels: { df: 7, pu: -1, push: 'x', roller: 5 } });
    expect(s.levels).toEqual(DEFAULT_LEVELS);
    expect(validateState({ levels: { df: 6, pu: 4, push: 0, roller: 4 } }).levels).toEqual({ df: 6, pu: 4, push: 0, roller: 4 });
    expect(validateState({ levels: { df: 2.5, pu: NaN, push: null, roller: -2 } }).levels).toEqual(DEFAULT_LEVELS);
  });
  it('accepts numeric-string levels', () => {
    expect(validateState({ levels: { df: '3', pu: '0', push: '4', roller: '2' } }).levels).toEqual({ df: 3, pu: 0, push: 4, roller: 2 });
  });
  it('state saved before the roller ladder existed falls back to roller 1 and keeps the other levels', () => {
    expect(validateState({ levels: { df: 4, pu: 1, push: 0 } }).levels).toEqual({ df: 4, pu: 1, push: 0, roller: 1 });
  });
  it('keeps only well-formed ticks', () => {
    const s = validateState({ ticks: { 'standard|0|1|2': true, 'standard|0|1|2|9': true, 'bogus|0|0|0': true, 'lean|0|0|0': 1, 'lean|0|0|1': false } });
    expect(s.ticks).toEqual({ 'standard|0|1|2': true });
  });
  it('keeps only well-formed notes and caps their length', () => {
    const s = validateState({ notes: { 'standard|0|1': 'felt strong', 'standard|0': 'bad key', 'lean|1|1': '   ', 'lean|0|0': 42, 'deload|0|0': 'x'.repeat(5000) } });
    expect(Object.keys(s.notes).sort()).toEqual(['deload|0|0', 'standard|0|1']);
    expect(s.notes['deload|0|0']).toHaveLength(2000);
  });
  it('ignores non-object levels, ticks and notes', () => {
    expect(validateState({ levels: 3, ticks: 'x', notes: [] })).toEqual(defaultState());
  });
});

describe('loadState / saveState', () => {
  it('returns defaults when nothing is stored or storage is missing', async () => {
    expect(await loadState(memoryStorage())).toEqual(defaultState());
    expect(await loadState(undefined)).toEqual(defaultState());
  });
  it('does not crash on corrupt JSON or a throwing store', async () => {
    expect(await loadState(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(defaultState());
    expect(await loadState({ get: async () => { throw new Error('boom'); }, set: async () => {} })).toEqual(defaultState());
    expect(await loadState(memoryStorage({ [STORAGE_KEY]: 'null' }))).toEqual(defaultState());
  });
  it('round-trips a saved state', async () => {
    const st = memoryStorage();
    const state = { ...defaultState(), week: /** @type {const} */ ('deload'), levels: { df: 4, pu: 0, push: 2, roller: 3 }, ticks: { 'deload|0|0|0': /** @type {const} */ (true) } };
    await saveState(st, state);
    expect(await loadState(st)).toEqual(state);
  });
  it('save swallows storage errors', async () => {
    await expect(saveState({ get: async () => null, set: async () => { throw new Error('quota'); } }, defaultState())).resolves.toBeUndefined();
  });
});

describe('store', () => {
  it('ticks persist, survive a level change and count only current slots', async () => {
    const st = memoryStorage();
    const store = createStore(st);
    await store.load();
    store.toggleTick(3, 1, 9); // standard, session 4, volume block, 10th slot
    store.toggleTick(3, 1, 0);
    store.setLevel('pu', 3);
    let s = store.getState();
    expect(s.ticks['standard|3|1|9']).toBe(true);
    let ex = resolveWeek('standard', s.levels).sessions[3].exercises;
    // 4 explosive + 10 EMOM + 3 rows + 3 overhead extension + 3 dragon flag + 3 hollow + 4 L-sit
    expect(sessionProgress(s, 3, ex)).toEqual({ done: 2, total: 30, complete: false });
    store.setLevel('pu', 0); // volume block shrinks to 4 slots: slot 9 no longer counts but is not lost
    s = store.getState();
    ex = resolveWeek('standard', s.levels).sessions[3].exercises;
    expect(sessionProgress(s, 3, ex)).toEqual({ done: 1, total: 24, complete: false });
    expect(s.ticks['standard|3|1|9']).toBe(true);
    // reload from storage
    const again = createStore(st);
    await again.load();
    expect(again.getState().ticks['standard|3|1|9']).toBe(true);
    expect(again.getState().levels.pu).toBe(0);
  });

  it('clearWeekTicks clears only the selected week', async () => {
    const store = createStore(memoryStorage());
    await store.load();
    store.toggleTick(0, 0, 0);
    store.setWeek('lean');
    store.toggleTick(0, 0, 0);
    store.clearWeekTicks();
    const t = store.getState().ticks;
    expect(t['lean|0|0|0']).toBeUndefined();
    expect(t['standard|0|0|0']).toBe(true);
  });

  it('a week key that is a prefix of another does not get cleared by mistake', async () => {
    const store = createStore(memoryStorage());
    await store.load();
    store.setWeek('nights');
    store.toggleTick(0, 0, 0);
    store.setWeek('oncall');
    store.toggleTick(0, 0, 0);
    store.clearWeekTicks();
    expect(store.getState().ticks).toEqual({ 'nights|0|0|0': true });
  });

  it('rejects invalid levels and unknown weeks', async () => {
    const store = createStore(memoryStorage());
    await store.load();
    store.setLevel('df', 99);
    store.setLevel('pu', -1);
    store.setLevel('push', 1.5);
    expect(store.getState().levels).toEqual(DEFAULT_LEVELS);
    store.setWeek('nights');
    store.setWeek('nonsense');
    expect(store.getState().week).toBe('standard');
  });

  it('notes are set, cleared and kept per week', async () => {
    const store = createStore(memoryStorage());
    await store.load();
    store.setNote(0, 1, 'add 2.5 kg');
    expect(store.getState().notes['standard|0|1']).toBe('add 2.5 kg');
    store.clearWeekTicks();
    expect(store.getState().notes['standard|0|1']).toBe('add 2.5 kg');
    store.setNote(0, 1, '  ');
    expect(store.getState().notes).toEqual({});
  });

  it('load writes migrated state back so storage is current', async () => {
    const st = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ week: 'lean', levels: { df: 2, pu: 2, push: 2 }, ticks: { 'lean|2|4|0': true }, notes: {} }) });
    const store = createStore(st);
    await store.load();
    const saved = JSON.parse(st.data[STORAGE_KEY]);
    expect(saved.v).toBe(2);
    expect(saved.levels.roller).toBe(1);
    expect(saved.ticks).toEqual({ 'lean|2|6|0': true });
  });

  it('notifies subscribers and stops after unsubscribe', async () => {
    const store = createStore(memoryStorage());
    let n = 0;
    const off = store.subscribe(() => n++);
    store.setWeek('lean');
    off();
    store.setWeek('deload');
    expect(n).toBe(1);
  });
});

describe('migrateState (v1 to v2)', () => {
  const v1 = (/** @type {Record<string, true>} */ ticks, /** @type {Record<string, string>} */ notes = {}) => ({ week: 'standard', levels: { df: 1, pu: 2, push: 3 }, ticks, notes });

  it('re-points ticks and notes in the standard push-and-core day to the same exercise', () => {
    const m = /** @type {any} */ (migrateState(v1(
      { 'standard|2|2|0': true, 'standard|2|6|1': true, 'standard|2|8|2': true },
      { 'standard|2|3': 'pike note', 'standard|2|4': 'flys note' })));
    // v1: 2 support hold, 6 dragon flag, 8 leg raises  ->  v2: 3, 7, 9
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|2|3|0', 'standard|2|7|1', 'standard|2|9|2']);
    expect(m.notes).toEqual({ 'standard|2|4': 'pike note', 'standard|2|5': 'flys note' });
    expect(m.v).toBe(STATE_VERSION);
  });
  it('drops ticks and notes for exercises that were swapped out (old triceps extensions and fallouts)', () => {
    const m = /** @type {any} */ (migrateState(v1({ 'standard|2|5|0': true, 'standard|2|7|0': true }, { 'standard|2|5': 'gone', 'standard|2|7': 'gone' })));
    expect(m.ticks).toEqual({});
    expect(m.notes).toEqual({});
  });
  it('shifts the pull-volume day around the new overhead extension', () => {
    const m = /** @type {any} */ (migrateState(v1({ 'standard|3|1|9': true, 'standard|3|3|0': true, 'standard|3|5|0': true })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|3|1|9', 'standard|3|4|0', 'standard|3|6|0']);
  });
  it('handles lean session 3 and deload session 2', () => {
    const m = /** @type {any} */ (migrateState(v1({ 'lean|2|4|0': true, 'lean|2|6|0': true, 'lean|2|5|0': true, 'deload|1|4|1': true, 'deload|1|5|1': true })));
    expect(Object.keys(m.ticks).sort()).toEqual(['deload|1|5|1', 'deload|1|7|1', 'lean|2|6|0', 'lean|2|8|0']);
  });
  it('leaves sessions that did not move untouched, including on call and nights', () => {
    /** @type {Record<string, true>} */
    const t = { 'standard|0|4|0': true, 'standard|1|2|0': true, 'lean|0|3|0': true, 'oncall|1|5|0': true, 'nights|0|5|1': true, 'deload|0|4|0': true, 'deload|2|4|0': true };
    expect(/** @type {any} */ (migrateState(v1(t))).ticks).toEqual(t);
  });
  it('does not migrate twice: current-version state passes through', () => {
    const cur = { v: 2, week: 'standard', levels: DEFAULT_LEVELS, ticks: { 'standard|2|8|0': true }, notes: {} };
    expect(migrateState(cur)).toBe(cur);
  });
  it('is safe on junk', () => {
    expect(migrateState(null)).toBe(null);
    expect(migrateState('x')).toBe('x');
    expect(/** @type {any} */ (migrateState({ ticks: 5, notes: [] })).ticks).toEqual({});
  });
  it('loadState applies it end to end and the result validates', async () => {
    const st = memoryStorage({ [STORAGE_KEY]: JSON.stringify(v1({ 'standard|2|6|0': true }, { 'standard|2|6': 'add weight' })) });
    const s = await loadState(st);
    expect(s.v).toBe(2);
    expect(s.levels.roller).toBe(1);
    expect(s.ticks).toEqual({ 'standard|2|7|0': true });
    expect(s.notes).toEqual({ 'standard|2|7': 'add weight' });
  });
});
