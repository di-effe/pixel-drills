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
 * What the Practice page offers: three bands over the five levels (decided 2026-12-03: five buttons were a finer choice
 * than a learner can make). The scale stays 1-5 everywhere else (content, generators, the session's adaptive level,
 * mastery). The exact levels remain under "Advanced".
 */
export const BANDS = [
  { id: 'easy', name: 'Easy', levels: [1, 2], hint: 'Big, clear differences, easy to see at large zoom.' },
  { id: 'medium', name: 'Medium', levels: [3], hint: 'You have to look properly.' },
  { id: 'hard', name: 'Hard', levels: [4, 5], hint: 'Small differences and low contrast; some are best judged at 1× zoom.' },
] as const;
export type BandId = (typeof BANDS)[number]['id'];

/** The levels a Practice choice stands for: `band:<id>` (a band) or `level:<n>` (one exact level). */
export function choiceLevels(value: string): number[] {
  const [kind, v] = value.split(':');
  if (kind === 'band') { const b = BANDS.find((x) => x.id === v); if (b) return [...b.levels]; }
  const n = Number(v);
  return kind === 'level' && n >= 1 && n <= 5 ? [n] : [3];
}
/** A readable name for a Practice choice: "Hard (levels 4-5)" or "Level 2: Easy". */
export function choiceName(value: string): string {
  const [kind, v] = value.split(':');
  const b = BANDS.find((x) => x.id === v);
  if (kind === 'band' && b) return b.levels.length > 1 ? `${b.name} (levels ${b.levels[0]}-${b.levels[b.levels.length - 1]})` : `${b.name} (level ${b.levels[0]})`;
  const l = LEVELS.find((x) => x.n === Number(v));
  return l ? `Level ${l.n}: ${l.name}` : 'Medium';
}

/**
 * For a mixed drill: generators scale with the level, authored items have a fixed difficulty, so keep the items whose
 * difficulty is one of `levels`. If none fit, widen the range one step at a time (hard topics have few hard items);
 * if still nothing, use everything.
 */
export function levelPool<T extends { kind: 'generator' | 'item'; difficulty?: number }>(sources: T[], levels: number | number[]): T[] {
  const ls = Array.isArray(levels) ? levels : [levels];
  let lo = Math.min(...ls), hi = Math.max(...ls);
  const items = sources.filter((s) => s.kind === 'item' && s.difficulty !== undefined);
  for (let widen = 0; widen < 5; widen++, lo--, hi++) {
    if (items.some((s) => s.difficulty! >= lo && s.difficulty! <= hi) || !items.length) break;
  }
  const fit = sources.filter((s) => s.kind === 'generator' || s.difficulty === undefined || (s.difficulty >= lo && s.difficulty <= hi));
  return fit.length ? fit : sources;
}
