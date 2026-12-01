import type { Grader, PixelImage } from '../core/registry';
import { isOpaque } from './analysis/palette';
import { findDoubles } from './analysis/lines';

/**
 * Spec: `{ maxDoubles?: number }` (default 0). The outline is the outer boundary of the drawing: every opaque pixel
 * that touches transparency (or the image border) by an edge, whatever its colour. The check is that this boundary is
 * pixel-perfect: no doubles (L-corners that make it look 2 px thick). Marks each double.
 * Limits: judges only the outside edge, not inner lines; a drawing with no transparent area has no outline to check.
 */
export const outlineClean: Grader = (img, spec) => {
  const max = spec.maxDoubles === undefined ? 0 : Number(spec.maxDoubles);
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < img.width && y < img.height && isOpaque(img, x, y);
  const edge: PixelImage = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.data.length) };
  let n = 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (at(x, y) && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1))) { edge.data.set([255, 255, 255, 255], (y * img.width + x) * 4); n++; }
  }
  if (!n) return { pass: false, score: 0, messages: ['No outline found: draw the shape on a transparent background.'] };
  const found = findDoubles(edge);
  const marks = found.map((p) => ({ ...p, kind: 'double' as const }));
  if (found.length <= max) return { pass: true, score: 1, messages: [`The outer edge is ${n} px with ${found.length} double(s), at most ${max} allowed.`], marks };
  return {
    pass: false,
    score: Math.max(0, 1 - (found.length - max) / Math.max(1, found.length)),
    messages: [`The outer edge has ${found.length} double(s) (allowed: ${max}). A double is an edge pixel that touches its neighbours both sideways and up/down, so the outline looks 2 px thick there. Remove the corner pixel (or use your editor's pixel-perfect mode).`],
    marks,
  };
};
