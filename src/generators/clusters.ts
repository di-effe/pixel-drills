import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { clusterPatch, clusterRef, countOf, findOrphans, materialPatch, scatterPatch, speckle, type MaterialId } from '../render/clusters';
import { hsvToRgb, rgbToHex } from '../render/colour';

/**
 * Cluster and texture drills (module M09):
 *  - `orphans-click` (`click-pixel`): clean clusters plus one stray pixel; click it.
 *  - `noise-ab` (`pick-correct`): the same number of accent pixels as clean clusters, as noise, or as clusters with strays.
 *  - `material-identify` (`spot-error`): wood, brick, grass or water swatch?
 */
const SIZE: Record<number, number> = { 1: 12, 2: 14, 3: 16, 4: 18, 5: 20 };
const CLUSTERS: Record<number, number> = { 1: 3, 2: 4, 3: 5, 4: 6, 5: 7 };

function tones(rng: Rng): string[] {
  const hue = rng.int(0, 359);
  return [
    rgbToHex(hsvToRgb([hue, 0.45, 0.35 + rng.next() * 0.1])),
    rgbToHex(hsvToRgb([(hue + rng.int(20, 50)) % 360, 0.4, 0.85 + rng.next() * 0.1])),
    rgbToHex(hsvToRgb([(hue + 340) % 360, 0.6, 0.18 + rng.next() * 0.07])),
  ];
}

export const orphansClick: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = SIZE[difficulty]!;
  const cols = tones(rng);
  let g = clusterPatch(rng, n, n, CLUSTERS[difficulty]!, 6), stray: { x: number; y: number }[] = [];
  for (let attempt = 0; attempt < 50 && stray.length !== 1; attempt++) { g = clusterPatch(rng, n, n, CLUSTERS[difficulty]!, 6); stray = speckle(rng, g, 1); }
  const orphans = findOrphans(g);
  if (stray.length !== 1 || orphans.length !== 1) throw new Error('orphans-click: could not plant one orphan');
  const labels = g.map((r, y) => r.map((v, x) => (v === 1 ? (x === stray[0]!.x && y === stray[0]!.y ? 2 : 1) : 0))).flat();
  const payload: ClickPixelPayload = { image: clusterRef(g, cols), labels: { w: n, keys: ['background', 'cluster', 'orphan'], cells: labels } };
  const answer: ClickPixelAnswer = { regions: [stray], tolerance: difficulty <= 2 ? 1 : 0 };
  return {
    id: `${ctx.source}:orphans-click:${seed}`,
    skill: ['clusters.orphans', 'clusters.clean'],
    type: 'click-pixel',
    difficulty,
    prompt: 'The light pixels form clean clusters, except **one orphan pixel** that touches no other light pixel. Click it.',
    payload,
    answer,
    hint: 'Clusters are light pixels that touch by their sides. Look for a light pixel with nothing light around it, not even at the corners.',
    explain: {
      correct: 'This pixel differs from all eight neighbours: an orphan. It belongs to no cluster, so it reads as noise. Remove it, or join it to a cluster.',
      perOption: {
        background: 'That is plain base colour. Look for a light pixel standing alone.',
        cluster: 'That pixel is part of a cluster: it touches another light pixel by a side. An orphan touches none.',
      },
      lessonRef: 'm09-clusters/lessons/01-clusters.md#orphans',
    },
    provenance: { generatorId: 'orphans-click', seed, params: { difficulty } },
  };
};

