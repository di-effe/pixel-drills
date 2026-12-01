import type { Grader } from '../core/registry';
import { angleDiff, estimateLight } from './analysis/light';
import { isolate, opaqueRegions } from './analysis/regions';

/**
 * Spec: `{ tolerance?: 45, minPixels?: 12 }`. Splits the image into separate objects and checks that
 * they all read as lit from about the same direction (largest gap between any two <= tolerance).
 * Limits: forms that touch count as one object; a cast shadow touching its form pulls that form's fit.
 */
export const lightConsistency: Grader = (img, spec) => {
  const tolerance = spec.tolerance === undefined ? 45 : Number(spec.tolerance);
  const minPixels = spec.minPixels === undefined ? 12 : Number(spec.minPixels);
  const regions = opaqueRegions(img, minPixels);
  if (regions.length < 2) {
    return { pass: false, score: 0, messages: [`Found ${regions.length} separate object(s) of at least ${minPixels} pixels; need 2 or more to compare their light. Leave a gap of transparent pixels between forms.`] };
  }
  const angles = regions.map((r) => estimateLight(isolate(img, r), r.bbox));
  const clear = angles.filter((a) => a.angle !== undefined && a.directional >= 0.1);
  const flat = regions.length - clear.length;
  if (clear.length < 2) {
    return { pass: false, score: 0, messages: ['Most forms have no clear light direction (brightness doesn\'t change from one side to the other).'] };
  }
  let worst = 0, wi = 0, wj = 0;
  for (let i = 0; i < clear.length; i++) for (let j = i + 1; j < clear.length; j++) {
    const d = angleDiff(clear[i]!.angle!, clear[j]!.angle!);
    if (d > worst) { worst = d; wi = i; wj = j; }
  }
  const pass = worst <= tolerance && flat === 0;
  const list = clear.map((a, i) => `#${i + 1} ${Math.round(a.angle!)}°`).join(', ');
  const messages = [pass
    ? `All ${regions.length} forms agree on the light (${list}; biggest gap ${Math.round(worst)}°, tolerance ${tolerance}°).`
    : worst > tolerance
      ? `Forms disagree about the light (${list}). Forms #${wi + 1} and #${wj + 1} are ${Math.round(worst)}° apart; the limit is ${tolerance}°. Use one lamp for the whole scene.`
      : `${flat} form(s) show no clear light direction, so their light can't be compared.`];
  return { pass, score: Math.max(0, 1 - worst / 180), messages };
};
