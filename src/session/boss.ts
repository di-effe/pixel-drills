import type { Rng } from '../core/rng';
import type { Difficulty } from '../core/types';
import type { Summary } from './score';
import type { QuestionSource } from './sources';

export interface BossQuestion { source: QuestionSource; seed: number; difficulty: Difficulty; skill: string }

/** Difficulty of generated questions in a boss check (authored items keep their own). */
export const BOSS_DIFFICULTY: Difficulty = 3;

/**
 * Plan a module's boss quiz (CLAUDE.md §6): `n` questions that only train the module's own skills,
 * spread round-robin over those skills so every skill is tested. An authored item appears at most once;
 * generators may repeat with different seeds. Pure and seeded. Returns fewer than `n` only when the
 * module has no generator and too few items.
 */
export function planBoss(sources: QuestionSource[], skills: string[], n: number, rng: Rng): BossQuestion[] {
  const bySkill = new Map<string, QuestionSource[]>();
  for (const k of skills) {
    const mine = sources.filter((s) => s.skills.includes(k));
    if (mine.length) bySkill.set(k, mine);
  }
  const order = rng.shuffle([...bySkill.keys()]);
  const used = new Set<string>();
  const out: BossQuestion[] = [];
  for (let i = 0; out.length < n && order.length; i++) {
    const skill = order[i % order.length]!;
    const usable = bySkill.get(skill)!.filter((s) => s.kind === 'generator' || !used.has(s.id));
    if (!usable.length) {
      order.splice(order.indexOf(skill), 1); // this skill has nothing left to ask
      i--;
      continue;
    }
    // Prefer items (authored explanations) but keep generators in the mix.
    const last = out[out.length - 1]?.source.id;
    const pool = usable.filter((s) => s.id !== last);
    const source = rng.pick(pool.length ? pool : usable);
    if (source.kind === 'item') used.add(source.id);
    out.push({ source, seed: rng.int(1, 2 ** 31 - 1), difficulty: source.difficulty ?? BOSS_DIFFICULTY, skill });
  }
  return out;
}

export interface BossVerdict { passed: boolean; score: number; needed: number }

/** Passed when the share of points (hints count half) reaches `minScore`. Unanswered questions count as wrong. */
export function bossVerdict(summary: Summary, asked: number, minScore: number): BossVerdict {
  const score = asked ? summary.score / asked : 0;
  return { passed: score + 1e-9 >= minScore, score, needed: minScore };
}
