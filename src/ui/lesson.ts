import { bundledLessons, bundledModules } from '../core/content-bundle';
import { parseLesson, type Block } from '../core/markdown';
import { createRng } from '../core/rng';
import type { Difficulty } from '../core/types';
import { allSources } from '../session/sources';
import { demos } from './demos';
import { el, inline } from './dom';
import { runQuestion } from './question-runner';

/** Split `m05-shading/lessons/01-one-light.md#reading` into module, in-module path and anchor. */
export function parseLessonRef(ref: string): { moduleId: string; path: string; anchor?: string } | undefined {
  const m = /^([^/]+)\/(.+?\.md)(?:#([\w-]+))?$/.exec(ref);
  return m ? { moduleId: m[1]!, path: m[2]!, anchor: m[3] } : undefined;
}

const QUIZ_LENGTH = 5;

/** `#/lessons`: every lesson, grouped by module in course order. */
export function mountLessonList(host: HTMLElement): void {
  const lessons = bundledLessons();
  const groups = [...bundledModules()].sort((a, b) => a.def.order - b.def.order).map((m) => ({
    title: m.def.title,
    items: m.def.lessons.flatMap((path) => {
      const found = lessons.find((l) => l.moduleId === m.def.id && l.path === path);
      return found ? [{ title: parseLesson(found.raw).meta.title ?? path, href: `#/lesson/${m.def.id}/${path}` }] : [];
    }),
  })).filter((g) => g.items.length);
  host.append(
    el('h2', {}, 'Lessons'),
    el('p', {}, 'Short theory pages with live demos, in course order. Start at the top; each page ends with a quiz on what it covers.'),
    ...groups.flatMap((g) => [el('h3', {}, g.title), el('ul', {}, ...g.items.map((i) => el('li', {}, el('a', { href: i.href }, i.title))))]));
}

/** Lesson reader: Markdown, live demos, and "quiz me on this page". Route `#/lesson/<ref>`. */
export function mountLesson(host: HTMLElement, ref: string): () => void {
  const cleanups: (() => void)[] = [];
  const ctl = new AbortController();
  const parsed = parseLessonRef(ref);
  const found = parsed && bundledLessons().find((l) => l.moduleId === parsed.moduleId && l.path === parsed.path);
  if (!parsed || !found) {
    host.replaceChildren(el('h2', {}, 'Lesson not found'), el('p', {}, `There is no lesson "${ref}". `, el('a', { href: '#/' }, 'Back to Home')));
    return () => {};
  }
  const lesson = parseLesson(found.raw);
  const mod = bundledModules().find((m) => m.def.id === parsed.moduleId)!;

  const body = el('article', { class: 'lesson' });
  for (const b of lesson.blocks) body.append(renderBlock(b));
  const quiz = el('div', { class: 'stage' });

  // Skills this page teaches: module skills whose `lesson:` points at this file.
  const skills = mod.def.skills.filter((s) => s.lesson?.split('#')[0] === parsed.path).map((s) => s.id);
  const pool = skills.length ? allSources().filter((s) => s.skills.some((k) => skills.includes(k))) : [];
  const quizBtn = el('button', { type: 'button', class: 'next-btn', onclick: () => { quizBtn.hidden = true; void runQuiz(); } }, 'Quiz me on this page');

  host.replaceChildren(
    el('p', { class: 'note' }, el('a', { href: '#/lessons' }, 'Lessons'), ` › ${mod.def.title}`),
    el('h2', {}, lesson.meta.title ?? parsed.path), body,
    ...(pool.length ? [el('p', {}, quizBtn)] : []), quiz);

  if (parsed.anchor) document.getElementById(`sec-${parsed.anchor}`)?.scrollIntoView();

  async function runQuiz(): Promise<void> {
    const rng = createRng(Math.floor(Math.random() * 2 ** 31));
    quiz.replaceChildren();
    for (let i = 0; i < QUIZ_LENGTH && !ctl.signal.aborted; i++) {
      const src = rng.pick(pool);
      const seed = Math.floor(Math.random() * 2 ** 31);
      const q = src.make(seed, (src.difficulty ?? rng.int(1, 3)) as Difficulty);
      await runQuestion(quiz, q, { progressLabel: `Quiz ${i + 1} of ${QUIZ_LENGTH}`, signal: ctl.signal });
    }
    if (!ctl.signal.aborted) {
      quiz.replaceChildren(el('p', {}, 'Quiz done. It does not change your progress; use a session for that.'));
      quizBtn.hidden = false;
    }
  }

  function renderBlock(b: Block): Node {
    switch (b.kind) {
      case 'heading': return el(`h${b.level + 1}` as 'h2', { id: `sec-${b.anchor}` }, ...inline(b.text));
      case 'paragraph': return el('p', {}, ...inline(b.text));
      case 'list': return el(b.ordered ? 'ol' : 'ul', {}, ...b.items.map((t) => el('li', {}, ...inline(t))));
      case 'quote': return el('blockquote', {}, ...inline(b.text));
      case 'code': return el('pre', {}, el('code', {}, b.text));
      case 'demo': {
        const slot = el('figure', { class: 'demo-slot' });
        if (demos.has(b.widget)) cleanups.push(demos.get(b.widget)(slot, b.params));
        else slot.append(el('p', { class: 'note' }, `(Unknown demo "${b.widget}".)`));
        return slot;
      }
    }
  }
  return () => { ctl.abort(); cleanups.forEach((c) => c()); };
}
