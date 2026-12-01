import type { Rng } from '../core/rng';
import type { QuestionInstance } from '../core/types';

/** Anything a drill can pick from: a generator (new seed each time) or an authored item (a fixed question). */
export interface Pickable { id: string; kind: 'generator' | 'item' }

/**
 * `n` picks for one run (the lesson quiz) with no repeats: every source at most once, in random order. If the pool is smaller
 * than `n`, the rest are generators (they make a new question for every seed), never the same one twice in a row. An authored
 * item is never repeated. May return fewer than `n` when there are not enough distinct sources and no generator.
 */
export function pickVariety<T extends Pickable>(pool: readonly T[], n: number, rng: Rng): T[] {
  const out = rng.shuffle(pool).slice(0, n);
  const gens = pool.filter((s) => s.kind === 'generator');
  while (out.length < n && gens.length) {
    const last = out[out.length - 1]!.id;
    const cands = gens.filter((g) => g.id !== last);
    out.push(rng.pick(cands.length ? cands : gens));
  }
  return out;
}

/**
 * One pick for an open-ended run (Practice): every source is used once before any is used again (so a generator with only a few
 * variants cannot come round twice early), never the same source twice in a row, ties broken at random. `counts` records how
 * often each source was shown in this run; clear it when a new run starts.
 */
export function pickFresh<T extends Pickable>(pool: readonly T[], counts: Map<string, number>, lastId: string | undefined, rng: Rng): T {
  const n = (s: T): number => counts.get(s.id) ?? 0;
  const least = Math.min(...pool.map(n));
  let cands = pool.filter((s) => n(s) === least && s.id !== lastId);
  if (!cands.length) cands = pool.filter((s) => s.id !== lastId);   // only the last source is left at the lowest count
  if (!cands.length) cands = [...pool];
  const pick = rng.pick(cands);
  counts.set(pick.id, n(pick) + 1);
  return pick;
}

/**
 * Tasks whose wording IS the whole task ("Draw a 2:1 line...") look identical when a generator picks the same parameters again.
 * Picture questions (a lamp to find, a flaw to click) differ by their picture, so they have no key and are never retried.
 */
export function questionKey(q: Pick<QuestionInstance, 'type' | 'prompt'>): string | undefined {
  return q.type === 'draw-to-spec' ? `draw:${q.prompt}` : undefined;
}

/**
 * Builds a question; if its task was already shown in this run, tries other seeds (up to `tries`) before accepting the repeat
 * (a generator with only a few variants may have no unseen one left). Records the key in `seen`.
 */
export function makeDistinct(make: (seed: number) => QuestionInstance, seed: number, seen: Set<string>, tries = 12): QuestionInstance {
  let q = make(seed);
  for (let k = 1; k <= tries; k++) {
    const key = questionKey(q);
    if (key === undefined || !seen.has(key)) break;
    q = make(seed + k * 7919);
  }
  const key = questionKey(q);
  if (key !== undefined) seen.add(key);
  return q;
}
