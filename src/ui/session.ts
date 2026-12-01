import { createRng } from '../core/rng';
import { planSession } from '../session/plan';
import { summarise, type Result } from '../session/score';
import { allSources } from '../session/sources';
import { el } from './dom';
import { runQuestion } from './question-runner';

/** A mixed session of n questions, then a summary. Scheduling by skill arrives in M3; this picks varied questions. */
export function mountSession(host: HTMLElement, n: number, restart: () => void): () => void {
  const ctl = new AbortController();
  const sessionSeed = Math.floor(Math.random() * 2 ** 31);
  const plan = planSession(allSources(), n, createRng(sessionSeed));
  const results: Result[] = [];
  const stage = el('div', { class: 'stage' });
  host.replaceChildren(el('h2', {}, 'Session'), stage);

  void (async () => {
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i]!;
      const q = p.source.make(p.seed, p.difficulty);
      const out = await runQuestion(stage, q, {
        progressLabel: `Question ${i + 1} of ${plan.length}`,
        nextLabel: i === plan.length - 1 ? 'Finish (Enter)' : 'Next (Enter)',
        signal: ctl.signal,
      });
      if (ctl.signal.aborted) return;
      results.push({ question: q, correct: out.correct, hintUsed: out.hintUsed, ms: out.ms });
    }
    showSummary();
  })();

  function showSummary(): void {
    const s = summarise(results);
    const secs = Math.round(s.totalMs / 1000);
    const misses = results.filter((r) => !r.correct);
    stage.replaceChildren(el('section', { class: 'question summary', 'aria-label': 'Session summary' },
      el('h3', {}, `${s.correct} of ${s.total} correct`),
      el('p', {}, `Score ${s.score.toFixed(1)} / ${s.total} (${Math.round(s.accuracy * 100)}%), ${Math.floor(secs / 60)}m ${secs % 60}s. A hint counts as half a point.`),
      el('h4', {}, 'By skill (weakest first)'),
      el('ul', { class: 'skill-list' }, ...s.skills.map((k) =>
        el('li', {}, `${k.skill}: ${k.right}/${k.total} ${k.right === k.total ? '✓' : k.right === 0 ? '✗' : '~'}`))),
      misses.length ? el('h4', {}, 'To review') : null,
      misses.length ? el('ul', {}, ...misses.map((m) => el('li', {}, m.question.prompt.replace(/[*`]/g, '')))) : el('p', {}, 'No misses. Nice.'),
      el('p', {},
        el('button', { type: 'button', class: 'next-btn', onclick: restart }, 'Start another session'), ' ',
        el('a', { href: '#/' }, 'Home'))));
  }

  return () => ctl.abort();
}
