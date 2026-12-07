// @ts-check
import { describe, it, expect } from 'vitest';
import { LADDERS, WEEKS, WEEK_ORDER } from '../program/data.js';
import { FUEL_RULES, ROTA_RULES } from '../program/reference.js';
import { resolveExercise, resolveWeek, moveUpText, tickLabel } from '../program/resolve.js';

/** @typedef {import('../program/types').Levels} Levels */

const lv = (/** @type {number} */ df, /** @type {number} */ pu, /** @type {number} */ push, roller = 1) => /** @type {Levels} */ ({ df, pu, push, roller });
const ladder = (/** @type {'df'|'pu'|'push'|'roller'} */ key, /** @type {'dragonFlag'|'heavyPull'|'explosivePull'|'volumeBlock'|'mainPush'|'abRoller'} */ variant, sets = 4) =>
  /** @type {import('../program/types').ExerciseSpec} */ ({ kind: 'ladder', ladder: key, variant, sets });

describe('resolveExercise: fixed', () => {
  it('returns the stored values untouched', () => {
    const spec = { kind: /** @type {const} */ ('fixed'), name: 'Dead hang', sets: 2, dose: '2 × 30 s', rest: '45 s', cue: 'Shoulders active, ribs down.' };
    expect(resolveExercise(spec, lv(0, 0, 0))).toEqual({ name: 'Dead hang', sets: 2, dose: '2 × 30 s', rest: '45 s', cue: 'Shoulders active, ribs down.' });
  });
});

describe('resolveExercise: dragon flag (Appendix A)', () => {
  const expected = [
    ['Lying tuck raises', '4 × 8–12 slow reps'],
    ['Tuck dragon flag', '4 × 5–8 reps'],
    ['Advanced tuck dragon flag', '4 × 4–6 reps'],
    ['Single-leg dragon flag', '4 × 3–5 reps per leg'],
    ['Straddle dragon flag', '4 × 3–5 reps'],
    ['Full dragon flag negatives', '4 × 3–4 reps, 5–6 s lowering'],
    ['Full dragon flag', '4 × 2–5 reps or 3–5 s holds'],
  ];
  it.each(expected.map((e, i) => [i, ...e]))('level %i', (i, name, dose) => {
    const r = resolveExercise(ladder('df', 'dragonFlag'), lv(/** @type {number} */ (i), 0, 0));
    expect(r.name).toBe(name);
    expect(r.dose).toBe(dose);
    expect(r.sets).toBe(4);
    expect(r.rest).toBe('2 min');
    expect(r.cue.length).toBeGreaterThan(10);
  });
  it('uses the session set count', () => {
    expect(resolveExercise(ladder('df', 'dragonFlag', 5), lv(1, 0, 0)).dose).toBe('5 × 5–8 reps');
  });
});

describe('resolveExercise: heavy pull', () => {
  const expected = [
    ['Eccentric pull-ups', '4 × 3 reps, 5 s lowering'],
    ['Strict pull-ups', '4 × max − 2 reps'],
    ['Strict pull-ups', '4 × max − 2 reps'],
    ['Weighted pull-ups', '4 × 5 reps'],
    ['Weighted pull-ups', '4 × 3–5 reps'],
  ];
  it.each(expected.map((e, i) => [i, ...e]))('level %i', (i, name, dose) => {
    const r = resolveExercise(ladder('pu', 'heavyPull'), lv(0, /** @type {number} */ (i), 0));
    expect(r.name).toBe(name);
    expect(r.dose).toBe(dose);
    expect(r.rest).toBe('2–3 min');
  });
});

