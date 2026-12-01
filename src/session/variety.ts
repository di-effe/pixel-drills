import type { Rng } from '../core/rng';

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
 * One pick for an open-ended run (Practice): avoids authored items already shown (`used`) and the source shown last, and
 * relaxes those rules in that order when the pool runs out. Records an authored item in `used`.
 */
export function pickFresh<T extends Pickable>(pool: readonly T[], used: Set<string>, lastId: string | undefined, rng: Rng): T {
  const fresh = (s: T): boolean => s.kind === 'generator' || !used.has(s.id);
  let cands = pool.filter((s) => fresh(s) && s.id !== lastId);
  if (!cands.length) cands = pool.filter((s) => s.id !== lastId);   // everything seen: start the items over
  if (!cands.length) cands = [...pool];
  const pick = rng.pick(cands);
  if (pick.kind === 'item') used.add(pick.id);
  return pick;
}
