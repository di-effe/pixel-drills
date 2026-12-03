import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { hsvToRgb, rgbToHex } from '../render/colour';
import { MIXED_SCENE, OBJECT_IDS, PATTERN_IDS, SCALED_SPRITE, SPRITE_NAMES, sceneBox, type MixedSceneParams, type SceneSprite, type SpriteId } from '../render/medium';

/**
 * Drills for module M00 (Setup & the medium):
 *  - `scale-crisp-pick` (`pick-correct`): one 8x8 sprite shown at a whole-number scale, a fractional scale and smoothed; pick the crisp one.
 *  - `scale-fit` (`mcq`): screen arithmetic. The largest whole-number scale that fits a screen, whole tiles across a view, a sprite's size on screen.
 *  - `mixed-pixels-spot` (`click-pixel`): sprites on the ground at one scale; click the one drawn at another (mixed pixel sizes).
 */
const L1 = 'm00-setup/lessons/01-the-medium.md';
const L2 = 'm00-setup/lessons/02-canvas-and-editor.md';
const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
const stage = (rng: Rng): string => rgbToHex(hsvToRgb([rng.int(0, 359), 0.2, 0.22 + rng.next() * 0.08]));

// --- scale-crisp-pick
/** Whole-number scale and how far the fractional ones are from it: big gaps at difficulty 1, near-integers at 5. */
const CRISP: Record<number, { k: number[]; off: number[]; smooth: boolean; sprites: SpriteId[] }> = {
  1: { k: [2], off: [0.5], smooth: true, sprites: PATTERN_IDS }, // 2x against 1.5x (see `sign`): stripes 1 or 2 screen pixels wide
  2: { k: [2], off: [0.5], smooth: true, sprites: PATTERN_IDS },
  3: { k: [2, 3], off: [0.5], smooth: true, sprites: [...PATTERN_IDS, ...OBJECT_IDS] },
  4: { k: [3], off: [0.5, 0.25], smooth: false, sprites: OBJECT_IDS },
  5: { k: [4], off: [0.25, 0.5], smooth: false, sprites: OBJECT_IDS },
};

export const scaleCrispPick: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const t = CRISP[difficulty]!;
  const sprite = rng.pick(t.sprites), hue = rng.int(0, 359), bg = stage(rng), k = rng.pick(t.k);
  const pattern = PATTERN_IDS.includes(sprite);
  const sign = difficulty === 1 || rng.chance(0.5) ? -1 : 1, off = rng.pick(t.off);
  const up = (f: number) => (f < 1.5 ? f + 1 : f); // never below 1.5x: shrinking drops pixels, a different fault
  const frac = up(k + sign * off), frac2 = up(k - sign * rng.pick(t.off)), smoothF = up(k + (rng.chance(0.5) ? 0.5 : -0.5));
  const img = (factor: number, smooth = false) => ({ renderer: SCALED_SPRITE, params: { sprite, hue, factor, smooth, bg } });
  const raw = [{ id: 'whole', image: img(k) }, { id: 'fractional', image: img(frac) },
    t.smooth ? { id: 'smoothed', image: img(smoothF, true) } : { id: 'fractional2', image: img(frac2) }];
  const options = rng.shuffle(raw);
  const reference = { renderer: SCALED_SPRITE, params: { sprite, hue, factor: 1, smooth: false, bg } };
  const uneven = (f: number) => `At ${fmt(f)}x, ${fmt(f)} screen pixels per art pixel cannot be split evenly, so some art pixels get ${Math.floor(f)} screen pixels and others ${Math.ceil(f)}. Look along a row: some pixels are wider than their neighbours, ${pattern ? 'so the one-pixel stripes come out uneven' : 'and the outline looks lumpy'}.`;
  return {
    id: `${ctx.source}:scale-crisp-pick:${seed}`,
    skill: ['medium.resolution'],
    type: 'pick-correct',
    difficulty,
    prompt: `Above: an 8x8 **${SPRITE_NAMES[sprite]}** at its real size. Below, the same art scaled up three ways. Which one is **crisp**: every art pixel the same size and no new colours?`,
    payload: { options, reference },
    answer: 'whole',
    hint: pattern
      ? 'Every stripe in the original is one pixel wide. In which picture are all the stripes still equally wide, with sharp edges?'
      : 'Compare the steps along the outline with the original above. Are all the pixels the same width? Are the edges sharp or blurred?',
    explain: {
      correct: `This one is scaled ${k}x, a whole number: every art pixel becomes the same ${k}x${k} square, so the art keeps its shape and its colours. Only whole-number scales keep pixel art crisp.`,
      perOption: {
        fractional: uneven(frac),
        fractional2: uneven(frac2),
        smoothed: `This one was smoothed (blended) while scaling ${fmt(smoothF)}x, the way a browser or image viewer scales a photo. Neighbouring pixels are mixed into new in-between colours, so the hard edges turn blurry.`,
      },
      lessonRef: `${L1}#scaling`,
    },
    provenance: { generatorId: 'scale-crisp-pick', seed, params: { difficulty, sprite, hue, k, frac } },
  };
};