describe('resolveExercise: pull volume block', () => {
  const expected = [
    ['Ring rows, feet raised', 4, '4 × 10–12', '90 s'],
    ['Pull-up EMOM', 8, '8 min, half your max reps', 'On the minute'],
    ['Pull-up EMOM', 8, '8 min, half your max reps', 'On the minute'],
    ['Pull-up EMOM', 10, '10 min, 5 reps', 'On the minute'],
    ['Weighted ring pull-up EMOM', 10, '10 min, 4 reps', 'On the minute'],
  ];
  it.each(expected.map((e, i) => [i, ...e]))('level %i', (i, name, sets, dose, rest) => {
    const spec = { kind: /** @type {const} */ ('ladder'), ladder: /** @type {const} */ ('pu'), variant: /** @type {const} */ ('volumeBlock') };
    const r = resolveExercise(spec, lv(0, /** @type {number} */ (i), 0));
    expect(r).toMatchObject({ name, sets, dose, rest });
  });
  it('ignores a passed-in set count', () => {
    const spec = { kind: /** @type {const} */ ('ladder'), ladder: /** @type {const} */ ('pu'), variant: /** @type {const} */ ('volumeBlock'), sets: 99 };
    expect(resolveExercise(spec, lv(0, 3, 0)).sets).toBe(10);
  });
});

describe('resolveExercise: explosive pull', () => {
  it('level 0 is jumping pull-ups at 90 s', () => {
    expect(resolveExercise(ladder('pu', 'explosivePull'), lv(0, 0, 0))).toMatchObject({ name: 'Jumping pull-ups', dose: '4 × 5 reps', rest: '90 s' });
  });
  it.each([1, 2, 3, 4])('level %i is explosive pull-ups at 2 min', (i) => {
    expect(resolveExercise(ladder('pu', 'explosivePull'), lv(0, i, 0))).toMatchObject({ name: 'Explosive pull-ups', dose: '4 × 3 reps', rest: '2 min' });
  });
});

describe('resolveExercise: main push', () => {
  const expected = [
    ['Ring push-ups', '4 × 8–12'],
    ['Ring push-ups, feet raised', '4 × 8–10'],
    ['Ring dip negatives', '4 × 4–5 reps, 5 s lowering'],
    ['Ring dips', '4 × 6–10'],
    ['Weighted ring dips', '4 × 5–8'],
  ];
  it.each(expected.map((e, i) => [i, ...e]))('level %i', (i, name, dose) => {
    const r = resolveExercise(ladder('push', 'mainPush'), lv(0, 0, /** @type {number} */ (i)));
    expect(r.name).toBe(name);
    expect(r.dose).toBe(dose);
    expect(r.rest).toBe('2 min');
  });
});

describe('ladders only affect their own exercises', () => {
  it('changing pu leaves df and push exercises unchanged', () => {
    const a = resolveWeek('standard', lv(1, 0, 3));
    const b = resolveWeek('standard', lv(1, 4, 3));
    a.sessions.forEach((s, si) =>
      s.session.exercises.forEach((spec, ei) => {
        const same = JSON.stringify(a.sessions[si].exercises[ei]) === JSON.stringify(b.sessions[si].exercises[ei]);
        const isPu = spec.kind === 'ladder' && spec.ladder === 'pu';
        expect(same).toBe(!isPu);
      }),
    );
  });
});

describe('acceptance spot checks', () => {
  it('pu = 0: standard pull volume block is ring rows with 4 ticks', () => {
    const ex = resolveWeek('standard', lv(1, 0, 3)).sessions[3].exercises[1];
    expect(ex.name).toBe('Ring rows, feet raised');
    expect(ex.sets).toBe(4);
  });
  it('pu = 3: standard pull volume block is a 10 minute EMOM with 10 ticks', () => {
    const ex = resolveWeek('standard', lv(1, 3, 3)).sessions[3].exercises[1];
    expect(ex.name).toBe('Pull-up EMOM');
    expect(ex.dose).toBe('10 min, 5 reps');
    expect(ex.sets).toBe(10);
  });
});

