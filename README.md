# Ring program (PWA)

A shift-work-friendly calisthenics program built around rings: five week types (standard, lean, on call,
nights, deload), four progression ladders (dragon flag, pull-ups, dips and push-ups, ab roller), per-set ticks,
per-session progress bars and per-exercise notes. Progress is saved in the browser only.
Zero-build at runtime: static files, React from a CDN.

## Layout

| Path | What |
|---|---|
| `program/` | Logic, no styling: `data.js` (weeks and ladders), `resolve.js` (`resolveExercise`), `state.js` (validation, versioned migration, persistence), `store.js`, `reference.js` (copy), `useProgram.js` |
| `ui/` | The interface: `App.js`, `html.js`, `ring.css` (all rules scoped under `.skin-ring`) |
| `legacy/` | The archived Mon–Sun program. Open `index.html?legacy=1` to see it |
| `docs/reference/` | The current prototype (`ring-program.html`), the briefs, and the earlier prototype |
| `tests/` | Vitest unit tests |

## Changing the program

Edit `program/data.js`. If you add, remove or reorder exercises in a week, ticks and notes (stored by position)
will move to the wrong exercise. Bump `STATE_VERSION` in `program/state.js`, add a mapping of old to new
positions alongside the existing `V1_TO_V2`, and add a test.

## Run locally

```bash
python3 serve.py        # then open http://127.0.0.1:8766/index.html
```

Add `?theme=light` or `?theme=dark` to force a colour scheme.

## Checks (dev tools only, need Node)

```bash
npm install
npm test
npm run typecheck
npm run lint
```

## Add to an iPhone home screen

Open the GitHub Pages URL in Safari, tap Share, then Add to Home Screen.
