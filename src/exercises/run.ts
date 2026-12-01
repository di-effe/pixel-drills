import { graders, type GradeResult, type PixelImage } from '../core/registry';
import type { Exercise, Palette } from '../core/schemas';
import { opaqueRegions } from '../graders/analysis/regions';

export interface CheckOutcome {
  /** Human label, e.g. `palette-subset`. */
  grader: string;
  spec: Record<string, unknown>;
  result: GradeResult;
}

/** Palette files by repo path (`content/palettes/x.yaml`); a leading slash is ignored. */
export type PaletteLookup = (ref: string) => Palette | undefined;

const REGION_GRADERS = new Set(['light-direction', 'pillow', 'banding']);
const MIN_FORM_PIXELS = 12;

/**
 * Resolves what the exercise YAML leaves to the loader, then runs each check:
 *  - `canvas-size` gets the exercise canvas;
 *  - `palette-subset` with `palette: <file>` gets that file's colours (or the exercise palette when none is named);
 *  - `regions: auto` on a per-object grader (light-direction, pillow, banding) runs it once per separate object and
 *    passes only when every object passes.
 * Unknown grader ids give a failed outcome instead of throwing, because exercises may name graders not built yet.
 */
export function runChecks(exercise: Exercise, image: PixelImage, palettes: PaletteLookup): CheckOutcome[] {
  return exercise.autoChecks.map((check) => {
    const { grader, ...rest } = check as { grader: string } & Record<string, unknown>;
    let spec: Record<string, unknown> = { ...rest };
    if (!graders.has(grader)) {
      return { grader, spec, result: { pass: false, messages: [`The check "${grader}" is not available in this version, so it was skipped.`], skipped: true } as GradeResult };
    }
    if (grader === 'canvas-size') spec = { w: exercise.canvas.w, h: exercise.canvas.h, ...spec };
    if (grader === 'palette-subset' && !spec.colours) {
      const ref = String(spec.palette ?? exercise.palette ?? '');
      const pal = ref.endsWith('.yaml') ? palettes(ref.replace(/^\//, '')) : undefined;
      if (!pal) return { grader, spec, result: { pass: false, messages: [`Palette "${ref}" was not found.`] } };
      spec = { ...spec, colours: pal.colours };
    }
    if (spec.regions === 'auto' && REGION_GRADERS.has(grader)) return { grader, spec, result: perRegion(grader, image, spec) };
    return { grader, spec, result: graders.get(grader)(image, spec) };
  });
}

function perRegion(grader: string, image: PixelImage, spec: Record<string, unknown>): GradeResult {
  const regions = opaqueRegions(image, MIN_FORM_PIXELS).sort((a, b) => a.bbox.x0 - b.bbox.x0 || a.bbox.y0 - b.bbox.y0);
  if (!regions.length) return { pass: false, score: 0, messages: ['Nothing to check: the image has no drawn pixels.'] };
  const results = regions.map((r) => graders.get(grader)(image, { ...spec, region: r.bbox }));
  const scores = results.map((r) => r.score ?? (r.pass ? 1 : 0));
  return {
    pass: results.every((r) => r.pass),
    score: scores.reduce((a, b) => a + b, 0) / scores.length,
    messages: results.flatMap((r, i) => r.messages.map((m) => (regions.length > 1 ? `Form ${i + 1} (left to right): ${m}` : m))),
    marks: results.flatMap((r) => r.marks ?? []),
  };
}

/** Pass count and a 0..1 score over checks that actually ran (skipped ones don't count). */
export function summarise(outcomes: CheckOutcome[]): { passed: number; total: number; skipped: number } {
  const ran = outcomes.filter((o) => !(o.result as { skipped?: boolean }).skipped);
  return { passed: ran.filter((o) => o.result.pass).length, total: ran.length, skipped: outcomes.length - ran.length };
}
