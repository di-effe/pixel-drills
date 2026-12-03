import type { Progress } from '../core/progress';
import type { QuestionInstance } from '../core/types';

export type Miss = Progress['misses'][number];
export type MissContext = Miss['context'];

/** The most misses kept; the oldest fall off. */
export const MISS_CAP = 50;

/**
 * The source that built a question: `gen:<generatorId>` or `item:<itemId>`, the same ids as `allSources()`.
 * Read from the provenance, so it does not depend on the context (session, practice...) in the question's own id.
 */
export function sourceIdOf(q: QuestionInstance): string | undefined {
  const prov = q.provenance as QuestionInstance['provenance'] | undefined; // tolerate a hand-made question without one
  if (prov?.generatorId) return `gen:${prov.generatorId}`;
  const itemId = (prov?.params as { itemId?: string } | undefined)?.itemId;
  return itemId ? `item:${itemId}` : undefined;
}

/** Two misses are the same question when source, seed and difficulty agree. */
export const missKey = (m: Pick<Miss, 'sourceId' | 'seed' | 'difficulty'>): string => `${m.sourceId}|${m.seed}|${m.difficulty}`;

/**
 * Remember a wrong first answer. A question missed again moves to the top and its count goes up; the list is capped.
 * Pure. The seed is the one in the provenance (what the learner actually saw), not the one the caller planned.
 */
export function withMiss(p: Progress, q: QuestionInstance, now: Date, context: MissContext): Progress {
  const sourceId = sourceIdOf(q), seed = (q.provenance as QuestionInstance['provenance'] | undefined)?.seed;
  if (!sourceId || seed === undefined) return p; // cannot be rebuilt, so there is nothing to keep
  const fresh: Miss = { sourceId, seed, difficulty: q.difficulty, skills: q.skill, at: now.toISOString(), context, count: 1 };
  const old = p.misses.find((m) => missKey(m) === missKey(fresh));
  const misses = [{ ...fresh, count: (old?.count ?? 0) + 1 }, ...p.misses.filter((m) => m !== old)].slice(0, MISS_CAP);
  return { ...p, misses };
}

export const withoutMiss = (p: Progress, m: Miss): Progress => ({ ...p, misses: p.misses.filter((x) => missKey(x) !== missKey(m)) });

/** Forget the misses of a module being reset: those that only trained its skills. */
export const withoutMissesOfSkills = (p: Progress, skillIds: string[]): Progress =>
  ({ ...p, misses: p.misses.filter((m) => !(m.skills.length > 0 && m.skills.every((k) => skillIds.includes(k)))) });