// --- scale-fit
const SCREENS: [number, number][] = [[1280, 720], [1280, 800], [1366, 768], [1600, 900], [1920, 1080], [1920, 1200], [2560, 1080], [2560, 1440], [2560, 1600], [3840, 2160], [1024, 768], [1440, 900], [1536, 864], [1680, 1050], [2880, 1800], [3440, 1440], [2048, 1536], [2736, 1824], [1360, 768], [3200, 1800]];
/** A game's view size: a width that is a multiple of 8 (160 to 576) with a 16:9, 16:10 or 4:3 height. Covers the common ones (320x180, 384x216, 320x240...). */
function gameSize(rng: Rng): [number, number] {
  const w = 8 * rng.int(20, 72), ratio = rng.pick([9 / 16, 10 / 16, 3 / 4]);
  return [w, 2 * Math.round((w * ratio) / 2)];
}
type FitKind = 'sprite-size' | 'tiles-across' | 'largest-scale' | 'leftover';
const KINDS: Record<number, FitKind[]> = { 1: ['sprite-size'], 2: ['sprite-size', 'tiles-across'], 3: ['tiles-across', 'largest-scale'], 4: ['tiles-across', 'largest-scale', 'leftover'], 5: ['largest-scale', 'leftover'] };

interface Opt { id: string; text: string; why?: string }
/** Keeps the first option per text (the answer comes first), so two mistakes that give the same number collapse into one. */
const uniqueOpts = (opts: Opt[]): Opt[] => opts.filter((o, i) => opts.findIndex((p) => p.text === o.text) === i);

