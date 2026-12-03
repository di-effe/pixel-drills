import type { Progress } from '../core/progress';
import type { Difficulty, QuestionInstance } from '../core/types';
import { applyAnswer, applySessionEnd, newSkill, credit } from './mastery';
import { withMiss, type MissContext } from './misses';

export interface SessionAnswer {
  question: QuestionInstance;
  correct: boolean;
  hintUsed: boolean;
  ms: number;
}

/** Local calendar day, "YYYY-MM-DD". */
export const localDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const SEEN_DAYS = 30;

/** Streak: same day keeps it, the next day extends it, a gap restarts at 1. */
export function bumpStreak(streak: Progress['streak'], now: Date): Progress['streak'] {
  const today = localDay(now);
  if (streak.lastDay === today) return streak;
  const y = new Date(now); y.setDate(y.getDate() - 1);
  return { count: streak.lastDay === localDay(y) ? streak.count + 1 : 1, lastDay: today };
}

/**
 * Fold a finished session into progress. Returns a new object; the input is untouched.
 * Each answer updates every skill its question trains; each skill is rescheduled once at the end.
 */
export function recordSession(p: Progress, answers: SessionAnswer[], now: Date, sessionId = now.toISOString(), context: MissContext = 'session'): Progress {
  const skills = { ...p.skills };
  const perSkill = new Map<string, { points: number; total: number }>();
  for (const a of answers) {
    for (const id of a.question.skill) {
      skills[id] = applyAnswer(skills[id] ?? newSkill(), {
        correct: a.correct, hintUsed: a.hintUsed, difficulty: a.question.difficulty as Difficulty, ms: a.ms, sessionId,
      });
      const t = perSkill.get(id) ?? { points: 0, total: 0 };
      t.total++;
      if (a.correct) t.points += a.hintUsed ? 0.5 : 1;
      perSkill.set(id, t);
    }
  }
  for (const [id, t] of perSkill) skills[id] = applySessionEnd(skills[id]!, t.points, t.total, now);

  // Anti-repeat memory: remember what was shown, forget what is older than the window.
  const cutoff = now.getTime() - SEEN_DAYS * 86_400_000;
  const seen = Object.fromEntries(Object.entries(p.seen).filter(([, iso]) => new Date(iso).getTime() >= cutoff));
  for (const a of answers) seen[a.question.id] = now.toISOString();

  let out: Progress = { ...p, skills, seen, streak: answers.length ? bumpStreak(p.streak, now) : p.streak };
  for (const a of answers) if (!a.correct) out = withMiss(out, a.question, now, context); // first answers only: a retry never reaches here
  return out;
}

export { credit };
