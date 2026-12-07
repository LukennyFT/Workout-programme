// @ts-check
// Program content. Appendices A and B of the brief are the source; no styling in here.

/** @typedef {import('./types').Ladder} Ladder */
/** @typedef {import('./types').WeekType} WeekType */
/** @typedef {import('./types').WeekKey} WeekKey */
/** @typedef {import('./types').ExerciseSpec} ExerciseSpec */
/** @typedef {Extract<ExerciseSpec, { kind: 'fixed' }>} FixedSpec */
/** @typedef {import('./types').Variant} Variant */
/** @typedef {import('./types').LadderKey} LadderKey */

/** @type {Ladder[]} */
export const LADDERS = [
  {
    key: 'df',
    title: 'Dragon flag',
    steps: [
      { name: 'Lying tuck raises', moveUpWhen: '4 × 12 with a 3 s lowering and a flat lower back.' },
      { name: 'Tuck dragon flag', moveUpWhen: '4 × 8 with the hips fully lifted and no swinging.' },
      { name: 'Advanced tuck dragon flag', moveUpWhen: '4 × 6 clean.' },
      { name: 'Single-leg dragon flag', moveUpWhen: '4 × 5 on each leg.' },
      { name: 'Straddle dragon flag', moveUpWhen: '4 × 5 with straight legs.' },
      { name: 'Full dragon flag negatives', moveUpWhen: '5 × 4 with a 5 s lowering and a straight body from shoulders to toes.' },
      { name: 'Full dragon flag', moveUpWhen: 'You are here. Build reps and holds.' },
    ],
  },
  {
    key: 'pu',
    title: 'Pull-ups',
    steps: [
      { name: 'Eccentric pull-ups', moveUpWhen: 'One clean strict rep, or 5 × 3 eccentrics with a 5 s lowering.' },
      { name: 'Strict pull-ups, up to 5', moveUpWhen: 'A max of 6 strict reps.' },
      { name: 'Strict pull-ups, 6 to 9', moveUpWhen: 'A max of 10 strict reps.' },
      { name: 'Weighted pull-ups (bar)', moveUpWhen: '5 × 5 with 10 kg added.' },
      { name: 'Heavy weighted pull-ups, ring volume', moveUpWhen: 'You are here. Add weight slowly.' },
    ],
  },
  {
    key: 'push',
    title: 'Dips and push-ups',
    steps: [
      { name: 'Ring push-ups', moveUpWhen: '4 × 12 with steady rings.' },
      { name: 'Ring push-ups, feet raised', moveUpWhen: '4 × 10 with the hands turning out at the top.' },
      { name: 'Ring dip negatives', moveUpWhen: '4 × 5 with a 5 s lowering and a 30 s support hold.' },
      { name: 'Ring dips', moveUpWhen: '4 × 10 clean with the rings turned out.' },
      { name: 'Weighted ring dips', moveUpWhen: 'You are here. Add weight slowly.' },
    ],
  },
  {
    key: 'roller',
    title: 'Ab roller',
    note: 'No roller to hand? Ring fallouts on your knees, 3 × 8–10, are the fallback.',
    steps: [
      { name: 'Kneeling short-range rollouts', moveUpWhen: '3 × 12 with ribs down and no lower back sag.' },
      { name: 'Kneeling full-range rollouts', moveUpWhen: '3 × 10 without the hips dropping.' },
      { name: 'Kneeling rollouts, 2 s pause at full stretch', moveUpWhen: '3 × 8 with the pause.' },
      { name: 'Standing short-range rollouts', moveUpWhen: '3 × 8 with a straight body.' },
      { name: 'Standing full rollouts', moveUpWhen: 'You are here. Build reps slowly.' },
    ],
  },
];

/** @type {WeekKey[]} */
export const WEEK_ORDER = ['standard', 'lean', 'oncall', 'nights', 'deload'];

// ---- spec builders (plain data out) ----

/** @param {string} name @param {number} sets @param {string} reps @param {string} rest @param {string} cue @returns {FixedSpec} */
const fx = (name, sets, reps, rest, cue) => {
  /** @type {FixedSpec} */
  const spec = { kind: 'fixed', name, sets, dose: `${sets} × ${reps}`, rest, cue };
  if (PROGRESS[name]) spec.progress = PROGRESS[name];
  return spec;
};

