import { bundledModules } from '../core/content-bundle';
import type { Progress } from '../core/progress';
import { createRng } from '../core/rng';
import { planScheduled, type ModuleInfo } from '../session/plan';
import { summarise, type Result } from '../session/score';
import { allSources } from '../session/sources';
import { recordSession } from '../srs/record';
import { debug } from './debug';
import { makeDistinct } from '../session/variety';
import { el } from './dom';
import { runQuestion } from './question-runner';

export interface SessionDeps {
  progress: Progress;
  /** Persist the new progress (the app keeps it in memory and localStorage). */
  save(p: Progress): void;
}

/** A scheduled session of n questions (due reviews, current module, older skills), saved to progress at the end. */
export function mountSession(host: HTMLElement, n: number, restart: () => void, deps: SessionDeps): () => void {
  const ctl = new AbortController();
  const sessionSeed = Math.floor(Math.random() * 2 ** 31);
  const now = new Date();
  const modules: ModuleInfo[] = bundledModules().map((m) => ({ id: m.def.id, order: m.def.order, skills: m.def.skills.map((k) => k.id) }));
  const plan = planScheduled({ sources: allSources(), modules, progress: deps.progress, now, n, rng: createRng(sessionSeed) });
  const results: Result[] = [];
  const stage = el('div', { class: 'stage' });
  host.replaceChildren(el('h2', {}, 'Session'), stage);

  const seenTasks = new Set<string>();
  void (async () => {
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i]!;
      const q = makeDistinct((sd) => p.source.make(sd, p.difficulty), p.seed, seenTasks);
      const out = await runQuestion(stage, q, {
        progressLabel: `Question ${i + 1} of ${plan.length}${debug.on ? ` [${p.reason}: ${p.skill}, seed ${sessionSeed}]` : ''}`,
        nextLabel: i === plan.length - 1 ? 'Finish (Enter)' : 'Next (Enter)',
        signal: ctl.signal,
      });
      if (ctl.signal.aborted) return;
      results.push({ question: q, correct: out.correct, hintUsed: out.hintUsed, ms: out.ms });
    }
    const next = recordSession(deps.progress, results, now);
    deps.save(next);
    showSummary(next.streak.count);
  })();

  function showSummary(streak: number): void {
    const s = summarise(results);
    const secs = Math.round(s.totalMs / 1000);
    const misses = results.filter((r) => !r.correct);
    stage.replaceChildren(el('section', { class: 'question summary', 'aria-label': 'Session summary' },
      el('h3', {}, `${s.correct} of ${s.total} correct`),
      el('p', {}, `Score ${s.score.toFixed(1)} / ${s.total} (${Math.round(s.accuracy * 100)}%), ${Math.floor(secs / 60)}m ${secs % 60}s. A hint counts as half a point.`),
      el('p', {}, `Progress saved. Streak: ${streak} day${streak === 1 ? '' : 's'}.`),
      el('h4', {}, 'By skill (weakest first)'),
      el('ul', { class: 'skill-list' }, ...s.skills.map((k) =>
        el('li', {}, `${k.skill}: ${k.right}/${k.total} ${k.right === k.total ? '✓' : k.right === 0 ? '✗' : '~'}`))),
      misses.length ? el('h4', {}, 'To review') : null,
      misses.length ? el('ul', {}, ...misses.map((m) => el('li', {}, m.question.prompt.replace(/[*`]/g, '')))) : el('p', {}, 'No misses. Nice.'),
      misses.length ? el('p', {}, el('a', { href: '#/mistakes' }, 'Try these again on the Mistakes page')) : null,
      el('p', {},
        el('button', { type: 'button', class: 'next-btn', onclick: restart }, 'Start another session'), ' ',
        el('a', { href: '#/' }, 'Home'))));
  }

  return () => ctl.abort();
}
