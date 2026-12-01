/**
 * Per-skill learning model (CLAUDE.md §4.3). Pure functions over a skill's saved state; no DOM, no clock
 * (callers pass `now`). Two layers:
 *  - per answer:  mastery (0..1), adaptive difficulty (2 clean right -> +1, 1 wrong -> -1)
 *  - per session: Leitner box + due date, so a skill is rescheduled once per session, not once per answer
 */
import type { Progress } from '../core/progress';
import type { Difficulty } from '../core/types';

export type SkillState = Progress['skills'][string];

export const MASTERED = { mastery: 0.85, answers: 20, sessions: 3 } as const;
/** Days until the next review, by Leitner box 0..5. */
export const BOX_DAYS = [1, 2, 4, 8, 16, 32] as const;
/** A correct answer at difficulty d can lift mastery at most this high: easy questions alone never reach "mastered". */
const CEILING = [0.5, 0.65, 0.8, 0.95, 1.0] as const;
/** Time (ms) a typical learner needs; slower correct answers earn a little less (down to 70% at 3x). */
export const PAR_MS = 10_000;

export const newSkill = (): SkillState => ({ mastery: 0, answers: 0, sessions: [], difficulty: 1, box: 0, run: 0 });

export interface Answer {
  correct: boolean;
  hintUsed: boolean;
  difficulty: Difficulty;
  ms: number;
  /** Identifies the session, so "distinct sessions" can be counted. */
  sessionId: string;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Credit for a correct answer: 1, halved by a hint, trimmed to 0.7 for a slow answer. */
export function credit(a: Pick<Answer, 'hintUsed' | 'ms'>): number {
  const slow = clamp((a.ms - PAR_MS) / (2 * PAR_MS), 0, 1); // 0 at par, 1 at 3x par
  return (a.hintUsed ? 0.5 : 1) * (1 - 0.3 * slow);
}

export function applyAnswer(s: SkillState, a: Answer): SkillState {
  const d = a.difficulty;
  // Moving average toward the evidence. A miss moves further on easy questions (they are the telling ones).
  const alpha = a.correct ? 0.18 : 0.25 - 0.03 * (d - 1);
  const target = a.correct ? CEILING[d - 1]! * credit(a) : 0;
  let difficulty = s.difficulty, run = s.run;
  if (!a.correct) { difficulty = clamp(difficulty - 1, 1, 5); run = 0; }
  else if (!a.hintUsed) {
    run += 1;
    if (run >= 2) { difficulty = clamp(difficulty + 1, 1, 5); run = 0; }
  }
  return {
    ...s,
    mastery: clamp(s.mastery + alpha * (target - s.mastery), 0, 1),
    answers: s.answers + 1,
    sessions: s.sessions.includes(a.sessionId) ? s.sessions : [...s.sessions, a.sessionId].slice(-20),
    difficulty,
    run,
  };
}

/** Called once per skill when a session ends. `points`/`total`: summed credit and answer count in that session. */
export function applySessionEnd(s: SkillState, points: number, total: number, now: Date): SkillState {
  const acc = total ? points / total : 0;
  const box = acc >= 0.75 ? Math.min(5, s.box + 1) : acc >= 0.5 ? s.box : Math.max(0, s.box - 2);
  return { ...s, box, due: addDays(now, BOX_DAYS[box]!).toISOString() };
}

export const isMastered = (s: SkillState): boolean =>
  s.mastery >= MASTERED.mastery && s.answers >= MASTERED.answers && s.sessions.length >= MASTERED.sessions;

export type SkillStatus = 'new' | 'due' | 'waiting';
/** new: never reviewed; due: review date reached; waiting: scheduled for later. */
export function status(s: SkillState | undefined, now: Date): SkillStatus {
  if (!s || s.answers === 0) return 'new';
  return !s.due || new Date(s.due) <= now ? 'due' : 'waiting';
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000);
}