/**
 * Alternate sets of two exercises that do not compete, resting after each pair. Saves time without cutting sets.
 * @param {FixedSpec} a @param {FixedSpec} b @returns {FixedSpec[]}
 */
const paired = (a, b) => [{ ...a, pair: b.name }, { ...b, pair: a.name }];

/** @param {LadderKey} ladder @param {Variant} variant @param {number} [sets] @returns {ExerciseSpec} */
const lad = (ladder, variant, sets) => (sets === undefined ? { kind: 'ladder', ladder, variant } : { kind: 'ladder', ladder, variant, sets });

const df = (/** @type {number} */ s) => lad('df', 'dragonFlag', s);
const heavyPull = (/** @type {number} */ s) => lad('pu', 'heavyPull', s);
const explosivePull = (/** @type {number} */ s) => lad('pu', 'explosivePull', s);
const volumeBlock = () => lad('pu', 'volumeBlock');
const mainPush = (/** @type {number} */ s) => lad('push', 'mainPush', s);
const abRoller = (/** @type {number} */ s) => lad('roller', 'abRoller', s);

const CUE = {
  rowsFeet: 'Rings at waist height, feet on a bench. Chest to the rings, 1 s squeeze, 2 s lowering.',
  rowsPalmsUp: 'Rings at waist height. Elbows tight to the ribs, curl the rings to your lower chest.',
  facePulls: 'Rings at head height. Pull toward your forehead with the elbows high.',
  curls: 'Stand tall with the elbows by your sides. Curl without swinging and take 2 s to lower.',
  cmj: 'Dip quickly and jump as high as you can, swinging the arms. Land softly on the balls of the feet, sink into the landing and hold it for 2 s. Reset fully before the next rep.',
  broad: 'Jump for distance and hold the landing for 2 s. Walk back between reps.',
  squat: 'Bar on the upper back, feet shoulder-width. Brace, squat to at least parallel and stand up with a flat back.',
  rdl: 'Slight bend in the knees. Push the hips back with the bar close to the legs until the hamstrings stretch, then drive the hips forward. Keep the back flat.',
  bss: 'Back foot on a bench, a dumbbell in each hand. 3 s lowering.',
  legCurl: 'Curl the weight up under control and take 3 s to lower it. Keep the hips on the pad.',
  abduct: 'Sit tall with the pads on the outside of the knees. Press out under control, pause for 1 s, then return slowly.',
  adduct: 'Sit tall with the pads on the inside of the knees. Squeeze in under control, pause for 1 s, then return slowly.',
  calf: 'Hold a dumbbell or use the machine. Full stretch at the bottom, pause for 1 s at the top, lower slowly.',
  calfPause: 'Hold a dumbbell or use the machine. Lower slowly into a full stretch and pause there for 2 s before rising. The pause takes the bounce out.',
  legPress: 'Feet shoulder-width in the middle of the platform. Lower until the knees are well bent without the lower back lifting off the pad, then press without locking the knees. Stop 1–2 reps short of failure.',
  seatedCurl: 'Sit tall or lean slightly forward so the hamstrings are stretched. Curl under control and take 3 s to lower.',
  ringPushUps: 'Rings a few centimetres off the floor, feet on a bench. Body straight, lower until the hands reach the chest, then press and turn the rings out at the top.',
  lateral: 'Slight bend in the elbows, lean a touch forward. Raise to shoulder height leading with the elbows and take 2 s to lower. Keep it light and strict, no swinging.',
  support: 'Arms straight, rings by your hips, palms facing forward. Add 5 s each week.',
  pike: 'Hips high, head travels between the hands.',
  pushPlus: 'Rings low, feet on the floor. At the top, push the rings away until the shoulder blades spread apart and hold for 1 s.',
  skull: 'Rings at chest height, lean forward with the arms angled slightly overhead. Bend the elbows to bring the forehead toward the hands, 3 s down, then extend. If your elbows ache, drop this one first.',
  sidePlank: 'On your forearm with the elbow under the shoulder. Lift the hips so the body is straight from head to feet and do not let them sag. Hold, then switch sides.',
  hollow: 'Lower back pinned to the floor, ribs down.',
  lsit: 'Arms locked, shoulders pushed down. Tuck if the legs will not stay straight.',
  clap: 'Push up off the floor hard. Rest fully. Swap for fast push-ups if your wrists complain.',
  hang: 'Shoulders active, ribs down.',
};

