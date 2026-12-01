import { describe, expect, it } from 'vitest';
import { bundledLessons, bundledModules } from '../src/core/content-bundle';
import { parseLesson } from '../src/core/markdown';
import { parseLessonRef } from '../src/ui/lesson';
import { demos } from '../src/ui/demos';

describe('bundled lessons', () => {
  const lessons = bundledLessons();
  it('exist and parse, with only registered demo widgets', () => {
    expect(lessons.length).toBeGreaterThan(0);
    for (const l of lessons) {
      const parsed = parseLesson(l.raw);
      expect(parsed.meta.title, l.path).toBeTruthy();
      for (const b of parsed.blocks) if (b.kind === 'demo') expect(demos.has(b.widget), `${l.path}: ${b.widget}`).toBe(true);
    }
  });
  it('every skill `lesson:` ref points at an existing file and anchor', () => {
    for (const m of bundledModules()) {
      for (const s of m.def.skills) {
        if (!s.lesson) continue;
        const [path, anchor] = s.lesson.split('#');
        const l = lessons.find((x) => x.moduleId === m.def.id && x.path === path);
        expect(l, `${m.def.id} ${s.id}`).toBeTruthy();
        if (anchor) expect(parseLesson(l!.raw).blocks.some((b) => b.kind === 'heading' && b.anchor === anchor), `${s.id} #${anchor}`).toBe(true);
      }
    }
  });
});

describe('parseLessonRef', () => {
  it('splits module, path and anchor', () => {
    expect(parseLessonRef('m05-shading/lessons/01-one-light.md#reading')).toEqual({ moduleId: 'm05-shading', path: 'lessons/01-one-light.md', anchor: 'reading' });
    expect(parseLessonRef('m05-shading/lessons/02-forms.md')?.anchor).toBeUndefined();
    expect(parseLessonRef('nonsense')).toBeUndefined();
  });
});
