# Pixel Drills

A free, open-source, browser-based interactive course on pixel art foundations for
indie game makers: lines, shapes, outlines, value, shading, colour, anti-aliasing,
dithering, texture, tiles, characters and animation.

> [!WARNING]
> **Very early version, not ready for daily use.** Expect bugs, rough edges and unreviewed theory.
> Content and progress formats may still change, so a saved progress file or portfolio may stop loading.
> Feedback is welcome through the issue templates.

**Try it in your browser: <https://di-effe.github.io/pixel-drills/>**

![Home page: a welcome for new learners with a suggested start, today's session and the module map](docs/screenshot-home.png)

![A practice question: where is the light coming from?](docs/screenshot-practice.png)

![The built-in editor on an exercise, with the checks passing](docs/screenshot-editor.png)

You draw in a real pixel art editor (Aseprite, LibreSprite, Pixelorama…). Pixel Drills
trains your eye with generated quizzes, sets drawing assignments, and auto-checks your
exported PNGs wherever a rule can be measured.

> Status: all 17 modules (M01 lines to M17 capstone) have lessons, about 40 authored items each, procedural
> generators, exercises and a boss quiz. See `docs/content-status.md` for the counts. Theory is written by the project and not yet reviewed by a pixel art teacher: corrections welcome
> (use the *content error* issue template).

## What is in the box

- 12 question types (`mcq`, `dir-ring`, `pick-correct`, `spot-error`, `click-pixel`, `order`, `pair-match`,
  `slider-estimate`, `fix-pixels`, `draw-to-spec`, `compare-ab`, `anim-scrub`), all keyboard operable.
- Procedural generators (seeded, reproducible) plus authored items with variants and slots.
- Graders for exercise PNGs: canvas size, palette, orphans, doubles, line consistency, curves, circles,
  outlines, value spread, hue shift, light direction, pillow, banding, tile seams.
- Spaced repetition per skill, a dashboard with a mastery heat strip per module, practice mode, a timed boss quiz per
  module, a portfolio of attempts, and review packets you can paste into a chat for a critique.
- A mini pixel editor in the page: for repair and drawing drills (`fix-pixels`, `draw-to-spec`), and an optional
  drawing editor on exercises up to 64×64, so you can start without installing anything.
- Lessons with live demo widgets, linked from every answer's explanation.

## Run it

```sh
npm install
npm run dev          # development server
npm run build        # static site in dist/, servable by any static server
npm test             # unit tests
npm run content:check   # validate all content against the schemas (warns on unexplained distractors; add -- --strict to fail)
npm run content:status  # regenerate docs/content-status.md
npm run preview -- <generatorId> [count] [difficulty]   # contact sheet PNG in tools/out/
# UI smoke test in headless Chromium: see the header of tools/ui-smoke.mjs
```

`.github/workflows/pages.yml` publishes the build to GitHub Pages on every push to `main` (tests and
`content:check` must pass first). One-time setup: repo Settings > Pages > Source = "GitHub Actions".

Runs fully offline; no CDNs, telemetry or accounts. Progress is stored in localStorage;
use Export/Import in the app to keep a backup.

## Add content

Content is data under `content/` (YAML and Markdown), validated by Zod schemas in
`src/core/schemas.ts`. You never need to touch engine code to add items, lessons or
exercises. See `CONTRIBUTING.md` and the formats in `CLAUDE.md` section 7.

New question types, generators and graders plug in through registries in
`src/core/registry.ts`: one file plus one registration line. `CONTRIBUTING.md` walks through adding a generator
or a grader step by step.

## Docs

- `CLAUDE.md`: the project brief (scope, architecture, content formats, conventions).
- `docs/content-status.md`: counts per module (generated).
- `docs/decisions.md`: technical decisions that are not obvious from the code.
- `docs/STATUS.md`: work log and handoff notes for the next session.
- `CHANGELOG.md`: what changed per release.

## Licences

- Code (everything outside `content/`): MIT, see `LICENSE`.
- Course content (`content/`): CC BY-SA 4.0, see `content/LICENSE`.
  Credit line: "Pixel Drills course content, CC BY-SA 4.0, by the Pixel Drills contributors".