/**
 * How to make each fixed exercise harder once every set reaches the top of its range for two sessions running.
 * Ladder exercises progress through their ladders instead.
 * @type {Record<string, string>}
 */
const PROGRESS = {
  'Ring rows, feet raised': 'Raise the feet higher or lower the rings so the body is more horizontal.',
  'Ring rows, palms up': 'Walk the feet forward so the body is more horizontal.',
  'Ring face pulls': 'Lean back further while keeping the elbows high.',
  'Dumbbell biceps curls': 'Add 1–2 kg once every set reaches 12 reps.',
  'Countermovement jumps': 'Reach higher on a wall mark. Keep the reps low and rest fully.',
  'Broad jumps': 'Try to beat your best distance on the first rep. Keep the reps low.',
  'Back squat': 'Add 5 kg once every set reaches 8 reps.',
  'Romanian deadlift': 'Add 5 kg once every set reaches 10 reps.',
  'Dumbbell Bulgarian split squat': 'Add 2 kg per hand once every set reaches 10 reps per leg.',
  'Lying or seated leg curl': 'Add one plate once every set reaches 12 reps.',
  'Hip abduction machine': 'Add one plate once every set reaches 15 reps.',
  'Hip adduction machine': 'Add one plate once every set reaches 15 reps.',
  'Standing calf raise (loaded)': 'Add weight once every set reaches 15 reps.',
  'Leg press': 'Add 10 kg once every set reaches 15 reps.',
  'Seated leg curl': 'Add one plate once every set reaches 12 reps.',
  'Ring push-ups, feet raised': 'Once every set reaches 12, wear a weight vest or have a plate placed on your back. Start at 5 kg.',
  'Dumbbell lateral raises': 'Add 1–2 kg once every set reaches 20 reps.',
  'Ring support hold, rings turned out': 'Add 5 s each week up to 45 s.',
  'Pike push-ups, feet raised': 'Raise the feet higher, then move to ring pike push-ups.',
  'Ring push-up plus': 'Raise the feet on a bench once every set reaches 15 reps.',
  'Ring skull crushers': 'Lower the rings or step the feet back so you lean further.',
  'Hollow body rocks': 'Hold the arms and legs closer to the floor.',
  'Ring L-sit or tuck-sit hold': 'Straighten one leg, then both, as the tuck gets easy.',
  'Clap push-ups': 'Push higher off the floor. Keep the reps at 3 and rest fully.',
  'Dead hang': 'Add 10 s, then hold a light weight.',
  'Side plank': 'Add 5 s each week up to 60 s, then lift the top leg.',
};

const SCAP = ' Scapular push-ups 2 × 10: arms straight, push the floor away so the shoulder blades spread, then let them come back together.';

