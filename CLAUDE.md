# CLAUDE.md — Pixel Drills: an interactive pixel art course

> Repository and package name: `pixel-drills`. Display name: "Pixel Drills".

This file is the standing brief for every Claude session working on this repository.
Read it fully before doing anything, then read `docs/STATUS.md` (current task, to-do list,
handoff notes). Sessions run long: chain tasks from STATUS (commit after each) until the session reaches about 200k tokens, then update STATUS and say it is safe to `/clear`. When a decision here conflicts with a direct
request from the user in the session, the user wins. Afterwards, update this file
so the decision sticks (see "Keeping this file alive").

---

## 1. What we are building

**Pixel Drills** is a free, open-source, browser-based interactive course that teaches
the classic foundations of pixel art for indie games: lines, shapes, outlines, value,
light and shading, colour, anti-aliasing, dithering, texture, clusters, readability,
tiles, characters and animation.

It is self-contained: it doesn't depend on, or refer to, any other course. Drawing
happens in a real pixel art editor (Aseprite is the reference; LibreSprite, Pixelorama
and others work too). Pixel Drills trains the eye with quizzes, gives drawing
assignments to do in the editor, and auto-checks the resulting PNGs wherever a rule
can be checked by code.

### Who it is for
- Adults starting from zero art skill, typically with some technical background
  (developers, hobbyist game makers). They want to understand *why*, so give the
  theory without dumbing it down.
- Their goal is to go "from zero to decent", making assets for their own 2D indie
  games. Game-ready conventions matter: fixed grid sizes, tileable tiles, sprite sheets.
- It must run fully offline on localhost in any modern browser (Chromium and
  Firefox are the test targets) on Linux, macOS and Windows.

### Core design principles (non-negotiable)
1. **No memorisation possible.** Most exercises are *procedurally generated* from
   parameters, and authored items get randomised variants. The learner should rarely
   see the exact same item twice. Target scale is in section 8.
2. **Theory while doing.** Every question, right or wrong, ends with a short
   explanation that names the principle. Feedback teaches; it doesn't just grade.
3. **Content is data, not code.** Lessons, question banks and exercise specs live in
   content packs (YAML/Markdown) that are validated against schemas. Adding content
   must never require touching engine code.
4. **Extensible by design.** New question types, generators, graders and modules
   plug in through registries. The user, or a future Claude session, can inject
   content packs at any time.
5. **Honest auto-grading.** Only auto-grade what can be measured reliably (line
   segment ratios, orphan pixels, palette size, value contrast, tile seams…).
   Anything aesthetic goes to a self-review rubric, or gets exported as a review
   packet for Claude to critique in chat.
6. **Small sessions.** A daily session of 10–20 minutes must be useful, so spaced
   repetition decides what comes up.

---

## 2. Tech stack (default; change only with the user's OK)

- **TypeScript + Vite**, no UI framework. Plain DOM plus a few small helpers. Keep
  dependencies minimal and pinned.
- **Canvas 2D** for all pixel rendering. Logical pixel buffers are scaled with
  `image-rendering: pixelated`, never smoothed.
- **YAML** for authored content (`yaml` package). **Zod** schemas validate it at build
  and test time.
- **Vitest** for unit tests: generators, graders, the scheduler, schema validation.
- **Playwright** (optional, phase 2) for screenshot checks of the renderers.
- **Persistence:** localStorage (wrapped in try/catch) plus **Export/Import progress
  as JSON**, so nothing is lost if the browser storage is cleared.
- Runs with `npm run dev`. `npm run build` produces a static `dist/` that can be
  served by any static server.
- **Deterministic randomness:** every generated item comes from a **seeded PRNG**
  (e.g. mulberry32), so any item can be reproduced from `{generatorId, seed, params}`.
  This matters for bug reports and for "show me that question again".

---

## 3. Repository layout

```
pixel-drills/
├─ CLAUDE.md                  ← this file
├─ README.md                  ← what it is, how to run, how to add content
├─ reference/
│  └─ shading-quiz.html       ← first prototype (light direction quiz); reuse its renderer ideas
├─ content/                   ← ALL course content lives here (data only)
│  ├─ packs/
│  │  ├─ core/                ← the main course, one folder per module
│  │  │  ├─ 01-lines/
│  │  │  │  ├─ module.yaml    ← module metadata, skills, lesson order
│  │  │  │  ├─ lessons/*.md   ← theory pages (Markdown + embedded demos)
│  │  │  │  ├─ items/*.yaml   ← authored questions (banks)
│  │  │  │  └─ exercises/*.yaml ← Aseprite assignments + grading specs
│  │  │  └─ …
│  │  └─ community/ | extra/ ← optional packs, same structure
│  ├─ palettes/*.yaml         ← palettes used by generators (name, colours, source)
│  └─ sprites/*.png           ← hand-made reference sprites/tiles used by items
├─ src/
│  ├─ core/                   ← rng, types, registries, content loader, schemas
│  ├─ render/                 ← pixel buffer, palette ramps, shape/lighting renderers
│  ├─ generators/             ← procedural question generators (one file each)
│  ├─ graders/                ← pixel analysis + auto-grading rules (one file each)
│  ├─ questions/              ← question-type UIs (one file each)
│  ├─ srs/                    ← spaced repetition scheduler + mastery model
│  ├─ ui/                     ← app shell, lesson reader, session runner, dashboard
│  └─ main.ts
├─ tests/
└─ tools/
   ├─ validate-content.ts     ← `npm run content:check`
   ├─ preview-generator.ts    ← renders N samples of a generator to a contact sheet
   └─ new-item.ts             ← scaffolds a new item/exercise file
```