describe('every week resolves at every level combination', () => {
  it('produces named exercises with at least one set and no undefined text', () => {
    for (const week of WEEK_ORDER) {
      for (let d = 0; d < LADDERS[0].steps.length; d++) {
        for (let p = 0; p < LADDERS[1].steps.length; p++) {
          for (let u = 0; u < LADDERS[2].steps.length; u++) {
            for (let r = 0; r < LADDERS[3].steps.length; r++) {
              for (const s of resolveWeek(week, lv(d, p, u, r)).sessions) {
                for (const ex of s.exercises) {
                  expect(ex.name).toBeTruthy();
                  expect(ex.sets).toBeGreaterThan(0);
                  expect(ex.dose).not.toMatch(/undefined|NaN/);
                  expect(ex.cue).toBeTruthy();
                }
              }
            }
          }
        }
      }
    }
  });
});

describe('week structure (rules that must survive)', () => {
  it('has the five weeks in picker order with the expected session counts', () => {
    expect(WEEK_ORDER).toEqual(['standard', 'lean', 'oncall', 'nights', 'deload']);
    expect(WEEK_ORDER.map((k) => WEEKS[k].sessions.length)).toEqual([4, 3, 2, 1, 3]);
  });
  it('standard week: dragon flag three times, pulling twice', () => {
    const all = WEEKS.standard.sessions.flatMap((s) => s.exercises);
    expect(all.filter((e) => e.kind === 'ladder' && e.variant === 'dragonFlag')).toHaveLength(3);
    // heavy pull in session 1, then explosive pull plus the volume block in session 4
    expect(WEEKS.standard.sessions[0].exercises[0]).toMatchObject({ variant: 'heavyPull' });
    expect(WEEKS.standard.sessions[3].exercises[0]).toMatchObject({ variant: 'explosivePull' });
  });
  it('lean week: two dragon flag and two pull exposures', () => {
    const ex = WEEKS.lean.sessions.flatMap((s) => s.exercises);
    expect(ex.filter((e) => e.kind === 'ladder' && e.variant === 'dragonFlag')).toHaveLength(2);
    expect(ex.filter((e) => e.kind === 'ladder' && (e.variant === 'heavyPull' || e.variant === 'explosivePull'))).toHaveLength(2);
  });
  it('power sits first in standard sessions 2, 3 and 4', () => {
    expect(WEEKS.standard.sessions[1].exercises[0]).toMatchObject({ name: 'Countermovement jumps' });
    expect(WEEKS.standard.sessions[2].exercises[0]).toMatchObject({ name: 'Clap push-ups' });
    expect(WEEKS.standard.sessions[3].exercises[0]).toMatchObject({ kind: 'ladder', variant: 'explosivePull' });
  });
  it('only on call and nights have snacks', () => {
    expect(WEEK_ORDER.filter((k) => WEEKS[k].snacks)).toEqual(['oncall', 'nights']);
  });
});

describe('helpers', () => {
  it('moveUpText', () => {
    const df = LADDERS[0];
    expect(moveUpText(df, 0)).toBe('Move up when you hit 4 × 12 with a 3 s lowering and a flat lower back.');
    expect(moveUpText(df, 6)).toBe('You are here. Build reps and holds.');
  });
  it('tickLabel', () => {
    expect(tickLabel({ name: 'Ring dips', sets: 4, dose: '', rest: '', cue: '' }, 1)).toBe('Ring dips, set 2 of 4');
  });
});

describe('resolveExercise: main push serratus finish', () => {
  it.each([0, 1])('level %i ends with the small extra push', (i) => {
    expect(resolveExercise(ladder('push', 'mainPush'), lv(0, 0, i)).cue).toMatch(/Finish each rep with a small extra push so the shoulder blades spread\.$/);
  });
  it.each([2, 3, 4])('level %i has no extra push cue', (i) => {
    expect(resolveExercise(ladder('push', 'mainPush'), lv(0, 0, i)).cue).not.toMatch(/extra push/);
  });
});