const rowsFeet = (/** @type {number} */ s, reps = '8–10') => fx('Ring rows, feet raised', s, reps, '90 s', CUE.rowsFeet);
const rowsPalmsUp = (/** @type {number} */ s) => fx('Ring rows, palms up', s, '10–12', '75 s', CUE.rowsPalmsUp);
const facePulls = (/** @type {number} */ s) => fx('Ring face pulls', s, '12–15', '60 s', CUE.facePulls);
const curls = (/** @type {number} */ s) => fx('Dumbbell biceps curls', s, '10–12', '60 s', CUE.curls);
const cmj = (/** @type {number} */ s, reps = '4 reps') => fx('Countermovement jumps', s, reps, '90 s', CUE.cmj);
const broad = (/** @type {number} */ s) => fx('Broad jumps', s, '3 reps', '90 s', CUE.broad);
const backSquat = (/** @type {number} */ s, /** @type {string} */ reps) => fx('Back squat', s, reps, '2–3 min', CUE.squat);
const rdl = (/** @type {number} */ s) => fx('Romanian deadlift', s, '8–10', '2 min', CUE.rdl);
const bss = (/** @type {number} */ s, /** @type {string} */ reps) => fx('Dumbbell Bulgarian split squat', s, reps, '90 s', CUE.bss);
const legCurl = (/** @type {number} */ s, /** @type {string} */ reps) => fx('Lying or seated leg curl', s, reps, '90 s', CUE.legCurl);
const hipAbduction = (/** @type {number} */ s) => fx('Hip abduction machine', s, '12–15', '60 s', CUE.abduct);
const hipAdduction = (/** @type {number} */ s) => fx('Hip adduction machine', s, '12–15', '60 s', CUE.adduct);
const calf = (/** @type {number} */ s) => fx('Standing calf raise (loaded)', s, '10–15', '60 s', CUE.calf);
const calfPause = (/** @type {number} */ s) => fx('Standing calf raise (loaded)', s, '10–15', '60 s', CUE.calfPause);
const legPress = (/** @type {number} */ s) => fx('Leg press', s, '10–15', '2 min', CUE.legPress);
const seatedCurl = (/** @type {number} */ s) => fx('Seated leg curl', s, '10–12', '60 s', CUE.seatedCurl);
const ringPushUps = (/** @type {number} */ s) => fx('Ring push-ups, feet raised', s, '8–12', '90 s', CUE.ringPushUps);
const lateral = (/** @type {number} */ s) => fx('Dumbbell lateral raises', s, '12–20', '60 s', CUE.lateral);
const support = (/** @type {number} */ s, /** @type {string} */ reps) => fx('Ring support hold, rings turned out', s, reps, '90 s', CUE.support);
const pike = (/** @type {number} */ s, /** @type {string} */ reps) => fx('Pike push-ups, feet raised', s, reps, '90 s', CUE.pike);
const pushPlus = (/** @type {number} */ s, /** @type {string} */ reps) => fx('Ring push-up plus', s, reps, '60 s', CUE.pushPlus);
const skull = (/** @type {number} */ s, reps = '10–12') => fx('Ring skull crushers', s, reps, '60 s', CUE.skull);
const sidePlank = (/** @type {number} */ s) => fx('Side plank', s, '20–40 s per side', '45 s', CUE.sidePlank);
const hollowRocks = (/** @type {number} */ s) => fx('Hollow body rocks', s, '15–20', '45 s', CUE.hollow);
const lsit = (/** @type {number} */ s) => fx('Ring L-sit or tuck-sit hold', s, '10–20 s', '60 s', CUE.lsit);
const clap = (/** @type {number} */ s) => fx('Clap push-ups', s, '3 reps', '90 s', CUE.clap);
const hang = (/** @type {number} */ s) => fx('Dead hang', s, '30 s', '45 s', CUE.hang);