---

## 4. Architecture

### 4.1 Registries (the extension points)
Everything pluggable registers itself by id. The content refers only to ids.

| Registry      | What it holds                                         | Example ids |
|---------------|-------------------------------------------------------|-------------|
| `questionTypes` | UI + answer checking for one interaction style      | `mcq`, `dir-ring`, `pick-correct`, `spot-error`, `click-pixel`, `fix-pixels`, `order`, `pair-match`, `slider-estimate`, `draw-to-spec` |
| `generators`  | Functions `(rng, params, ctx) → QuestionInstance`     | `light-direction`, `line-ratio-jaggies`, `orphan-pixels`, `ramp-sort-by-value` |
| `graders`     | Functions `(image, spec) → GradeResult`               | `palette-count`, `orphans`, `line-consistency`, `doubles`, `tile-seams` |
| `renderers`   | Procedural drawing helpers used by generators         | `sphere`, `cube`, `cylinder`, `cone`, `torus`, `line`, `circle`, `tile` |

A new question type or generator = one new file plus one registration line. No
switch statements spread around the codebase.

### 4.2 The question instance (common contract)
Every question, authored or generated, becomes a `QuestionInstance`:

```ts
interface QuestionInstance {
  id: string;                 // stable: `${source}:${itemId|generatorId}:${seed}`
  skill: string[];            // skill ids it trains, e.g. ["shading.light-direction"]
  type: string;               // questionTypes registry id
  difficulty: 1|2|3|4|5;
  prompt: string;             // Markdown
  payload: unknown;           // type-specific (images, options, grid, target…)
  answer: unknown;            // type-specific
  explain: {                  // ALWAYS present
    correct: string;          // why the right answer is right (principle named)
    perOption?: Record<string,string>; // why each distractor is wrong
    lessonRef?: string;       // link to the lesson section
  };
  provenance: { generatorId?: string; seed?: number; params?: object; itemFile?: string };
}
```

### 4.3 Skills and the mastery model
- Skills are hierarchical ids: `lines.ratios`, `lines.jaggies`, `shading.pillow`,
  `colour.hue-shift`, and so on. Each module declares its skills in `module.yaml`.
- Each skill keeps a mastery score from 0 to 1, updated per answer and weighted by
  difficulty and response time. A skill is "mastered" at ≥ 0.85 across ≥ 20 answers
  in ≥ 3 distinct sessions.
- **Scheduler:** Leitner boxes or SM-2-lite per *skill* (not per item, since items
  are mostly generated). A session mixes about 60% due reviews, 30% the current
  module and 10% interleaved older skills. Difficulty adapts per skill (2 right in a
  row → +1, 1 wrong → −1).
- **Anti-repeat:** never show the same `id` twice within 30 days. For authored
  items, always randomise option order and pick a variant.

### 4.4 Pixel analysis toolkit (`src/graders/analysis/`)
Shared functions that the graders and some generators use. Write them once, test them
thoroughly:
- palette extraction and colour count (ignoring transparency)
- connected components / clusters (4- and 8-connectivity)
- orphan pixels (single pixels whose colour differs from all 8 neighbours)
- outline detection, and line tracing into run-length segments
- **segment ratio analysis:** for a traced line, the list of run lengths, whether it
  follows a consistent pattern (1:1, 2:1, 3:1, monotonic for curves), and where the
  **jaggies** are (inconsistent runs)
- **doubles / L-corners** in 1-px lines (pixels that make a line look 2 px thick)
- **banding:** adjacent ramp colours running parallel to the outline with equal width
- **pillow shading heuristic:** brightness correlates with distance from the shape's
  centroid more than with any light direction
- **light direction estimate:** fit the brightness gradient to a direction and
  compare it with the expected one
- **value analysis:** luminance per colour (use OKLab L or a relative luminance),
  contrast between adjacent clusters, the grayscale readability test
- **hue shift check:** is hue rotating consistently along a ramp?
- **tile seams:** compare opposite edges; render a 3×3 repeat for visual review
- **animation helpers:** frame difference maps, pixel count per frame, "boiling"
  detection

### 4.5 PNG exercise flow (editor → Pixel Drills)
1. An exercise card describes the task (canvas size, palette, constraints, a
   reference) and shows the **checklist** the grader will apply.
2. The learner draws it in Aseprite (or another editor) and exports a PNG at 1× scale.
3. They drop the PNG into Pixel Drills. It checks the size and palette, runs the
   graders, and shows the results as an annotated overlay. Problem pixels are
   circled: orphans in red, jaggies in orange, doubles in yellow.
4. The non-auto-checkable criteria appear as a **self-review rubric** (yes/no
   checkboxes with an example image for each).
5. **"Export review packet":** copies a Markdown block (exercise spec, grader
   results, rubric answers) to the clipboard and saves the PNG, ready to paste into
   a Claude chat for critique. Claude's feedback can be pasted back and is stored
   with the attempt.
6. All attempts are kept in IndexedDB with a timestamp, forming a **portfolio /
   progress gallery** so learners can see themselves improve. It's included in the
   progress export.

