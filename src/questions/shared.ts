import type { QuestionInstance } from '../core/types';

/** Exact-match check used by every pick-one style type: the answer is a plain id or index. */
export const sameAnswer = (q: QuestionInstance, chosen: unknown): boolean =>
  JSON.stringify(q.answer) === JSON.stringify(chosen);

/** Keyboard: "1".."9" -> 0-based option index, or -1. */
export function digitIndex(e: KeyboardEvent): number {
  return /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1;
}