export const scaleFit: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const kind = rng.pick(KINDS[difficulty]!);
  let prompt: string, opts: Opt[], correct: string, hint: string, anchor: string, detail: Record<string, unknown>;
  if (kind === 'sprite-size') {
    const sw = rng.int(6, 64), sh = rng.int(6, 64), k = rng.int(2, 8), tall = rng.chance(0.5);
    const n = tall ? sh : sw, other = tall ? sw : sh, dim = tall ? 'tall' : 'wide';
    prompt = `A **${sw}x${sh}** sprite (${sw} wide, ${sh} tall) is shown at **${k}x** scale. How many screen pixels **${dim}** is it?`;
    opts = [{ id: 'a', text: `${n * k}` },
      { id: 'plus', text: `${n + k}`, why: `${n + k} adds the scale to the size. Scaling multiplies: each of the ${n} art pixels becomes ${k} screen pixels ${dim}.` },
      { id: 'area', text: `${sw * sh * k}`, why: `${sw * sh * k} multiplies the width by the height as well: that counts pixels in an area, not the size along one side.` },
      { id: 'same', text: `${n}`, why: `${n} is the size of the art. On screen each art pixel becomes ${k} screen pixels, so the sprite is ${k} times bigger.` },
      { id: 'axis', text: `${other * k}`, why: `${other * k} is the other side: the sprite is ${other} pixels ${tall ? 'wide' : 'tall'}. The question asks how ${dim} it is.` }];
    correct = `Each art pixel becomes a ${k}x${k} square of screen pixels, so ${n} art pixels become ${n} x ${k} = ${n * k} screen pixels. The art itself is still ${sw}x${sh}: scaling changes only how big it looks.`;
    hint = 'Each art pixel turns into a square of screen pixels. How big is that square?';
    anchor = `${L1}#scaling`; detail = { n, k, sw, sh, tall };
  } else if (kind === 'tiles-across') {
    const [w, h] = gameSize(rng), t = rng.pick([8, 12, 16, 24, 32]), down = rng.chance(0.5);
    const size = down ? h : w, otherSize = down ? w : h, word = down ? 'down' : 'across', side = down ? 'height' : 'width';
    const fit = Math.floor(size / t);
    prompt = `Your game draws a **${w}x${h}** view (${w} wide, ${h} tall) and the tiles are **${t}x${t}**. How many **whole** tiles fit **${word}** the view?`;
    opts = [{ id: 'a', text: `${fit}` },
      { id: 'axis', text: `${Math.floor(otherSize / t)}`, why: `${Math.floor(otherSize / t)} is how many fit ${down ? 'across' : 'down'}: ${otherSize} / ${t}. ${down ? 'Down' : 'Across'} uses the ${side}, ${size}.` },
      { id: 'up', text: `${Math.ceil(size / t)}`, why: size % t === 0 ? '' : `${Math.ceil(size / t)} rounds up. The last tile would stick out of the view, so only ${fit} whole tiles fit.` },
      { id: 'wide', text: `${size * t}`, why: `${size * t} multiplies instead of dividing. Count how many ${t}-pixel tiles fit in ${size} pixels.` },
      { id: 'half', text: `${Math.floor(size / (t * 2))}`, why: `${Math.floor(size / (t * 2))} would be right for ${t * 2}x${t * 2} tiles. These are ${t} pixels on a side.` }];
    const rest = size - fit * t;
    correct = `${size} / ${t} = ${fmt(size / t)}, so ${fit} whole tiles fit ${word}${rest ? `, with ${rest} pixels left over` : ' exactly'}. Picking a view size that divides evenly by the tile size keeps the grid lined up with the screen edges.`;
    hint = `Divide the ${side} of the view by the size of one tile, and keep only whole tiles.`;
    anchor = `${L2}#sizes`; detail = { w, h, t, down, size };
  } else {
    let w = 0, h = 0, W = 0, H = 0;
    // At difficulty 5, prefer cases where the width alone gives the wrong answer (the height is the limit).
    for (let i = 0; i < 40; i++) {
      [w, h] = gameSize(rng); [W, H] = rng.chance(0.5) ? rng.pick(SCREENS) : [10 * rng.int(80, 384), 10 * rng.int(60, 216)]; // a monitor, or a resized window
      const fits = Math.floor(Math.min(W / w, H / h));
      if (fits < 1) continue;
      if ((difficulty < 5 && kind !== 'leftover') || Math.floor(W / w) !== fits) break;
    }
    const k = Math.floor(Math.min(W / w, H / h)), exact = Math.min(W / w, H / h);
    const spare = [W - w * k, H - h * k];
    const limits = `${W} / ${w} = ${fmt(W / w)} and ${H} / ${h} = ${fmt(H / h)}. The smaller one limits you, and you keep the whole part: ${k}x, an image of ${w * k}x${h * k}.`;
    if (kind === 'largest-scale') {
      prompt = `Your game draws a **${w}x${h}** image. The player's screen (or game window) is **${W}x${H}**. What is the **largest whole-number scale** that fits the whole image on screen?`;
      opts = [{ id: 'a', text: `${k}x` },
        { id: 'width', text: `${Math.floor(W / w)}x`, why: `${Math.floor(W / w)}x only checks the width. At that scale the image is ${h * Math.floor(W / w)} pixels tall, more than the ${H} the screen has.` },
        { id: 'up', text: `${k + 1}x`, why: `${k + 1}x is too big: the image would be ${w * (k + 1)}x${h * (k + 1)}, which does not fit on a ${W}x${H} screen.` },
        { id: 'exact', text: `${fmt(exact)}x`, why: Number.isInteger(exact) ? '' : `${fmt(exact)}x fills the screen exactly, but it is not a whole number, so some art pixels would be drawn wider than others.` },
        { id: 'down', text: `${Math.max(1, k - 1)}x`, why: `${Math.max(1, k - 1)}x fits, but it is not the largest. ${k}x fits too and shows the art bigger.` }];
      correct = `${limits} That leaves ${spare[0]} spare pixels across and ${spare[1]} down, shown as a border (black bars): the price of keeping every pixel the same size.`;
      hint = 'Work out the scale that fits the width and the one that fits the height. Which limits you? Then drop the fraction.';
    } else {
      prompt = `Your game draws a **${w}x${h}** image on a **${W}x${H}** screen (or window), at the largest whole-number scale that fits. How many screen pixels are **left over across the width** (both side borders together)?`;
      const kw = Math.floor(W / w);
      opts = [{ id: 'a', text: `${spare[0]}` },
        { id: 'width', text: `${W - w * kw}`, why: `${W - w * kw} uses ${kw}x, the scale that fits the width alone. At ${kw}x the image is too tall for the screen, so the game must use ${k}x.` },
        { id: 'axis', text: `${spare[1]}`, why: `${spare[1]} is what is left over down the height. The question asks about the width: ${W} - ${w * k}.` },
        { id: 'down', text: `${W - w * Math.max(1, k - 1)}`, why: `${W - w * Math.max(1, k - 1)} uses ${Math.max(1, k - 1)}x. ${k}x also fits, and it is the largest.` },
        { id: 'half', text: `${fmt(spare[0]! / 2)}`, why: `${fmt(spare[0]! / 2)} is one side border. The question asks for both together.` }];
      correct = `${limits} Across the width that leaves ${W} - ${w * k} = ${spare[0]} pixels, split between the left and right borders.`;
      hint = 'First find the largest whole scale that fits both the width and the height. Then subtract the scaled width from the screen width.';
    }
    anchor = `${L1}#scaling`; detail = { w, h, W, H, k };
  }
  opts = uniqueOpts(opts).filter((o) => o.id === 'a' || o.why);
  const chosen = [opts[0]!, ...rng.shuffle(opts.slice(1)).slice(0, 3)];
  const perOption: Record<string, string> = {};
  for (const o of chosen) if (o.why) perOption[o.id] = o.why;
  return {
    id: `${ctx.source}:scale-fit:${seed}`,
    skill: ['medium.resolution'],
    type: 'mcq',
    difficulty,
    prompt,
    payload: { multi: false, options: rng.shuffle(chosen).map((o) => ({ id: o.id, text: o.text })) },
    answer: 'a',
    hint,
    explain: { correct, perOption, lessonRef: anchor },
    provenance: { generatorId: 'scale-fit', seed, params: { difficulty, kind, ...detail } },
  };
};

