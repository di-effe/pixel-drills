import type { BundledExercise } from '../core/content-bundle';
import type { Attempt } from '../exercises/attempts';

/** Pure helpers for the Exercises page and the exercise footer: order, summary line, status from saved attempts. */

export interface ExerciseEntry {
  id: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  w: number;
  h: number;
  /** "up to 6 colours", "1 colour" or "fixed palette". */
  colours: string;
  teaser: string;
  checks: number;
  boss: boolean;
}

const plain = (s: string): string => s.replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

/** The first sentence of the brief (cut at a word with an ellipsis when longer than `max`). */
export function briefTeaser(brief: string, max = 130): string {
  const text = plain(brief);
  const sentence = /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  if (sentence.length <= max) return sentence;
  return `${sentence.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

/** "up to N colours" / "1 colour" from `palette: any, max N colours`; a palette file means a fixed palette. */
export function colourText(palette: string | undefined): string {
  const p = (palette ?? '').trim();
  if (p.split('#')[0]!.endsWith('.yaml')) return 'fixed palette';
  const m = /max\s+(\d+)/i.exec(p);
  if (!m) return 'any colours';
  const n = Number(m[1]);
  return n === 1 ? '1 colour' : `up to ${n} colours`;
}

/** Every exercise in course order: modules by `order`, then `order` (1 = start here), the boss last, then title. */
export function exerciseIndex(
  modules: { def: { id: string; title: string; order: number } }[],
  exercises: BundledExercise[],
): ExerciseEntry[] {
  const rank = new Map(modules.map((m) => [m.def.id, m.def.order]));
  const titles = new Map(modules.map((m) => [m.def.id, m.def.title]));
  const isBoss = (id: string): boolean => id.startsWith('boss');
  return exercises
    .filter((e) => rank.has(e.moduleId))
    .sort((a, b) => (rank.get(a.moduleId)! - rank.get(b.moduleId)!)
      || (Number(isBoss(a.exercise.id)) - Number(isBoss(b.exercise.id)))
      || ((a.exercise.order ?? 99) - (b.exercise.order ?? 99))
      || a.exercise.title.localeCompare(b.exercise.title))
    .map(({ moduleId, exercise: e }) => ({
      id: e.id, moduleId, moduleTitle: titles.get(moduleId)!, title: e.title, w: e.canvas.w, h: e.canvas.h,
      colours: colourText(e.palette), teaser: briefTeaser(e.brief), checks: e.autoChecks.length, boss: isBoss(e.id),
    }));
}

export interface ExerciseStatus {
  /** Saved attempts. */
  attempts: number;
  /** Checks passed in the best attempt (by passed / total). */
  bestPassed: number;
  bestTotal: number;
  /** Some saved attempt passed every check. */
  passed: boolean;
}

export type StatusMap = Map<string, ExerciseStatus>;

export function summariseAttempts(attempts: Pick<Attempt, 'exerciseId' | 'passed' | 'total'>[]): StatusMap {
  const out: StatusMap = new Map();
  for (const a of attempts) {
    const s = out.get(a.exerciseId) ?? { attempts: 0, bestPassed: 0, bestTotal: 0, passed: false };
    s.attempts++;
    const better = a.total > 0 && (s.bestTotal === 0 || a.passed / a.total > s.bestPassed / s.bestTotal);
    if (better) { s.bestPassed = a.passed; s.bestTotal = a.total; }
    if (a.total > 0 && a.passed === a.total) s.passed = true;
    out.set(a.exerciseId, s);
  }
  return out;
}

export const passedCount = (index: ExerciseEntry[], st: StatusMap): number => index.filter((e) => st.get(e.id)?.passed).length;

/** The first exercise in course order that is not passed yet, bosses only after the others of the whole course. */
export function nextExercise(index: ExerciseEntry[], st: StatusMap): ExerciseEntry | undefined {
  const open = index.filter((e) => !st.get(e.id)?.passed);
  return open.find((e) => !e.boss) ?? open[0];
}

export function exerciseNeighbours(index: ExerciseEntry[], id: string): { prev?: ExerciseEntry; next?: ExerciseEntry } {
  const i = index.findIndex((e) => e.id === id);
  return i < 0 ? {} : { prev: index[i - 1], next: index[i + 1] };
}