describe('resolveExercise: ab roller (Appendix A)', () => {
  const expected = [
    ['Kneeling short-range rollouts', '3 × 10–12 reps'],
    ['Kneeling full-range rollouts', '3 × 8–10 reps'],
    ['Kneeling rollouts, 2 s pause at full stretch', '3 × 6–8 reps'],
    ['Standing short-range rollouts', '3 × 5–8 reps'],
    ['Standing full rollouts', '3 × 4–6 reps'],
  ];
  it.each(expected.map((e, i) => [i, ...e]))('level %i', (i, name, dose) => {
    const r = resolveExercise(ladder('roller', 'abRoller', 3), lv(0, 0, 0, /** @type {number} */ (i)));
    expect(r).toMatchObject({ name, dose, sets: 3, rest: '90 s' });
    expect(r.cue).toMatch(/Finish each rep by pushing the floor away for 2 s so the shoulder blades spread\.$/);
  });
  it('matches the appendix cue text at level 0 and 3', () => {
    expect(resolveExercise(ladder('roller', 'abRoller', 3), lv(0, 0, 0, 0)).cue).toBe(
      "Roll out about arm's length. Ribs down, no lower back sag. Slow out, slow back. Finish each rep by pushing the floor away for 2 s so the shoulder blades spread.");
    expect(resolveExercise(ladder('roller', 'abRoller', 3), lv(0, 0, 0, 3)).cue).toBe(
      'Roll out about halfway from standing. Keep the body straight. Finish each rep by pushing the floor away for 2 s so the shoulder blades spread.');
  });
  it('changing roller only changes the roller exercises', () => {
    const a = resolveWeek('standard', lv(1, 2, 3, 0));
    const b = resolveWeek('standard', lv(1, 2, 3, 4));
    a.sessions.forEach((s, si) =>
      s.session.exercises.forEach((spec, ei) => {
        const same = JSON.stringify(a.sessions[si].exercises[ei]) === JSON.stringify(b.sessions[si].exercises[ei]);
        expect(same).toBe(!(spec.kind === 'ladder' && spec.ladder === 'roller'));
      }),
    );
  });
});

