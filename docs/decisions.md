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
