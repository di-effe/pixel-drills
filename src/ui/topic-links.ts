import { bundledExercises, type bundledModules } from '../core/content-bundle';
import { allSources } from '../session/sources';

/** Where each step of the path goes for one topic (module); a step is left out when the topic has nothing for it. */
export function topicLinks(mods: ReturnType<typeof bundledModules>, id: string): { lessons?: string; practice?: string; exercises?: string } {
  const m = mods.find((x) => x.def.id === id);
  const skills = new Set(m?.def.skills.map((k) => k.id));
  const hasPractice = allSources().some((s) => s.skills.some((k) => skills.has(k)));
  const hasExercises = bundledExercises().some((e) => e.moduleId === id);
  return {
    lessons: m?.def.lessons[0] ? `#/lesson/${id}/${m.def.lessons[0]}` : undefined,
    practice: hasPractice ? `#/practice?topic=${id}` : undefined,
    exercises: hasExercises ? `#/exercises?topic=${id}` : undefined,
  };
}
