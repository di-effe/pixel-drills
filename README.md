# Pixel Drills

A free, open-source, browser-based interactive course on pixel art foundations for
indie game makers: lines, shapes, outlines, value, shading, colour, anti-aliasing,
dithering, texture, tiles, characters and animation.

You draw in a real pixel art editor (Aseprite, LibreSprite, Pixelorama…). Pixel Drills
trains your eye with generated quizzes, sets drawing assignments, and auto-checks your
exported PNGs wherever a rule can be measured.

> Status: all 17 modules (M01 lines to M17 capstone) have lessons, authored items, generators and
> exercises. Theory is written by the project and not yet reviewed by a pixel art teacher: corrections welcome
> (use the *content error* issue template).

## What is in the box

- 12 question types (`mcq`, `dir-ring`, `pick-correct`, `spot-error`, `click-pixel`, `order`, `pair-match`,
  `slider-estimate`, `fix-pixels`, `draw-to-spec`, `compare-ab`, `anim-scrub`), all keyboard operable.
- Procedural generators (seeded, reproducible) plus authored items with variants and slots.
- Graders for exercise PNGs: canvas size, palette, orphans, doubles, line consistency, curves, circles,
  outlines, value spread, hue shift, light direction, pillow, banding, tile seams.
- Spaced repetition per skill, a dashboard, practice mode, a portfolio of attempts, review packets for a chat critique.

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

Runs fully offline; no CDNs, telemetry or accounts. Progress is stored in localStorage;
use Export/Import in the app to keep a backup.

## Add content

Content is data under `content/` (YAML and Markdown), validated by Zod schemas in
`src/core/schemas.ts`. You never need to touch engine code to add items, lessons or
exercises. See `CONTRIBUTING.md` and the formats in `CLAUDE.md` section 7.

New question types, generators and graders plug in through registries in
`src/core/registry.ts`: one file plus one registration line.

## Licences

- Code (everything outside `content/`): MIT, see `LICENSE`.
- Course content (`content/`): CC BY-SA 4.0, see `content/LICENSE`.
  Credit line: "Pixel Drills course content, CC BY-SA 4.0, by the Pixel Drills contributors".
