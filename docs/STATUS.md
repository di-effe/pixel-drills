# STATUS — session handoff (read this first, after CLAUDE.md)

Purpose: let any session start cold after `/clear` and lose nothing. Keep this file short
(under ~80 lines). Update it at the end of every task, before committing.

## Current milestone
All modules have content and the app is live on GitHub Pages. Now: end-user feedback and learner-facing features (CLAUDE.md §11 polish).

## Next up (ordered; take the first unchecked item)
- [ ] N1 End-user notes from the maintainer's test (after the evening of 2026-12-01): turn each into a task here, fix the quick ones first
- [ ] N2 'Mistakes' review page: list recent misses (question id = source:generator:seed, so each can be replayed exactly) with 'try again'; no effect on scheduling unless re-answered in a session
- [ ] N3 Editor helpers (exercise editor): grayscale toggle (value check), live 3x3 tile preview (seamless tiles, M11), mirror/symmetry mode, 'build a hue-shifted ramp' helper from one base colour (M06)
- [ ] N4 Lesson demo widgets: `ramp-builder`, `dither-playground`, `tile-repeat-viewer`, `onion-skin-player` (+ `parallax-viewer`)
- [ ] N5 Accessibility: colour-vision simulation toggle on images, high-contrast theme
- [ ] N6 Progress view: mastery trend per skill and an activity calendar (data already stored)
- [ ] N7 Graders for anti-aliasing, dithering and animation so those exercises check more than size/palette/orphans
- [ ] N8 Home: link each module card to its lessons; show read/unread on the Lessons page
- [ ] N9 Maintainer reviews the unreviewed theory (a skim by a pixel artist is worth more than any feature)
- [ ] N10 Release: bump to 0.1.0 and tag `v0.1.0` after the maintainer's testing (CHANGELOG 'Unreleased' becomes 0.1.0); set a GitHub Release
- [ ] M10.4b polish leftovers: Playwright screenshots (optional), maintainer review of the unreviewed theory (every module note says 'theory is mine')
- [ ] M7 leftovers (optional): `draw-to-spec` with several palette colours (a ramp), a `fix-pixels` drill for banding, PNG import into the mini editor
- [ ] M6.3b M02 leftovers: 40 items reached; still optional: figures and variants for the silhouette items
- [ ] M6.4c (optional) M03: figures/variants for the new items; `outline.inner` still has no generator
- [ ] M4.3b (optional, hard mode): 16 directions for `light-direction` needs a `dir-ring` UI for 16 positions. Skip unless wanted
- [ ] M5.2d (optional): `banding` is not in any exercise autoChecks: exercises with a cast shadow touching the form merge into one region and distort edge distances (same reason `light-consistency` stays out of `shade-three-forms`)

## In progress
(nothing)

