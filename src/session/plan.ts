import type { Progress } from '../core/progress';
import type { Rng } from '../core/rng';
import type { Difficulty } from '../core/types';
import { isMastered, status } from '../srs/mastery';
import type { QuestionSource } from './sources';

/** Why a question was picked; shown with `?debug`, useful in bug reports. */
export type Reason = 'due' | 'current' | 'older' | 'fill';

export interface PlannedQuestion {
  source: QuestionSource;
  seed: number;
  difficulty: Difficulty;
  /** The skill that earned this slot; the question's difficulty follows this skill's adaptive level. */
  skill: string;
  reason: Reason;
}

export interface ModuleInfo { id: string; order: number; skills: string[] }

export interface PlanInput {
  sources: QuestionSource[];
  modules: ModuleInfo[];
  progress: Progress;
  now: Date;
  n: number;
  rng: Rng;
}

/** A module needs at least this many sources to count as "the current module" (skips near-empty placeholders). */
export const MIN_SOURCES_FOR_CURRENT = 3;
/** Authored items shown within this many days are strongly down-weighted (anti-memorisation). */
export const RECENT_ITEM_DAYS = 7;

export function weighted<T>(items: readonly T[], weights: readonly number[], rng: Rng): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng.next() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]!; if (r < 0) return items[i]!; }
  return items[items.length - 1]!;
}

/** Names (item or generator ids) whose questions were shown recently, parsed from `seen` instance ids. */
export function recentNames(seen: Progress['seen'], now: Date, days = RECENT_ITEM_DAYS): Set<string> {
  const cutoff = now.getTime() - days * 86_400_000;
  const out = new Set<string>();
  for (const [id, iso] of Object.entries(seen)) {
    if (new Date(iso).getTime() >= cutoff) { const name = id.split(':')[1]; if (name) out.add(name); }
  }
  return out;
}

/** First module (by order) that is playable and not fully mastered. */
export function currentModule(modules: ModuleInfo[], sources: QuestionSource[], progress: Progress): ModuleInfo | undefined {
  const sorted = [...modules].sort((a, b) => a.order - b.order);
  for (const m of sorted) {
    const mine = sources.filter((s) => s.skills.some((k) => m.skills.includes(k)));
    if (mine.length < MIN_SOURCES_FOR_CURRENT) continue;
    const skills = m.skills.filter((k) => sources.some((s) => s.skills.includes(k)));
    const state = (k: string) => progress.skills[k];
    if (!skills.every((k) => state(k) && isMastered(state(k)!))) return m;
  }
  return undefined;
}

/**
 * Plan a session (CLAUDE.md §4.3): about 60% due reviews, 30% the current module, 10% older skills mixed in.
 * An empty category hands its slots to the next one, so a brand-new learner gets the current module and
 * a returning learner with nothing due still gets a full session. Pure and seeded.
 */
export function planScheduled({ sources, modules, progress, now, n, rng }: PlanInput): PlannedQuestion[] {
  const bySkill = new Map<string, QuestionSource[]>();
  for (const s of sources) for (const k of s.skills) bySkill.set(k, [...(bySkill.get(k) ?? []), s]);
  const playable = (k: string): boolean => bySkill.has(k);

  const current = currentModule(modules, sources, progress);
  const currentSkills = (current?.skills ?? []).filter(playable);
  const dueSkills = Object.keys(progress.skills).filter((k) => playable(k) && status(progress.skills[k], now) === 'due');
  const olderSkills = Object.keys(progress.skills).filter((k) => playable(k) && progress.skills[k]!.answers > 0 && !currentSkills.includes(k));
  const allSkills = [...bySkill.keys()];

  const nDue = Math.round(n * 0.6), nCurrent = Math.round(n * 0.3);
  const slots: Reason[] = [
    ...Array<Reason>(nDue).fill('due'),
    ...Array<Reason>(nCurrent).fill('current'),
    ...Array<Reason>(Math.max(0, n - nDue - nCurrent)).fill('older'),
  ];
  const order = rng.shuffle(slots);

  const recent = recentNames(progress.seen, now);
  const usedItems = new Set<string>();
  const plan: PlannedQuestion[] = [];

  /** Skill pools in the order a slot falls back through them. */
  const pools: Record<Reason, string[][]> = {
    due: [dueSkills, currentSkills, olderSkills, allSkills],
    current: [currentSkills, dueSkills, olderSkills, allSkills],
    older: [olderSkills, dueSkills, currentSkills, allSkills],
    fill: [allSkills],
  };

  for (const wanted of order) {
    let skill: string | undefined, reason: Reason = wanted;
    for (const pool of pools[wanted]) {
      // Only skills that still have a usable source (an unused item, or any generator).
      const usable = pool.filter((k) => bySkill.get(k)!.some((s) => s.kind === 'generator' || !usedItems.has(s.id)));
      if (usable.length) {
        // Weaker skills are more likely: weight by (1 - mastery) with a floor so strong skills still appear.
        skill = weighted(usable, usable.map((k) => 0.2 + 1 - (progress.skills[k]?.mastery ?? 0)), rng);
        if (pool === allSkills && wanted !== 'fill') reason = 'fill';
        break;
      }
    }
    if (!skill) break; // nothing left to ask
    const level = (progress.skills[skill]?.difficulty ?? 1) as Difficulty;
    const last = plan[plan.length - 1]?.source.id;
    let cands = bySkill.get(skill)!.filter((s) => (s.kind === 'generator' || !usedItems.has(s.id)) && s.id !== last);
    if (cands.length === 0) cands = bySkill.get(skill)!.filter((s) => s.kind === 'generator' || !usedItems.has(s.id));
    const w = cands.map((s) => {
      const name = s.id.slice(s.id.indexOf(':') + 1);
      const fresh = recent.has(name) ? 0.1 : 1;
      const near = s.difficulty ? 1 / (1 + Math.abs(s.difficulty - level)) : 1; // items close to the learner's level
      return fresh * near;
    });
    const source = weighted(cands, w, rng);
    if (source.kind === 'item') usedItems.add(source.id);
    plan.push({ source, seed: rng.int(1, 2 ** 31 - 1), difficulty: source.difficulty ?? level, skill, reason });
  }
  return plan;
}