**Built-in editor (optional):** for canvases up to 64×64 the exercise page also offers "Draw it here": a small
editor (pencil, eraser, line, rectangles, fill, eyedropper, palette from the exercise, draft kept in the browser,
PNG import/download) whose result goes through the same checks, overlay, rubric and portfolio. It is a starter for
learners without an editor, not a replacement for Aseprite: no layers or frames, and animation or large canvases stay external.

Phase 2 (optional): read `.aseprite` files directly (layers and frames) and/or ship
an Aseprite Lua script that exports the current sprite plus metadata into a
watched folder.

---

## 5. Question types (implement in this order)

| # | Type id | Interaction | Typical use |
|---|---------|-------------|-------------|
| 1 | `mcq` | Pick one (or several) of N text/image options | Theory checks, terminology |
| 2 | `dir-ring` | Click one of 8 (or 16) light positions around a stage | Light direction |
| 3 | `pick-correct` | 2–6 images, pick the correct one | Shading, lines, AA, palettes |
| 4 | `spot-error` | One image, choose which error it has (or "none") | Pillow, banding, jaggies, wrong cast shadow |
| 5 | `click-pixel` | Click the offending pixel(s) on a zoomed grid; tolerance radius | Orphans, jaggies, doubles, a broken tile seam |
| 6 | `order` | Drag to sort | Ramp by value, animation frames, darkest to lightest |
| 7 | `pair-match` | Match items in two columns | Material to texture, term to example |
| 8 | `slider-estimate` | Estimate a value (e.g. luminance %, angle) | Training the value eye |
| 9 | `fix-pixels` | A mini editor on a small grid with a fixed palette; fix the mistake; graded by rules | Repair a jaggy line, remove banding, add a selective outline |
| 10 | `draw-to-spec` | Draw a small sprite in the in-app mini editor or in Aseprite (PNG); auto-graded where possible | Circles at a given size, a ramp, a 16×16 item |
| 11 | `compare-ab` | Two versions; "which reads better at 1× zoom, and why?" | Readability, silhouette, contrast |
| 12 | `anim-scrub` | A frame strip with a playable preview; identify the wrong frame or timing | Animation timing, arcs, boiling |

Every type must support: keyboard operation, a "show hint" option (which reduces the
score), a "show theory" link, and **toggling zoom between 1× and large**, because
judging at game scale is a core skill.

---

## 6. Curriculum (modules, skills, content)

The order goes from the simplest marks (lines) to complete scenes, with each module
building on the previous ones. Each module has: **lessons** (short theory
pages with interactive demos), **item banks** (authored), **generators**
(procedural), **Aseprite exercises** (with graders and a rubric), and a **boss
check** (a mixed, timed quiz plus one drawing exercise). The boss unlocks the next
module, though learners can always skip ahead.

### M00 — Setup & the medium
Skills: `medium.resolution`, `medium.zoom`, `medium.aseprite-setup`
- What pixel art is: deliberate placement and a limited palette; native resolution
  versus scaled display; integer scaling only.
- Canvas sizes for games: 8, 16, 32, 64; picking a sprite size and a tile size; the
  pixel density (texel) consistency rule (never mix scales in one scene).
- Aseprite setup: pixel-perfect pencil, grid, tiled mode, palette, indexed mode,
  reference layers, the preview window at 1×.
- Exercises: set up a 16×16 workspace with a palette; export at 1× and scaled.

### M01 — Lines
Skills: `lines.straight`, `lines.ratios`, `lines.jaggies`, `lines.doubles`, `lines.curves`, `lines.weight`
- Run lengths and ratios (1:0, 1:1, 2:1, 3:1, n:1); why consistent runs read as
  straight; jaggies; doubles (L-corners) and pixel-perfect lines.
- Curves: monotonic run lengths (e.g. 3-2-1-1-2-3), never "1-3-1"; slowing and
  speeding up.
- Line weight and when to break the rules on purpose (style, AA later).
- Generators: `line-ratio-jaggies` (spot or click the jaggy), `line-pick-clean`
  (pick the cleanest of 4 lines at random angles), `curve-monotonic` (is this curve
  smooth?), `doubles-click` (click the extra pixels), `fix-line` (repair it in the
  mini editor).
- Exercises: draw lines at 6 given ratios; draw 3 curves; an arc pack.

### M02 — Shapes & circles
Skills: `shapes.circles`, `shapes.primitives`, `shapes.silhouette`
- Circles at sizes 3 to 32, built from squares by trimming corners; ellipses;
  symmetric versus organic shapes.
- Building objects from primitives; silhouette first.
- Generators: `circle-pick-best` (sizes 5–24), `circle-click-bump`,
  `silhouette-guess` (identify an object from its silhouette alone).
- Exercises: circles from 4 to 16 px; three items using primitives only.

### M03 — Outlines
Skills: `outline.full`, `outline.selective`, `outline.inner`, `outline.colour`
- Full black versus coloured outlines; selective outlining (sel-out) following the
  light; inner lines and how they define form; outlines and readability at small
  sizes.
- Generators: `outline-style-identify`, `selout-pick-correct` (which sel-out matches
  the light?), `outline-doubles-click`.
- Exercises: outline the same sprite three ways.

### M04 — Value, contrast & readability
Skills: `value.scale`, `value.contrast`, `value.grayscale-test`, `value.space`
- Value versus colour; value scales (3–7 steps); local versus global contrast;
  positive and negative space; the grayscale test; focal points through contrast.
