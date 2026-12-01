# Contributing

Content contributions are the main way this project grows. Code contributions are welcome too.

## Licensing

By opening a PR you agree that your code is MIT and your content is CC BY-SA 4.0.
There is no CLA. You must own what you submit.

## Content

- Formats: items, exercises, lessons and `module.yaml` are described in `CLAUDE.md` section 7
  and enforced by `src/core/schemas.ts`.
- Run `npm run content:check` before opening a PR.
- Quality bar:
  - every item has `explain.correct` naming the principle;
  - every distractor is a real, common mistake and has a `perOption` entry;
  - original work only: no copyrighted sprites, no text, exercises or images from other
    courses, books or videos;
  - short sentences, consistent English spelling within a pack.
- Palettes record `name`, `colours`, `source`, `author` and `licence`. If the licence is unknown, don't submit it.

## Code

- Follow the registry pattern: a new generator or grader is one file plus one registration line.
- A new generator ships with a deterministic-seed test, an answer-validity test, a uniqueness test over 1,000 seeds, and a contact-sheet preview.
- A new grader ships with pass and fail fixture PNGs and tests on both sides.
- `npm run typecheck && npm test && npm run content:check && npm run build` must pass.
- Conventional commits: `feat:`, `fix:`, `content:`, `docs:`, `chore:`. Keep engine and content changes in separate commits.
