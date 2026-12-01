import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { LIGHT_NAMES, SIZE } from '../render/shading';
import { lightImage, shadePayload, type LightDirectionPayload } from './light-direction';
import { sceneImage } from './multi-object-consistency';

/**
 * Item-set drills (module M10). An "item set" is a row of icons that share one lamp and one colour family. Icons are the
 * shaded forms of M05 (orb, crate, barrel, cone), which stand in for potions, chests, kegs and funnels.
 *  - `item-set-inconsistent` (`click-pixel`): one icon breaks the set, either by its light or by its colour family.
 *  - `item-set-pick-fit` (`pick-correct`): which icon belongs in the set shown above?
 *  - `icon-readability-ab` (`compare-ab`): the same icon with a wide or a narrow value range; which reads at 1x?
 */
const FORMS: Record<number, FormId[]> = { 1: ['sphere', 'cube'], 2: ['sphere', 'cube', 'cylinder'], 3: ['sphere', 'cube', 'cylinder', 'cone'], 4: ['sphere', 'cube', 'cylinder', 'cone'], 5: ['sphere', 'cube', 'cylinder', 'cone'] };
const MIN_GAP: Record<number, number> = { 1: 4, 2: 3, 3: 3, 4: 2, 5: 2 };
const gapOf = (a: number, b: number): number => Math.min((a - b + 8) % 8, (b - a + 8) % 8);

interface Look { stage: string; shadow: string; hue: number; sat: number; hueShift: number }
function look(rng: Rng): Look {
  const stageHue = rng.int(0, 359);
  return {
    stage: rgbToHex(hsvToRgb([stageHue, 0.2, 0.33])), shadow: rgbToHex(hsvToRgb([stageHue, 0.3, 0.2])),
    hue: rng.int(0, 359), sat: 0.5 + rng.next() * 0.3, hueShift: rng.int(8, 25) * (rng.chance(0.5) ? 1 : -1),
  };
}
const icon = (l: Look, form: FormId, dir: number, hue: number, valueRange: [number, number] = [0.16, 1]): LightDirectionPayload => ({
  form, dir, mirrored: false, directions: 8, stage: l.stage, shadow: l.shadow,
  ramp: buildRamp({ base: hsvToRgb([hue, l.sat, 0.7]), steps: 6, hueShift: l.hueShift, valueRange }).map(rgbToHex),
});
const family = (l: Look, rng: Rng): number => (l.hue + rng.int(-8, 8) + 360) % 360;
const otherHue = (l: Look, rng: Rng): number => (l.hue + rng.int(110, 250)) % 360;

export const itemSetInconsistent: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const l = look(rng), n = 4;
  const lamp = rng.int(0, 7), odd = rng.int(0, n - 1);
  const kind = rng.chance(0.5) ? 'light' : 'palette';
  let oddDir = lamp;
  if (kind === 'light') { do oddDir = rng.int(0, 7); while (gapOf(oddDir, lamp) < MIN_GAP[difficulty]!); }
  const forms = Array.from({ length: n }, () => rng.pick(FORMS[difficulty]!));
  const objects = forms.map((f, i) => icon(l, f, i === odd ? oddDir : lamp, i === odd && kind === 'palette' ? otherHue(l, rng) : family(l, rng)));
  const region: Pixel[] = [], keys = ['i0', 'i1', 'i2', 'i3', 'floor'], cells: number[] = [];
  const tones = objects.map((o) => shadePayload(o).tones);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE * n; x++) {
    const k = Math.floor(x / SIZE), floor = tones[k]![y * SIZE + (x % SIZE)] === 'stage';
    cells.push(floor ? 4 : k);
    if (k === odd && !floor) region.push({ x, y });
  }
  const pos = ['first', 'second', 'third', 'fourth'];
  const perOption: Record<string, string> = { floor: 'That is the floor. Click the icon that does not belong to the set.' };
  for (let i = 0; i < n; i++) if (i !== odd) perOption[`i${i}`] = `The ${pos[i]} icon matches the set: same lamp direction (${LIGHT_NAMES[lamp]}) and same colour family.`;
  return {
    id: `${ctx.source}:item-set-inconsistent:${seed}`,
    skill: ['items.perspective-consistency', 'items.icons'],
    type: 'click-pixel',
    difficulty,
    prompt: 'These four icons should be one **item set**. One breaks the set, by its light or by its colours. Click it.',
    payload: { image: sceneImage({ objects }), labels: { w: SIZE * n, keys, cells } } satisfies ClickPixelPayload,
    answer: { regions: [region], tolerance: difficulty <= 2 ? 1 : 0 } satisfies ClickPixelAnswer,
    hint: 'Check two things: where each highlight sits, and whether every icon uses the same colour family.',
    explain: {
      correct: kind === 'light'
        ? `The ${pos[odd]} icon is lit from the ${LIGHT_NAMES[oddDir]}; the rest of the set is lit from the ${LIGHT_NAMES[lamp]}. Icons in one set share one light, or they look pasted in from other games.`
        : `The ${pos[odd]} icon is in a different colour family from the rest. Its lighting agrees with the set, but a set shares one palette so that the icons look like one project.`,
      perOption,
      lessonRef: 'm10-items/lessons/02-sets.md#sets',
    },
    provenance: { generatorId: 'item-set-inconsistent', seed, params: { difficulty, kind } },
  };
};

