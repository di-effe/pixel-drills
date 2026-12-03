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
  - every item has a short `hint`: a nudge about *how to think or look* (one or two sentences), never the answer
    or a restatement of the correct option. `tools/dump-items.py <module>` lists a module's items without hints and
    `tools/add-hints.py <module> <hints.json>` inserts a batch;
  - original work only: no copyrighted sprites, no text, exercises or images from other
    courses, books or videos;
  - short sentences, consistent English spelling within a pack.
- Palettes record `name`, `colours`, `source`, `author` and `licence`. If the licence is unknown, don't submit it.

## Define a word where it first appears

A beginner reads a lesson top to bottom and may start at any module. The first time a lesson uses a technical word (run,
step, ramp, outline, noise, HUD...), say what it means right there, in a few words, and show it if it is visual. Do not use a
word from a later module without a short gloss. `python3 tools/term-pass.py` walks all lessons in course order and lists key
terms that are used before they are defined or glossed; add new key terms to its list. `python3 tools/term-pass-items.py` does the same for questions and exercise briefs (the text a learner must read to answer): a question may not need a term from a later module unless the prompt explains it.

## Check every picture against its words

A picture and its caption are only as honest as the code or the ASCII art behind them. When a caption or prompt makes a claim (a run length, a ratio, a width, a count, "the red pixel is a bump", "32 px wide"), verify it with an independent calculation or by counting the pixels of the art, not by trusting the renderer. This found a dozen wrong pictures and captions in the lessons. Look at the rendered contact sheet too: in `lines-figure` the letter `x` draws bright and `c` dim.

## Lessons need pictures

A lesson that describes something visual must show it. Use `figure` blocks (`CLAUDE.md` section 7.4): show the right
way next to the common mistake, mark the problem pixels in red, and give every picture a caption that says what to look
at. `tests/figures.test.ts` checks that every figure renders and has a caption. Run `npm run figures -- <module-dir>` to see a
module's figures on a contact sheet before opening a PR, and look at them.

## Code

- Follow the registry pattern: a new generator or grader is one file plus one registration line.
- A new generator ships with a deterministic-seed test, an answer-validity test, a uniqueness test over 1,000 seeds, and a contact-sheet preview.
- A new grader ships with pass and fail fixture PNGs and tests on both sides.
- `npm run typecheck && npm test && npm run content:check && npm run build` must pass.
- Conventional commits: `feat:`, `fix:`, `content:`, `docs:`, `chore:`. Keep engine and content changes in separate commits.

## Adding a generator (step by step)

1. Write `src/generators/<id>.ts` exporting a `Generator`: `(rng, params, ctx) => QuestionInstance`.
   Use only the seeded `rng` (never `Math.random`), so `{generatorId, seed, params}` reproduces the item.
   Fill `explain.correct` and a `perOption` entry for every wrong outcome, plus a `hint` and a `lessonRef`.
2. Register it in `src/generators/index.ts` (`generators.register('<id>', fn)`).
3. List it in the module's `module.yaml` under `generators:` with the skills it trains.
4. Add tests in `tests/`: deterministic for a fixed seed, the answer is valid, and at least 1,000 distinct
   outputs over 1,000 seeds. `tests/fix-pixels.test.ts` is an example.
5. Add a case in `tools/preview-generator.ts` if the payload needs a special drawing, then run
   `npm run preview -- <id> 6 3` and look at `tools/out/<id>.png` before opening a PR.
6. Run `npm run content:status` to refresh `docs/content-status.md`.

## Adding a grader (step by step)

1. Write the pixel analysis in `src/graders/analysis/` (pure functions on an image) and the grader in
   `src/graders/<id>.ts`: `(image, spec) => GradeResult` with `pass`, `score`, `messages` and, where useful,
   `marks` (`orphan`, `jaggy`, `double`, ...) so the overlay can circle the problem pixels.
2. Register it in `src/graders/index.ts`. Describe it for the exercise checklist in `src/exercises/describe.ts`.
3. Add pass and fail fixture PNGs in `tests/fixtures/graders/<id>/` (see `tools/make-grader-fixtures.ts`) and
   tests for both sides.
4. Use it from an exercise's `autoChecks` (`CLAUDE.md` section 7.3).

## Adding a question type

One file in `src/questions/` exporting a `QuestionTypeDef` (`check`, `mount`, optional `choiceKeys`), registered in
`src/questions/index.ts`. It must work with the keyboard and support the hint and the zoom toggle.

## Checking the UI

`tools/ui-smoke.mjs` drives the built app in headless Chromium (instructions in its header). Run it after changing
a question type or a view, and look at the screenshots.
