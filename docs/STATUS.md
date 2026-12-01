# STATUS — session handoff (read this first, after CLAUDE.md)

Purpose: let any session start cold after `/clear` and lose nothing. Keep this file short
(under ~80 lines). Update it at the end of every task, before committing.

## Current milestone
**M1 — Renderers + prototype port** (see CLAUDE.md §11)

## Next up (ordered; take the first unchecked item)
- [ ] M2.1 Question type `mcq` (registry + UI + feedback panel; see CLAUDE.md §5, §9). Check src/questions/ and src/ui/ for what exists first

## In progress
(nothing)

## Done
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
- M1.6 hint: reuse `renderPayload` (now takes `error`) and the preview tool; `renderShaded` already supports errors pillow/castWrong/mixed. 16 directions + elevation (hard mode) not yet supported by the renderer.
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
