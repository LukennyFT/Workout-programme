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
    expect(defaultState()).toEqual({ v: 6, week: 'standard', levels: { df: 1, pu: 2, push: 3, roller: 1 }, ticks: {}, notes: {} });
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
    // 4 explosive + 10 EMOM + 3 rows + 3 pike + 3 leg press + 2 seated curl + 3 calf + 3 dragon flag + 3 side plank
    expect(sessionProgress(s, 3, ex)).toEqual({ done: 2, total: 34, complete: false });
    store.setLevel('pu', 0); // volume block shrinks to 4 slots: slot 9 no longer counts but is not lost
    s = store.getState();
    ex = resolveWeek('standard', s.levels).sessions[3].exercises;
    expect(sessionProgress(s, 3, ex)).toEqual({ done: 1, total: 28, complete: false });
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
    expect(saved.v).toBe(6);
    expect(saved.levels.roller).toBe(1);
    // v1 lean session 3, index 4 is the dragon flag: v2 index 6, then index 4 after the v5 reorder.
    expect(saved.ticks).toEqual({ 'lean|2|4|0': true });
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
      { 'standard|2|3': 'pike note', 'standard|2|4': 'flys note' }), 2));
    // v1: 2 support hold, 6 dragon flag, 8 leg raises  ->  v2: 3, 7, 9
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|2|3|0', 'standard|2|7|1', 'standard|2|9|2']);
    expect(m.notes).toEqual({ 'standard|2|4': 'pike note', 'standard|2|5': 'flys note' });
    expect(m.v).toBe(2);
  });
  it('drops ticks and notes for exercises that were swapped out (old triceps extensions and fallouts)', () => {
    const m = /** @type {any} */ (migrateState(v1({ 'standard|2|5|0': true, 'standard|2|7|0': true }, { 'standard|2|5': 'gone', 'standard|2|7': 'gone' }), 2));
    expect(m.ticks).toEqual({});
    expect(m.notes).toEqual({});
  });
  it('shifts the pull-volume day around the new overhead extension', () => {
    const m = /** @type {any} */ (migrateState(v1({ 'standard|3|1|9': true, 'standard|3|3|0': true, 'standard|3|5|0': true }), 2));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|3|1|9', 'standard|3|4|0', 'standard|3|6|0']);
  });
  it('handles lean session 3 and deload session 2', () => {
    const m = /** @type {any} */ (migrateState(v1({ 'lean|2|4|0': true, 'lean|2|6|0': true, 'lean|2|5|0': true, 'deload|1|4|1': true, 'deload|1|5|1': true }), 2));
    expect(Object.keys(m.ticks).sort()).toEqual(['deload|1|5|1', 'deload|1|7|1', 'lean|2|6|0', 'lean|2|8|0']);
  });
  it('leaves sessions that did not move untouched, including on call and nights', () => {
    /** @type {Record<string, true>} */
    const t = { 'standard|0|4|0': true, 'standard|1|2|0': true, 'lean|0|3|0': true, 'oncall|1|5|0': true, 'nights|0|5|1': true, 'deload|0|4|0': true, 'deload|2|4|0': true };
    expect(/** @type {any} */ (migrateState(v1(t), 2)).ticks).toEqual(t);
  });
  it('does not migrate twice: current-version state passes through', () => {
    const cur = { v: STATE_VERSION, week: 'standard', levels: DEFAULT_LEVELS, ticks: { 'standard|2|8|0': true }, notes: {} };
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
    expect(s.v).toBe(6);
    expect(s.levels.roller).toBe(1);
    expect(s.ticks).toEqual({ 'standard|2|2|0': true });
    expect(s.notes).toEqual({ 'standard|2|2': 'add weight' });
  });
});

