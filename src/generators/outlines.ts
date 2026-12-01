import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { PixelBuffer } from '../render/buffer';
import { hexToRgb, hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import type { ImageRef } from '../render/image-ref';
import { buildRamp } from '../render/ramp';
import { LIGHT_NAMES } from '../render/shading';
import {
  OUTLINE_SIZE, OUTLINE_STYLED, OUTLINE_STYLES, buildOutlinedShape, renderOutlined, type OutlineStyle, type OutlinedPayload,
} from '../render/outlines';
import { OBJECT_IDS, buildSilhouette } from '../render/silhouettes';
import { lineColours } from '../render/lines';

/**
 * Generators on outlines (module M03):
 * - `outline-style-identify` (`spot-error`): a shaded form with an outline; name the style (none / black / coloured / sel-out).
 * - `selout-pick-correct` (`pick-correct`): "lit from the top-left"; pick the sel-out that follows that light.
 * - `outline-doubles-click` (`click-pixel`): a pixel-perfect outline with one extra pixel (a double); click it.
 */
const FORMS_BY_DIFFICULTY: Record<number, FormId[]> = {
  1: ['sphere'], 2: ['sphere', 'cube'], 3: ['sphere', 'cube', 'cylinder'], 4: ['sphere', 'cube', 'cylinder', 'cone'], 5: ['sphere', 'cube', 'cylinder', 'cone', 'torus'],
};
const NAME: Record<OutlineStyle, string> = { none: 'No outline', black: 'Black outline', coloured: 'Dark coloured outline', selout: 'Selective outline (sel-out)' };
const WHY: Record<OutlineStyle, string> = {
  none: 'The edge pixels have the same colours as the form inside, so no separate outline is drawn.',
  black: 'The whole edge is one near-black colour, the same on the lit side and the shadow side.',
  coloured: 'The whole edge is one dark colour taken from the form\'s own ramp, the same on every side.',
  selout: 'The edge changes colour: dark on the shadow side, lighter on the lit side. That is a selective outline.',
};

function base(rng: Rng, difficulty: Difficulty): Omit<OutlinedPayload, 'style' | 'outlineDir'> {
  const hue = rng.int(0, 359);
  const ramp = buildRamp({ base: hsvToRgb([hue, 0.45 + rng.next() * 0.4, 0.7]), steps: 6, hueShift: rng.int(0, 30) * (rng.chance(0.5) ? 1 : -1), valueRange: difficulty >= 5 ? [0.3, 0.85] : [0.14, 1] });
  const stageHue = (hue + rng.int(120, 240)) % 360;
  return {
    form: rng.pick(FORMS_BY_DIFFICULTY[difficulty]!),
    ramp: ramp.map(rgbToHex),
    stage: rgbToHex(hsvToRgb([stageHue, 0.25 + rng.next() * 0.2, 0.3 + rng.next() * 0.1])),
    shadow: rgbToHex(hsvToRgb([stageHue, 0.35 + rng.next() * 0.2, 0.18 + rng.next() * 0.06])),
    dir: rng.pick([1, 7, 3, 5, 2, 6]), // lamps with a sideways part, so the sel-out has a lit side to the left or right
  };
}
const ref = (p: OutlinedPayload): ImageRef => ({ renderer: OUTLINE_STYLED, params: p });
const key = (b: PixelBuffer) => JSON.stringify([...b.data]);

export const outlineStyleIdentify: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const b = base(rng, difficulty);
  // Easy: the answer is none or black (very different). Harder: coloured vs sel-out, which differ only on the lit side.
  const style = rng.pick(difficulty <= 2 ? (['none', 'black'] as OutlineStyle[]) : OUTLINE_STYLES);
  const options = (difficulty <= 2 ? (['none', 'black', 'coloured'] as OutlineStyle[]) : OUTLINE_STYLES).map((s) => ({ id: s, label: NAME[s] }));
  const perOption: Record<string, string> = {};
  for (const o of options) if (o.id !== style) perOption[o.id] = `Not this one. ${WHY[style]}`;
  return {
    id: `${ctx.source}:outline-style-identify:${seed}`,
    skill: ['outline.full', 'outline.selective', 'outline.colour'],
    type: 'spot-error',
    difficulty,
    prompt: 'Which **outline style** does this form use?',
    payload: { image: ref({ ...b, style }), options },
    answer: style,
    hint: 'Compare the edge pixels all the way round. Is the edge the same colour everywhere, or does it change from the lit side to the shadow side?',
    explain: {
      correct: `${NAME[style]}. ${WHY[style]}`,
      perOption,
      lessonRef: 'm03-outlines/lessons/01-outline-styles.md#styles',
    },
    provenance: { generatorId: 'outline-style-identify', seed, params: { difficulty, style, form: b.form, dir: b.dir } },
  };
};

