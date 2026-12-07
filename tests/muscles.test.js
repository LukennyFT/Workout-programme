// @ts-check
import { describe, it, expect } from 'vitest';
// @ts-ignore -- Node's types are not installed; this test only reads a file.
import { readFileSync } from 'node:fs';
import { WEEK_ORDER } from '../program/data.js';
import { resolveWeek, MAX_LEVEL } from '../program/resolve.js';
import { BODY_SVG } from '../ui/bodyMap.js';
import { EXERCISE_MUSCLES, MUSCLE_LABELS, musclesFor, muscleList } from '../program/muscles.js';

/** Every exercise name the app can show, across all weeks and ladder levels. */
function allNames() {
  const names = new Set();
  for (const w of WEEK_ORDER)
    for (let df = 0; df <= MAX_LEVEL.df; df++)
      for (let pu = 0; pu <= MAX_LEVEL.pu; pu++)
        for (let push = 0; push <= MAX_LEVEL.push; push++)
          for (let roller = 0; roller <= MAX_LEVEL.roller; roller++)
            for (const s of resolveWeek(w, { df, pu, push, roller }).sessions) for (const e of s.exercises) names.add(e.name);
  return names;
}

describe('muscles worked', () => {
  const names = allNames();
  const keys = Object.keys(MUSCLE_LABELS);

  it('covers every exercise except mobility', () => {
    const missing = [...names].filter((n) => n !== 'Mobility' && !musclesFor(n));
    expect(missing).toEqual([]);
    expect(musclesFor('Mobility')).toBeNull();
  });

  it('has no entries for exercises the program no longer uses', () => {
    expect(Object.keys(EXERCISE_MUSCLES).filter((n) => !names.has(n))).toEqual([]);
  });

  it('uses known muscle keys, at least one main muscle, and no muscle in both lists', () => {
    for (const [name, m] of Object.entries(EXERCISE_MUSCLES)) {
      expect(m.main.length, name).toBeGreaterThan(0);
      for (const k of [...m.main, ...m.secondary]) expect(keys, `${name}: ${k}`).toContain(k);
      expect(m.main.filter((k) => m.secondary.includes(k)), name).toEqual([]);
    }
  });

  it('every muscle key has a shape in the body map', () => {
    for (const k of keys) expect(BODY_SVG, k).toMatch(new RegExp(`class="[^"]*\\bm-${k}\\b`));
  });

  it('every muscle key has a main and a secondary colour rule', () => {
    const css = /** @type {string} */ (readFileSync(new URL('../ui/ring.css', import.meta.url), 'utf8'));
    for (const k of keys) {
      expect(css, k).toContain(`.bm.p-${k} .m-${k}`);
      expect(css, k).toContain(`.bm.s-${k} .m-${k}`);
    }
  });

  it('reads as a list', () => {
    expect(muscleList(['lats'])).toBe('Lats');
    expect(muscleList(['lats', 'biceps'])).toBe('Lats and biceps');
    expect(muscleList(['biceps', 'upperBack', 'rearDelts'])).toBe('Biceps, upper back and rear shoulders');
  });
});
