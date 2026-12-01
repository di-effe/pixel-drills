import type { Grader } from '../core/registry';
import { angleDiff, estimateLight, parseAngle } from './analysis/light';

/**
 * Spec: `{ expected: 'top-left' | degrees, tolerance?: 45, region?: {x0,y0,x1,y1} }`.
 * (`regions: auto` in exercise YAML is resolved by the exercise loader; this grader judges one region.)
 */
export const lightDirection: Grader = (img, spec) => {
  const expected = parseAngle(spec.expected);
  const tolerance = spec.tolerance === undefined ? 45 : Number(spec.tolerance);
  const est = estimateLight(img, spec.region as never);
  if (est.angle === undefined || est.directional < 0.1) {
    return { pass: false, score: 0, messages: ['No clear light direction: the brightness doesn\'t change from one side to the other. Shade the form so one side is lighter.'] };
  }
  const off = angleDiff(est.angle, expected);
  const pass = off <= tolerance;
  return {
    pass,
    score: Math.max(0, 1 - off / 180),
    messages: [pass
      ? `Light reads as coming from about ${Math.round(est.angle)}° (expected ${Math.round(expected)}°, tolerance ${tolerance}°).`
      : `Light reads as coming from about ${Math.round(est.angle)}°, but ${Math.round(expected)}° was asked for (off by ${Math.round(off)}°).`],
  };
};
