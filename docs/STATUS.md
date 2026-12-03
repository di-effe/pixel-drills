# STATUS — session handoff (read this first, after CLAUDE.md)

Purpose: let any session start cold after `/clear` and lose nothing. Keep this file short
(under ~100 lines). Update it at the end of every task, before committing.

## Current milestone
Live at https://di-effe.github.io/pixel-drills/ (GitHub Pages, auto-deployed from `main` after tests + content:check). All 18 modules have lessons (with 264 pictures), 694 authored questions (each with a hint), generators, exercises and boss quizzes; the app has Home / Lessons / Practice / Exercises / Session / Settings, an in-browser drawing editor, text size, backup/restore, and a work-in-progress notice. Now: the maintainer tests it as a BEGINNER and reports what is unclear; fix those and polish (CLAUDE.md §11).

## Next up (ordered; take the first unchecked item)
- [ ] N1 The maintainer's first test notes (2026-12-02), one at a time:
  - [x] N1a Practice 'Setup & the medium' asked only one question: M00 was a placeholder. Built in full (see Done)
  - [ ] N1b More zoom levels: 'Which line is the cleanest...' shows 4 images too small to work with
  - [ ] N1c Let the learner retry a question (useful while debugging too)
  - [ ] N1d 'Click the bump' questions: the explanation and the picture of the right answer are hard to read, especially after a wrong click
  - [ ] N1e 'Repair the line' did not say that you delete part of the line and redraw it
- [x] N11 The maintainer's notes on the new M00 Setup module (2026-12-02), all done 2026-12-03:
  - [x] N11a 'You turn on a grid set to 16x16 on a 64x64 canvas. What does it help you see?' (`setup-grid-tile-size`) is unclear: give the lesson more context, reword the question, or both
  - [x] N11b `scale-crisp-pick` with the heart showed two options that looked identical plus a blurred one: the whole and fractional versions must differ visibly at every level (check which level and scale)
  - [x] N11c 'Your sprites look soft and blurry in your game engine...' (`setup-engine-filter`): the lesson never teaches texture filters (point/nearest vs linear)
  - [x] N11d 'Your engine rotates a sword sprite by 30 degrees...' (`setup-rotate-sprite`): the lesson never covers resampling or rotation
