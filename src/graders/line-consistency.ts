import type { Grader } from '../core/registry';
import { findJaggies, ratioLabel, traceLine } from './analysis/lines';

/**
 * Straight-line check. Spec: `{ ratio?: "2:1" }` expected dominant run length (optional),
 * `{ maxJaggies?: number }` default 0. Curves are not handled yet (they need monotonic-run rules per octant).
 */
export const lineConsistency: Grader = (img, spec) => {
  const trace = traceLine(img);
  if (!trace.ok) return { pass: false, score: 0, messages: [trace.problem!], marks: trace.problemPixels.map((p) => ({ ...p, kind: 'double' as const })) };
  const lengths = trace.runs.map((r) => r.length);
  const label = ratioLabel(lengths);
  const jaggies = findJaggies(trace);
  const maxJ = spec.maxJaggies === undefined ? 0 : Number(spec.maxJaggies);
  const marks = jaggies.flatMap((j) => j.pixels.map((p) => ({ ...p, kind: 'jaggy' as const })));
  const messages = [`Runs along ${trace.axis}: ${lengths.join('-')} (${label}).`];
  let pass = jaggies.length <= maxJ;
  if (!pass) messages.push(`${jaggies.length} jaggy run(s): ${jaggies.map((j) => j.reason).join('; ')}. Consistent runs read as straight; uneven runs read as a kink.`);
  if (typeof spec.ratio === 'string' && lengths.length > 2) {
    const want = Number(spec.ratio.split(':')[0]);
    const interior = lengths.slice(1, -1);
    if (!interior.every((n) => Math.abs(n - want) <= 0)) { pass = false; messages.push(`Expected ${spec.ratio} runs, found ${label}.`); }
  }
  return { pass, score: pass ? 1 : Math.max(0, 1 - jaggies.length / Math.max(1, lengths.length)), messages, marks };
};
