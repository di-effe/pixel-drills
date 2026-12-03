import { bundledModules } from '../core/content-bundle';
import type { Progress } from '../core/progress';
import { allSources } from '../session/sources';
import { rebuildMiss } from '../session/rebuild';
import { type Miss, missKey, withoutMiss } from '../srs/misses';
import { backupAge } from './backup-model';
import { el, inline } from './dom';
import { runQuestion } from './question-runner';

export interface MistakesDeps { progress(): Progress; save(p: Progress): void }

const FROM = { session: 'a session', boss: 'a boss quiz', practice: 'Practice', lesson: 'a lesson quiz' } as const;

/**
 * The Mistakes page: questions answered wrong on the first try, newest first. Each can be tried again as the exact same
 * question (same source, seed and difficulty). A retry is never scored: mastery and the schedule are untouched; a right
 * answer just takes the question off the list.
 */
export function mountMistakes(host: HTMLElement, deps: MistakesDeps): () => void {
  const ctl = new AbortController();
  const sources = allSources();
  const skillTitle = new Map(bundledModules().flatMap((mod) => mod.def.skills.map((k) => [k.id, k.title] as const)));

  function showList(): void {
    const misses = deps.progress().misses;
    const now = new Date();
    host.replaceChildren(
      el('h2', {}, 'Mistakes'),
      el('p', {}, 'Questions you got wrong on the first try, in sessions, boss quizzes, Practice and lesson quizzes. Try one again: it is the exact same question. A retry never changes your scores or schedule; answering it right just clears it from this list.'),
      misses.length
        ? el('ul', { class: 'mistake-list' }, ...misses.map((m) => row(m, now)))
        : el('p', { class: 'note' }, 'No mistakes kept. Wrong answers will show up here.'));
  }

  function row(m: Miss, now: Date): HTMLElement {
    const q = rebuildMiss(m, sources);
    const when = backupAge(m.at, now).text;
    const meta = `${m.skills.map((k) => skillTitle.get(k) ?? k).join(', ') || 'General'} · missed ${m.count === 1 ? 'once' : `${m.count} times`}${m.count === 1 ? ', ' : ', last '}${when}, in ${FROM[m.context]}`;
    return el('li', { class: 'mistake', 'data-key': missKey(m) },
      el('p', { class: 'mistake-prompt' }, ...(q ? inline(q.prompt) : [el('em', {}, 'This question is no longer in the course.')])),
      el('p', { class: 'note' }, meta),
      el('p', { class: 'controls' },
        q ? el('button', { type: 'button', class: 'next-btn', onclick: () => void tryAgain(m) }, 'Try again') : null,
        q ? ' ' : null,
        el('button', { type: 'button', onclick: () => { deps.save(withoutMiss(deps.progress(), m)); showList(); } }, 'Remove')));
  }

  async function tryAgain(m: Miss): Promise<void> {
    const q = rebuildMiss(m, sources);
    if (!q) return;
    const stage = el('div', { class: 'stage' });
    host.replaceChildren(el('h2', {}, 'Mistakes'), el('p', {}, el('a', { href: '#/mistakes', onclick: (e: Event) => { e.preventDefault(); showList(); } }, '← Back to the list')), stage);
    const out = await runQuestion(stage, q, { progressLabel: 'Trying again', nextLabel: 'Back to the list (Enter)', signal: ctl.signal, scored: false });
    if (ctl.signal.aborted) return;
    if (out.correct) deps.save(withoutMiss(deps.progress(), m));
    showList();
  }

  showList();
  return () => ctl.abort();
}