- Generators: `value-order` (sort swatches by luminance, including tricky
  saturated hues like yellow versus blue), `slider-luminance`, `grayscale-match`
  (which grayscale is this colour image?), `readability-ab`.
- Exercises: shade an object using only 4 grays; the same sprite readable at 1×.

### M05 — Light & shading  (the prototype lives here)
Skills: `shading.light-direction`, `shading.forms`, `shading.terminator`, `shading.core-shadow`, `shading.reflected`, `shading.cast-shadow`, `shading.ambient-occlusion`, `shading.pillow`, `shading.banding`, `shading.multiple-lights`, `shading.materials`
- One consistent light source; the form tones: highlight, light, halftone,
  terminator, core shadow, reflected light, cast shadow, occlusion shadow.
- Forms: sphere, cube, cylinder, cone, torus, and complex shapes built from them.
- Errors: pillow shading, banding, mixed light directions, a cast shadow on the
  wrong side, a reflected light that's too bright.
- Generators (extend the prototype renderer: normals → Lambert → quantised bands):
  - `light-direction` (dir-ring, 8 or 16 directions, plus elevation for hard mode)
  - `light-pick-correct` (correct versus mirrored versus pillow versus random)
  - `shading-spot-error` (none / pillow / castWrong / mixedHighlight / banding /
    reflectedTooBright / noCoreShadow)
  - `tone-click` (click the core shadow, the reflected light, the highlight)
  - `multi-object-consistency` (3 objects in a scene, one is lit inconsistently: click it)
- Exercises: shade sphere, cube and cylinder under top-left light; the same sphere
  under 4 lights; fix pillow shading.

### M06 — Colour & palettes
Skills: `colour.hsv`, `colour.ramps`, `colour.hue-shift`, `colour.saturation`, `colour.temperature`, `colour.harmony`, `colour.palette-limits`
- Hue, saturation and value as separate controls; building ramps; hue shifting
  (shadows cooler or toward the blues and purples, highlights warmer); avoiding
  muddy and oversaturated colours; harmonies (analogous, complementary,
  triadic); limited palettes and shared ramps; using Lospec palettes.
- Generators: `ramp-pick-best` (straight-brightness versus hue-shifted), `ramp-order`,
  `ramp-odd-one-out`, `harmony-identify`, `temperature-sort`, `palette-swap-ab`.
- Exercises: build 3 ramps of 5 colours with hue shift; recolour a sprite with a
  16-colour Lospec palette.

### M07 — Anti-aliasing
Skills: `aa.manual`, `aa.when-not`, `aa.outline`
- Manual AA on curves and lines using intermediate colours; AA against outlines;
  when not to (sprites seen on varied backgrounds, tiny sizes); over-AA blur.
- Generators: `aa-pick-correct`, `aa-overdone-spot`, `aa-click-missing`.
- Exercises: AA a curve and a circle; compare at 1×.

### M08 — Dithering
Skills: `dither.patterns`, `dither.when`, `dither.gradients`, `dither.texture`
- Checkerboard 50%, ordered (Bayer) patterns, stylised dithering, dithering as
  texture versus gradient; why games use it sparingly; dithering and animation.
- Generators: `dither-identify-pattern`, `dither-good-bad` (noisy versus clean),
  `dither-percentage` (estimate coverage).
- Exercises: a 3-tone gradient with dithering; a dithered sky.

### M09 — Clusters, noise & texture/materials
Skills: `clusters.clean`, `clusters.orphans`, `texture.materials`, `texture.noise-control`
- Clean clusters versus noise; orphan pixels; texture readability at scale.
- Materials: wood, metal (high contrast, sharp highlights), stone, glass, cloth,
  foliage, water, skin.
- Generators: `orphans-click`, `noise-ab`, `material-identify` (procedural material
  swatches), `material-match`.
- Exercises: four 16×16 material swatches (wood, metal, stone, grass).

### M10 — Objects & items
Skills: `items.icons`, `items.readability`, `items.perspective-consistency`
- Potions, swords, chests, books, keys; icon readability at 16×16; consistent
  perspective and light across an item set.
- Generators: `item-set-inconsistent` (which icon breaks the set's light or
  perspective?), `icon-readability-ab`.
- Exercises: a 6-icon item set with one palette and one light.

### M11 — Tiles & tilesets
Skills: `tiles.seamless`, `tiles.repetition`, `tiles.autotile`, `tiles.transitions`, `tiles.perspective`
- Seamless tiles, edge matching, breaking repetition (variants, decals); autotile
  layouts (16-tile, 47-tile blob); terrain transitions; top-down versus side-view
  tiles; Aseprite tilemap mode.
- Generators: `seam-spot` (show a 3×3 repeat, click the seam), `repetition-ab`,
  `autotile-fill-missing` (pick the tile that fits the gap), `tile-edge-match`.
- Exercises: one seamless grass tile, plus 2 variants; a small 16-tile autotile
  set (graded by the seam grader).

### M12 — Backgrounds, depth & parallax
Skills: `bg.depth`, `bg.atmospheric`, `bg.parallax`, `bg.foreground-separation`
- Atmospheric perspective (less contrast and saturation with distance); parallax
  layer design; keeping gameplay layers readable against backgrounds.
