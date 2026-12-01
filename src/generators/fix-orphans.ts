import type { Generator } from '../core/registry';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { FixPixelsAnswer, FixPixelsPayload } from '../questions/fix-pixels';
import { clusterPatch, findOrphans, speckle } from '../render/clusters';
import { hsvToRgb, rgbToHex } from '../render/colour';

/**
 * Generator `fix-orphans` (`fix-pixels`): a two-colour patch of clean accent clusters with a few orphan pixels
 * planted on the base colour. The learner removes the strays (repaint them as base) or joins them to a cluster in
 * the mini editor. Passing = the `orphans` grader finds none, both colours are still used and every cell is filled.
 * Orphans never sit on the grid border (`speckle` plants them inside), where the grader would ignore them.
 */
const SIZE: Record<number, number> = { 1: 12, 2: 14, 3: 16, 4: 18, 5: 20 };
const CLUSTERS: Record<number, number> = { 1: 3, 2: 4, 3: 5, 4: 5, 5: 6 };
const ORPHANS: Record<number, number> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };

export const fixOrphans: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = SIZE[difficulty]!, want = ORPHANS[difficulty]!;
  const hue = rng.int(0, 359);
  const palette = [
    rgbToHex(hsvToRgb([hue, 0.45, 0.35 + rng.next() * 0.1])),
    rgbToHex(hsvToRgb([(hue + rng.int(20, 50)) % 360, 0.4, 0.85 + rng.next() * 0.1])),
  ];
  let g = clusterPatch(rng, n, n, CLUSTERS[difficulty]!, 6), strays: { x: number; y: number }[] = [];
  for (let attempt = 0; attempt < 50 && strays.length !== want; attempt++) { g = clusterPatch(rng, n, n, CLUSTERS[difficulty]!, 6); strays = speckle(rng, g, want); }
  if (strays.length !== want || findOrphans(g).length !== want) throw new Error('fix-orphans: could not plant the orphans');

  const cells = g.flat().map((v) => v + 1); // 1 base, 2 accent: every cell filled
  const solution = cells.slice();
  for (const p of strays) solution[p.y * n + p.x] = 1;
  const payload: FixPixelsPayload = { w: n, h: n, bg: '#808080', palette, cells };
  const answer: FixPixelsAnswer = {
    checks: [{ grader: 'orphans', max: 0 }, { grader: 'palette-count', min: 2 }],
    minPixels: n * n, // erasing is not repairing: every cell stays painted
    solution,
  };
  return {
    id: `${ctx.source}:fix-orphans:${seed}`,
    skill: ['clusters.orphans', 'clusters.clean'],
    type: 'fix-pixels',
    difficulty,
    prompt: `The light pixels form clusters, except **${want} orphan pixels** that touch no other light pixel. **Clean them up** in the editor, then check it.`,
    payload,
    answer,
    hint: 'An orphan is a light pixel with nothing light around it, not even at the corners. Paint it with the base colour, or add a neighbour so it joins a cluster.',
    explain: {
      correct: 'An orphan differs from all eight neighbours, so it belongs to no cluster and reads as noise. Repainting it as base (or joining it to a cluster) leaves only clean clusters, and the accent colour is still there.',
      perOption: {
        orphan: 'An orphan pixel is still there: a pixel that differs from all eight neighbours. Repaint it with the base colour, or give it a neighbour of its own colour.',
        empty: 'Cells were erased. Repair by repainting pixels with the base colour; do not leave holes.',
        other: 'The patch lost its accent colour, or something else broke the checks. Keep the clusters and remove only the strays.',
        unchanged: 'Nothing was changed. Find the light pixels that stand alone, with no light pixel touching them.',
      },
      lessonRef: 'm09-clusters/lessons/01-clusters.md#orphans',
    },
    provenance: { generatorId: 'fix-orphans', seed, params: { difficulty } },
  };
};