describe('migrateState (v2 to v3, leg days on weights)', () => {
  const v2 = (/** @type {Record<string, true>} */ ticks, /** @type {Record<string, string>} */ notes = {}) => ({ v: 2, week: 'standard', levels: { df: 1, pu: 2, push: 3, roller: 1 }, ticks, notes });

  it('keeps jumps and the Bulgarian split squat on the standard legs day, drops swapped-out exercises', () => {
    // v2: 0 box, 1 broad, 2 split squat, 3 pistol, 4 ring ham curl, 5 calf
    const m = /** @type {any} */ (migrateState(v2({ 'standard|1|0|0': true, 'standard|1|1|2': true, 'standard|1|2|1': true, 'standard|1|3|0': true, 'standard|1|4|0': true, 'standard|1|5|0': true },
      { 'standard|1|2': 'bag 10 kg', 'standard|1|3': 'pistol note' }), 3));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|1|0|0', 'standard|1|1|2', 'standard|1|4|1']);
    expect(m.notes).toEqual({ 'standard|1|4': 'bag 10 kg' });
    expect(m.v).toBe(3);
  });
  it('keeps the push work and support hold in the lean legs session', () => {
    // v2 lean session 2: 0 box, 1 split squat, 2 ham curl, 3 main push, 4 support hold
    const m = /** @type {any} */ (migrateState(v2({ 'lean|1|0|0': true, 'lean|1|1|0': true, 'lean|1|2|0': true, 'lean|1|3|1': true, 'lean|1|4|0': true }), 3));
    expect(Object.keys(m.ticks).sort()).toEqual(['lean|1|0|0', 'lean|1|5|1', 'lean|1|6|0']);
  });
  it('keeps the on call jumps, split squat, explosive pull and L-sit', () => {
    const m = /** @type {any} */ (migrateState(v2({ 'oncall|1|0|0': true, 'oncall|1|1|3': true, 'oncall|1|2|0': true, 'oncall|1|3|0': true, 'oncall|1|4|0': true, 'oncall|1|5|2': true }), 3));
    expect(Object.keys(m.ticks).sort()).toEqual(['oncall|1|0|0', 'oncall|1|1|3', 'oncall|1|2|0', 'oncall|1|6|2']);
  });
  it('keeps the deload push work', () => {
    // v2 deload session 2: 0 box, 1 split squat, 2 ham, 3 main push, 4 plus, 5 support, 6 skull, 7 calf
    const m = /** @type {any} */ (migrateState(v2({ 'deload|1|0|0': true, 'deload|1|1|0': true, 'deload|1|3|0': true, 'deload|1|4|0': true, 'deload|1|5|0': true, 'deload|1|6|0': true, 'deload|1|7|0': true }), 3));
    expect(Object.keys(m.ticks).sort()).toEqual(['deload|1|0|0', 'deload|1|5|0', 'deload|1|6|0', 'deload|1|7|0', 'deload|1|8|0']);
  });
  it('leaves pull days, push days, nights and on call session 1 alone', () => {
    /** @type {Record<string, true>} */
    const t = { 'standard|0|2|0': true, 'standard|2|7|1': true, 'standard|3|4|0': true, 'lean|0|3|0': true, 'lean|2|6|0': true, 'oncall|0|3|0': true, 'nights|0|3|1': true, 'deload|0|1|0': true, 'deload|2|2|0': true };
    expect(/** @type {any} */ (migrateState(v2(t), 3)).ticks).toEqual(t);
  });
  it('chains v1 state straight to v3', () => {
    const m = /** @type {any} */ (migrateState({ week: 'standard', levels: {}, ticks: { 'standard|1|2|0': true, 'deload|1|4|0': true }, notes: {} }));
    // v1 standard legs: 2 split squat -> v3 index 4. v1 deload: 4 support hold -> v2 index 5 -> v3 index 7.
    expect(Object.keys(m.ticks).sort()).toEqual(['deload|1|7|0', 'standard|1|4|0']);
    expect(m.v).toBe(6);
  });
});

describe('migrateState (v3 to v4, push and core day)', () => {
  const v3 = (/** @type {Record<string, true>} */ ticks, /** @type {Record<string, string>} */ notes = {}) => ({ v: 3, week: 'standard', levels: { df: 1, pu: 2, push: 3, roller: 1 }, ticks, notes });
  it('moves ticks and notes with their exercise and drops flys and support-hold sets', () => {
    // v3: 0 clap, 1 main push, 2 plus, 3 support, 4 pike, 5 flys, 6 skull, 7 df, 8 roller, 9 leg raises
    const m = /** @type {any} */ (migrateState(v3(
      { 'standard|2|4|0': true, 'standard|2|8|1': true, 'standard|2|5|0': true, 'standard|2|3|0': true, 'standard|2|9|2': true },
      { 'standard|2|1': '5 kg belt', 'standard|2|5': 'flys note' }), 4));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|2|1|0', 'standard|2|4|1', 'standard|2|6|2']);
    expect(m.notes).toEqual({ 'standard|2|2': '5 kg belt' });
    expect(m.v).toBe(4);
  });
  it('leaves the lean and deload push sessions alone', () => {
    /** @type {Record<string, true>} */
    const t = { 'lean|2|3|0': true, 'deload|1|6|0': true, 'standard|3|3|0': true };
    expect(/** @type {any} */ (migrateState(v3(t), 4)).ticks).toEqual(t);
  });
});

