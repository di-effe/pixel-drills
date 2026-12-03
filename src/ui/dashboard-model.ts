import type { Progress } from '../core/progress';
import { isMastered, status, type SkillStatus } from '../srs/mastery';
import { withoutMissesOfSkills } from '../srs/misses';

/** What the dashboard needs to know about a module (comes from module.yaml). */
export interface ModuleView {
  id: string;
  title: string;
  order: number;
  skills: { id: string; title: string }[];
}

export interface SkillCell {
  id: string;
  title: string;
  /** False when no generator or item trains this skill yet; shown greyed out, not as 0%. */
  hasContent: boolean;
  mastery: number;
  answers: number;
  mastered: boolean;
  status: SkillStatus;
}
export interface ModuleRow {
  id: string;
  title: string;
  skills: SkillCell[];
  /** Mean mastery over skills that have content; undefined when none do. */
  mastery: number | undefined;
  mastered: number;
}

export function moduleMap(modules: ModuleView[], contentSkills: Set<string>, progress: Progress, now: Date): ModuleRow[] {
  return [...modules].sort((a, b) => a.order - b.order).map((m) => {
    const skills: SkillCell[] = m.skills.map((k) => {
      const st = progress.skills[k.id];
      return {
        id: k.id, title: k.title, hasContent: contentSkills.has(k.id),
        mastery: st?.mastery ?? 0, answers: st?.answers ?? 0,
        mastered: st ? isMastered(st) : false, status: status(st, now),
      };
    });
    const live = skills.filter((s) => s.hasContent);
    return {
      id: m.id, title: m.title, skills,
      mastery: live.length ? live.reduce((a, s) => a + s.mastery, 0) / live.length : undefined,
      mastered: live.filter((s) => s.mastered).length,
    };
  });
}

/** Skills with a review due now (only ones that can actually be drilled). */
export const dueCount = (rows: ModuleRow[]): number => rows.flatMap((r) => r.skills).filter((s) => s.hasContent && s.status === 'due').length;

/** Forget one module: its skills, but not the global streak or the anti-repeat memory. Pure. */
export function resetModule(progress: Progress, skillIds: string[]): Progress {
  const skills = { ...progress.skills };
  for (const id of skillIds) delete skills[id];
  return withoutMissesOfSkills({ ...progress, skills }, skillIds);
}

/** True until the learner has answered anything or tried a boss: Home then shows the welcome and a suggested start. */
export const isNewLearner = (p: Progress): boolean =>
  Object.values(p.skills).every((k) => k.answers === 0) && Object.keys(p.bosses).length === 0 && p.streak.count === 0;
