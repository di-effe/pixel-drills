import type { QuestionInstance } from '../core/types';
import type { Difficulty } from '../core/types';
import type { Miss } from '../srs/misses';
import { allSources, type QuestionSource } from './sources';

/** Build the exact question a stored miss points at, or undefined if its source no longer exists. */
export function rebuildMiss(m: Miss, sources: QuestionSource[] = allSources()): QuestionInstance | undefined {
  const src = sources.find((s) => s.id === m.sourceId);
  return src?.make(m.seed, m.difficulty as Difficulty);
}