- [ ] L2 Keep the beginner pass going, lesson by lesson. For each lesson: (a) check every picture against the numbers in its caption with an INDEPENDENT calculation (two real bugs were found this way: a '3:1' picture with a 2 in it, an arc that was not symmetric); (b) define every word where it first appears (`python3 tools/term-pass.py`); (c) introduce every interactive widget by name where it first appears and put it next to the text that uses it; (d) say what each number means (the 'ratio' and 'step' lessons were the model). Only M01 lesson 1 and the Curves section got the full treatment; the rest got pictures and glosses
- [ ] L3 The quiz questions (694) and the exercise briefs (85) were NOT term-scanned or checked against their pictures; do the same pass there
- [ ] N2 'Mistakes' review page: list recent misses (question id = source:generator:seed, so each can be replayed exactly) with 'try again'
- [ ] N3 Editor helpers (exercise editor): grayscale toggle, live 3x3 tile preview, mirror mode, 'build a hue-shifted ramp' helper
- [ ] N4 More lesson demo widgets: `ramp-builder`, `dither-playground`, `tile-repeat-viewer`, `onion-skin-player`, `parallax-viewer` (only `light-stage` and `line-playground` exist)
- [ ] N5 Accessibility: colour-vision simulation toggle on images, high-contrast theme
- [ ] N6 Progress view: mastery trend per skill and an activity calendar (data already stored)
- [ ] N7 Graders for anti-aliasing, dithering and animation (those exercises only check size/palette/orphans)
- [ ] N7b `light-consistency` with cast shadows (decided, option A): exercise spec names the shadow colour(s), the grader drops them before finding objects; still merged = 'couldn't check', not fail. Fixtures with touching shadows, then add it to the M05 shading exercises
- [ ] N8 Home: show 'N of 36 lessons read' and 'N of 90 exercises passed' on the path cards
- [ ] N9 The maintainer (or a pixel artist) reviews the unreviewed theory, hints and the hand-made art (potion, sword, key, walk poses)
- [ ] N10 Release: bump to 0.1.0, tag `v0.1.0`, GitHub Release (after the maintainer's testing; CHANGELOG 'Unreleased' becomes 0.1.0); remove the WIP notice and README warning when leaving 'early version'
- [ ] Optional leftovers: Playwright screenshots; `draw-to-spec` with several palette colours; a `fix-pixels` drill for banding; PNG import is done in the exercise editor; figures/variants for the silhouette and outline items; `outline.inner` generator; `banding` in exercise autoChecks (cast shadows merge regions)

## In progress
(nothing; everything is committed and pushed, `main` = `origin/main`)

## Done
(Newest first; full detail in `git log`. Limits that matter are under "Known limits", traps under "Gotchas".)
- [x] **N11 M00 notes**: (a) lesson 2 has a 'The two grids' section with pictures (new `editor-grid` renderer: grid lines between pixels, transparency checker) and the grid question is reworded with a figure; (b) `scale-crisp-pick` showed options that looked identical: it now shows the 1x original as a reference, and levels 1-2 use patterned sprites (`scarf`, `quilt`, `grate`) whose stripes repeat every 3 pixels so they can never line up with the 2-pixel rounding rhythm of a .5 scale (1-pixel alternating stripes DO line up and hide the error); (c) lesson 1 teaches the texture filter (linear vs point, Unity Filter Mode, Godot Default Texture Filter); (d) lesson 1 has 'Rotating and resizing in the engine' (resampling; flips, quarter turns and whole scales are exact) with a 30-degree rotation picture (`rotate` param of `scaled-sprite`)
- [x] **N1a M00 Setup built** (was one placeholder question): 2 lessons (pixels, whole-number scaling, smoothing, game scale, mixels; canvas sizes, editor setup, export), 41 questions, generators `scale-crisp-pick`, `scale-fit`, `mixed-pixels-spot` (`src/generators/medium.ts`, renderers `scaled-sprite` / `mixed-scene` in `src/render/medium.ts`), grader `integer-scale` (a clean k-times export), 5 exercises + boss. The built-in editor is not offered where `integer-scale` checks a scaled export. A new learner's session now starts with M00. Aseprite menu names in lesson 2 are from memory: the maintainer should check them
- [x] **Line playground introduced**: lesson said 'use the playground above' without saying what it is. Widget now has a title, how-to and labelled rows; Jaggies and Doubles embed their own copy with the flaw planted (`flaw` demo param)
- [x] **Terms defined at first use**: `tools/term-pass.py` (about 75 key terms, course order) found about 40 uses before a definition; 29 short glosses added in 15 lessons; rule in CONTRIBUTING
- [x] **Run and step introduced slowly**: Lines lesson 1 now has a staircase analogy and three pictures of the same line (plain, runs coloured, steps in red); also 'what the two numbers of a ratio mean', 'how to work out the ratio of a mixed line' (add one repeat, divide by its runs) and 'what if a line drops 2 pixels at once' (it must stay connected, so it is steeper)
- [x] **'3:1' picture had a 2 in it**: lines were spread evenly over a fixed length, mixing 2s and 4s into whole ratios. `ratioRuns` (`render/lines.ts`): whole ratios = equal runs, half ratios alternate exactly. Fixed 5 lesson pictures, 2 quiz figures, the playground and every drill base line; 7 tests
- [x] **Repeated 'Draw a 2:1 line'**: `draw-line-ratio` had only 2-4 tasks; `pickFresh` now round-robin, `makeDistinct` retries identical draw tasks (Practice, quiz, session, boss), generator varies line length
- [x] **No repeated questions in a lesson quiz**: random pick WITH replacement repeated in about half of 5-question quizzes. `session/variety.ts` (`pickVariety`); tests on every lesson's real pool; duplicate silhouette prompt reworded
- [x] **Curves for beginners + figure scaling bug**: Curves section rewritten (walk along it, the 45 degree point with a guide line, read the runs, draw it step by step; symmetric arcs R=8/12/18). BUG: figures were stretched to their caption's width; fixed for all 274 pictures, whole-number scale on phones
- [x] **Pictures in every lesson**: 34 lessons, 264 figures, 14 friendly renderers in `render/lesson-figures.ts`, `npm run figures -- <module>` contact sheets, `tools/lesson_edit.py`; format in CLAUDE.md 7.4
- [x] **Hints for every question**: 694 hints (nudges, never the answer), `tools/dump-items.py` and `tools/add-hints.py`; hint no longer warns about score where nothing is scored (Practice, lesson quiz)
- [x] **Practice page rebuilt**: topic tiles, five named levels, Stop and score summary, exact drills under Advanced, level-aware pools
- [x] **Exercises page rebuilt**: topic cards, status from saved attempts (passed = a saved attempt passed every check), Continue, previous/next on exercises
- [x] **Lessons page rebuilt**: topic cards with reading time and teasers, read tracking in `Progress.read` (end of page reached), Continue, previous/next
- [x] **Mobile check**: emulated touch at 360 and 320 px, no overflow; 44 px tap targets under `@media (pointer: coarse)`; not tried on real devices
- [x] **WIP notice** under the menu on every page; **Home redesign** (quiet hero, numbered path Lessons-Practice-Exercises-Session, topic tiles with pixel icons in `ui/home-art.ts`, `#/practice?topic=` and `#/exercises?topic=`); **backup UI** (progress replaces, portfolio merges, last-backup line); **Pages deploy** (`.github/workflows/pages.yml`); **text size** setting with A-/A+ in the menu (all fonts in rem); **welcome** panel; **exercise editor** (optional, up to 64x64, drafts, PNG import)
- [x] **M10**: M10.5 `fix-orphans` generator (`fix-pixels`, `generators/fix-orphans.ts`); M10.4c Boss quiz flow; M10.4a polish; M10.3 M17 capstone content; M10.2 M16 UI, fonts & HUD; M10.1 M15 views
- [x] **M9**: M9.4 M14 animation; M9.3b M13 content; M9.3a M13 engine; M9.2b M12 content; M9.2a M12 engine; M9.1b M11 content; M9.1a M11 engine
- [x] **M8**: M8.5b M10 content; M8.5a M10 engine; M8.4b M09 content; M8.4a M09 engine; M8.3b M08 Dithering content; M8.3a M08 dithering engine; M8.2 M07 Anti-aliasing; M8.1 M06 Colour & palettes
- [x] **M7**: M7.7 `draw-to-spec` type (`questions/draw-to-spec.ts`; M7.6 `anim-scrub` type (`questions/anim-scrub.ts`; M7.5 `compare-ab` type (`questions/compare-ab.ts`; M7.4 `fix-pixels` type + mini editor; M7.3 `pair-match` type (`questions/pair-match.ts`; M7.2 `slider-estimate` type (`questions/slider-estimate.ts`; M7.1 `order` question type (`questions/order.ts`
- [x] **M6**: M6.5b M04 top-up; M6.4b M03 top-up; M6.3b M02 reached 40 items; M6.3b (partial) M02; M6.5 M04 Value; M6.4 M03 Outlines; M6.3 M02 Shapes & circles; M6.2c M01 completed (all of §6 M01 except `fix-line`, which needs the M7 mini editor); M6.2b Reference images for authored items (user request; M6.2a `render/curves.ts` (`quarterArcPath` pixel-perfect quarter ellipse, `buildCurve` plants a bump by moving one pixel and accepts it only if `traceCurve`/`findCurveBumps` agree; `centre` for pick options) + generators `curve-monotonic` (pick-correct; M6.1 M01 Lines
- [x] **M5**: M5.2c-banding `analysis/banding.ts` (`bandingScore` = share of brightness variance explained by distance from the outline, rings of equal edge distance; the first attempt compared ring contrast and failed) and grader `banding` ({maxScore 0.3, region}; also in `regions; M5.4 Portfolio; M5.3 PNG exercise flow; M5.2c-light `analysis/regions.ts` (`opaqueRegions` 8-connected objects any colour, `isolate`) and grader `light-consistency` ({tolerance 45, minPixels 12}; per-object light fit, largest pairwise angle gap). 2 fixtures (two spheres same/different lamp); 175 tests. Limits; M5.2c-curves `analysis/curves.ts` (`traceCurve`; M5.2c-part `analysis/hue.ts` (`hueShift`; M5.2b `analysis/lines.ts` (`traceLine` -> runs along the major axis, rejects thick/gapped/wobbling lines with the offending pixels; `ratioLabel`; `findJaggies` = interior runs > 1 from the median, end runs longer than the longest interior run; `findDoubles` = pixel with opaque neighbours on a horizontal and a vertical side) and `analysis/tiles.ts` (`tileSeams`; M5.2a `analysis/value.ts` (`valueAt`, `paletteValues`, `valueRange`, OKLab L), `analysis/light.ts` (`estimateLight`; M5.1b Graders `canvas-size` ({w,h}; hints at scaled-up exports), `palette-subset` ({colours} as hex; palette-file resolution belongs to the exercise loader, M5.3), `palette-count` ({max,min}), `orphans` ({max}, returns marks) in `src/graders/`, registered in `src/graders/index.ts` (not imported by main.ts yet). `tests/helpers/png.ts` = Node PNG encode/decode; `tools/make-grader-fixtures.ts` regenerates `tests/fixtures/graders/<id>/pass|fail/*.png`; `tests/graders.test.ts` runs every fixture. 146 tests; M5.1a `src/graders/analysis/`
- [x] **M4**: M4.5 M05 exercises and boss; M4.4 M05 items; M4.3b `shade()` takes `angle` (any degrees, clockwise from top) and `elevation` (default 37°; higher = shorter cast shadow, lighter faces). New generator `light-elevation` (`spot-error`; low/mid/high lamp, 2 options at difficulty <= 2, jitter grows with difficulty, directions with a sideways component so the shadow length is readable). `SpotErrorPayload.options[].id` widened to string. 6 generators now (light-direction, light-pick-correct, shading-spot-error, tone-click, multi-object-consistency, light-elevation); module.yaml lists all. Known; M4.3a `multi-object-consistency` generator (`click-pixel`; 3 forms in a 96x32 scene, one lit from a different lamp, min angle gap shrinks with difficulty, odd form must differ from its own shared-lamp render by >= 24 px; new `light-scene` renderer; wrong clicks explained per object/floor). Tests incl. 1,000-seed uniqueness at difficulty 1/3/5; contact sheet looked at, fine; M4.2 M05 lessons; M4.1 Lesson reader
- [x] **M3**: M3.3 Dashboard + settings; M3.2 Scheduler; M3.1 `src/srs/mastery.ts` (pure)
- [x] **M2**: M2.4 Mixed session; M2.3 `click-pixel` type (`src/questions/click-pixel.ts`; M2.2 Authored items in the browser; M2.1 Question-type framework + UI
- [x] **M1**: M1.6 `src/generators/shading-spot-error.ts` (`spot-error`; ids none/pillow/castWrong/mixedHighlight/banding/reflectedTooBright/noCoreShadow, errors unlock by difficulty; lamp/form chosen so the error is always visible, tests diff against the clean render). Renderer; M1.5 `src/generators/light-pick-correct.ts` (`pick-correct`; 4 options; M1.4 `src/generators/light-direction.ts` (registered in `generators/index.ts`; payload = render params, `renderPayload` redraws; random form/hue/hue-shift/stage/mirroring; difficulty 1–5 picks shapes + low contrast), 5 tests incl. 1,000-seed uniqueness; `npm run preview -- <id> [count] [difficulty]` writes `tools/out/<id>.png` (add a case in `renderInstance` per generator). Contact sheet looked at; M1.3 `src/render/forms.ts`; M1.2 `src/render/shading.ts`; M1.1 `src/render/`
- [x] **M0**: M0 Skeleton progress store (export/import), licences, README/CONTRIBUTING/CI/templates

## Known limits
- M00 lesson 1 names engine settings (Unity Filter Mode: Point (no filter); Godot 4 Default Texture Filter: Nearest) from memory.
- M00 lesson 2 names Aseprite menus (View > Tiled Mode, Sprite > Color Mode > Indexed, Layer > New > New Reference Layer from File, File > Export > Export As with Resize) from memory, not checked against the current Aseprite.
- Theory, hints and the hand-drawn art in the lessons (potion, sword, key, stick-figure walk poses) are written by Claude and unreviewed by the maintainer or an artist.
- Hints are first-pass; a few come close to giving the answer away (`ratio-diagonal`, `line-tool-even`, `shift-direction`). CONTRIBUTING has the rule: a nudge, never the answer.
- Lesson pictures are static (no zoom toggle). A single-generator Practice drill repeats once its handful of tasks is used up.
- Exercise editor: no layers, frames or selections; palette recolouring is not part of undo; canvases above 64x64 go to an external editor; not tried with touch screens or a pen on a real device (only emulated).
- Missing generators from CLAUDE.md §6: `ramp-order`, `ramp-odd-one-out`, `palette-swap-ab`, `material-match`, `tile-edge-match`, `autotile-fill-missing`, `anim-timing-ab`, `boiling-spot`, `outline.inner`.
- `light-consistency` and `banding` cannot sit in exercises where a cast shadow touches the form (regions merge); fix planned in N7b.

## Gotchas (learned the hard way this session)
- Lesson figures: a paragraph that runs straight into a bullet list (no blank line) is ONE paragraph, so two figures anchored inside it land after the list in REVERSE order. After inserting figures, scan for adjacent figure blocks and check their order (see `tools/lesson_edit.py`: `after()` inserts after the end of the paragraph).
- A figure and its caption are only as honest as the code that draws it. Whole-number ratios must draw EQUAL runs (`ratioRuns` in `render/lines.ts`); half ratios (1.5, 2.5) alternate exactly. A quarter arc from `quarterArcPath` is NOT symmetric (fine for drills); for teaching pictures build the first octant and mirror it.
- `.fig-item canvas { align-self: flex-start }` is required: without it a picture stretches to its caption's width (non-integer scaling). `renderFigure` picks the largest whole scale that fits a narrow screen.
- `hexToRgb` accepts only 6-digit hex. Hill `freq` (`scene-layers`) is cycles across the width, not a fraction. Item ids must be unique across ALL modules; quote YAML titles with a colon.
- Practice/quiz variety: `session/variety.ts` (`pickVariety`, `pickFresh` round-robin, `makeDistinct`). A random pick WITH replacement repeats a question in about half of 5-question quizzes.
- Fractional-scale pictures: a pattern with a 2-pixel period at a .5 scale comes out perfectly regular (2.5 x 2 = 5), so the uneven pixels vanish. Use 3-pixel rhythms or organic shapes, and show the 1x original next to them.
- Shell: never `pkill -f '<pattern>'` with a pattern that appears in the running command itself (it kills the shell, exit 144); filter `pgrep` output instead. A hash-only `Page.navigate` does not reload in the CDP smoke scripts: go via `about:blank`.

## Open questions for the user
(none; both earlier questions answered 2026-12-01, see `docs/decisions.md`: 8 light directions only; `light-consistency` drops a named shadow colour)

## Notes for the next session
- Working with the maintainer: they test on localhost (`npm run dev`) and on the live site, as a beginner, and send screenshots (a file path to a PNG works: read it) or quote the sentence that confused them. Treat each report as a real defect: reproduce it, fix the cause (often the code that draws a picture), add a test, explain in plain words. They say 'push' when they want it live: push, wait for CI + Pages (`gh run list`), check the site returns 200. Never push unasked. Stale browser cache: Ctrl+Shift+R.
- Tools: `npm run figures -- <module-dir>` (contact sheet of a module's lesson pictures in `tools/out/`, LOOK at it), `tools/lesson_edit.py` (helpers to insert figures), `tools/term-pass.py` (terms used before defined), `tools/dump-items.py` / `tools/add-hints.py` (question hints), `npm run preview -- <generatorId>`, `tools/ui-smoke*.mjs` (CDP smoke tests; headless Chromium with `--remote-debugging-port=9222`, Vite on 5173).
- Checks: `npm run typecheck && npm test && npm run content:check -- --strict && npm run build`. Commits: engine and content separate, conventional prefixes; no push unless asked.
- Lesson figure format and renderer list: CLAUDE.md §7.4. Content rules: CONTRIBUTING.md. Technical decisions: `docs/decisions.md`.
- Ramps: index 0 darkest (outline colour), last lightest.

## Session protocol
1. Read CLAUDE.md, this file, then only the files the next task touches (don't scan the repo).
2. Take tasks from "Next up" in order. Move the current one to "In progress" while working.
3. After each task: run the checks, update this file (Done / Next up / Notes), commit. Then start the next task.
4. Keep going until the session reaches about 200k tokens (user's decision, 2026-12-01), then end with a
   short summary and say "safe to /clear".