export const noiseAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = 14, cols = tones(rng).slice(0, 2);
  const clean = clusterPatch(rng, n, n, CLUSTERS[difficulty]!, 6);
  const noisy = scatterPatch(rng, clean);
  const options = [{ id: 'clean', grid: clean }, { id: 'noisy', grid: noisy }];
  if (difficulty >= 3) {
    const sp = clusterPatch(rng, n, n, CLUSTERS[difficulty]!, 6);
    speckle(rng, sp, difficulty + 1);
    options.push({ id: 'speckled', grid: sp });
  }
  const opts = rng.shuffle(options);
  return {
    id: `${ctx.source}:noise-ab:${seed}`,
    skill: ['texture.noise-control', 'clusters.clean'],
    type: 'pick-correct',
    difficulty,
    prompt: 'These are all meant as a rough texture in two colours. Which one is built from **clean clusters**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: clusterRef(o.grid, cols) })) },
    answer: 'clean',
    hint: 'Check each light pixel: does it join its neighbours into a small shape, or sit alone?',
    explain: {
      correct: `Every light pixel belongs to a compact cluster, so the texture has shapes you can read. The light pixels are grouped into ${countOf(clean) > 0 ? 'blobs' : 'clusters'}, not scattered.`,
      perOption: {
        noisy: 'The light pixels are spread at random, so most are orphans and the texture is pure noise. At game scale it looks like static, not a surface.',
        speckled: 'The clusters are fine, but extra orphan pixels are sprinkled around them. Each stray pixel is noise that breaks the clean shapes.',
      },
      lessonRef: 'm09-clusters/lessons/02-materials.md#noise',
    },
    provenance: { generatorId: 'noise-ab', seed, params: { difficulty } },
  };
};

const MATERIALS: { id: MaterialId; label: string; hue: number; why: string; not: string }[] = [
  { id: 'wood', label: 'Wood', hue: 28, why: 'Long, nearly horizontal dark grain lines of uneven length, closely spaced.', not: 'Wood has long, thin grain lines running one way. This swatch has no such grain.' },
  { id: 'brick', label: 'Brick', hue: 8, why: 'A regular grid of mortar lines, with each row of blocks shifted half a block from the row above.', not: 'Brick has a regular grid of mortar lines with offset rows. This swatch has no such grid.' },
  { id: 'grass', label: 'Grass', hue: 105, why: 'Short, separate vertical blades with lighter tips on a darker base.', not: 'Grass is short vertical blades scattered on a darker base. This swatch does not show that.' },
  { id: 'water', label: 'Water', hue: 205, why: 'Short light horizontal dashes, staggered row to row, each with a dark line under it, suggesting ripples.', not: 'Water is short staggered horizontal ripple dashes. This swatch does not show that.' },
];

export const materialIdentify: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const m = rng.pick(MATERIALS);
  // Easy: the usual colour of the material helps. Hard: any hue, so only the structure tells.
  const hue = difficulty <= 2 ? (m.hue + rng.int(-12, 12) + 360) % 360 : rng.int(0, 359);
  const cols = [
    rgbToHex(hsvToRgb([hue, 0.4 + rng.next() * 0.2, 0.5 + rng.next() * 0.1])),
    rgbToHex(hsvToRgb([(hue + 15) % 360, 0.35, 0.9])),
    rgbToHex(hsvToRgb([(hue + 345) % 360, 0.65, 0.3])),
  ];
  const g = materialPatch(rng, m.id);
  return {
    id: `${ctx.source}:material-identify:${seed}`,
    skill: ['texture.materials'],
    type: 'spot-error',
    difficulty,
    prompt: difficulty <= 2 ? 'Which **material** is this swatch meant to be?' : 'Which **material** is this swatch meant to be? Its colour is random, so judge by the structure.',
    payload: { image: clusterRef(g, cols), options: MATERIALS.map((o) => ({ id: o.id, label: o.label })) },
    answer: m.id,
    hint: 'Ignore the colours. Look at the shapes: long lines, a regular grid, upright blades, or short dashes?',
    explain: {
      correct: `${m.label}: ${m.why} Materials read from the shape of their marks as much as from colour.`,
      perOption: Object.fromEntries(MATERIALS.filter((o) => o.id !== m.id).map((o) => [o.id, o.not])),
      lessonRef: 'm09-clusters/lessons/02-materials.md#materials',
    },
    provenance: { generatorId: 'material-identify', seed, params: { difficulty, material: m.id } },
  };
};