- Generators: `depth-order` (sort layers far to near), `contrast-separation-ab`.
- Exercises: a 3-layer parallax background.

### M13 — Characters
Skills: `chars.proportions`, `chars.silhouette`, `chars.views`, `chars.small-scale`, `chars.palette`
- Proportions at 8×8, 16×16, 32×32; chibi versus realistic; silhouette-first
  design; front, side and 3/4 views; faces at tiny sizes; a character palette budget.
- Generators: `proportion-identify`, `silhouette-readability-ab`,
  `view-consistency-spot`.
- Exercises: one character at 16×16 and at 32×32; a 4-direction turnaround.

### M14 — Animation
Skills: `anim.principles`, `anim.timing`, `anim.cycles`, `anim.idle`, `anim.walk-run`, `anim.attack`, `anim.smears`, `anim.subpixel`, `anim.fx`
- Principles applied to pixels: squash and stretch, anticipation, arcs,
  follow-through, timing and spacing; frame counts and durations; idle (breathing,
  2–4 frames); walk and run cycles (contact, down, passing, up); attacks with
  anticipation, smears and recovery; sub-pixel animation; FX (dust, sparks,
  explosions); avoiding "boiling".
- Generators: `anim-order-frames` (shuffled walk cycle), `anim-wrong-frame`,
  `anim-timing-ab` (same frames, different durations), `anim-arc-check`,
  `boiling-spot`.
- Exercises: a bouncing ball (graded on squash, arc and frame count); an idle; a
  walk cycle; a slash with a smear.

### M15 — Perspective & views
Skills: `view.side`, `view.top-down`, `view.three-quarter`, `view.isometric`
- Side view, top-down, 3/4 (the "Zelda" view), isometric 2:1 lines; mixing views
  consistently in one game.
- Generators: `view-identify`, `iso-line-pick`, `view-mix-spot`.
- Exercises: one crate drawn in 3 views.

### M16 — UI, fonts & HUD
Skills: `ui.readability`, `ui.fonts`, `ui.frames`, `ui.icons`
- Pixel fonts (3×5, 5×7), 9-slice frames, HUD readability over gameplay.
- Generators: `font-legibility-ab`, `nine-slice-spot`.
- Exercises: a 9-slice dialogue box; a 5×7 font for digits.

### M17 — Capstone: a game mockup
- A complete one-screen mockup (tiles, a character, 2 enemies, items, HUD), graded
  by the combined graders plus the rubric, and exported as a review packet. It's
  also a ready-made asset test bed for anyone building their own game or engine.

---

## 7. Content formats (what authors and future sessions write)

### 7.1 `module.yaml`
```yaml
id: m05-shading
title: Light & shading
order: 5
skills:
  - id: shading.light-direction
    title: Reading the light direction
    lesson: lessons/01-one-light.md#reading
  - id: shading.pillow
    title: Pillow shading
    lesson: lessons/03-common-errors.md#pillow
lessons: [lessons/01-one-light.md, lessons/02-forms.md, lessons/03-common-errors.md]
generators:                                  # generator ids + default params per difficulty
  - id: light-direction
    skills: [shading.light-direction]
    difficulty:
      1: { shapes: [sphere], directions: 8, palette: high-contrast }
      3: { shapes: [sphere, cube, cylinder], directions: 8 }
      5: { shapes: [sphere, cube, cylinder, cone, torus], directions: 16, elevation: true, lowContrast: true }
boss: { items: 20, minScore: 0.8, timeLimitSec: 600, exercise: exercises/boss-shade-set.yaml }
```

### 7.2 Authored items (`items/*.yaml`)
Many items per file. Each item can declare **variants** and **slots**, so one
authored item expands into several concrete questions.
```yaml
- id: pillow-definition
  type: mcq
  skills: [shading.pillow]
  difficulty: 1
  prompt: "What is *pillow shading*?"
  options:
    - { id: a, text: "Shading from the centre outward, ignoring the light source", correct: true }
    - { id: b, text: "Shading with a soft dithered gradient" }
    - { id: c, text: "Using the same light direction for every object" }
    - { id: d, text: "Darkening the bottom of an object to ground it" }
  explain:
    correct: "Pillow shading makes the middle lightest and the edges darkest, regardless of where the light is. The form looks puffy and flat."
    perOption:
      b: "That's dithering, a different technique. It can be used correctly or not."
      d: "That's closer to ambient occlusion or a contact shadow, which is good practice."
  variants:                  # optional: rephrasings to avoid memorising the wording
    - prompt: "Which description matches *pillow shading*?"
```
Slot syntax for templated items (expanded by the loader):
```yaml
- id: ramp-hue-direction
  type: mcq
  slots: { base: [red, green, blue, purple, orange] }
  prompt: "You're building a {base} ramp. Toward which hue should the shadows usually shift?"
  # answer table per slot value, in an `answers:` map
```

Reference image: an `mcq` item may carry a `figure` drawn above the options, so a beginner can see
what the question describes. It names a `renderers` id plus params; string params may use `{slot}`
values. Show the setup, never the answer (no marks that give it away).
```yaml
  figure: { renderer: lines-figure, params: { runs: [3, 3, 3, 5, 3, 3] } }   # also: ratio+length, arc: [rx, ry], pixels, art (ASCII), mark, markRun, steep, flipX/flipY
```

