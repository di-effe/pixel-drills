import { withMiss } from '../srs/misses';
import { bundledLessons, bundledModules } from '../core/content-bundle';
import { parseLesson, type Block, type FigureItem } from '../core/markdown';
import { createRng } from '../core/rng';
import type { Difficulty } from '../core/types';
import { makeDistinct, pickVariety } from '../session/variety';
import { allSources } from '../session/sources';
import { demos } from './demos';
import { el, inline } from './dom';
import { runQuestion } from './question-runner';
import { drawToCanvas } from '../render/buffer';
import { renderImage } from '../render/image-ref';
import { SCREENSHOT, screenshotUrl } from '../render/screenshots';
import { isRead, lessonIndex, neighbours, withRead } from './lessons-model';
import { topicLinks } from './topic-links';
import type { Progress } from '../core/progress';

/** Split `m05-shading/lessons/01-one-light.md#reading` into module, in-module path and anchor. */
export function parseLessonRef(ref: string): { moduleId: string; path: string; anchor?: string } | undefined {
  const m = /^([^/]+)\/(.+?\.md)(?:#([\w-]+))?$/.exec(ref);
  return m ? { moduleId: m[1]!, path: m[2]!, anchor: m[3] } : undefined;
}

const QUIZ_LENGTH = 5;

/** Lesson reader: Markdown, live demos, and "quiz me on this page". Route `#/lesson/<ref>`. */
export interface LessonDeps { progress(): Progress; save(p: Progress): void }

export function mountLesson(host: HTMLElement, ref: string, deps: LessonDeps): () => void {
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

  // Footer: the way on. Previous/next in course order, then the rest of the path for this topic.
  const mods = bundledModules();
  const index = lessonIndex(mods, bundledLessons());
  const here = `${parsed.moduleId}/${parsed.path}`;
  const { prev, next } = neighbours(index, here);
  const links = topicLinks(mods, parsed.moduleId);
  const badge = el('span', { class: 'read-badge' }, '✓ Read');
  badge.hidden = !isRead(deps.progress(), here);
  const end = el('div', { class: 'lesson-end' });
  const footer = el('nav', { class: 'lesson-foot', 'aria-label': 'Where next' },
    el('div', { class: 'lesson-step' },
      prev ? el('a', { href: `#/lesson/${prev.ref}` }, `← ${prev.title}`) : el('span', {}),
      next ? el('a', { href: `#/lesson/${next.ref}`, class: 'lesson-next' }, `${next.title} →`) : el('span', {})),
    el('p', { class: 'lesson-after' }, `More on ${mod.def.title}: `,
      links.practice ? el('a', { href: links.practice }, 'Practice') : '', links.practice && links.exercises ? ' · ' : '',
      links.exercises ? el('a', { href: links.exercises }, 'Exercises') : ''));

  host.replaceChildren(
    el('p', { class: 'note' }, el('a', { href: '#/lessons' }, 'Lessons'), ` › ${mod.def.title}`),
    el('h2', {}, lesson.meta.title ?? parsed.path, ' ', badge), body, end,
    ...(pool.length ? [el('p', {}, quizBtn)] : []), quiz, footer);

  // Reaching the end of the page counts as read (also true at once for a lesson short enough to fit on screen).
  const markRead = (): void => { const p = deps.progress(); if (!isRead(p, here)) deps.save(withRead(p, here, new Date())); badge.hidden = false; };
  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { markRead(); io.disconnect(); } });
    io.observe(end); cleanups.push(() => io.disconnect());
  } else markRead();

  if (parsed.anchor) document.getElementById(`sec-${parsed.anchor}`)?.scrollIntoView();

  async function runQuiz(): Promise<void> {
    const rng = createRng(Math.floor(Math.random() * 2 ** 31));
    quiz.replaceChildren();
    const picks = pickVariety(pool, QUIZ_LENGTH, rng); // no question twice in one quiz
    const seen = new Set<string>();
    for (let i = 0; i < picks.length && !ctl.signal.aborted; i++) {
      const src = picks[i]!;
      const seed = Math.floor(Math.random() * 2 ** 31);
      const level = rng.int(1, 3);
      const q = makeDistinct((sd) => src.make(sd, (src.difficulty ?? level) as Difficulty), seed, seen);
      const out = await runQuestion(quiz, q, { progressLabel: `Quiz ${i + 1} of ${picks.length}`, signal: ctl.signal, scored: false });
      if (!out.correct && !ctl.signal.aborted) deps.save(withMiss(deps.progress(), q, new Date(), 'lesson'));
    }
    if (!ctl.signal.aborted) {
      quiz.replaceChildren(el('p', {}, 'Quiz done. It does not change your scores or schedule (use a session for that); wrong answers are on the Mistakes page.'));
      quizBtn.hidden = false;
    }
  }

  function renderBlock(b: Block): Node {
    switch (b.kind) {
      case 'heading': return el(`h${b.level + 1}` as 'h2', { id: `sec-${b.anchor}` }, ...inline(b.text));
      case 'paragraph': return el('p', {}, ...inline(b.text));
      case 'list': return el(b.ordered ? 'ol' : 'ul', {}, ...b.items.map((t) => el('li', {}, ...inline(t))));
      case 'quote': return el('blockquote', {}, ...inline(b.text));
      case 'table': return el('div', { class: 'table-wrap' }, el('table', { class: 'lesson-table' },
        el('thead', {}, el('tr', {}, ...b.head.map((h) => el('th', { scope: 'col' }, ...inline(h))))),
        el('tbody', {}, ...b.rows.map((r) => el('tr', {}, ...r.map((c, k) => (k === 0 ? el('th', { scope: 'row' }, ...inline(c)) : el('td', {}, ...inline(c)))))))));
      case 'code': return el('pre', {}, el('code', {}, b.text));
      case 'figure': return renderFigure(b.items);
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

/** Pictures in a row, each with its caption. Drawn at an integer scale; a bad figure shows a note instead of breaking the page. */
function renderFigure(items: FigureItem[]): HTMLElement {
  return el('figure', { class: 'lesson-figure' }, ...items.map((it) => {
    if (it.renderer === SCREENSHOT) {
      const url = screenshotUrl(String(it.params.file ?? ''));
      if (!url) return el('div', { class: 'fig-item' }, el('p', { class: 'note' }, `(Screenshot unavailable: ${String(it.params.file)})`));
      return el('div', { class: 'fig-item fig-shot' }, el('img', { src: url, alt: String(it.params.alt ?? it.caption ?? 'Screenshot') }), it.caption ? el('figcaption', {}, ...inline(it.caption)) : null);
    }
    try {
      const buf = renderImage({ renderer: it.renderer, params: it.params });
      let scale = it.scale ?? Math.max(2, Math.min(14, Math.floor(240 / buf.width)));
      // On a narrow screen use the biggest WHOLE scale that fits, never a fractional shrink (pixels must stay square).
      const room = Math.max(120, Math.min(window.innerWidth - 104, 760)); // page, lesson panel and figure frame take about 104 px of a phone screen
      while (scale > 1 && buf.width * scale > room) scale--;
      const canvas = document.createElement('canvas');
      drawToCanvas(canvas, buf, scale);
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', it.caption ?? 'Pixel art figure');
      return el('div', { class: 'fig-item' }, canvas, it.caption ? el('figcaption', {}, ...inline(it.caption)) : null);
    } catch (e) {
      return el('div', { class: 'fig-item' }, el('p', { class: 'note' }, `(Figure unavailable: ${(e as Error).message})`));
    }
  }));
}
