// @ts-check
// Muscles worked by each exercise. "main" muscles do most of the work and limit the set;
// "secondary" muscles assist or stabilise. Keys match the m-<key> classes in ui/bodyMap.js.

/** @typedef {keyof typeof MUSCLE_LABELS} MuscleKey */
/** @typedef {{ main: MuscleKey[], secondary: MuscleKey[] }} MuscleSet */

export const MUSCLE_LABELS = /** @type {const} */ ({
  chest: 'Chest',
  frontDelts: 'Front shoulders',
  sideDelts: 'Side shoulders',
  rearDelts: 'Rear shoulders',
  traps: 'Traps',
  upperBack: 'Upper back',
  lats: 'Lats',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  abs: 'Abs',
  obliques: 'Obliques',
  serratus: 'Serratus',
  lowerBack: 'Lower back',
  hipFlexors: 'Hip flexors',
  glutes: 'Glutes',
  abductors: 'Hip abductors',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  adductors: 'Adductors',
  calves: 'Calves',
});

/** @type {MuscleSet} */
const PULL_UP = { main: ['lats'], secondary: ['biceps', 'upperBack', 'rearDelts', 'forearms'] };
/** @type {MuscleSet} */
const DRAGON_FLAG = { main: ['abs'], secondary: ['obliques', 'hipFlexors', 'lats'] };
/** @type {MuscleSet} */
const ROLLOUT = { main: ['abs'], secondary: ['lats', 'obliques', 'triceps'] };
/** @type {MuscleSet} */
const PUSH_UP = { main: ['chest'], secondary: ['frontDelts', 'triceps', 'serratus', 'abs'] };
/** @type {MuscleSet} */
const DIP = { main: ['chest', 'triceps'], secondary: ['frontDelts'] };
/** @type {MuscleSet} */
const LEG_CURL = { main: ['hamstrings'], secondary: ['calves'] };

/** @type {Record<string, MuscleSet>} */
export const EXERCISE_MUSCLES = {
  // Pulling
  'Eccentric pull-ups': PULL_UP,
  'Jumping pull-ups': PULL_UP,
  'Strict pull-ups': PULL_UP,
  'Weighted pull-ups': PULL_UP,
  'Explosive pull-ups': PULL_UP,
  'Pull-up EMOM': PULL_UP,
  'Weighted ring pull-up EMOM': PULL_UP,
  'Dead hang': { main: ['forearms'], secondary: ['lats', 'upperBack'] },
  'Ring rows, feet raised': { main: ['upperBack', 'lats'], secondary: ['biceps', 'rearDelts', 'forearms', 'traps'] },
  'Ring rows, palms up': { main: ['lats', 'upperBack', 'biceps'], secondary: ['rearDelts', 'forearms'] },
  'Ring face pulls': { main: ['rearDelts', 'upperBack'], secondary: ['traps', 'biceps'] },
  'Dumbbell biceps curls': { main: ['biceps'], secondary: ['forearms'] },
  'Dumbbell lateral raises': { main: ['sideDelts'], secondary: ['traps', 'frontDelts'] },

  // Pushing
  'Ring push-ups': PUSH_UP,
  'Ring push-ups, feet raised': PUSH_UP,
  'Ring push-up plus': { main: ['serratus'], secondary: ['chest', 'frontDelts', 'triceps', 'abs'] },
  'Clap push-ups': { main: ['chest', 'triceps'], secondary: ['frontDelts', 'abs'] },
  'Ring dip negatives': DIP,
  'Ring dips': DIP,
  'Weighted ring dips': DIP,
  'Ring support hold, rings turned out': { main: ['triceps', 'chest'], secondary: ['frontDelts', 'abs'] },
  'Pike push-ups, feet raised': { main: ['frontDelts'], secondary: ['triceps', 'sideDelts', 'traps'] },
  'Ring skull crushers': { main: ['triceps'], secondary: ['abs'] },

  // Core
  'Lying tuck raises': { main: ['abs'], secondary: ['obliques', 'hipFlexors'] },
  'Tuck dragon flag': DRAGON_FLAG,
  'Advanced tuck dragon flag': DRAGON_FLAG,
  'Single-leg dragon flag': DRAGON_FLAG,
  'Straddle dragon flag': DRAGON_FLAG,
  'Full dragon flag negatives': DRAGON_FLAG,
  'Full dragon flag': DRAGON_FLAG,
  'Kneeling short-range rollouts': ROLLOUT,
  'Kneeling full-range rollouts': ROLLOUT,
  'Kneeling rollouts, 2 s pause at full stretch': ROLLOUT,
  'Standing short-range rollouts': ROLLOUT,
  'Standing full rollouts': ROLLOUT,
  'Hollow body rocks': { main: ['abs'], secondary: ['hipFlexors', 'obliques'] },
  'Side plank': { main: ['obliques'], secondary: ['abs', 'abductors'] },
  'Ring L-sit or tuck-sit hold': { main: ['abs', 'hipFlexors'], secondary: ['triceps', 'quads'] },

  // Legs and power
  'Back squat': { main: ['quads', 'glutes'], secondary: ['adductors', 'lowerBack'] },
  'Romanian deadlift': { main: ['hamstrings', 'glutes'], secondary: ['lowerBack', 'adductors', 'forearms'] },
  'Dumbbell Bulgarian split squat': { main: ['quads', 'glutes'], secondary: ['adductors', 'abductors'] },
  'Leg press': { main: ['quads', 'glutes'], secondary: ['adductors'] },
  'Seated leg curl': LEG_CURL,
  'Lying or seated leg curl': LEG_CURL,
  'Standing calf raise (loaded)': { main: ['calves'], secondary: [] },
  'Hip abduction machine': { main: ['abductors'], secondary: [] },
  'Hip adduction machine': { main: ['adductors'], secondary: [] },
  'Countermovement jumps': { main: ['quads', 'glutes', 'calves'], secondary: ['hamstrings'] },
  'Broad jumps': { main: ['glutes', 'quads'], secondary: ['hamstrings', 'calves'] },
};

/**
 * Muscles for an exercise, or null for work with no muscle focus (mobility).
 * @param {string} name
 * @returns {MuscleSet | null}
 */
export function musclesFor(name) {
  return EXERCISE_MUSCLES[name] ?? null;
}

/**
 * Readable list, e.g. "Lats, biceps and upper back".
 * @param {MuscleKey[]} keys
 */
export function muscleList(keys) {
  const words = keys.map((k, i) => (i === 0 ? MUSCLE_LABELS[k] : MUSCLE_LABELS[k].charAt(0).toLowerCase() + MUSCLE_LABELS[k].slice(1)));
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
