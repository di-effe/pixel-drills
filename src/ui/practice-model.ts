/** Pure helpers for the Practice page. */

/** `light-direction` -> `Light direction`: a readable name for a generator id. */
export function humanize(id: string): string {
  const words = id.replace(/[-_]+/g, ' ').trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : id;
}

/** Plain names for the five difficulty levels (CLAUDE.md §7.5: 1 = obvious at large zoom, 5 = subtle at 1x). */
export const LEVELS = [
  { n: 1, name: 'Obvious', hint: 'Big differences, easy to see at large zoom.' },
  { n: 2, name: 'Easy', hint: 'Clear differences.' },
  { n: 3, name: 'Medium', hint: 'You have to look properly.' },
  { n: 4, name: 'Hard', hint: 'Small differences.' },
  { n: 5, name: 'Subtle', hint: 'Tiny differences, low contrast, best judged at 1× zoom.' },
] as const;

/** "7 of 9 right (78%)", or a prompt when nothing was answered. */
export function summaryText(right: number, total: number): string {
  if (total === 0) return 'No questions answered yet.';
  return `${right} of ${total} right (${Math.round((right / total) * 100)}%)`;
}

/**
 * For a mixed drill: generators scale with the chosen level, authored items have a fixed difficulty, so keep the
 * items within one step of the level. Falls back to everything when that leaves nothing.
 */
export function levelPool<T extends { kind: 'generator' | 'item'; difficulty?: number }>(sources: T[], level: number): T[] {
  const fit = sources.filter((s) => s.kind === 'generator' || s.difficulty === undefined || Math.abs(s.difficulty - level) <= 1);
  return fit.length ? fit : sources;
}
