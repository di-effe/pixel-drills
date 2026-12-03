# Decisions

Short ADR-style entries for anything technical that isn't obvious from the code.

## 2026-12-01 — Dependencies pinned exactly
`package.json` uses exact versions (no `^`), per the "minimal and pinned" rule in CLAUDE.md.

## 2026-12-01 — Content loader is Node-side first
`src/core/content.ts` reads the filesystem and is used by `content:check` and tests. The
browser will load pre-built JSON generated from the same loader (milestone 2+), so the
schemas stay the single source of truth.

## 2026-12-01 — One invalid item rejects its whole file
Item files are validated as a unit. Simpler error reporting; keep files small and themed.

## 2026-12-01 — Exercises may name graders that don't exist yet
`autoChecks` only need `grader: <string>` to pass `content:check`; there is no registry cross-check yet. M05
exercises were authored ahead of the graders (milestone M5). When graders land, add a check that every
`grader` id is registered, and expect to adjust the parameter names used in the specs (`expected`, `tolerance`,
`maxScore`) to the real grader signatures. Reference images for exercises (`reference:`) are left out until
sprites exist; the schema does not check that the file exists either.

## 2026-12-01 — Lessons parsed in the browser without `yaml`
`core/markdown.ts` reads flat `key: value` front matter and flow-map demo params (`{ a: 1, b: [x, y] }`) itself,
so the bundle ships no YAML parser. Lessons that need nested front matter or block-style demo params would need
this parser extended, or a build-time step like the one for items.

## Banding grader: variance explained by edge distance (2026-12-01)
Banding = colour rings parallel to the outline. `bandingScore` is the between-ring share of brightness variance when pixels are grouped by BFS distance from the outline (outline ring excluded). Correct shading crosses the rings, so it scores about 0; banding is far higher; pillow is higher still and is separated by the `pillow` score. Default limit 0.3 is tuned on the renderer's sphere/torus/cylinder; cones and cubes are unreliable (documented in `analysis/banding.ts`).

## Item ids are unique across all modules (2026-12-01)
Authored item ids share one namespace; `content:check` rejects a clash (a `view-side` id in M11 collided
with M13). Each module uses a prefix (`ani-`, `char-`, `vw-`, `ui-`, `cap-`…) to avoid this.

## Preview cells are sized from the image (2026-12-01)
`tools/preview-generator.ts` sizes each contact-sheet cell from the rendered image. Options with different
widths are cropped in the sheet: it is a preview only, the app shows them whole.

## Generator order in module.yaml is not a difficulty order (2026-12-01)
Generators are listed per module for mixed practice; the scheduler picks by skill mastery, not by list position.

## 2026-12-01 — Exercise editor: indexed palette, 64x64 cap, no layers
The built-in exercise editor keeps cells as palette indexes (like indexed mode), so recolouring a slot recolours its pixels and the colour count stays honest. Palette edits are not undoable (undo snapshots hold cells only). The cap is 64x64 and there are no layers or frames on purpose: bigger or animated work belongs in a desktop editor, and the editor must not turn into one. The result is a plain RGBA image, so it goes through exactly the same graders as an imported PNG. Drafts live in localStorage under `pixel-drills:draft:<exerciseId>` and are dropped if the canvas size or palette no longer matches.


## Light directions stay at 8 (2026-12-01)
The maintainer decided against 16 light directions. With 3-5 flat bands on a small sprite, a 22.5 degree change moves only a few pixels or none, so some questions would have two right answers or none. Picking one of 8 directions and keeping it consistent is the skill that matters. If ever added, only at difficulty 5 on large forms.

## light-consistency: exercises name the cast-shadow colour (2026-12-01)
Problem: the grader finds objects as islands of touching opaque pixels, so a cast shadow touching its form (good practice) merges with it, skewing the light estimate, and a shadow reaching a neighbour merges two objects. Decision (maintainer, option A): the exercise spec names the cast-shadow colour(s); the grader drops those pixels before finding islands. If objects still merge, the grader reports "couldn't check" instead of failing. Rejected: requiring a gap between form and shadow (teaches floating shadows).

## Mistakes list: what is stored and why only the first answer (2026-12-03)
`Progress.misses` (newest first, at most 50) holds `{sourceId, seed, difficulty, skills, at, context, count}`: just enough to rebuild the question with `allSources()`, never its text. The key is `sourceId|seed|difficulty`, not the question id, because the id starts with the context (`session:`, `practice:`...) so the same question seen in two places would otherwise count twice. The source and seed are read from `provenance` (what the learner actually saw), not from the planned seed, because `makeDistinct` may rebuild a question from another seed. Only the FIRST answer to a question is recorded (a retry never reaches the recorder), matching how scores and the schedule work. Session and boss misses are folded in by `recordSession` (one save at the end, so per-question saves would be overwritten); Practice and lesson quizzes save after each miss through a progress getter and touch only `misses`, so Practice still never changes mastery or `seen`. A test rebuilds every source at several seeds and difficulties and compares prompt, payload and answer, so a generator that is not reproducible from its seed fails the build. Old exports without the field import with an empty list; `version` stays 1. Resetting a module drops the misses that only trained its skills.