describe('acceptance: roller, elbows, core volume, triceps, serratus', () => {
  it('roller = 3: standard push-and-core roller is standing short-range with 3 ticks', () => {
    const ex = resolveWeek('standard', lv(1, 2, 3, 3)).sessions[2].exercises[3];
    expect(ex.name).toBe('Standing short-range rollouts');
    expect(ex.sets).toBe(3);
  });
  it('roller = 0: it becomes kneeling short-range rollouts', () => {
    expect(resolveWeek('standard', lv(1, 2, 3, 0)).sessions[2].exercises[3].name).toBe('Kneeling short-range rollouts');
  });
  it('roller replaces ring fallouts in standard and lean, and fallouts appear nowhere as an exercise', () => {
    for (const k of WEEK_ORDER) {
      for (const s of resolveWeek(k, lv(1, 2, 3)).sessions) for (const e of s.exercises) expect(e.name).not.toMatch(/fallout/i);
    }
    expect(WEEKS.standard.sessions[2].exercises.filter((e) => e.kind === 'ladder' && e.variant === 'abRoller')).toHaveLength(1);
    expect(WEEKS.lean.sessions[2].exercises.filter((e) => e.kind === 'ladder' && e.variant === 'abRoller')).toHaveLength(1);
    expect(WEEK_ORDER.filter((k) => WEEKS[k].sessions.flatMap((s) => s.exercises).some((e) => e.kind === 'ladder' && e.variant === 'abRoller'))).toEqual(['standard', 'lean']);
  });
  it('the ladder note keeps the ring fallouts fallback', () => {
    expect(LADDERS.find((l) => l.key === 'roller')?.note).toBe('No roller to hand? Ring fallouts on your knees, 3 × 8–10, are the fallback.');
  });
  it('standard week has 15 direct core sets; side planks replace hollow rocks on the pull-volume day', () => {
    const core = /dragon|rollout|leg raises|hollow body rocks|side plank|L-sit/i;
    const sets = resolveWeek('standard', lv(1, 2, 3, 1)).sessions.flatMap((s) => s.exercises).filter((e) => core.test(e.name)).reduce((n, e) => n + e.sets, 0);
    expect(sets).toBe(15);
    expect(WEEKS.standard.sessions[3].exercises.some((e) => e.kind === 'fixed' && e.name === 'Side plank')).toBe(true);
    expect(WEEKS.standard.sessions[3].exercises.some((e) => e.kind === 'fixed' && e.name === 'Hollow body rocks')).toBe(false);
  });
  const OVERHEAD = 'Overhead ring triceps extension';
  const names = (/** @type {import('../program/types').WeekKey} */ k) => WEEKS[k].sessions.flatMap((s) => s.exercises).map((e) => (e.kind === 'fixed' ? e.name : ''));
  it('the overhead extension is gone; pike push-ups take its place on the pull-volume day', () => {
    for (const k of WEEK_ORDER) expect(names(k)).not.toContain(OVERHEAD);
    expect(WEEKS.standard.sessions[3].exercises[3]).toMatchObject({ name: 'Pike push-ups, feet raised', sets: 3 });
    expect(names('standard').filter((n) => n === 'Pike push-ups, feet raised')).toHaveLength(1);
  });
  it('skull crushers: push day, lean push/pull/core day and deload session 2', () => {
    expect(WEEKS.standard.sessions[2].exercises.some((e) => e.kind === 'fixed' && e.name === 'Ring skull crushers')).toBe(true);
    expect(WEEKS.lean.sessions[2].exercises.some((e) => e.kind === 'fixed' && e.name === 'Ring skull crushers')).toBe(true);
    expect(WEEKS.deload.sessions[1].exercises.some((e) => e.kind === 'fixed' && e.name === 'Ring skull crushers')).toBe(true);
  });
  it('the elbow warning is on skull crushers, the standard notes and the tendons line', () => {
    const ex = WEEKS.standard.sessions[2].exercises.find((e) => e.kind === 'fixed' && e.name === 'Ring skull crushers');
    expect(ex && ex.kind === 'fixed' && ex.cue).toMatch(/If your elbows ache, drop this one first\.$/);
    expect(WEEKS.standard.notes).toContain('If your elbows start to ache, drop the skull crushers first.');
    expect(FUEL_RULES.find(([t]) => t === 'Tendons.')?.[1]).toMatch(/If your elbows ache, drop the skull crushers first\.$/);
  });
  it('serratus: push-up plus on push days, scapular push-ups in pull-day warm-ups, nothing on legs day', () => {
    const plus = (/** @type {import('../program/types').WeekKey} */ k, /** @type {number} */ si) => WEEKS[k].sessions[si].exercises.some((e) => e.kind === 'fixed' && e.name === 'Ring push-up plus');
    expect(plus('standard', 2) && plus('lean', 2) && plus('deload', 1)).toBe(true);
    expect(plus('standard', 1)).toBe(false);
    expect(WEEKS.standard.sessions[1].warmUp).not.toMatch(/Scapular push-ups/);
    for (const [k, si] of /** @type {const} */ ([['standard', 0], ['standard', 3], ['lean', 0], ['lean', 2], ['oncall', 0], ['nights', 0], ['deload', 0]])) {
      expect(WEEKS[k].sessions[si].warmUp).toMatch(/Scapular push-ups 2 × 10: arms straight, push the floor away so the shoulder blades spread, then let them come back together\.$/);
    }
    expect(WEEKS.oncall.sessions[1].warmUp).not.toMatch(/Scapular push-ups/);
  });
  it('session lengths changed by the update', () => {
    expect(WEEKS.standard.sessions.map((x) => x.time)).toEqual(['60 min', '60 min', '45 min', '60 min']);
    expect([WEEKS.lean.sessions[2].time, WEEKS.deload.sessions[1].time]).toEqual(['60 min', '45 min']);
    expect(WEEKS.standard.meta).toBe('4 sessions · 45–60 min');
  });
});

