import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { buildLineOrThrow, lineColours, lineLength, randomLayout, type Flaw } from '../render/lines';
import { linePixelsRef } from './line-ratio-jaggies';

/**
 * Generator `line-pick-clean`: four versions of the same line (same length and ratio), one clean and three with a
 * different flaw: a run that is too long, one that is too short, or a double. Question type: `pick-correct`.
 */
const RATIOS: Record<number, number[]> = { 1: [2, 3], 2: [2, 3, 4], 3: [2, 3, 4], 4: [1.5, 2, 2.5, 3, 4], 5: [1.5, 2, 2.5, 3, 4] };
const FLAW_TEXT: Record<Exclude<Flaw, 'none'>, string> = {
  long: 'One run is longer than the rest, so the line bulges and breaks its rhythm (a jaggy).',
  short: 'One run is shorter than the rest, so the line kinks at that spot (a jaggy).',
  double: 'An extra pixel forms an L-corner (a double): the line looks thicker there.',
};

export const linePickClean: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const ratio = rng.pick(RATIOS[difficulty]!);
  const length = lineLength(rng, ratio, 18, 28);
  const { bg, fg } = lineColours(rng);
  const layout = randomLayout(rng); // all four options point the same way
  // 'short' needs runs of 3+, so on short-run lines a second "long" run stands in for it.
  const flaws: Flaw[] = ratio >= 3 ? ['long', 'short', 'double'] : ['long', 'long', 'double'];
  const kinds: { flaw: Flaw; line: ReturnType<typeof buildLineOrThrow> }[] = [
    { flaw: 'none', line: buildLineOrThrow(rng, { length, ratio, flaw: 'none', layout, exactLength: true }) },
    ...flaws.map((flaw) => ({ flaw, line: buildLineOrThrow(rng, { length, ratio, flaw, layout, exactLength: true }) })),
  ];
  const order = rng.shuffle(kinds);
  const options = order.map((o, i) => ({ id: String(i), image: linePixelsRef(o.line, bg, fg) }));
  const answer = String(order.findIndex((o) => o.flaw === 'none'));
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => { if (o.flaw !== 'none') perOption[String(i)] = FLAW_TEXT[o.flaw as Exclude<Flaw, 'none'>]; });

  return {
    id: `${ctx.source}:line-pick-clean:${seed}`,
    skill: ['lines.jaggies', 'lines.doubles', 'lines.straight'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Which line is the **cleanest**: one steady rhythm and no extra pixels?',
    payload: { options },
    answer,
    hint: 'Count the run lengths along each line. Reject any line with an odd run or with a pixel that forms an L-corner.',
    explain: {
      correct: 'This line keeps one rhythm of runs from end to end and every pixel touches the next only at a corner, so it reads as straight and one pixel thick.',
      perOption,
      lessonRef: 'm01-lines/lessons/01-runs.md#clean',
    },
    provenance: { generatorId: 'line-pick-clean', seed, params: { difficulty, ratio, length } },
  };
};