## Done
(Titles only, newest milestone first; full detail in `git log`. Limits that matter are under "Known limits".)
- [x] **M11 (backup UI)**: Settings > 'Backup and restore' rewritten: one card for Progress (back up -> progress-pixel-drills.json; restore REPLACES after a confirm that shows the file's and the current summary) and one for the Portfolio (portfolio-pixel-drills.json; restore MERGES, same id replaced), a 'last backup' line per card (red after 14 days or never, localStorage `pixel-drills:last-backup:*`), a result message that survives the re-render, clear refusal of wrong files, and a note that editor drafts are not in either backup. Pure helpers in `ui/backup-model.ts` + tests. Driven in Chromium with real file inputs (bad file, cancel, restore, merge, replace). Limits: 'last backup' only knows backups made from this browser; no automatic reminders outside Settings
- [x] **M11 (pages)**: `.github/workflows/pages.yml` (test, content:check, build, then `deploy-pages`; needs Settings > Pages > Source = GitHub Actions once), favicon in `public/`. Verified locally that the build works from a sub-path (`/pixel-drills/`: home, lesson with demo, practice, exercise). Live at https://di-effe.github.io/pixel-drills/ (deploy run green, page and assets 200, real-browser load without console errors); link is in the README. GitHub Actions bumped to current majors (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5) to clear the Node 20 deprecation warning
- [x] **M11 (accessibility)**: Settings > Text size (Normal / Large 125% / Extra large 150%), `settings.textSize` (default normal, old exports load), applied as `data-text` on `<html>`. All font sizes in `style.css` are now rem, so one rule scales every text and 100% follows the browser's default size. Fixed on the way: Settings grid never stacked on narrow screens (rule order), selects wider than the screen. Checked at 360 px, extra large, dark: no horizontal overflow on Home, Lessons, Settings, exercise, practice. A− / A+ buttons at the right of the menu step through the same three sizes without re-rendering the page (a question in progress is kept; the Settings dropdown refreshes; level announced via `aria-live`). Limits: pixel canvases do not scale with text; no high-contrast option yet; not tried with a screen reader
- [x] **M11 (welcome)**: Home opens with a welcome panel (what Practice, Exercises, the daily session and the module map are, plus a suggested start: first lesson, Practice, first exercise, then a session); open for a new learner (`isNewLearner`), collapsed as 'How Pixel Drills works' afterwards. Exercises got an optional `order` (Home suggests the lowest non-boss; `line-two-to-one` is 1). README screenshots are now three dark-theme images in `docs/`. New `#/lessons` page (every lesson by module, in the menu; lesson breadcrumb links back to it). Not done: the end-user notes the maintainer mentioned have not been received yet
- [x] **M11 (exercise editor)**: `ui/draw-editor.ts` (optional built-in editor on the exercise page: pencil, eraser, line, rect, filled rect, fill, eyedropper, grid, undo/redo, free palette up to `max N colours` with recolour-a-slot, or a fixed palette file; draft in localStorage; PNG import and download; "Check my drawing" feeds the same `runChecks`/overlay/rubric/portfolio flow), `exercises/editor-config.ts` (pure: config from the exercise, drafts, `imageToCells`), model gained `paintCells`/`rectCells`/`fillRegion`/`floodFill`/palette edits and `MAX_DRAW_SIZE` 64. 385 tests; checked in Chromium (draw, preview, draft after reload, check, 360 px, fixed palette, 160x144 gets 'use an external editor'). Canvases above 64x64 are not offered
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
- Exercise editor: no layers, frames, selections or zoom beyond the large/1x toggle; palette recolouring is not part of undo; a 64x64 canvas is drawn at scale 10 at most (640 px wide); not tried with a touch screen or a pen.
- Theory in every module (M01-M17) is written by Claude and unreviewed by the maintainer: worth a skim, esp. M06 shift conventions, M11-M17 numbers (head counts, 2:1 iso, parallax ratios).
- Most M06-M17 items are mcq without figures or variants; no demo widgets beyond `light-stage` and `line-playground` (`ramp-builder`, `dither-playground`, `tile-repeat-viewer`, `onion-skin-player`, `parallax-viewer` would help).
- Missing generators from CLAUDE.md §6: `ramp-order`, `ramp-odd-one-out`, `palette-swap-ab`, `material-match`, `tile-edge-match`, `autotile-fill-missing`, `anim-timing-ab`, `boiling-spot`, `outline.inner` generator.
- Several exercises only check canvas size, palette count and orphans (no AA, dither, animation or character grader).
- `light-consistency` and `banding` cannot sit in exercises where a cast shadow touches the form (regions merge).
- Gotchas: item ids must be unique across ALL modules; quote YAML titles that contain a colon; a hash-only `Page.navigate` does not reload in the smoke tools.

## Open questions for the user
- M4.3b (16 light directions): wanted? It needs a 16-position `dir-ring` UI. Skipped for now.
- To make `light-consistency` usable with cast shadows, either split regions by the shadow's colour (the darkest ramp colour) or require a gap between forms and shadows. Preference?

## Notes for the next session
- UI verification: see header of `tools/ui-smoke.mjs` (vite preview + headless chromium over CDP; screenshots to `tools/out/`, look at them).
- Theory link goes to `#/lesson/<ref>` (`<moduleId>/lessons/<file>.md#anchor`); handled by `ui/lesson.ts`. `content:check` doesn't yet validate demo widget ids or lesson refs used by generators.
- (done) M1.6 hint: reuse `renderPayload` (now takes `error`) and the preview tool; `renderShaded` already supports errors pillow/castWrong/mixed. 16 directions + elevation (hard mode) not yet supported by the renderer.
- (done) M1.2 hint: `reference/shading-quiz.html` is ~280 lines; read it whole, port normals → Lambert → bands into `src/render/shading.ts` using `PixelBuffer` and `Ramp` (outline = ramp[0]; reflected light where d < -0.45 on curved surfaces; cast-shadow ellipse offset away from the light).
- Ramps: index 0 darkest (outline colour), last lightest.
- Tests: `npm test`; all checks: `npm run typecheck && npm test && npm run content:check && npm run build`
- Commits: engine and content separate; conventional prefixes; no push unless asked.
- Technical decisions go in `docs/decisions.md`, not here.

## Session protocol
1. Read CLAUDE.md, this file, then only the files the next task touches (don't scan the repo).
2. Take tasks from "Next up" in order. Move the current one to "In progress" while working.
3. After each task: run the checks, update this file (Done / Next up / Notes), commit. Then start the next task.
4. Keep going until the session reaches about 200k tokens (user's decision, 2026-12-01), then end with a
   short summary and say "safe to /clear".
