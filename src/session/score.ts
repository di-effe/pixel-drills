import type { QuestionInstance } from '../core/types';

export interface Result {
  question: QuestionInstance;
  correct: boolean;
  hintUsed: boolean;
  ms: number;
}

/** 1 for a clean correct answer, 0.5 if a hint was used, 0 for a wrong answer. */
export const points = (r: Pick<Result, 'correct' | 'hintUsed'>): number => (r.correct ? (r.hintUsed ? 0.5 : 1) : 0);

export interface SkillLine { skill: string; right: number; total: number }
export interface Summary {
  total: number;
  correct: number;
  score: number;      // sum of points
  accuracy: number;   // 0..1, hints count as half
  totalMs: number;
  skills: SkillLine[]; // weakest first
}

export function summarise(results: Result[]): Summary {
  const bySkill = new Map<string, SkillLine>();
  for (const r of results) for (const skill of r.question.skill) {
    const line = bySkill.get(skill) ?? { skill, right: 0, total: 0 };
    line.total++;
    if (r.correct) line.right++;
    bySkill.set(skill, line);
  }
  const score = results.reduce((a, r) => a + points(r), 0);
  return {
    total: results.length,
    correct: results.filter((r) => r.correct).length,
    score,
    accuracy: results.length ? score / results.length : 0,
    totalMs: results.reduce((a, r) => a + r.ms, 0),
    skills: [...bySkill.values()].sort((a, b) => a.right / a.total - b.right / b.total || a.skill.localeCompare(b.skill)),
  };
}