### 7.3 Exercises (`exercises/*.yaml`)
```yaml
id: shade-three-forms
title: Shade a sphere, a cube and a cylinder
order: 2                       # optional: rank in the module (1 = start here, used by the Home page)
skills: [shading.forms, shading.light-direction]
canvas: { w: 64, h: 24 }
palette: content/palettes/drills-ramps.yaml#red   # or "any, max 6 colours"
brief: |
  Draw the three forms side by side, each about 20 px, lit from the top-left.
  Use the 6-colour ramp: outline, core shadow, shadow, mid, light, highlight.
reference: sprites/ref-three-forms.png          # optional
autoChecks:
  - { grader: canvas-size }
  - { grader: palette-subset, palette: "#red" }
  - { grader: orphans, max: 2 }
  - { grader: light-direction, expected: top-left, regions: auto, tolerance: 45 }
  - { grader: pillow, maxScore: 0.4 }
rubric:
  - "The core shadow sits along the terminator, not at the edge"
  - "The reflected light is subtle (darker than the midtone)"
  - "The cast shadows fall to the bottom-right"
reviewPrompt: |   # text included in the Claude review packet
  Critique this shading study as a pixel art teacher: light consistency, form, cluster cleanliness.
```

### 7.4 Lessons (`lessons/*.md`)
Markdown with front matter, plus **embedded live demos** written as fenced blocks
the lesson reader turns into widgets:
````md
---
id: one-light
title: One light, everywhere
---
## Reading the light {#reading}
Brightest pixels face the light…

```demo
widget: light-stage
params: { shape: sphere, interactive: true }   # drag the lamp, watch the bands move
```
````
Pictures use a **figure** block: one or more pixel images from the `renderers` registry, drawn at an integer scale
with a caption each (several pictures separated by `---` sit side by side, e.g. good against bad):
````md
```figure
renderer: lines-figure
params: { runs: [3, 3, 3, 5, 3, 3], markRun: 3 }
caption: A jaggy. The red run is 5 in a line of 3s.
scale: 8            # optional integer; default fits about 240 px
---
renderer: lines-figure
params: { arc: [15, 13] }
caption: A smooth quarter arc.
```
````
`params` accepts nested lists and maps without quotes on keys (`pixels: [[0,0],[1,1]]`, `art: ["xx.", "x.."]`). Every
figure needs a caption (a test enforces it) and must render. Renderers for figures (all in `src/render/lesson-figures.ts` unless noted; params are readable, see the doc comment on each):
`pixel-art` (hand-drawn rows + a palette, optional `repeat` and `silhouette`), `lit-form` (sphere, cube, cylinder, cone, torus under
one lamp, with the shading errors), `outline-form`, `crate` (the four views), `character`, `dither`, `aa-disc`, `clusters`,
`material`, `tile-repeat`, `ui-frame` (9-slice and its two mistakes), `pixel-text`, `hills` (depth layers), `bounce-frames`;
plus `scaled-sprite` (an 8x8 sprite at any scale, nearest or smoothed) and `mixed-scene` (sprites at whole-number scales) in `src/render/medium.ts`;
plus `lines-figure`, `colour-chips`, `value-bars`, `value-swatch`, `scene-layers` and the other quiz renderers.
`npm run figures -- <module-dir>` renders a module's figures to a contact sheet in `tools/out/` so you can look at them.
`screenshot` (a picture of an editor window from `content/screenshots/`; `params: { file, alt }`, drawn as a plain image; the one renderer that is not pixel art);
`lines-figure` alone covers straight lines (`runs`, `ratio`),
arcs, circles (`disc`) and hand-drawn art (`art`: `x` line, `c` fill, `o` red mark).

Demo widgets live in a `demos` registry (e.g. `light-stage`, `ramp-builder`,
`line-ratio-playground`, `dither-playground`, `tile-repeat-viewer`,
`grayscale-toggle`, `onion-skin-player`, `palette-library`).

Lessons also take **tables** (a `| a | b |` header row, a `|---|---|` separator row, then rows; the first column is the row header, cells take bold and `code`) and **callouts** (a `> ` quote). Use them to break up text: a recipe as a table, a rule of thumb as a callout.

### 7.5 Content rules
- British or American English, but be consistent within a pack. Use short sentences.
- Every item has an `explain.correct`. Every distractor in a `pick`/`mcq` item has a
  `perOption` entry once the bank is past draft stage.
- No copyrighted game sprites or art, and no characters from existing games. Use
  procedural images or original sprites in `content/sprites/`. Describing a famous
  game's technique in words is fine.
- No material from other courses, books or tutorials (text, exercises, images),
  and no references to specific paid courses. Everything is written for this project.
  Linking to free community resources (e.g. Lospec palettes) in a "further reading"
  section is fine, with credit.
- Everything in `content/` is CC BY-SA 4.0 (see section 12). Contributors must own
  what they submit.
- Palettes: store the name, colours and source/licence. Lospec palettes are fine,
  with credit.
- Difficulty 1 means obvious at large zoom; 5 means subtle, at 1×, with low contrast.

---

## 8. Volume targets (anti-memorisation)

| Kind | Target |
|------|--------|
| Procedural generators per module | ≥ 3 (M05 ≥ 6) |
| Distinct outputs per generator | ≥ 1,000 (parameter space × seed), verified by a uniqueness test |
| Authored items per module | ≥ 40 by v1, ≥ 80 by v2, each with ≥ 1 variant where it makes sense |
| Distractor quality | Every distractor is a *real* common mistake, never filler |
| Aseprite exercises per module | ≥ 4 (one easy, two core, one stretch) + the boss exercise |

