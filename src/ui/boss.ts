import { bundledModules } from '../core/content-bundle';
import { createRng } from '../core/rng';
import { bossVerdict, planBoss } from '../session/boss';
import { summarise, type Result } from '../session/score';
import { allSources } from '../session/sources';
import { recordSession } from '../srs/record';
import type { SessionDeps } from './session';
import { makeDistinct } from '../session/variety';
import { el } from './dom';
import { runQuestion } from './question-runner';

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

/**
 * A module's boss check: a fixed number of mixed questions on the module's skills, an optional time limit,
 * pass mark from module.yaml. Passing is recorded in `progress.bosses`; it never locks anything (learners can skip ahead).
 */
export function mountBoss(host: HTMLElement, moduleId: string, restart: () => void, deps: SessionDeps): () => void {
  const ctl = new AbortController();
  const mod = bundledModules().find((m) => m.def.id === moduleId);
  const boss = mod?.def.boss;
  if (!mod || !boss) {
    host.replaceChildren(el('h2', {}, 'Boss check'), el('p', {}, 'This module has no boss check. '), el('a', { href: '#/' }, 'Home'));
    return () => ctl.abort();
  }
  const plan = planBoss(allSources(), mod.def.skills.map((k) => k.id), boss.items, createRng(Math.floor(Math.random() * 2 ** 31)));
  const stage = el('div', { class: 'stage' });
  const timer = el('p', { class: 'note', role: 'timer' });
  host.replaceChildren(el('h2', {}, `Boss check: ${mod.def.title}`), stage);

  const showIntro = (): void => {
    stage.replaceChildren(el('section', { class: 'question' },
      el('p', {}, `${plan.length} questions on this module's skills. Pass mark ${Math.round(boss.minScore * 100)}% (a hint counts half).`
        + (boss.timeLimitSec ? ` Time limit ${clock(boss.timeLimitSec)}; unanswered questions count as wrong.` : '')),
      el('button', { type: 'button', class: 'next-btn', onclick: () => void run() }, 'Start'), ' ', el('a', { href: '#/' }, 'Back')));
  };

  async function run(): Promise<void> {
    const results: Result[] = [];
    const now = new Date();
    const deadline = boss!.timeLimitSec ? Date.now() + boss!.timeLimitSec * 1000 : undefined;
    let timedOut = false;
    let tick: number | undefined;
    const qctl = new AbortController();
    ctl.signal.addEventListener('abort', () => qctl.abort());
    const timeUp = new Promise<'timeout'>((res) => {
      if (!deadline) return;
      const update = (): void => {
        const left = Math.ceil((deadline - Date.now()) / 1000);
        timer.textContent = `Time left ${clock(left)}`;
        if (left <= 0) { window.clearInterval(tick); res('timeout'); }
      };
      tick = window.setInterval(update, 500);
      update();
    });
    host.insertBefore(timer, stage);
    const seenTasks = new Set<string>();
    for (let i = 0; i < plan.length && !timedOut; i++) {
      const p = plan[i]!;
      const q = makeDistinct((sd) => p.source.make(sd, p.difficulty), p.seed, seenTasks);
      const qrun = new AbortController();
      qctl.signal.addEventListener('abort', () => qrun.abort());
      const out = await Promise.race([
        runQuestion(stage, q, {
          retry: false, // timed and graded: one go per question
          progressLabel: `Boss question ${i + 1} of ${plan.length}`,
          nextLabel: i === plan.length - 1 ? 'Finish (Enter)' : 'Next (Enter)',
          signal: qrun.signal,
        }),
        timeUp,
      ]);
      if (ctl.signal.aborted) return;
      if (out === 'timeout') { timedOut = true; qrun.abort(); break; }
      results.push({ question: q, correct: out.correct, hintUsed: out.hintUsed, ms: out.ms });
    }
    window.clearInterval(tick);
    timer.remove();
    finish(results, timedOut, now);
  }

  function finish(results: Result[], timedOut: boolean, now: Date): void {
    const s = summarise(results);
    const v = bossVerdict(s, plan.length, boss!.minScore);
    let next = results.length ? recordSession(deps.progress, results, now, undefined, 'boss') : deps.progress;
    const old = next.bosses[moduleId];
    next = { ...next, bosses: { ...next.bosses, [moduleId]: {
      best: Math.max(old?.best ?? 0, v.score),
      passedAt: old?.passedAt ?? (v.passed ? now.toISOString() : undefined),
    } } };
    deps.save(next);
    const misses = results.filter((r) => !r.correct);
    stage.replaceChildren(el('section', { class: 'question summary', 'aria-label': 'Boss result' },
      el('h3', {}, v.passed ? `✓ Passed: ${Math.round(v.score * 100)}%` : `✗ Not yet: ${Math.round(v.score * 100)}% (need ${Math.round(v.needed * 100)}%)`),
      el('p', {}, `${s.correct} of ${plan.length} correct${timedOut ? `, time ran out after ${results.length} answered` : ''}.`),
      el('h4', {}, 'By skill (weakest first)'),
      el('ul', { class: 'skill-list' }, ...s.skills.map((k) => el('li', {}, `${k.skill}: ${k.right}/${k.total}`))),
      misses.length ? el('h4', {}, 'To review') : null,
      misses.length ? el('ul', {}, ...misses.map((m) => el('li', {}, m.question.prompt.replace(/[*`]/g, '')))) : null,
      misses.length ? el('p', {}, el('a', { href: '#/mistakes' }, 'Try these again on the Mistakes page')) : null,
      boss!.exercise ? el('p', {}, `The boss also has a drawing exercise: `, el('a', { href: `#/exercise/${boss!.exercise.replace(/^exercises\//, '').replace(/\.yaml$/, '')}` }, 'open it')) : null,
      el('p', {},
        el('button', { type: 'button', class: 'next-btn', onclick: restart }, 'Try again'), ' ', el('a', { href: '#/' }, 'Home'))));
  }

  showIntro();
  return () => { ctl.abort(); timer.remove(); };
}
