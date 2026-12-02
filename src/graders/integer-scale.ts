import type { Grader } from '../core/registry';

/**
 * Spec: `{ k }`. Passes when the image is a clean k-times nearest-neighbour upscale: width and height divide by k and
 * every k x k block is one colour (alpha included). A fractional scale or a smoothed resize leaves blocks that mix
 * colours; the grader marks the first few. Exercises pair it with `canvas-size` for the scaled size.
 */
export const integerScale: Grader = (img, spec) => {
  const k = Number(spec.k);
  if (!Number.isInteger(k) || k < 1) throw new Error('integer-scale: spec.k must be a positive whole number');
  if (img.width % k || img.height % k) {
    return { pass: false, score: 0, messages: [`${img.width}×${img.height} does not divide by ${k}, so it cannot be a ${k}× export.`] };
  }
  const px = (x: number, y: number): number => {
    const i = (y * img.width + x) * 4, d = img.data;
    return d[i + 3] === 0 ? -1 : ((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!) * 256 + d[i + 3]!; // every transparent pixel is the same
  };
  const bad: { x: number; y: number }[] = [];
  const blocks = (img.width / k) * (img.height / k);
  for (let by = 0; by < img.height; by += k) for (let bx = 0; bx < img.width; bx += k) {
    const c = px(bx, by);
    let ok = true;
    for (let y = by; y < by + k && ok; y++) for (let x = bx; x < bx + k; x++) if (px(x, y) !== c) { ok = false; break; }
    if (!ok) bad.push({ x: bx + Math.floor(k / 2), y: by + Math.floor(k / 2) });
  }
  if (!bad.length) return { pass: true, score: 1, messages: [`Every ${k}×${k} block is one colour: a clean ${k}× export.`] };
  return {
    pass: false,
    score: 1 - bad.length / blocks,
    messages: [
      `${bad.length} of ${blocks} blocks of ${k}×${k} mix colours.`,
      'The image was smoothed, or scaled by a factor that is not a whole number. Export again with the scale set to a whole number (for example 400%) and no smoothing.',
    ],
    marks: bad.slice(0, 20).map((p) => ({ ...p, kind: 'other' as const })),
  };
};