describe('leg days use weights, and nothing else moved', () => {
  const names = (/** @type {import('../program/types').WeekKey} */ k, /** @type {number} */ si) =>
    WEEKS[k].sessions[si].exercises.map((e) => (e.kind === 'fixed' ? e.name : `[${e.variant}]`));

  it('standard legs day: power first, then squat, RDL, split squat, curl paired with calves, abductors paired with adductors', () => {
    expect(names('standard', 1)).toEqual([
      'Countermovement jumps', 'Broad jumps', 'Back squat', 'Romanian deadlift', 'Dumbbell Bulgarian split squat',
      'Lying or seated leg curl', 'Standing calf raise (loaded)', 'Hip abduction machine', 'Hip adduction machine',
    ]);
    const ex = resolveWeek('standard', lv(1, 2, 3)).sessions[1].exercises.map((e) => [e.name, e.dose, e.rest]);
    expect(ex[2]).toEqual(['Back squat', '4 × 5–8', '2–3 min']);
    expect(ex[3]).toEqual(['Romanian deadlift', '3 × 8–10', '2 min']);
    expect(ex[4]).toEqual(['Dumbbell Bulgarian split squat', '3 × 8–10 per leg', '90 s']);
    expect(ex[5]).toEqual(['Lying or seated leg curl', '3 × 10–12', '90 s']);
    expect(ex[6]).toEqual(['Standing calf raise (loaded)', '3 × 10–15', '60 s']);
    expect(ex[7]).toEqual(['Hip abduction machine', '3 × 12–15', '60 s']);
    expect(ex[8]).toEqual(['Hip adduction machine', '3 × 12–15', '60 s']);
  });
  it('lean, on call and deload legs sessions include abductors and adductors; nights does not', () => {
    for (const [k, si] of /** @type {const} */ ([['lean', 1], ['oncall', 1], ['deload', 1]])) {
      expect(names(k, si)).toContain('Hip abduction machine');
      expect(names(k, si)).toContain('Hip adduction machine');
    }
    expect(names('nights', 0)).not.toContain('Hip abduction machine');
    expect(names('lean', 1).slice(0, 5)).toEqual(['Countermovement jumps', 'Back squat', 'Lying or seated leg curl', 'Hip abduction machine', 'Hip adduction machine']);
  });
  it('pistol squats, ring hamstring curls and single-leg calf raises are gone everywhere', () => {
    for (const k of WEEK_ORDER) for (const s of resolveWeek(k, lv(1, 2, 3)).sessions) for (const e of s.exercises) {
      expect(e.name).not.toMatch(/pistol|Ring hamstring|Single-leg calf|back foot in a ring/i);
    }
  });
  it('the Bulgarian split squat is the dumbbell version wherever it appears, including nights', () => {
    expect(names('nights', 0)).toContain('Dumbbell Bulgarian split squat');
    expect(names('oncall', 1)).toContain('Dumbbell Bulgarian split squat');
  });
  it('pull and push days keep their ring exercises; only the curls moved to dumbbells', () => {
    expect(names('standard', 0)).toEqual(['[heavyPull]', 'Ring rows, feet raised', 'Ring push-ups, feet raised', '[dragonFlag]', 'Ring face pulls', 'Dumbbell lateral raises', 'Dumbbell biceps curls']);
    expect(names('standard', 2)).toContain('Ring skull crushers');
    expect(names('lean', 1).slice(5)).toEqual(['[mainPush]', 'Ring support hold, rings turned out']);
    expect(names('oncall', 1).slice(-1)).toEqual(['Ring L-sit or tuck-sit hold']);
    expect(names('deload', 1)).toEqual(expect.arrayContaining(['[mainPush]', 'Ring push-up plus', 'Ring support hold, rings turned out', 'Ring skull crushers']));
  });
});

describe('push and core day', () => {
  it('runs power, then the main push, with core before the triceps finisher', () => {
    const names = resolveWeek('standard', lv(1, 2, 3, 1)).sessions[2].exercises.map((e) => `${e.name} ${e.sets}`);
    expect(names).toEqual([
      'Clap push-ups 3', 'Ring dips 4', 'Tuck dragon flag 2', 'Kneeling full-range rollouts 3',
      'Ring push-up plus 2', 'Ring skull crushers 2', 'Dumbbell lateral raises 3',
    ]);
  });
  it('ring flys and the support-hold sets are gone from the push day; the support hold stays in its warm-up', () => {
    const n = WEEKS.standard.sessions[2].exercises.map((e) => (e.kind === 'fixed' ? e.name : ''));
    expect(n).not.toContain('Ring flys');
    expect(n).not.toContain('Ring support hold, rings turned out');
    expect(WEEKS.standard.sessions[2].warmUp).toMatch(/ring support hold 2 × 15 s/);
  });
});

