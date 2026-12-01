# STATUS — session handoff (read this first, after CLAUDE.md)

Purpose: let any session start cold after `/clear` and lose nothing. Keep this file short
(under ~80 lines). Update it at the end of every task, before committing.

## Current milestone
**M4 — Module M05 (shading) complete, the reference module** (see CLAUDE.md §6 M05, §8, §11). M0-M3 are done.

## Next up (ordered; take the first unchecked item)
- [ ] M4.1 Lesson reader: Markdown renderer (headings with `{#anchor}`, lists, bold/italic/code, ```demo blocks), `demos` registry + first widget `light-stage` (drag the lamp, watch the bands move; reuse `shade()` with `LIGHT_DIRS`), routes `#/lesson/<module>/<file>#anchor` (the feedback "Show me the theory" links use `lessonRef` = `m05-shading/lessons/01-one-light.md#reading`), "quiz me on this page" (items/generators by the lesson's skills). Lessons load like items (glob + `?raw`; add a front-matter splitter that doesn't need `yaml`)
- [ ] M4.2 M05 lessons (own words, CLAUDE.md §7.4/§10.6): 01-one-light, 02-forms, 03-common-errors; fill `lessons:` in module.yaml and `lesson:` on skills
- [ ] M4.3 More M05 generators (target >= 6): `multi-object-consistency` (3 objects, click the odd one out; click-pixel), 16 directions + elevation for `light-direction` (renderer work), `shading-fix`/others from CLAUDE.md §6. Each: tests incl. 1,000-seed uniqueness, preview sheet looked at
- [ ] M4.4 M05 items up to >= 40 (now 14 in `content/packs/core/05-shading/items/`), each distractor explained, variants where useful (`content:check` now warns on a missing `perOption`; `-- --strict` fails on warnings)
- [ ] M4.5 M05 exercise specs + boss (`module.yaml` `boss:`); graders come in M5, so exercises can be authored with `autoChecks` that reference graders not built yet only if `content:check` allows it (decide)

## In progress
(nothing)

## Done
- [x] M3.3 Dashboard + settings: `ui/dashboard-model.ts` (pure, tested: `moduleMap`, `dueCount`, `resetModule`), `ui/dashboard.ts` (Home: start session, streak, due count, module map with per-skill mastery heat strip, ★/⏰/- markers, aria-labels), `ui/settings.ts` (#/settings: default zoom, theme auto/dark/light, debug checkbox, export/import, reset a module), `ui/debug.ts`, `zoom-state` now just in-memory (starts from the default-zoom setting). `Progress.settings.theme` gained 'auto' (new default). Looked at Home and Settings at 900 and 360 px
- [x] M3.2 Scheduler: `src/session/plan.ts` `planScheduled({sources, modules, progress, now, n, rng})` replaces the old picker: slots ~60% due / 30% current module / 10% older skills, an empty category falls through to the next; skill chosen weighted by (1 - mastery), question difficulty = the skill's adaptive level (items: nearest difficulty preferred); authored items never repeat in a session, items shown in the last 7 days are down-weighted (`recentNames` parses `Progress.seen` ids); current module = first by order with >= 3 sources that isn't fully mastered (skips the M00 placeholder). `src/ui/session.ts` takes `SessionDeps {progress, save}`, calls `recordSession` at the end and shows streak; `?debug` shows reason/skill per question. 98 tests. Verified in Chromium: progress lands in localStorage
- [x] M3.1 `src/srs/mastery.ts` (pure): `applyAnswer` = EMA toward a difficulty ceiling [.5,.65,.8,.95,1] x credit (hint 0.5, slow down to 0.7 at 3x `PAR_MS`), a miss moves further on easy items; adaptive difficulty (2 clean right -> +1, wrong -> -1, hints don't build the run); `applySessionEnd` = Leitner box once per skill per session (>=75% up, >=50% stay, else down 2; `BOX_DAYS` 1,2,4,8,16,32); `isMastered`, `status` (new/due/waiting). `src/srs/record.ts`: `recordSession(progress, answers, now)` folds a session in (pure; skills, 30-day `seen` pruning, `bumpStreak`). `Progress.skills[].run` added (default 0, old exports still load). 13 tests. Not wired into the UI yet (M3.2)
- [x] M2.4 Mixed session: `src/session/` (`sources.ts` = generators + authored items behind one `QuestionSource` interface, `plan.ts` pure seeded `planSession` (no repeated item, no source back to back, favours unseen skills), `score.ts` points/summary), `src/ui/session.ts` (runs N questions, summary by skill weakest first + misses), routes `#/session/<n>` and a Start button on Home. Verified a full 5-question run in Chromium (`tools/ui-smoke.mjs`). 7 new tests. Session results are not saved yet (M3.2)
- [x] M2.3 `click-pixel` type (`src/questions/click-pixel.ts`: answer `{regions: Pixel[][], tolerance}`, pure `checkClicks`, mouse + keyboard cursor (arrows, Space/Enter), single region submits on click / several use Submit, `payload.labels` grid names each pixel so a wrong click is explained via optional `QuestionTypeDef.choiceKeys`). `pixelFigureEx` (canvas + overlay hook). Renderer: `shade()` returns per-pixel `Tone` labels (`renderShaded` unchanged). Generator `tone-click` (click highlight / cast shadow / core shadow / reflected light / halftone, retries lamp+form until the tone has enough pixels; tolerance 1 at difficulty <=2). Looked at contact sheet + UI (mouse and keyboard paths, 900 px). 9 new tests. Known: halftone and reflected light share one ramp colour (told apart by position only)
- [x] M2.2 Authored items in the browser: `src/core/items.ts` (`expandItem`: random prompt variant, slot values with `{slot}` substitution in prompt/options/explanations, `answers` table keyed by slot values joined with `|`, shuffled options, multi-correct -> sorted array answer; `EXPANDERS` map = one entry per item type, only `mcq` so far), `slotKeys`; schema checks (mcq >=2 unique options, answers table covers every slot combination with real option ids, optional `hint`); `vite.config.ts` yaml plugin (YAML -> JSON at build, no parser in the bundle) + `src/core/content-bundle.ts` (`import.meta.glob`); `mcq` type (single or select-all + Submit); runner shows perOption for every wrong pick; Practice has "Authored: <module>" sources. Content: `content/packs/core/05-shading/` module.yaml + 14 items (`items/fundamentals.yaml`, `items/errors.yaml`), every distractor explained. 12 new tests
- [x] M2.1 Question-type framework + UI: `QuestionTypeDef {id, check, mount}` / `QuestionUi` in `core/registry.ts`; `ImageRef {renderer, params}` + `renderers` registry (`render/image-ref.ts`) so generic types draw any generator's images (light generators register `light-shaded`); `QuestionInstance.hint`. UI: `src/ui/` (dom helpers, `inline-md` tokenizer, `zoom-state` persisted, `figure` = canvas at integer scale + 1x preview, `question-runner` with hint H / zoom Z / Enter / digit keys / feedback panel / `?debug`, `practice` view, hash router in `main.ts`, `style.css` dark+light, 360px OK). Types: `dir-ring`, `pick-correct`, `spot-error` in `src/questions/`. Verified in headless Chromium at 900 and 360 px (`tools/ui-smoke.mjs`, no console errors). 4 new tests
- [x] M1.6 `src/generators/shading-spot-error.ts` (`spot-error`; ids none/pillow/castWrong/mixedHighlight/banding/reflectedTooBright/noCoreShadow, errors unlock by difficulty; lamp/form chosen so the error is always visible, tests diff against the clean render). Renderer: new errors banding/reflectedTooBright/noCoreShadow (edge-distance BFS); reflected-light threshold changed -0.45 -> -0.3 (`REFLECT_D`) because the prototype value never showed at 32 px. reflectedTooBright is sphere-only. 5 generator tests + 2 renderer tests
- [x] M1.5 `src/generators/light-pick-correct.ts` (`pick-correct`; 4 options: correct / mirrored-or-opposite / pillow / other side; payload `{lamp, options[{id, image: LightDirectionPayload}]}`, `LightDirectionPayload` gained optional `error`), 4 tests incl. 1,000-seed uniqueness; preview case added (green strip marks the correct option). Contact sheet looked at: fine
- [x] M1.4 `src/generators/light-direction.ts` (registered in `generators/index.ts`; payload = render params, `renderPayload` redraws; random form/hue/hue-shift/stage/mirroring; difficulty 1–5 picks shapes + low contrast), 5 tests incl. 1,000-seed uniqueness; `npm run preview -- <id> [count] [difficulty]` writes `tools/out/<id>.png` (add a case in `renderInstance` per generator). Contact sheet looked at: all 5 forms fine. Only 8 directions; 16 + elevation need renderer work
- [x] M1.3 `src/render/forms.ts`: `cubeForm`, `cylinderForm` (ported), `coneForm`, `torusForm` (ray-marched, tilted 58°), `FORMS` registry map + `FormId`; 10 tests in `tests/forms.test.ts` (footprint, unit normals, lamp-side brighter). ASCII-checked cone/torus; PNG contact sheet comes with M1.4
- [x] M1.2 `src/render/shading.ts`: normals → Lambert → bands, `renderShaded` (sphere form, 8 light dirs, errors pillow/castWrong/mixed, outline = ramp[0], reflected light, cast shadow); `FormFn`/`FormSpec` plug-in point for new forms; 7 tests
- [x] M1.1 `src/render/`: `PixelBuffer` (RGBA, integer `scaled`, `drawToCanvas`), `colour.ts` (hex/HSV/OKLab L), `ramp.ts` (`buildRamp` with hue shift); 9 tests
- [x] M0 Skeleton: Vite+TS, RNG, registries, Zod schemas, content loader, `content:check`,
      progress store (export/import), licences, README/CONTRIBUTING/CI/templates

## Open questions for the user
(none)

## Notes for the next session
- UI verification: see header of `tools/ui-smoke.mjs` (vite preview + headless chromium over CDP; screenshots to `tools/out/`, look at them).
- Theory link goes to `#/lesson/<ref>`; the lesson reader (M4) doesn't exist yet, the router shows a placeholder.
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
