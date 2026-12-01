import type { Grader } from '../core/registry';
import { circleReport, discMask, type Mask } from './analysis/circles';
import { opaqueRegions } from './analysis/regions';

/**
 * Spec: `{ count?: number, sizes?: number[], minSize?: number, maxDiff?: number }`. Every separate drawn shape (touching pixels of any
 * colour) must be a filled circle: square bounding box, symmetric left-right and top-bottom, and at most `maxDiff`
 * pixels different from the reference disc of that size (default max(2, d/4), because a few sizes have more than one
 * acceptable circle). `count` (optional) is how many circles the image should hold; `sizes` (optional) lists the diameters wanted, left to right; shapes smaller than `minSize`
 * pixels across (default 3) are ignored. Marks the pixels that have no mirror partner. Filled discs only, not outlines.
 */
export const circleClean: Grader = (img, spec) => {
  const minSize = spec.minSize === undefined ? 3 : Number(spec.minSize);
  const regions = opaqueRegions(img).filter((r) => Math.max(r.bbox.x1 - r.bbox.x0, r.bbox.y1 - r.bbox.y0) + 1 >= minSize);
  const messages: string[] = [];
  const marks: { x: number; y: number; kind: 'other' }[] = [];
  if (!regions.length) return { pass: false, score: 0, messages: ['No circle found: draw a filled circle.'] };
  let good = 0;
  regions.sort((a, b) => a.bbox.x0 - b.bbox.x0 || a.bbox.y0 - b.bbox.y0).forEach((r, i) => {
    const w = r.bbox.x1 - r.bbox.x0 + 1, h = r.bbox.y1 - r.bbox.y0 + 1, d = Math.max(w, h);
    const label = regions.length > 1 ? `Circle ${i + 1} (left to right, ${d} px)` : `The circle (${d} px)`;
    const m: Mask = Array.from({ length: d }, () => new Array<boolean>(d).fill(false));
    for (const p of r.pixels) m[p.y - r.bbox.y0]![p.x - r.bbox.x0] = true;
    const rep = circleReport(m);
    const maxDiff = spec.maxDiff === undefined ? Math.max(2, Math.floor(d / 4)) : Number(spec.maxDiff);
    const want = Array.isArray(spec.sizes) ? Number((spec.sizes as unknown[])[i]) : undefined;
    if (want !== undefined && !Number.isNaN(want) && d !== want) { messages.push(`${label} should be ${want} px across, but it is ${w}×${h}.`); return; }
    if (w !== h) { messages.push(`${label} is ${w}×${h}: a circle is as wide as it is tall.`); return; }
    if (!rep.symmetric) {
      for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
        if (m[y]![x] !== m[y]![d - 1 - x] || m[y]![x] !== m[d - 1 - y]![x]) marks.push({ x: x + r.bbox.x0, y: y + r.bbox.y0, kind: 'other' });
      }
      messages.push(`${label} is not symmetric: marked pixels have no mirror partner on the other side. Fix or remove them.`);
      return;
    }
    if (rep.diff > maxDiff) {
      const ref = discMask(d);
      const squarer = m.flat().filter(Boolean).length > ref.flat().filter(Boolean).length;
      messages.push(`${label} is symmetric but ${squarer ? 'too square: trim the corners more' : 'too pointed: trim the corners less'} (${rep.diff} pixels differ from a clean circle, allowed ${maxDiff}).`);
      return;
    }
    good++;
    messages.push(`${label} is symmetric and round.`);
  });
  if (spec.count !== undefined && regions.length !== Number(spec.count)) {
    messages.push(`Expected ${spec.count} circle(s), found ${regions.length}. Circles that touch merge into one shape: leave a gap.`);
    return { pass: false, score: Math.min(1, good / Number(spec.count)) * 0.5, messages, marks };
  }
  const pass = good === regions.length;
  return { pass, score: good / regions.length, messages, marks };
};