describe('lean push, pull and core day', () => {
  it('power first, pike push-ups while fresh, core before the triceps finisher', () => {
    const n = resolveWeek('lean', lv(1, 2, 3, 1)).sessions[2].exercises.map((e) => e.name);
    expect(n).toEqual([
      'Explosive pull-ups', 'Pike push-ups, feet raised', 'Ring dips', 'Ring rows, palms up', 'Tuck dragon flag',
      'Kneeling full-range rollouts', 'Ring push-up plus', 'Ring L-sit or tuck-sit hold', 'Ring skull crushers',
    ]);
  });
});

describe('supersets, short-on-time and progression prompts', () => {
  it('pairs non-competing exercises in both directions', () => {
    const legs = resolveWeek('standard', lv(1, 2, 3)).sessions[1].exercises;
    const pair = Object.fromEntries(legs.filter((e) => e.pair).map((e) => [e.name, e.pair]));
    expect(pair).toEqual({
      'Lying or seated leg curl': 'Standing calf raise (loaded)', 'Standing calf raise (loaded)': 'Lying or seated leg curl',
      'Hip abduction machine': 'Hip adduction machine', 'Hip adduction machine': 'Hip abduction machine',
    });
    const s1 = resolveWeek('standard', lv(1, 2, 3)).sessions[0].exercises;
    expect(s1[1].pair).toBe('Ring push-ups, feet raised');
    expect(s1[2].pair).toBe('Ring rows, feet raised');
    expect(s1[4].pair).toBe('Dumbbell lateral raises');
    expect(s1[5].pair).toBe('Ring face pulls');
    expect(s1[6].pair).toBeUndefined();
  });
  it('every standard session and the long lean sessions name a minimum', () => {
    expect(WEEKS.standard.sessions.map((x) => x.minimum)).toEqual([4, 4, 4, 5]);
    expect(WEEKS.lean.sessions[2].minimum).toBe(4);
    for (const k of /** @type {const} */ (['oncall', 'nights', 'deload'])) for (const x of WEEKS[k].sessions) expect(x.minimum).toBeUndefined();
  });
  it('every fixed exercise in the standard week has a progression prompt', () => {
    for (const s of resolveWeek('standard', lv(1, 2, 3)).sessions) {
      s.session.exercises.forEach((spec, i) => {
        if (spec.kind === 'fixed') expect(s.exercises[i].progress, spec.name).toBeTruthy();
        else expect(s.exercises[i].progress).toBeUndefined();
      });
    }
  });
  it('maintenance weeks show no progression prompts', () => {
    for (const k of /** @type {const} */ (['lean', 'oncall', 'nights', 'deload'])) {
      for (const s of resolveWeek(k, lv(1, 2, 3)).sessions) for (const e of s.exercises) expect(e.progress).toBeUndefined();
    }
  });
  it('the sleep rule cuts a set off heavy compound lifts and keeps isolation work', () => {
    const sleep = ROTA_RULES.find(([t]) => t === 'Sleep first.')?.[1];
    expect(sleep).toMatch(/take one set off the heavy compound lifts \(squats, dips and weighted pulls\)/);
    expect(sleep).toMatch(/Lighter isolation work can stay as written\.$/);
  });
});