export const seloutPickCorrect: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  let b = base(rng, difficulty), imgs: { id: string; kind: string; p: OutlinedPayload }[] = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    b = base(rng, difficulty);
    const opposite = (b.dir + 4) % 8;
    imgs = [
      { id: 'right', kind: 'correct', p: { ...b, style: 'selout' } },
      { id: 'opposite', kind: 'opposite', p: { ...b, style: 'selout', outlineDir: opposite } },
      { id: 'black', kind: 'black', p: { ...b, style: 'black' } },
      { id: 'flat', kind: 'flat', p: { ...b, style: 'coloured' } },
    ];
    if (new Set(imgs.map((i) => key(renderOutlined(i.p)))).size === 4) break;
    imgs = [];
  }
  if (!imgs.length) throw new Error(`selout-pick-correct: no distinct options for seed ${seed}`);
  const order = rng.shuffle(imgs);
  const lamp = LIGHT_NAMES[b.dir]!;
  const TEXT: Record<string, string> = {
    opposite: 'This is a sel-out, but its lighter edge is on the wrong side: the outline is lit from the opposite lamp, so it fights the shading.',
    black: 'A full black outline is a valid style, but it does not change with the light, so it is not a sel-out.',
    flat: 'One dark colour all the way round does not follow the light. A sel-out lightens the edge on the lit side.',
  };
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => { if (o.kind !== 'correct') perOption[String(i)] = TEXT[o.kind]!; });
  return {
    id: `${ctx.source}:selout-pick-correct:${seed}`,
    skill: ['outline.selective'],
    type: 'pick-correct',
    difficulty,
    prompt: `The light comes from the **${lamp}**. Which version has the correct **selective outline**?`,
    payload: { options: order.map((o, i) => ({ id: String(i), image: ref(o.p) })) },
    answer: String(order.findIndex((o) => o.kind === 'correct')),
    hint: 'A sel-out lightens the outline where the light hits the form. Find the lit side of the shading, then check the edge there.',
    explain: {
      correct: `The outline is lightest on the ${lamp} side, where the light strikes, and darkest on the opposite side. It follows the same light as the shading, so the form looks lit from one place.`,
      perOption,
      lessonRef: 'm03-outlines/lessons/01-outline-styles.md#selout',
    },
    provenance: { generatorId: 'selout-pick-correct', seed, params: { difficulty, lamp: b.dir, form: b.form } },
  };
};

const DOUBLE_SHAPES: Record<number, number> = { 1: 0.9, 2: 0.9, 3: 0.8, 4: 0.7, 5: 0.6 };

export const outlineDoublesClick: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const { bg, fg } = lineColours(rng);
  const fill = rgbToHex(hsvToRgb([rng.int(0, 359), 0.35, 0.55]));
  let built, tries = 0;
  while (!built && tries++ < 80) {
    const shape = buildSilhouette(rng, rng.pick(OBJECT_IDS), DOUBLE_SHAPES[difficulty]!, rng.int(-3, 3));
    built = buildOutlinedShape(rng, shape, true);
  }
  if (!built) throw new Error(`outline-doubles-click: no shape found for seed ${seed}`);
  const cells = new Array<number>(OUTLINE_SIZE * OUTLINE_SIZE).fill(0);
  for (const p of built.fill) cells[p.y * OUTLINE_SIZE + p.x] = 1;
  for (const p of built.ring) cells[p.y * OUTLINE_SIZE + p.x] = 2;
  for (const p of built.doubles) cells[p.y * OUTLINE_SIZE + p.x] = 3;
  const image: ImageRef = { renderer: OUTLINE_DOUBLES, params: { bg, fg, fill, ring: built.ring.map((p) => [p.x, p.y]), inner: built.fill.map((p) => [p.x, p.y]) } };
  const payload: ClickPixelPayload = { image, labels: { w: OUTLINE_SIZE, keys: ['background', 'fill', 'outline', 'double'], cells } };
  const answer: ClickPixelAnswer = { regions: [built.doubles], tolerance: difficulty <= 2 ? 1 : 0 };
  return {
    id: `${ctx.source}:outline-doubles-click:${seed}`,
    skill: ['outline.full'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This outline should be one pixel thick everywhere. **Click the double**: the extra pixel that makes the outline look thicker.',
    payload,
    answer,
    hint: 'Follow the outline. At a clean diagonal step each pixel touches the next only at a corner. Find the pixel that also touches a neighbour straight above or beside it.',
    explain: {
      correct: 'This pixel has outline neighbours both sideways and up or down, so it forms an L-corner (a double). The outline looks two pixels thick there. Remove it: the neighbours still connect diagonally.',
      perOption: {
        outline: 'This part of the outline steps cleanly: each pixel touches the next at a corner. Look for an L-shaped corner.',
        fill: 'That is the inside of the shape. The double is on the outline.',
        background: 'That is empty background. The double is on the outline.',
      },
      lessonRef: 'm03-outlines/lessons/02-clean-outlines.md#doubles',
    },
    provenance: { generatorId: 'outline-doubles-click', seed, params: { difficulty } },
  };
};

export const OUTLINE_DOUBLES = 'outline-doubles';
export interface OutlineDoublesParams { bg: string; fg: string; fill: string; ring: [number, number][]; inner: [number, number][] }
export function renderOutlineDoubles(p: OutlineDoublesParams): PixelBuffer {
  const b = new PixelBuffer(OUTLINE_SIZE, OUTLINE_SIZE);
  b.fill(hexToRgb(p.bg));
  for (const [x, y] of p.inner) b.set(x, y, hexToRgb(p.fill));
  for (const [x, y] of p.ring) b.set(x, y, hexToRgb(p.fg));
  return b;
}