export const itemSetPickFit: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const l = look(rng), lamp = rng.int(0, 7);
  let wrongDir = lamp;
  do wrongDir = rng.int(0, 7); while (gapOf(wrongDir, lamp) < MIN_GAP[difficulty]!);
  const form = (): FormId => rng.pick(FORMS[difficulty]!);
  const reference = Array.from({ length: 3 }, () => icon(l, form(), lamp, family(l, rng)));
  const opts = [
    { id: 'fits', p: icon(l, form(), lamp, family(l, rng)) },
    { id: 'light', p: icon(l, form(), wrongDir, family(l, rng)) },
    { id: 'colour', p: icon(l, form(), lamp, otherHue(l, rng)) },
    ...(difficulty >= 3 ? [{ id: 'both', p: icon(l, form(), wrongDir, otherHue(l, rng)) }] : []),
  ];
  const shuffled = rng.shuffle(opts);
  return {
    id: `${ctx.source}:item-set-pick-fit:${seed}`,
    skill: ['items.perspective-consistency', 'items.icons'],
    type: 'pick-correct',
    difficulty,
    prompt: 'The three icons above are part of one set. Which new icon **fits the set**?',
    payload: { reference: sceneImage({ objects: reference }), options: shuffled.map((o) => ({ id: o.id, image: lightImage(o.p) })) },
    answer: 'fits',
    hint: 'Compare two things with the set: the side of the highlight and the colour family.',
    explain: {
      correct: `It is lit from the ${LIGHT_NAMES[lamp]} and uses the set's colour family, so it could sit next to the others in a game's inventory.`,
      perOption: {
        light: `The colours fit, but this icon is lit from the ${LIGHT_NAMES[wrongDir]} while the set is lit from the ${LIGHT_NAMES[lamp]}. One set, one light.`,
        colour: 'The light fits, but the colour family is different. A set keeps a shared palette so the icons look like one project.',
        both: 'Both the light direction and the colour family differ from the set, so this icon looks like it comes from another game.',
      },
      lessonRef: 'm10-items/lessons/02-sets.md#sets',
    },
    provenance: { generatorId: 'item-set-pick-fit', seed, params: { difficulty } },
  };
};

export const iconReadabilityAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const l = look(rng), form = rng.pick(FORMS[difficulty]!), dir = rng.int(0, 7);
  const narrow: [number, number] = [0.45 + rng.next() * 0.05, 0.62 + (5 - difficulty) * 0.04];
  const goodFirst = rng.chance(0.5);
  const good = icon(l, form, dir, l.hue), bad = icon(l, form, dir, l.hue, narrow);
  const opts = goodFirst ? [good, bad] : [bad, good];
  return {
    id: `${ctx.source}:icon-readability-ab:${seed}`,
    skill: ['items.readability', 'items.icons'],
    type: 'compare-ab',
    difficulty,
    prompt: 'The same icon in two palettes. Which is **easier to read at 1×**, and why?',
    payload: {
      options: [{ id: '0', image: lightImage(opts[0]!) }, { id: '1', image: lightImage(opts[1]!) }],
      reasons: rng.shuffle([
        { id: 'value', label: 'It spreads its colours over a wider range of lightness, so its form and edge stand out' },
        { id: 'hue', label: 'Its hue is more attractive' },
        { id: 'detail', label: 'It has more detail' },
        { id: 'size', label: 'It is drawn larger' },
      ]),
    },
    answer: { pick: goodFirst ? '0' : '1', why: 'value' },
    hint: 'Squint or imagine the icons in grey. Which one keeps a clear form and a clear edge?',
    explain: {
      correct: 'A wide value range separates the highlight, the body and the shadow, so the form survives at 16 to 32 px. Icons live at small sizes, so value contrast does most of the work.',
      perOption: {
        [goodFirst ? '1' : '0']: 'Its colours are squeezed into a narrow value range, so the lit side and the shadow side look alike and the form goes flat.',
        hue: 'Hue taste does not make an icon readable. Both use the same hue family here.',
        detail: 'Both icons have the same shapes and the same detail. Only the value range differs.',
        size: 'Both are the same size. Only the value range differs.',
      },
      lessonRef: 'm10-items/lessons/01-icons.md#readability',
    },
    provenance: { generatorId: 'icon-readability-ab', seed, params: { difficulty } },
  };
};