describe('pull-up ladder: load on the bar first, rings for volume', () => {
  it('names steps 3 and 4 for what you actually do', () => {
    expect(LADDERS[1].steps.map((x) => x.name).slice(3)).toEqual(['Weighted pull-ups (bar)', 'Heavy weighted pull-ups, ring volume']);
  });
  it('heavy sets stay on the bar at steps 3 and 4; rings only appear in the step 4 volume block', () => {
    for (const lvl of [3, 4]) {
      const s1 = resolveWeek('standard', lv(1, lvl, 3)).sessions[0].exercises[0];
      expect(s1.name).toBe('Weighted pull-ups');
      expect(s1.name).not.toMatch(/ring/i);
    }
    expect(resolveWeek('standard', lv(1, 3, 3)).sessions[3].exercises[1].name).toBe('Pull-up EMOM');
    expect(resolveWeek('standard', lv(1, 4, 3)).sessions[3].exercises[1].name).toBe('Weighted ring pull-up EMOM');
  });
});

describe('no box needed', () => {
  it('countermovement jumps replace box jumps in the same slots, and nothing mentions a box', () => {
    const first = (/** @type {import('../program/types').WeekKey} */ k) => resolveWeek(k, lv(1, 2, 3)).sessions[1].exercises[0];
    expect(first('standard')).toMatchObject({ name: 'Countermovement jumps', dose: '4 × 4 reps', rest: '90 s' });
    expect(first('lean')).toMatchObject({ name: 'Countermovement jumps', dose: '3 × 4 reps' });
    expect(first('deload')).toMatchObject({ name: 'Countermovement jumps', dose: '2 × 3 reps' });
    for (const k of WEEK_ORDER) {
      const w = WEEKS[k];
      const text = JSON.stringify([w.notes, w.sessions.map((x) => [x.warmUp, x.exercises])]);
      expect(text).not.toMatch(/\bbox\b/i);
    }
  });
});

describe('hypertrophy pass on the standard week', () => {
  const week = () => resolveWeek('standard', lv(1, 2, 3, 1)).sessions.flatMap((s) => s.exercises);
  const setsOf = (/** @type {RegExp} */ re) => week().filter((e) => re.test(e.name)).reduce((n, e) => n + e.sets, 0);
  it('chest, side shoulders, quads, hamstrings and calves get more direct sets', () => {
    expect(setsOf(/^Ring dips$|^Ring push-ups, feet raised$/)).toBe(8);
    expect(setsOf(/lateral raises/)).toBe(6);
    expect(setsOf(/Back squat|Bulgarian|Leg press/)).toBe(10);
    expect(setsOf(/Romanian|leg curl/i)).toBe(8);
    expect(setsOf(/calf raise/)).toBe(6);
  });
  it('lateral raises are trained on two days, each paired with a different exercise', () => {
    const s = resolveWeek('standard', lv(1, 2, 3, 1)).sessions;
    expect(s[0].exercises.find((e) => e.name === 'Dumbbell lateral raises')?.pair).toBe('Ring face pulls');
    expect(s[2].exercises.find((e) => e.name === 'Dumbbell lateral raises')?.pair).toBe('Ring skull crushers');
  });
  it('pull-volume day: pulling first, then the leg top-up, then core; L-sits gone', () => {
    const n = resolveWeek('standard', lv(1, 2, 3, 1)).sessions[3].exercises.map((e) => `${e.name} ${e.sets}`);
    expect(n).toEqual([
      'Explosive pull-ups 4', 'Pull-up EMOM 8', 'Ring rows, palms up 3', 'Pike push-ups, feet raised 3', 'Leg press 3',
      'Seated leg curl 2', 'Standing calf raise (loaded) 3', 'Tuck dragon flag 3', 'Side plank 3',
    ]);
    expect(WEEKS.standard.sessions[3].name).toBe('Pull volume and legs');
  });
  it('hanging leg raises are gone everywhere; L-sits stay in the lean, on-call and deload weeks', () => {
    for (const k of WEEK_ORDER) expect(WEEKS[k].sessions.flatMap((s) => s.exercises).map((e) => (e.kind === 'fixed' ? e.name : ''))).not.toContain('Hanging leg raises');
    for (const k of /** @type {const} */ (['lean', 'oncall', 'deload'])) {
      expect(WEEKS[k].sessions.flatMap((s) => s.exercises).some((e) => e.kind === 'fixed' && e.name === 'Ring L-sit or tuck-sit hold'), k).toBe(true);
    }
  });
});
