import { bundledModules } from '../core/content-bundle';
import { bundledLessons } from '../core/content-bundle';
import type { Progress } from '../core/progress';
import { el } from './dom';
import { icon, moduleHue } from './home-art';
import { isRead, lessonIndex, nextUnread, readCount } from './lessons-model';
import { topicLinks } from './topic-links';

/** `#/lessons`: every lesson as a card per topic, with reading time, a teaser, read marks and a Continue button. */
export function mountLessonList(host: HTMLElement, progress: Progress): void {
  const mods = [...bundledModules()].sort((a, b) => a.def.order - b.def.order);
  const index = lessonIndex(mods, bundledLessons());
  const read = readCount(progress, index);
  const next = nextUnread(index, progress);
  const none = read === 0;

  const continueBtn = next
    ? el('a', { class: 'next-btn linkbtn', href: `#/lesson/${next.ref}` }, none ? `Start with “${next.title}”` : `Continue with “${next.title}”`)
    : el('p', { class: 'note' }, 'You have read every lesson. Open any of them again below, or move on to Practice and Exercises.');

  host.append(
    el('h2', {}, 'Lessons'),
    el('p', {}, 'Short theory pages with live demos, in course order. A lesson counts as read when you reach its end.'),
    el('div', { class: 'lessons-head' },
      el('p', { class: 'lessons-count' }, el('strong', {}, `${read} of ${index.length}`), ' read'),
      el('div', { class: 'tile-bar', role: 'img', 'aria-label': `${read} of ${index.length} lessons read` }, el('span', { style: `width:${index.length ? Math.round((read / index.length) * 100) : 0}%` })),
      continueBtn),
    el('div', { class: 'lesson-cards' }, ...mods.flatMap((m) => {
      const entries = index.filter((e) => e.moduleId === m.def.id);
      if (!entries.length) return [];
      const links = topicLinks(mods, m.def.id);
      const done = entries.filter((e) => isRead(progress, e.ref)).length;
      return [el('section', { class: 'lesson-card', 'aria-label': m.def.title },
        el('header', {},
          el('span', { class: 'tile-icon', style: `--h:${moduleHue(m.def.id)}` }, icon(m.def.id, 2, moduleHue(m.def.id))),
          el('h3', {}, m.def.title),
          el('span', { class: 'lesson-done' }, `${done}/${entries.length}`)),
        el('ul', { class: 'lesson-rows' }, ...entries.map((e) => {
          const isDone = isRead(progress, e.ref);
          return el('li', {}, el('a', { class: `lesson-row${isDone ? ' read' : ''}`, href: `#/lesson/${e.ref}` },
            el('span', { class: 'lesson-mark', 'aria-hidden': 'true' }, isDone ? '✓' : '○'),
            el('span', { class: 'lesson-text' },
              el('strong', {}, e.title, el('span', { class: 'sr-only' }, isDone ? ' (read)' : ' (not read yet)')),
              el('span', { class: 'lesson-teaser' }, e.teaser)),
            el('span', { class: 'lesson-min' }, `${e.minutes} min`)));
        })),
        el('p', { class: 'lesson-after' }, 'Then: ',
          links.practice ? el('a', { href: links.practice }, 'Practice') : '', links.practice && links.exercises ? ' · ' : '',
          links.exercises ? el('a', { href: links.exercises }, 'Exercises') : ''))];
    })));
}
