import { bundledModules } from '../core/content-bundle';
import { expandItem } from '../core/items';
import { generators } from '../core/registry';
import { createRng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';

/**
 * Anything that can produce a question: a procedural generator, or one authored item.
 * Sessions and (in M3) the scheduler pick from these without caring which kind they are.
 */
export interface QuestionSource {
  id: string;           // "gen:<generatorId>" or "item:<itemId>"
  kind: 'generator' | 'item';
  skills: string[];
  /** Authored items have a fixed difficulty; generators scale with the requested one. */
  difficulty?: Difficulty;
  make(seed: number, difficulty: Difficulty): QuestionInstance;
}

export function allSources(): QuestionSource[] {
  const out: QuestionSource[] = generators.ids().map((id) => ({
    id: `gen:${id}`,
    kind: 'generator' as const,
    // Probe once for the skills the generator trains; they don't depend on the seed.
    skills: generators.get(id)(createRng(1), { seed: 1, difficulty: 3 }, { source: 'probe' }).skill,
    make: (seed, difficulty) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'session' }),
  }));
  for (const m of bundledModules()) {
    for (const { item, file } of m.items) {
      out.push({
        id: `item:${item.id}`,
        kind: 'item',
        skills: item.skills,
        difficulty: item.difficulty,
        make: (seed) => expandItem(item, createRng(seed), { source: 'session', seed, file }),
      });
    }
  }
  return out;
}
