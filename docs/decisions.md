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