The generators must vary **shape, size, palette, mirroring, light direction,
position, zoom and option order**. Authored items must shuffle options and rotate
variants. The scheduler's 30-day anti-repeat window applies to the concrete instance id.

---

## 9. UX requirements

- **Home / dashboard:** today's session (start button), streak, module map with
  mastery per skill (a heat strip), the latest portfolio pieces.
- **Session runner:** one question at a time, immediate feedback with the
  explanation, "show me the theory" link, keyboard shortcuts (1–9 for options,
  Enter for next, R to try the same question again (the first answer is the one that counts; not in boss quizzes), Z / Shift+Z to step through the zoom levels 1×, Large, Larger, Largest, H for a hint).
- **Lesson reader:** Markdown, live demos, a "quiz me on this page" button (pulls items
  tagged with that lesson's skills).
- **Exercise view:** brief, reference, checklist, PNG drop zone, annotated overlay,
  rubric, review-packet export, attempt history.
- **Mistakes page:** questions answered wrong on the first try (in a session, a boss quiz, Practice or a lesson quiz), newest first, at most 50, each rebuilt as the exact same question (source, seed, difficulty) with "Try again". A retry is never scored; answering it right clears it. Practice and lesson quizzes only add to this list, never to mastery or the schedule.
- **Practice mode:** free drill on any skill or generator at a chosen difficulty,
  with no effect on scheduling. The level is picked as Easy (levels 1–2), Medium (3) or Hard (4–5); the five exact
  levels stay under "Advanced". The 1–5 scale itself is unchanged everywhere else.
- **Settings:** export/import progress, reset a module, default zoom, dark/light theme,
  "debug: show seed and params" (for bug reports).
- Pixel images always render pixelated, at integer scales, on a neutral mid-grey
  checker or a stage colour. Provide a 1× preview next to every zoomed image.
- Accessible: keyboard-operable, visible focus, never colour-only feedback (add
  icons or text).

---

## 10. How Claude should work in this repo

1. **Plan per milestone**, then build. Keep milestones small and demoable. After each
   one: run the tests and `npm run content:check`, then summarise what changed and
   what to try.
2. **Engine changes and content changes go in separate commits.**
3. **Never delete or rewrite user-authored content** without asking. Add, don't replace.
   Content the maintainer wrote may have `author: maintainer` in its front matter. Treat it as read-only.
4. Every new generator ships with:
   - a unit test (deterministic output for a fixed seed; answer validity; the
     uniqueness test over 1,000 seeds),
   - a contact-sheet preview (`npm run preview -- <generatorId>` → PNG grid in
     `tools/out/`). **Look at the preview** (read the image) before calling the
     generator done.
   - explanations for every outcome or distractor.
5. Every new grader ships with fixture PNGs (`tests/fixtures/graders/<id>/pass|fail/`)
   and tests on both sides.
6. **Theory accuracy matters.** When adding lesson text or explanations, use standard
   pixel art terminology consistently (jaggies, doubles, orphan pixels, banding,
   pillow shading, sel-out, hue shifting, clusters, AA, dithering, terminator, core
   shadow, reflected light, cast shadow, occlusion). When unsure about a claim, say
   so in a code comment and flag it to the user rather than inventing.
7. Keep bundles small and offline. No CDNs at runtime, no telemetry, no accounts.
8. Prefer clarity to cleverness: contributors with an ops or tooling background, not
   only frontend developers, will read and extend this code.
9. When the user says **"inject content"** or drops files into `content/inbox/`: read
   them, convert them to the schemas (items, exercises, lessons), validate them, put
   them into the correct module folder, and report what was added, skipped or
   needed a decision.
10. When the user pastes their own notes or a chat with Claude, turn them into items or
    lessons written in our own words, with `source: user-notes` in their metadata.
    Never copy text, exercises or images from third-party courses, books or videos,
    even if pasted: rewrite the idea from scratch, or leave it out.

### Definition of done (any feature)
- Works with `npm run dev` in Chromium; no console errors.
- Tests are green; `content:check` is green.
- Keyboard usable; renders correctly at 360 px wide and on a desktop.
- README updated if commands, formats or extension points changed.

---

## 11. Roadmap

- **M0 Skeleton:** Vite+TS, app shell, seeded RNG, registries, content loader with Zod
  schemas, `content:check`, progress store with export/import.
- **M1 Renderers + prototype port:** pixel buffer, ramps, port the shading prototype
  (`reference/shading-quiz.html`: normals → Lambert → bands; outline = ramp[0];
  reflected light where d < −0.45 on curved surfaces; cast-shadow ellipse offset
  away from the light) into `render/` + `generators/light-*`. Add cone and torus.
- **M2 Question types 1–5** + session runner + feedback panel.
- **M3 Scheduler + mastery + dashboard.**
- **M4 Module M05 (shading) complete** as the reference module: lessons, ≥ 40 items,
  ≥ 6 generators, exercises, boss. This sets the quality bar for every other module.
- **M5 Analysis toolkit + PNG exercise flow + review packet.**
- **M6 Modules M01–M04** (lines, shapes, outlines, value).
- **M7 Question types 6–12 + mini editor.**
- **M8 Modules M06–M10.**
- **M9 Modules M11–M14** (tiles, backgrounds, characters, animation).
- **M10 Modules M15–M17**, polish, Playwright screenshot tests.

The maintainer can reorder milestones at any time.

---

## 12. Open source: licences, repo hygiene, contributions

The project is developed in public on GitHub.

### Licences (dual)
- **Code** (everything outside `content/`, including `src/`, `tools/`, `tests/` and the
  build config): **MIT**. File: `LICENSE`.
- **Course content** (`content/`: lessons, items, exercises, palettes we authored,
  sprites): **CC BY-SA 4.0**. File: `content/LICENSE`.
- Third-party palettes keep their own licence or credit, recorded in the palette's YAML
  (`source`, `author`, `licence`). If the licence is unknown, don't include the palette.
- The README states the split clearly, with a short "how to credit" line for the content.

### Repo hygiene
- No personal data anywhere in the repo: no names, machine details, local paths,
  e-mail addresses or progress files. `.gitignore` covers `tools/out/`, local
  progress exports, `content/inbox/` and `.env*`.
- Public-facing files to create in M0: `README.md` (what it is, a screenshot, how to
  run it, how to add content), `LICENSE`, `content/LICENSE`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md` (Contributor Covenant), and issue templates for
  *bug*, *content error* (wrong theory or explanation) and *new content proposal*.
- CI (GitHub Actions): typecheck, lint, unit tests, `content:check`, build. Optional:
  deploy `dist/` to GitHub Pages from `main`, so anyone can use it without installing.
- Conventional commits (`feat:`, `fix:`, `content:`, `docs:`, `chore:`), and a
  `CHANGELOG.md` maintained at each tagged release.

### Contributions
- Content contributions are the main way the project grows. `CONTRIBUTING.md`
  explains the content schemas (section 7), how to run `content:check`, and the
  quality bar: every item explained, distractors that are real mistakes, original work only.
- Code contributions follow the registry pattern (section 4.1). A new generator or
  grader comes with tests and a preview (section 10).
- By opening a PR, contributors agree that their code is MIT and their content is
  CC BY-SA 4.0 (state this in `CONTRIBUTING.md`; no CLA).

## 13. Keeping this file alive

- This file is the source of truth for scope and conventions. When the user changes a
  decision, edit the relevant section and add a line to the changelog below.
- Keep a `docs/decisions.md` (short ADR-style entries) for anything technical that
  isn't obvious from the code.
- Keep `docs/STATUS.md` current: it is the cross-session handoff (see its protocol). Update
  it before every commit.
- Keep `docs/content-status.md`: a table of modules × (lessons, items, generators,
  exercises, boss) with counts. Regenerate it with `npm run content:status`.

### Changelog
- 2026-12-04 — Lesson Markdown gained tables (`| a | b |`); used for recipes and checklists.
- 2026-12-04 — Lessons can show screenshots of editor windows (`renderer: screenshot`, files in `content/screenshots/`); first four are Aseprite menus and dialogs.
- 2026-12-04 — Ready-made original palettes (4 styles × 8/16/32/64 colours, generated by `tools/make-palettes.py`) with a `palette-library` lesson widget that downloads `.gpl` files. Nothing copied from other palettes.
- 2026-12-01 — Initial brief.
- 2026-12-01 — Public open-source project: dual licence (MIT code, CC BY-SA 4.0 content), generic audience, no references to third-party courses, working name Pixel Kata.
- 2026-12-01 — Final name: Pixel Drills (`pixel-drills`).
- 2026-12-01 — Added `docs/STATUS.md` session-handoff protocol; sessions are short and end with a commit.
- 2026-12-01 — Sessions are no longer one-task: work through STATUS tasks until about 200k tokens of context, committing after each task.
- 2026-12-01 — Authored `mcq` items can carry a reference `figure` (renderer id + params); used by M01 where a beginner needs to see the line or arc.
- 2026-12-01 — Exercises can be drawn in a built-in editor (up to 64×64, §4.5); the PNG flow with an external editor stays the main path.
- 2026-12-01 — GitHub Pages deploy added (`.github/workflows/pages.yml`): `dist/` is published from `main` after tests and `content:check`.
- 2026-12-01 — Lessons can embed pictures: a `figure` block (renderer id + params + caption, §7.4) drawn by the same renderers as the quiz questions.
- 2026-12-03 — Practice shows three bands (Easy 1–2, Medium 3, Hard 4–5) instead of five level buttons; content, generators, the session's adaptive level and mastery keep the 1–5 scale. Notes from the maintainer are closed once fixed and pushed.
- 2026-12-02 — M00 (Setup & the medium) built in full: it was a one-question placeholder, found by the maintainer in Practice. A new learner now starts there.
- 2026-12-03 — Mistakes page (`#/mistakes`): wrong first answers are kept in `Progress.misses` and can be replayed exactly (§9).
- 2026-12-03 — Beginner pass finished over all 36 lessons (L2) and over the authored questions and briefs (L3): every claim in a caption or prompt is checked with an independent calculation, and `tools/term-pass-items.py` joins `tools/term-pass.py`; rule added to CONTRIBUTING.
- 2026-12-01 — Lesson rules from the maintainer's beginner testing: define each term where it first appears (`tools/term-pass.py`), introduce an interactive widget by name next to the text that uses it, say what each number of a ratio measures, and check every picture against the numbers in its caption with an independent calculation.
