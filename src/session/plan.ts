import type { Rng } from '../core/rng';
import type { Difficulty } from '../core/types';
import type { QuestionSource } from './sources';

export interface PlannedQuestion {
  source: QuestionSource;
  seed: number;
  difficulty: Difficulty;
}

/**
 * A mixed session of `n` questions. Rules: no authored item twice, no source twice in a row, and sources
 * that train a skill not yet seen in this session are favoured, so a short session still covers variety.
 * Pure and seeded: the same rng gives the same plan. (M3 replaces the picker with the scheduler.)
 */
export function planSession(sources: QuestionSource[], n: number, rng: Rng, level: Difficulty = 2): PlannedQuestion[] {
  const plan: PlannedQuestion[] = [];
  const usedItems = new Set<string>();
  const seenSkills = new Set<string>();
  for (let i = 0; i < n; i++) {
    const last = plan[plan.length - 1]?.source.id;
    let pool = sources.filter((s) => s.id !== last && !(s.kind === 'item' && usedItems.has(s.id)));
    if (pool.length === 0) pool = sources.filter((s) => !(s.kind === 'item' && usedItems.has(s.id)));
    if (pool.length === 0) break;
    // Weighted pick: 3x weight for a source whose first skill is new this session.
    const weights = pool.map((s) => (seenSkills.has(s.skills[0] ?? '') ? 1 : 3));
    let r = rng.next() * weights.reduce((a, b) => a + b, 0);
    let pick = pool[pool.length - 1]!;
    for (let k = 0; k < pool.length; k++) { r -= weights[k]!; if (r < 0) { pick = pool[k]!; break; } }
    if (pick.kind === 'item') usedItems.add(pick.id);
    pick.skills.forEach((s) => seenSkills.add(s));
    plan.push({ source: pick, seed: rng.int(1, 2 ** 31 - 1), difficulty: pick.difficulty ?? level });
  }
  return plan;
}
