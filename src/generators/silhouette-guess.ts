import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { LINE_PIXELS, lineColours } from '../render/lines';
import { OBJECTS, OBJECT_IDS, buildSilhouette, type ObjectId } from '../render/silhouettes';

/**
 * Generator `silhouette-guess` (module M02): a flat one-colour shape built from primitives; name the object.
 * Question type `mcq` with the shape as its `figure`. Low difficulty: four very different objects, large.
 * High difficulty: distractors share the answer's overall form (round-topped or pointed), and the object is drawn smaller.
 */
const SCALE: Record<number, number> = { 1: 1, 2: 0.9, 3: 0.8, 4: 0.7, 5: 0.6 };

export const silhouetteGuess: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const answerId = rng.pick(OBJECT_IDS);
  const same = OBJECT_IDS.filter((o) => o !== answerId && OBJECTS[o].group === OBJECTS[answerId].group);
  const other = OBJECT_IDS.filter((o) => o !== answerId && OBJECTS[o].group !== OBJECTS[answerId].group);
  const pool = difficulty >= 3 ? [...rng.shuffle(same), ...rng.shuffle(other)] : [...rng.shuffle(other), ...rng.shuffle(same)];
  const ids: ObjectId[] = rng.shuffle([answerId, ...pool.slice(0, 3)]);
  const { bg, fg } = lineColours(rng);
  const pixels = buildSilhouette(rng, answerId, SCALE[difficulty]!, rng.int(-3, 3));
  const a = OBJECTS[answerId];
  const perOption: Record<string, string> = {};
  for (const id of ids) if (id !== answerId) perOption[id] = `A ${OBJECTS[id].name} has ${OBJECTS[id].feature}. This silhouette has ${a.feature} instead.`;
  return {
    id: `${ctx.source}:silhouette-guess:${seed}`,
    skill: ['shapes.silhouette', 'shapes.primitives'],
    type: 'mcq',
    difficulty,
    prompt: 'What object is this **silhouette**?',
    payload: {
      multi: false,
      options: ids.map((id) => ({ id, text: OBJECTS[id].name })),
      figure: { renderer: LINE_PIXELS, params: { bg, fg, pixels: pixels.map((p) => [p.x, p.y]) } },
    },
    answer: answerId,
    hint: 'Ignore the colour. Look at the outer shape only: where is it wide, where is it narrow, and where does it come to a point?',
    explain: {
      correct: `The shape has ${a.feature}: a ${a.name}. A strong silhouette is readable with no colour, shading or detail, and every game sprite should pass this test before you add any of them.`,
      perOption,
      lessonRef: 'm02-shapes/lessons/02-primitives-and-silhouettes.md#silhouette',
    },
    provenance: { generatorId: 'silhouette-guess', seed, params: { difficulty, object: answerId } },
  };
};