// --- mixed-pixels-spot
/** The shared scale of the scene and the scale of the odd sprite, per difficulty: very different at 1, one step apart at 5. */
const MIX: Record<number, [number, number][]> = {
  1: [[3, 1]],
  2: [[2, 4], [3, 1]],
  3: [[2, 1], [2, 3]],
  4: [[3, 2], [2, 3]],
  5: [[3, 2], [3, 4], [2, 3]],
};

export const mixedPixelsSpot: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [base, oddK] = rng.pick(MIX[difficulty]!);
  const n = 4, odd = rng.int(0, n - 1), gap = 4;
  const ids = rng.shuffle(OBJECT_IDS).slice(0, n);
  const sprites: SceneSprite[] = [];
  let x = gap;
  ids.forEach((sprite, i) => {
    const s: SceneSprite = { sprite, hue: rng.int(0, 359), k: i === odd ? oddK : base, x };
    sprites.push(s);
    x += sceneBox(s, 0).w + gap;
  });
  const tallest = Math.max(...sprites.map((s) => sceneBox(s, 0).h));
  const groundY = tallest + 3, h = groundY + 3, w = x;
  const skyHue = rng.int(0, 359);
  const scene: MixedSceneParams = { w, h, groundY, sky: rgbToHex(hsvToRgb([skyHue, 0.25, 0.3])), ground: rgbToHex(hsvToRgb([(skyHue + 40) % 360, 0.35, 0.18])), sprites };
  const keys = [...sprites.map((_, i) => `s${i}`), 'sky', 'ground'], cells: number[] = [];
  const boxes = sprites.map((s) => sceneBox(s, groundY));
  const region: Pixel[] = [];
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = boxes.findIndex((b) => px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h);
    cells.push(i >= 0 ? i : py >= groundY ? n + 1 : n);
    if (i === odd) region.push({ x: px, y: py });
  }
  const name = (i: number) => SPRITE_NAMES[sprites[i]!.sprite];
  const perOption: Record<string, string> = {
    sky: 'That is the background. Click the sprite whose pixels are a different size from the others.',
    ground: 'That is the ground. Click the sprite whose pixels are a different size from the others.',
  };
  sprites.forEach((_, i) => { if (i !== odd) perOption[`s${i}`] = `The ${name(i)} is drawn at ${base}x like most of the scene: each of its art pixels is a ${base}x${base} square. Compare the size of one pixel on each sprite.`; });
  const payload: ClickPixelPayload = { image: { renderer: MIXED_SCENE, params: scene }, labels: { w, keys, cells } };
  const answer: ClickPixelAnswer = { regions: [region], tolerance: 1 };
  return {
    id: `${ctx.source}:mixed-pixels-spot:${seed}`,
    skill: ['medium.resolution', 'medium.zoom'],
    type: 'click-pixel',
    difficulty,
    prompt: 'One sprite in this scene was drawn at a **different pixel size** from the rest. **Click it.**',
    payload,
    answer,
    hint: 'Ignore how big each sprite is. Look at the size of a single pixel: the small steps along an outline.',
    explain: {
      correct: `The ${name(odd)} is drawn at ${oddK}x while the rest of the scene is at ${base}x, so its pixels are ${oddK}x${oddK} squares instead of ${base}x${base}. Mixing pixel sizes in one scene (sometimes called *mixels*) breaks the look: every sprite in a scene should use the same scale.`,
      perOption,
      lessonRef: `${L1}#density`,
    },
    provenance: { generatorId: 'mixed-pixels-spot', seed, params: { difficulty, base, oddK, odd, sprites: ids } },
  };
};