/** @type {Record<WeekKey, WeekType>} */
export const WEEKS = {
  standard: {
    key: 'standard',
    name: 'Standard',
    meta: '4 sessions · 45–60 min',
    whenToUse:
      'Four free days, or three free days plus a short shift you can train around. This is the full program: pulling twice, pushing twice, legs twice (one full session and a shorter top-up), side shoulders twice and dragon flag work three times.',
    facts: [['Sessions', '4'], ['Length', '45–60 min'], ['Effort', '2 reps in reserve']],
    notes: [
      'Keep at least 48 hours between the two pull sessions, and between the legs session and the leg work on the pull-volume day.',
      'If you can only fit three of the four, use the lean week instead of dropping a random session.',
      'If your elbows start to ache, drop the skull crushers first.',
      'Short on time? Each session says which exercises to do first. Stop there rather than rushing the rest.',
    ],
    sessions: [
      {
        name: 'Pull strength and dragon flag',
        time: '60 min',
        warmUp: 'Scapular pull-ups 2 × 8, dead hang 2 × 20 s, hollow hold 2 × 20 s, then one light set of your first exercise.' + SCAP,
        minimum: 4,
        exercises: [heavyPull(5), ...paired(rowsFeet(4), ringPushUps(4)), df(4), ...paired(facePulls(3), lateral(3)), curls(3)],
      },
      {
        name: 'Legs and power',
        time: '60 min',
        warmUp: 'Ankle and hip circles for 2 min, glute bridges 2 × 12, bodyweight squats 2 × 10, pogo hops 2 × 20.',
        minimum: 4,
        exercises: [
          cmj(4), broad(3), backSquat(4, '5–8'), rdl(3), bss(3, '8–10 per leg'),
          ...paired(legCurl(3, '10–12'), calf(3)),
          ...paired(hipAbduction(3), hipAdduction(3)),
        ],
      },
      {
        name: 'Push and core',
        time: '45 min',
        warmUp: 'Shoulder circles, band or ring dislocates 2 × 10, ring support hold 2 × 15 s, push-ups 1 × 10.',
        minimum: 4,
        // Order matters: the moves you most want to progress come before the arms are tired.
        exercises: [clap(3), mainPush(4), df(2), abRoller(3), pushPlus(2, '10–15'), ...paired(skull(2), lateral(3))],
      },
      {
        name: 'Pull volume and legs',
        time: '60 min',
        warmUp: 'Scapular pull-ups 2 × 8, dead hang 2 × 20 s, one light explosive rep.' + SCAP,
        minimum: 5,
        // Pike push-ups live here so shoulders get a second, fresh pushing session each week.
        // The leg top-up gives quads, hamstrings and calves a second weekly session; it comes after the pulling.
        exercises: [
          explosivePull(4), volumeBlock(), rowsPalmsUp(3), pike(3, '6–10'), legPress(3),
          ...paired(seatedCurl(2), calfPause(3)), df(3), sidePlank(3),
        ],
      },
    ],
  },
  lean: {
    key: 'lean',
    name: 'Lean',
    meta: '3 sessions · 50 min',
    whenToUse: 'Three free days. Every movement pattern is still trained, with legs and power squeezed into one shorter session.',
    facts: [['Sessions', '3'], ['Length', '45–55 min'], ['Effort', '2 reps in reserve']],
    notes: [
      'Pull-ups and the dragon flag get two exposures instead of three.',
      'Take the sessions in order. Do not make up missed ones.',
    ],
    sessions: [
      {
        name: 'Pull and core',
        time: '45 min',
        warmUp: 'Scapular pull-ups 2 × 8, dead hang 2 × 20 s, hollow hold 2 × 20 s.' + SCAP,
        exercises: [heavyPull(4), rowsFeet(3), df(4), facePulls(3), hollowRocks(3)],
      },
      {
        name: 'Legs, power and push',
        time: '55 min',
        warmUp: 'Ankle and hip circles for 2 min, glute bridges 2 × 12, bodyweight squats 2 × 10, pogo hops 2 × 20.',
        exercises: [cmj(3), backSquat(3, '6–8'), legCurl(3, '8–10'), ...paired(hipAbduction(2), hipAdduction(2)), mainPush(3), support(2, '20–30 s')],
      },
      {
        name: 'Push, pull and core',
        time: '60 min',
        warmUp: 'Shoulder circles, ring dislocates 2 × 10, scapular pull-ups 2 × 8, ring support hold 2 × 15 s.' + SCAP,
        minimum: 4,
        // Power first, then pike push-ups while fresh; core before the triceps finisher.
        exercises: [explosivePull(3), pike(3, '6–8'), mainPush(4), rowsPalmsUp(4), df(3), abRoller(3), pushPlus(2, '10–15'), lsit(3), skull(3)],
      },
    ],
  },
  oncall: {
    key: 'oncall',
    name: 'On call',
    meta: '2 sessions · 35 min',
    whenToUse:
      'Long days on site with no chance of getting to the gym in between. Training happens at the edges: the day before the run starts and the first day after it ends, or before a shift if you can do it without cutting into sleep.',
    facts: [['Sessions', '2 plus ward snacks'], ['Length', '30–35 min'], ['Effort', '2–3 reps in reserve']],
    notes: [
      'Best slots are the day before the run and the first day after it. Skip a post-shift session if you are wiped out. Sleep beats a rushed workout.',
      'No jumps or heavy dragon flag attempts straight after a long day. Only train hard when you are alert.',
      'Expect to maintain, not progress. That is the right target for this week.',
    ],
    snacks: [
      ['Stair calf raises', '2 × 15 per leg on a step while you wait for a lift or a handover.'],
      ['Split squats', '2 × 10 per leg in a quiet corridor or side room.'],
      ['Wall or desk push-ups', '2 × 12 in a real gap in the day.'],
      ['Hollow or plank hold', '2 × 30 s in a quiet room, only if there is a genuine gap.'],
      ['Eat properly', 'A thirteen-hour day is where protein goes missing. Pack it the night before.'],
    ],
    sessions: [
      {
        name: 'Upper body and core',
        time: '35 min',
        warmUp: 'Scapular pull-ups 2 × 8, dead hang 2 × 20 s, ring support hold 2 × 15 s.' + SCAP,
        exercises: [heavyPull(4), mainPush(3), df(4), rowsFeet(3), hollowRocks(3)],
      },
      {
        name: 'Legs and power',
        time: '35 min',
        warmUp: 'Ankle and hip circles for 2 min, glute bridges 2 × 12, pogo hops 2 × 20.',
        exercises: [broad(3), bss(4, '6–8 per leg'), explosivePull(3), legCurl(3, '10'), ...paired(hipAbduction(2), hipAdduction(2)), lsit(3)],
      },
    ],
  },
  nights: {
    key: 'nights',
    name: 'Nights',
    meta: '1 session · 30 min',
    whenToUse: 'A run of nights, or any week where sleep is the priority. The goal is to keep what you have built, not to add to it.',
    facts: [['Sessions', '1 plus snacks'], ['Length', '30 min'], ['Effort', '3 reps in reserve']],
    notes: [
      'Train once, after you have slept, ideally on the first day off after the run.',
      'With under six hours of sleep, skip the jumps and swap dragon flag reps for slow tuck raises.',
    ],
    snacks: [
      ['Ward snacks', 'Stair calf raises 2 × 15 per leg, split squats 2 × 10 per leg, or wall push-ups 2 × 12, only in a real gap. Stay well short of tired.'],
      ['Mobility', '5 min of hip flexor stretches and thoracic rotations before bed.'],
      ['Eat properly', 'Pack protein for the shift. Long days are where it goes missing.'],
    ],
    sessions: [
      {
        name: 'Whole body minimum',
        time: '30 min',
        warmUp: 'Scapular pull-ups 2 × 8, dead hang 1 × 20 s, bodyweight squats 1 × 10.' + SCAP,
        exercises: [heavyPull(3), mainPush(3), df(3), bss(2, '6–8 per leg'), broad(2), hang(2)],
      },
    ],
  },
  deload: {
    key: 'deload',
    name: 'Deload',
    meta: '3 sessions · 35 min',
    whenToUse:
      'Every third hard week, when two sessions in a row go backwards, or when elbows and shoulders feel grumpy. Same movements, about half the sets, and no maximal attempts.',
    facts: [['Sessions', '3'], ['Length', '30–35 min'], ['Effort', '3–4 reps in reserve']],
    notes: [
      'Keep positions and weights the same as the week before. Cut sets, not technique.',
      'Keep the jumps easy and stop every one well short of your best.',
    ],
    sessions: [
      {
        name: 'Pull and core, easy',
        time: '35 min',
        warmUp: 'Scapular pull-ups 2 × 8, dead hang 2 × 20 s.' + SCAP,
        exercises: [
          heavyPull(3),
          fx('Ring rows, feet raised', 2, '8', '90 s', 'Easy pace, 2 s lowering.'),
          df(2),
          facePulls(2),
          hollowRocks(2),
        ],
      },
      {
        name: 'Legs and push, easy',
        time: '45 min',
        warmUp: 'Ankle and hip circles for 2 min, glute bridges 2 × 12, ring support hold 2 × 15 s.',
        exercises: [cmj(2, '3 reps'), backSquat(2, '5'), legCurl(2, '8'), ...paired(hipAbduction(2), hipAdduction(2)), mainPush(3), pushPlus(2, '10'), support(2, '20 s'), skull(2, '8'), calf(2)],
      },
      {
        name: 'Skills and mobility',
        time: '30 min',
        warmUp: 'Five easy minutes of shoulder and hip circles.',
        exercises: [
          support(3, '20 s'),
          df(3),
          hang(3),
          fx('Ring L-sit or tuck-sit hold', 2, '10–20 s', '60 s', CUE.lsit),
          { kind: 'fixed', name: 'Mobility', sets: 1, dose: '10 min', rest: '', cue: 'Hip flexor stretch, thoracic rotations, shoulder extension stretch. Breathe slowly.' },
        ],
      },
    ],
  },
};