describe('migrateState (v4 to v5)', () => {
  const v4 = (/** @type {Record<string, true>} */ ticks, /** @type {Record<string, string>} */ notes = {}) => ({ v: 4, week: 'standard', levels: { df: 1, pu: 2, push: 3, roller: 1 }, ticks, notes });
  const mig = (/** @type {unknown} */ x) => migrateState(x, 5);
  it('push day: pike ticks are dropped, the rest shift up one', () => {
    // v4: 0 clap, 1 pike, 2 main push, 3 df, 4 roller, 5 plus, 6 leg raises, 7 skull
    const m = /** @type {any} */ (mig(v4({ 'standard|2|1|0': true, 'standard|2|2|3': true, 'standard|2|7|1': true }, { 'standard|2|4': 'short range' })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|2|1|3', 'standard|2|6|1']);
    expect(m.notes).toEqual({ 'standard|2|3': 'short range' });
    expect(m.v).toBe(5);
  });
  it('pull-volume day: the overhead extension and hollow rocks slots are cleared, others stay', () => {
    const m = /** @type {any} */ (mig(v4({ 'standard|3|3|0': true, 'standard|3|5|0': true, 'standard|3|4|2': true, 'standard|3|1|9': true })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|3|1|9', 'standard|3|4|2']);
  });
  it('legs day: calf raises move up next to the leg curl', () => {
    const m = /** @type {any} */ (mig(v4({ 'standard|1|8|0': true, 'standard|1|6|0': true, 'standard|1|7|0': true })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|1|6|0', 'standard|1|7|0', 'standard|1|8|0']);
    const n = /** @type {any} */ (mig(v4({}, { 'standard|1|8': 'calf note', 'standard|1|6': 'abductor note' })));
    expect(n.notes).toEqual({ 'standard|1|6': 'calf note', 'standard|1|7': 'abductor note' });
  });
  it('lean push, pull and core day is reordered with notes following', () => {
    const m = /** @type {any} */ (mig({ ...v4({}, { 'lean|2|4': 'pike note', 'lean|2|5': 'skull note' }), week: 'lean' }));
    expect(m.notes).toEqual({ 'lean|2|1': 'pike note', 'lean|2|8': 'skull note' });
  });
  it('curls stay ticked in place (same slot, now dumbbells)', () => {
    const t = { 'standard|0|4|1': /** @type {const} */ (true) };
    expect(/** @type {any} */ (mig(v4(t))).ticks).toEqual(t);
  });
});

describe('migrateState (v5 to v6, hypertrophy pass)', () => {
  const v5 = (/** @type {Record<string, true>} */ ticks, /** @type {Record<string, string>} */ notes = {}) => ({ v: 5, week: 'standard', levels: { df: 1, pu: 2, push: 3, roller: 1 }, ticks, notes });
  it('day 1: dragon flag, face pulls and curls make room for push-ups and lateral raises', () => {
    // v5: 0 heavy pull, 1 rows, 2 df, 3 face pulls, 4 curls
    const m = /** @type {any} */ (migrateState(v5({ 'standard|0|0|4': true, 'standard|0|1|0': true, 'standard|0|2|3': true, 'standard|0|3|0': true, 'standard|0|4|2': true }, { 'standard|0|4': 'curl note' })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|0|0|4', 'standard|0|1|0', 'standard|0|3|3', 'standard|0|4|0', 'standard|0|6|2']);
    expect(m.notes).toEqual({ 'standard|0|6': 'curl note' });
    expect(m.v).toBe(6);
  });
  it('push day: leg raise ticks are dropped and skull crushers move up one', () => {
    // v5: 0 clap, 1 main push, 2 df, 3 roller, 4 plus, 5 leg raises, 6 skull
    const m = /** @type {any} */ (migrateState(v5({ 'standard|2|5|0': true, 'standard|2|6|1': true, 'standard|2|3|2': true }, { 'standard|2|5': 'gone' })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|2|3|2', 'standard|2|5|1']);
    expect(m.notes).toEqual({});
  });
  it('pull-volume day: L-sit ticks are dropped; dragon flag and side plank move behind the leg work', () => {
    // v5: 0 explosive, 1 volume, 2 rows, 3 pike, 4 df, 5 side plank, 6 L-sit
    const m = /** @type {any} */ (migrateState(v5({ 'standard|3|1|9': true, 'standard|3|4|0': true, 'standard|3|5|1': true, 'standard|3|6|0': true })));
    expect(Object.keys(m.ticks).sort()).toEqual(['standard|3|1|9', 'standard|3|7|0', 'standard|3|8|1']);
  });
  it('legs day and the other weeks are untouched', () => {
    const t = { 'standard|1|8|2': /** @type {const} */ (true), 'lean|2|8|0': /** @type {const} */ (true), 'deload|0|3|0': /** @type {const} */ (true) };
    expect(/** @type {any} */ (migrateState(v5(t))).ticks).toEqual(t);
  });
});
